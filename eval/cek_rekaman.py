"""Cek label rekaman Set A dan Set B per potongan, dengan cara yang sama seperti cek data fine-tune.

Hasil kerja ada di eval/data/cek/<file_id>/ (tidak di-commit):
    001.wav, 002.wav, ...   potongan audio
    segments.csv            satu baris per potongan: file, status, note, text, start, end (+ asr_text untuk Set A)
    terms.txt              Set B saja: istilah teknis yang diucapkan
    words.json              Set B saja: waktu kata dari draf, untuk menghitung waktu sebutan konsep
    sebutan.txt             Set B, opsional: "concept_id: sebutan" kalau konsep diucapkan beda dari nama/alias

Set A: text berisi kalimat naskah, status "cek" kalau ASR jauh berbeda dari naskah. Hanya satu mic per bacaan
yang dicek (earphone kalau ada), karena semua mic merekam bacaan yang sama.
Set B: text berisi transkrip draf, dan semua potongan berstatus "cek" karena tidak ada naskah pembanding.

Draf memakai config.ANNOT_DRAFT_MODEL tanpa hotwords, bukan model aplikasi, supaya kesalahan sistem yang
dievaluasi tidak ikut masuk ke kunci jawaban. Panduan pengecek: docs/user-testing/cek-rekaman.md.

Pakai dari root repo dengan Python dari backend/.venv:
    python eval/cek_rekaman.py buat            # buat draf untuk semua rekaman A dan B yang belum dibuat
    python eval/cek_rekaman.py buat B_p03_race-condition_laptop_discussion-room_1
    python eval/cek_rekaman.py check           # periksa semua hasil cek
    python eval/cek_rekaman.py rakit           # tulis .ref.txt, .concepts.csv, .terms.txt ke eval/data/
"""
import argparse
import csv
import json
import sys
from difflib import SequenceMatcher
from pathlib import Path

import numpy as np

import metrics
from normalize import normalize

sys.path.insert(0, str(metrics.EVAL.parent / "backend"))
sys.path.insert(0, str(metrics.EVAL.parent / "finetune"))
import config  # noqa: E402
from segment import plan_segments, split_sentences, write_segments  # noqa: E402

CEK = metrics.DATA / "cek"
NASKAH = metrics.EVAL / "naskah"
COLUMNS_A = ["file", "status", "note", "text", "asr_text", "start", "end"]
COLUMNS_B = ["file", "status", "note", "text", "start", "end"]
B_TARGET_S, B_MAX_S, B_MIN_GAP_S = 8.0, 15.0, 0.4


def checked_ids(meta: dict) -> dict[str, list[str]]:
    """file_id yang dicek -> semua file_id yang memakai hasil ceknya. Set A: satu mic per bacaan."""
    out, groups = {}, {}
    for fid, r in meta.items():
        if r["set"] == "B":
            out[fid] = [fid]
        elif r["set"] == "A":
            groups.setdefault((r["speaker_id"], r["topik"], r["lokasi"]), []).append(fid)
    for fids in groups.values():
        main = next((f for f in fids if meta[f]["mic"] == "earphone"), sorted(fids)[0])
        out[main] = sorted(fids)
    return out


def chunk_words(words: list[tuple[str, float, float]], target_s=B_TARGET_S, max_s=B_MAX_S,
                min_gap_s=B_MIN_GAP_S) -> list[tuple[float, float]]:
    """Potong bicara spontan di jeda alami: setelah target_s, potong di jeda >= min_gap_s atau akhir kalimat.
    Kalau sampai max_s belum ada, potong di jeda terlebar di dalam potongan itu."""
    spans, first = [], 0
    while first < len(words):
        last = first
        while last + 1 < len(words):
            dur = words[last][2] - words[first][1]
            gap = words[last + 1][1] - words[last][2]
            if dur >= target_s and (gap >= min_gap_s or words[last][0].endswith((".", "?", "!"))):
                break
            if words[last + 1][2] - words[first][1] > max_s:
                # Kata yang menempel tanpa celah membuat semua jeda 0. Jangan potong sebelum setengah target,
                # dan kalau jedanya sama, ambil yang paling akhir supaya potongan tidak tinggal satu kata.
                inside = [i for i in range(first, last + 1) if words[i][2] - words[first][1] >= target_s / 2]
                last = max(inside or [last], key=lambda i: (words[i + 1][1] - words[i][2], i))
                break
            last += 1
        spans.append((words[first][1], words[last][2]))
        first = last + 1
    # Batas potong di tengah jeda, supaya tidak ada suara yang terpotong.
    out = []
    for k, (s, e) in enumerate(spans):
        start = (spans[k - 1][1] + s) / 2 if k else max(0.0, s - 0.3)
        end = (e + spans[k + 1][0]) / 2 if k + 1 < len(spans) else e + 0.3
        out.append((round(start, 2), round(end, 2)))
    return out


