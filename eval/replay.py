"""Putar ulang rekaman ke pipeline streaming dengan kecepatan 1x, lalu hitung metriknya (PLAN 8.2).

Skrip ini menyalakan backend sendiri. Parameter config.py bisa ditimpa per run dengan --set. Setiap
rekaman dikirim seperti dari mic, dalam potongan 100 ms. Semua pesan server dicatat di
eval/runs/<run>/<file_id>.json, lalu eval/metrics.py menulis hasilnya ke eval/results/results.csv.

Setiap rekaman harus terdaftar di eval/data/metadata.csv (minimal kolom file_id, set, speaker_id,
topik, mic). Ukur hanya saat laptop di mode Performance, karena GPU yang ditahan membuat latency salah.

Dengan --terms, daftar istilah eval/naskah/<topik>.terms.txt dikirim sebagai daftar konsep saat sesi mulai,
seperti layar setup, jadi backend memakainya sebagai hotwords (PLAN 8.5 E2). Dengan --concepts, daftar konsep
lengkap dari file JSON yang dikirim, jadi checklist ikut jalan dan pesan concept tercatat di log (E7). File itu boleh
berupa log sesi dari aplikasi (eval/data/sesi/<id>.json), supaya replay memakai daftar konsep yang sama dengan sesinya.

Pakai dari root repo dengan Python dari backend/.venv:
    python eval/replay.py --run turbo-base eval/data/A_*.m4a
    python eval/replay.py --run interval-2s --set STREAM_INTERVAL_S=2.0 eval/data/A_*.m4a
    python eval/replay.py --run turbo-terms --terms eval/data/A_*.m4a
    python eval/replay.py --run checklist --concepts eval/naskah/backpropagation.concepts.json eval/data/A_s01_*.m4a
    python eval/replay.py --run set-b --concepts eval/data/sesi/<id>.json eval/data/B_<file_id>.wav
"""
import argparse
import ast
import json
import socket
import subprocess
import sys
import threading
import time
from pathlib import Path

import numpy as np
from faster_whisper import decode_audio
from websockets.sync.client import connect

import metrics

REPO = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO / "backend"))
import config  # noqa: E402
from asr.transcribe_file import gpu_memory_used_mb  # noqa: E402

CHUNK_S = 0.1  # sama dengan AudioWorklet di frontend

# Server berjalan di proses terpisah supaya timing klien tidak terganggu inference.
SERVER = """
import json, sys
sys.path.insert(0, sys.argv[3])
import config
for name, value in json.loads(sys.argv[1]).items():
    setattr(config, name, value)
import uvicorn
uvicorn.run("app:app", port=int(sys.argv[2]), log_level="warning")
"""


def parse_overrides(items: list[str]) -> dict:
    overrides = {}
    for item in items:
        name, _, raw = item.partition("=")
        if not name.isupper() or not hasattr(config, name):
            raise SystemExit(f"parameter tidak ada di config.py: {name}")
        try:
            overrides[name] = ast.literal_eval(raw)
        except (ValueError, SyntaxError):
            overrides[name] = raw  # teks biasa, misalnya ASR_MODEL=medium
    return overrides


def start_server(overrides: dict, port: int) -> subprocess.Popen:
    proc = subprocess.Popen([sys.executable, "-c", SERVER, json.dumps(overrides), str(port), str(REPO / "backend")])
    deadline = time.time() + 600  # run pertama bisa mengunduh model
    while time.time() < deadline:
        if proc.poll() is not None:
            raise SystemExit("server gagal jalan, lihat error di atas")
        with socket.socket() as s:
            if s.connect_ex(("127.0.0.1", port)) == 0:  # uvicorn baru menerima koneksi setelah model dimuat
                return proc
        time.sleep(1)
    proc.terminate()
    raise SystemExit("server belum siap setelah 10 menit")


def sample_gpu(stop: threading.Event, clocks: list[int], memory: list[int]) -> None:
    while not stop.wait(1.0):
        try:
            r = subprocess.run(["nvidia-smi", "--query-gpu=clocks.sm,memory.used", "--format=csv,noheader,nounits"],
                               capture_output=True, text=True, timeout=5)
            mhz, mb = (int(v) for v in r.stdout.splitlines()[0].split(","))
        except (OSError, ValueError, IndexError, subprocess.TimeoutExpired):
            return
        clocks.append(mhz)
        memory.append(mb)


