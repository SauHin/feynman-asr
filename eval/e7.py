"""Validasi fitur E7 (PLAN 8.5): checklist konsep dan jeda panjang di log replay, dibanding anotasi Set B.

- Checklist: konsep dengan first_mention_s di eval/data/<file_id>.concepts.csv dibanding pesan concept di log.
  Detection delay = waktu pesan concept diterima dikurangi first_mention_s. Nilai negatif berarti centang menyala
  sebelum konsep selesai disebut.
- Jeda: label jeda di eval/data/<file_id>.labels.txt yang minimal FLUENCY_PAUSE_S run itu, dibanding long_pause di
  pesan fluency. Dua jeda dianggap sama kalau rentangnya beririsan.

Hasilnya ditulis ke eval/results/e7.csv, satu baris per rekaman. Putar dulu rekaman Set B dengan daftar konsep
sesinya, lalu hitung dari root repo dengan Python dari backend/.venv:
    python eval/replay.py --run e7-final --concepts eval/data/sesi/<id>.json eval/data/B_<file_id>.wav
    python eval/e7.py e7-final
"""
import csv
import json
import sys
from pathlib import Path

import metrics

sys.path.insert(0, str(metrics.EVAL.parent / "backend"))
import config  # noqa: E402

RESULTS = metrics.EVAL / "results" / "e7.csv"
COLUMNS = ["run", "file_id", "concepts_mentioned", "checklist_tp", "checklist_fp", "checklist_fn", "delay_p50",
           "delay_p90", "pause_threshold_s", "pause_tp", "pause_fp", "pause_fn"]


def checklist(rows: list[dict], log: dict) -> tuple[int, int, int, list[float]]:
    """(TP, FP, FN, delay tiap TP). rows = isi .concepts.csv, log = log replay."""
    said = {r["concept_id"]: float(r["first_mention_s"]) for r in rows if r["first_mention_s"].strip()}
    lit = {}
    for t, m in log["messages"]:
        if m.get("type") == "concept":
            lit.setdefault(m["concept_id"], t)
    hits = sorted(said.keys() & lit.keys())
    return len(hits), len(lit.keys() - said.keys()), len(said.keys() - lit.keys()), [lit[c] - said[c] for c in hits]


def pauses(labels: list[tuple[float, float, str]], log: dict, threshold: float) -> tuple[int, int, int]:
    """(TP, FP, FN) jeda panjang. Setiap jeda sistem hanya boleh cocok dengan satu label."""
    ref = [(s, e) for s, e, text in labels if text == "jeda" and e - s >= threshold]
    free = [(p["start"], p["start"] + p["duration"]) for _, m in log["messages"]
            if m.get("type") == "fluency" and (p := m.get("long_pause"))]
    found, tp = len(free), 0
    for s, e in ref:
        match = next((f for f in free if f[0] < e and s < f[1]), None)
        if match:
            free.remove(match)
            tp += 1
    return tp, found - tp, len(ref) - tp


def read_labels(path: Path) -> list[tuple[float, float, str]]:
    # Export Labels Audacity: mulai, akhir, teks, dipisah tab. Baris yang diawali "\" adalah rentang frekuensi.
    out = []
    for line in path.read_text(encoding="utf-8").splitlines():
        parts = line.split("\t")
        if len(parts) >= 3 and not line.startswith("\\"):
            out.append((float(parts[0]), float(parts[1]), parts[2].strip()))
    return out


def share(part: int, whole: int) -> str:
    return f"{part / whole:.1%}" if whole else "-"


def evaluate(run: str) -> None:
    logs = sorted((metrics.RUNS / run).glob("*.json"))
    if not logs:
        raise SystemExit(f"tidak ada log di {metrics.RUNS / run}")
    rows, delays = [], []
    for path in logs:
        concepts, labels = metrics.DATA / f"{path.stem}.concepts.csv", metrics.DATA / f"{path.stem}.labels.txt"
        if not concepts.exists() and not labels.exists():
            print(f"{path.stem}: belum ada anotasi, dilewati")
            continue
        log = json.loads(path.read_text(encoding="utf-8"))
        row = {"run": run, "file_id": path.stem}
        if concepts.exists():
            with open(concepts, encoding="utf-8-sig", newline="") as f:
                tp, fp, fn, d = checklist(list(csv.DictReader(f)), log)
            delays += d
            row |= {"concepts_mentioned": tp + fn, "checklist_tp": tp, "checklist_fp": fp, "checklist_fn": fn,
                    "delay_p50": metrics.pct(d, 50), "delay_p90": metrics.pct(d, 90)}
        if labels.exists():
            threshold = log["overrides"].get("FLUENCY_PAUSE_S", config.FLUENCY_PAUSE_S)
            tp, fp, fn = pauses(read_labels(labels), log, threshold)
            row |= {"pause_threshold_s": threshold, "pause_tp": tp, "pause_fp": fp, "pause_fn": fn}
        rows.append(row)
    if not rows:
        raise SystemExit(f"tidak ada rekaman beranotasi di run {run}")
    metrics.write_rows(run, rows, RESULTS, COLUMNS)

    counts = ["checklist_tp", "checklist_fp", "checklist_fn", "pause_tp", "pause_fp", "pause_fn"]
    s = {k: sum(r.get(k) or 0 for r in rows) for k in counts}
    print(f"\nrun {run}: {len(rows)} rekaman beranotasi")
    print(f"  checklist precision {share(s['checklist_tp'], s['checklist_tp'] + s['checklist_fp'])}"
          f"   recall {share(s['checklist_tp'], s['checklist_tp'] + s['checklist_fn'])}"
          f"   detection delay p50 {metrics.pct(delays, 50)} s, p90 {metrics.pct(delays, 90)} s")
    print(f"  jeda precision {share(s['pause_tp'], s['pause_tp'] + s['pause_fp'])}"
          f"   recall {share(s['pause_tp'], s['pause_tp'] + s['pause_fn'])}")


if __name__ == "__main__":
    evaluate(sys.argv[1])