def word_times(text: str, start: float, end: float, words: list[tuple[str, float, float]]) -> list[tuple[str, float]]:
    """Token teks hasil koreksi beserta waktu akhirnya. Token yang cocok dengan kata draf memakai waktu kata itu,
    sisanya diisi rata di antara tetangganya yang sudah punya waktu."""
    toks = normalize(text)
    draft, draft_end = [], []
    for w, s, e in words:
        if start <= (s + e) / 2 < end:
            for t in normalize(w):
                draft.append(t)
                draft_end.append(e)
    times = [None] * len(toks)
    for a, b, n in SequenceMatcher(None, toks, draft, autojunk=False).get_matching_blocks():
        for k in range(n):
            times[a + k] = draft_end[b + k]
    known = [(-1, start)] + [(i, t) for i, t in enumerate(times) if t is not None] + [(len(toks), end)]
    for (i0, t0), (i1, t1) in zip(known, known[1:]):
        for i in range(i0 + 1, i1):
            times[i] = t0 + (t1 - t0) * (i - i0) / (i1 - i0)
    return list(zip(toks, times))


def first_mention(timed: list[tuple[str, float]], phrases: list[str]) -> float | None:
    toks = [t for t, _ in timed]
    found = []
    for p in phrases:
        term = normalize(p)
        for i in range(len(toks) - len(term) + 1) if term else []:
            if toks[i:i + len(term)] == term:
                found.append(timed[i + len(term) - 1][1])
                break
    return min(found, default=None)


def read_csv(path: Path) -> list[dict]:
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def write_csv(path: Path, columns: list[str], rows: list[dict]) -> None:
    with open(path, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=columns, extrasaction="ignore")
        w.writeheader()
        w.writerows(rows)


def audio_path(fid: str) -> Path:
    found = sorted(p for p in metrics.DATA.glob(f"{fid}.*") if p.suffix in (".wav", ".m4a", ".mp3", ".flac"))
    if not found:
        raise ValueError(f"file audio {fid} tidak ada di eval/data/")
    return found[0]


def buat(fid: str, row: dict, model) -> str:
    from faster_whisper import decode_audio
    out = CEK / fid
    if out.exists():
        return f"lewati {fid}: sudah dibuat (hapus foldernya dulu untuk membuat ulang; hasil cek ikut hilang)"
    path = audio_path(fid)
    audio = decode_audio(str(path), sampling_rate=config.SAMPLE_RATE)
    # VAD dan tanpa konteks teks sebelumnya, sama dengan aplikasi, supaya draf tidak berisi halusinasi saat hening.
    segments, _ = model.transcribe(audio, language=config.ASR_LANGUAGE, beam_size=config.ASR_BEAM_SIZE,
                                   word_timestamps=True, vad_filter=config.ASR_VAD_FILTER,
                                   condition_on_previous_text=False)
    words = [(w.word.strip(), w.start, w.end) for s in segments for w in s.words]
    if not words:
        raise ValueError("draf kosong, rekamannya hening?")

    if row["set"] == "A":
        naskah = NASKAH / f"{row['topik']}.txt"
        segs = plan_segments(split_sentences(naskah.read_text(encoding="utf-8")), words, len(audio) / config.SAMPLE_RATE)
        if not segs:
            raise ValueError(f"tidak ada kata yang cocok dengan {naskah.name}")
        for s in segs:  # rekaman evaluasi dipakai utuh, jadi tidak ada potongan yang dibuang
            if s["status"] == "buang":
                s["status"], s["note"] = "cek", "potongan panjang, dengarkan sampai habis"
        write_segments(out, audio, segs)
        write_csv(out / "segments.csv", COLUMNS_A, segs)
        return f"{fid}: {len(segs)} potongan, {sum(s['status'] == 'cek' for s in segs)} ditandai cek"

    segs = [{"file": "", "status": "cek", "note": "", "start": s, "end": e,
             "text": " ".join(w for w, ws, we in words if s <= (ws + we) / 2 < e)} for s, e in chunk_words(words)]
    write_segments(out, audio, segs)
    write_csv(out / "segments.csv", COLUMNS_B, segs)
    (out / "words.json").write_text(json.dumps(words), encoding="utf-8")
    terms = dict.fromkeys(t.strip().lower() for c in session_concepts(row) for t in phrases(c))
    (out / "terms.txt").write_text("".join(f"{t}\n" for t in terms if t), encoding="utf-8")
    return f"{fid}: {len(segs)} potongan, semua perlu dicek"


def session_concepts(row: dict) -> list[dict]:
    sid = (row.get("sesi") or "").strip()
    if not sid:
        raise ValueError("kolom sesi kosong di metadata.csv")
    log = config.SESSION_DIR / f"{sid}.json"
    if not log.is_file():
        raise ValueError(f"log sesi tidak ada: {log}")
    return json.loads(log.read_text(encoding="utf-8"))["concepts"]


def phrases(concept: dict) -> list[str]:
    return [concept["name"], *concept.get("aliases", [])]