def load_pcm(path: Path) -> np.ndarray:
    # decode_audio membagi sampel int16 dengan 32768, jadi WAV sesi dari aplikasi kembali ke sampel yang sama persis.
    audio = decode_audio(str(path), sampling_rate=config.SAMPLE_RATE)
    return np.clip(audio * 32768, -32768, 32767).astype(np.int16)


def replay(path: Path, port: int, concepts: list[dict]) -> dict:
    sr = config.SAMPLE_RATE
    pcm = load_pcm(path)
    step = int(CHUNK_S * sr)
    messages, clocks, memory, stop = [], [], [], threading.Event()
    threading.Thread(target=sample_gpu, args=(stop, clocks, memory), daemon=True).start()

    with connect(f"ws://127.0.0.1:{port}/ws/transcribe", max_size=None) as ws:
        if concepts:
            ws.send(json.dumps({"type": "start", "concepts": concepts}))
        t0 = time.perf_counter()

        def receive() -> None:
            for msg in ws:  # berhenti saat server menutup koneksi setelah status idle
                messages.append([round(time.perf_counter() - t0, 3), json.loads(msg)])

        receiver = threading.Thread(target=receive, daemon=True)
        receiver.start()
        for i in range(0, len(pcm), step):
            # Potongan dikirim setelah durasinya lewat, seperti mic yang harus merekam dulu.
            time.sleep(max(0.0, t0 + (i + step) / sr - time.perf_counter()))
            ws.send(pcm[i:i + step].tobytes())
        stop_at = time.perf_counter() - t0
        ws.send(json.dumps({"type": "stop"}))
        receiver.join(timeout=120)
    stop.set()
    return {"file": path.name, "audio_s": len(pcm) / sr, "stop_at": round(stop_at, 3),
            "concepts": concepts, "messages": messages, "gpu_mhz": clocks, "gpu_mb": memory}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("files", nargs="+", type=Path)
    parser.add_argument("--run", required=True, help="nama run, dipakai untuk folder log dan kolom run di results.csv")
    parser.add_argument("--set", action="append", default=[], metavar="PARAM=NILAI", help="timpa parameter config.py")
    sent = parser.add_mutually_exclusive_group()
    sent.add_argument("--terms", action="store_true",
                      help="kirim eval/naskah/<topik>.terms.txt sebagai daftar konsep, jadi hotwords (E2)")
    sent.add_argument("--concepts", type=Path, metavar="FILE",
                      help="kirim daftar konsep dari file JSON ini, jadi hotwords dan checklist (E7)")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()

    overrides = parse_overrides(args.set)
    meta = metrics.load_metadata()
    concepts = {}
    for f in args.files:  # cek semua rekaman dulu, supaya run tidak gagal di tengah
        if not f.is_file():
            raise SystemExit(f"file tidak ada: {f}")
        if f.stem not in meta:
            raise SystemExit(f"{f.stem} belum terdaftar di eval/data/metadata.csv")
        terms = metrics.reference(f.stem, meta[f.stem])[1]
        if args.terms and not terms:
            raise SystemExit(f"daftar istilah kosong: eval/naskah/{meta[f.stem]['topik']}.terms.txt")
        concepts[f.stem] = []
        if args.terms:
            concepts[f.stem] = [{"id": t, "name": t, "aliases": [], "description": ""} for t in terms]
        if args.concepts:
            data = json.loads(args.concepts.read_text(encoding="utf-8"))
            concepts[f.stem] = data["concepts"] if isinstance(data, dict) else data

    run_dir = metrics.RUNS / args.run
    run_dir.mkdir(parents=True, exist_ok=True)
    idle_mb = gpu_memory_used_mb()  # sebelum model dimuat, supaya metrics.py bisa menghitung VRAM model
    server = start_server({"SESSION_SAVE": False} | overrides, args.port)  # rekamannya sudah ada di eval/data
    try:
        for f in args.files:
            print(f"memutar {f.name}", flush=True)
            log = replay(f, args.port, concepts[f.stem]) | {"overrides": overrides, "gpu_mb_idle": idle_mb}
            (run_dir / f"{f.stem}.json").write_text(json.dumps(log, ensure_ascii=False), encoding="utf-8")
    finally:
        server.terminate()
        server.wait()
    metrics.evaluate_run(args.run)


if __name__ == "__main__":
    main()
