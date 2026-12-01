"""Validasi fitur E7 (PLAN 8.5): checklist konsep di log replay, dibanding anotasi Set B.

Konsep dengan first_mention_s di eval/data/<file_id>.concepts.csv dibanding pesan concept di log. Detection delay =
waktu pesan concept diterima dikurangi first_mention_s. Nilai negatif berarti centang menyala sebelum konsep selesai
disebut. Anotasi dibuat lewat eval/cek_rekaman.py.

Hasilnya ditulis ke eval/results/e7.csv, satu baris per rekaman. Putar dulu rekaman Set B dengan daftar konsep
sesinya, lalu hitung dari root repo dengan Python dari backend/.venv:
    python eval/replay.py --run e7-final --concepts eval/data/sesi/<id>.json eval/data/B_<file_id>.wav
    python eval/e7.py e7-final
"""
import csv
import json
import sys

import metrics

RESULTS = metrics.EVAL / "results" / "e7.csv"
COLUMNS = ["run", "file_id", "concepts_mentioned", "checklist_tp", "checklist_fp", "checklist_fn", "delay_p50",
           "delay_p90"]


def checklist(rows: list[dict], log: dict) -> tuple[int, int, int, list[float]]:
    """(TP, FP, FN, delay tiap TP). rows = isi .concepts.csv, log = log replay."""
    said = {r["concept_id"]: float(r["first_mention_s"]) for r in rows if r["first_mention_s"].strip()}
    lit = {}
    for t, m in log["messages"]:
        if m.get("type") == "concept":
            lit.setdefault(m["concept_id"], t)
    hits = sorted(said.keys() & lit.keys())
    return len(hits), len(lit.keys() - said.keys()), len(said.keys() - lit.keys()), [lit[c] - said[c] for c in hits]


def share(part: int, whole: int) -> str:
    return f"{part / whole:.1%}" if whole else "-"


def evaluate(run: str) -> None:
    logs = sorted((metrics.RUNS / run).glob("*.json"))
    if not logs:
        raise SystemExit(f"tidak ada log di {metrics.RUNS / run}")
    rows, delays = [], []
    for path in logs:
        concepts = metrics.DATA / f"{path.stem}.concepts.csv"
        if not concepts.exists():
            print(f"{path.stem}: belum ada anotasi konsep, dilewati")
            continue
        log = json.loads(path.read_text(encoding="utf-8"))
        with open(concepts, encoding="utf-8-sig", newline="") as f:
            tp, fp, fn, d = checklist(list(csv.DictReader(f)), log)
        delays += d
        rows.append({"run": run, "file_id": path.stem, "concepts_mentioned": tp + fn, "checklist_tp": tp,
                     "checklist_fp": fp, "checklist_fn": fn, "delay_p50": metrics.pct(d, 50),
                     "delay_p90": metrics.pct(d, 90)})
    if not rows:
        raise SystemExit(f"tidak ada rekaman beranotasi di run {run}")
    metrics.write_rows(run, rows, RESULTS, COLUMNS)

    s = {k: sum(r[k] for r in rows) for k in ["checklist_tp", "checklist_fp", "checklist_fn"]}
    print(f"\nrun {run}: {len(rows)} rekaman beranotasi")
    print(f"  checklist precision {share(s['checklist_tp'], s['checklist_tp'] + s['checklist_fp'])}"
          f"   recall {share(s['checklist_tp'], s['checklist_tp'] + s['checklist_fn'])}"
          f"   detection delay p50 {metrics.pct(delays, 50)} s, p90 {metrics.pct(delays, 90)} s")


if __name__ == "__main__":
    evaluate(sys.argv[1])