def other_mentions(path: Path, ids: set[str]) -> dict[str, list[str]]:
    """sebutan.txt (opsional): baris "concept_id: sebutan" untuk konsep yang diucapkan dengan bentuk lain."""
    extra = {}
    if path.exists():
        for line in filter(str.strip, path.read_text(encoding="utf-8").splitlines()):
            cid, _, phrase = (x.strip() for x in line.partition(":"))
            if cid not in ids or not phrase:
                raise ValueError(f"{path}: baris {line!r} tidak dikenali. Konsep yang ada: {', '.join(sorted(ids))}")
            extra.setdefault(cid, []).append(phrase)
    return extra


def problems(fid: str) -> list[str]:
    """Potongan yang belum selesai dicek."""
    out = CEK / fid
    rows = read_csv(out / "segments.csv")
    bad = []
    for r in rows:
        if r["status"] != "ok":
            bad.append(f"{r['file']}: status {r['status']!r}, harus ok")
        elif not r["text"].strip():
            bad.append(f"{r['file']}: text kosong")
    return bad


def check(meta: dict) -> int:
    ids = [f for f in checked_ids(meta) if (CEK / f / "segments.csv").exists()]
    if not ids:
        print("belum ada hasil di eval/data/cek/")
        return 1
    n_bad = 0
    for fid in sorted(ids):
        bad = problems(fid)
        print(f"{'belum' if bad else 'siap '}  {fid}")
        for b in bad[:5] + (["..."] if len(bad) > 5 else []):
            print(f"       {b}")
        n_bad += len(bad)
    return 1 if n_bad else 0


def rakit(meta: dict) -> int:
    done = 0
    for fid, targets in sorted(checked_ids(meta).items()):
        out = CEK / fid
        if not (out / "segments.csv").exists():
            continue
        if problems(fid):
            print(f"lewati {fid}: transkrip belum selesai dicek")
            continue
        segs = read_csv(out / "segments.csv")
        ref = "\n".join(r["text"].strip() for r in segs) + "\n"
        for t in targets:
            (metrics.DATA / f"{t}.ref.txt").write_text(ref, encoding="utf-8")
        msg = f"{fid}: .ref.txt untuk {len(targets)} rekaman"
        if meta[fid]["set"] == "B":
            # Hanya istilah yang benar-benar diucapkan. Alias Gemini yang tidak pernah diucapkan dibuang.
            said = normalize(ref)
            terms = (out / "terms.txt").read_text(encoding="utf-8").splitlines()
            kept = [t for t in terms if t.strip() and metrics.count(normalize(t), said)]
            (metrics.DATA / f"{fid}.terms.txt").write_text("".join(f"{t}\n" for t in kept), encoding="utf-8")
            words = [tuple(w) for w in json.loads((out / "words.json").read_text(encoding="utf-8"))]
            timed = [x for r in segs for x in word_times(r["text"], float(r["start"]), float(r["end"]), words)]
            concepts = session_concepts(meta[fid])
            extra = other_mentions(out / "sebutan.txt", {c["id"] for c in concepts})
            rows, unsaid = [], []
            for c in concepts:
                t = first_mention(timed, phrases(c) + extra.get(c["id"], []))
                rows.append({"concept_id": c["id"], "name": c["name"],
                             "first_mention_s": "" if t is None else f"{t:.2f}"})
                if t is None:
                    unsaid.append(c["name"])
            write_csv(metrics.DATA / f"{fid}.concepts.csv", ["concept_id", "name", "first_mention_s"], rows)
            msg += f", .terms.txt ({len(kept)} dari {sum(1 for t in terms if t.strip())} istilah diucapkan), .concepts.csv"
            if unsaid:  # dihitung tidak disebut; centang aplikasi untuk konsep ini jadi FP di E7
                msg += f" (nama/alias tidak ditemukan: {', '.join(unsaid)})"
        print(msg)
        done += 1
    print(f"{done} rekaman dirakit")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("perintah", choices=["buat", "check", "rakit"])
    parser.add_argument("file_ids", nargs="*", help="khusus buat: file_id tertentu (default: semua yang belum)")
    args = parser.parse_args()
    meta = metrics.load_metadata()
    if args.perintah == "check":
        return check(meta)
    if args.perintah == "rakit":
        return rakit(meta)

    ids = checked_ids(meta)
    todo = args.file_ids or [f for f in ids if not (CEK / f).exists()]
    unknown = [f for f in todo if f not in ids]
    if unknown:
        raise SystemExit(f"bukan rekaman yang dicek (lihat metadata.csv, Set A cukup satu mic): {', '.join(unknown)}")
    if not todo:
        print("semua rekaman A dan B sudah punya draf")
        return 0
    from faster_whisper import WhisperModel
    model = WhisperModel(config.ANNOT_DRAFT_MODEL, device=config.ASR_DEVICE, compute_type=config.ASR_COMPUTE_TYPE)
    failed = 0
    for fid in todo:
        try:
            print(buat(fid, meta[fid], model))
        except ValueError as e:
            print(f"gagal {fid}: {e}")
            failed += 1
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
