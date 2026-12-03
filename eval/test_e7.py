import csv
import json

import pytest

import e7
import metrics
from e7 import checklist

LOG = {"overrides": {}, "messages": [
    [12.4, {"type": "concept", "concept_id": "viterbi", "status": "mentioned", "t": 11.9}],
    [30.0, {"type": "concept", "concept_id": "trellis", "status": "mentioned", "t": 29.5}],
]}
CONCEPTS = [{"concept_id": "viterbi", "first_mention_s": "11.5"},  # disebut dan menyala 0,9 detik kemudian
            {"concept_id": "trellis", "first_mention_s": ""},      # tidak disebut, tetapi menyala
            {"concept_id": "hmm", "first_mention_s": "5.0"}]       # disebut, tetapi tidak menyala


def test_checklist_counts_hits_false_alarms_and_misses():
    tp, fp, fn, delays = checklist(CONCEPTS, LOG)
    assert (tp, fp, fn) == (1, 1, 1)
    assert delays == pytest.approx([0.9])


def test_evaluate_writes_one_row_per_annotated_recording(tmp_path, monkeypatch):
    runs, data = tmp_path / "runs", tmp_path / "data"
    (runs / "e7-final").mkdir(parents=True)
    data.mkdir()
    for file_id in ["B_p01_hmm_laptop_lab_1", "B_p02_gan_laptop_lab_1"]:  # p02 belum dianotasi
        (runs / "e7-final" / f"{file_id}.json").write_text(json.dumps(LOG), encoding="utf-8")
    with open(data / "B_p01_hmm_laptop_lab_1.concepts.csv", "w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=["concept_id", "first_mention_s"])
        writer.writeheader()
        writer.writerows(CONCEPTS)
    monkeypatch.setattr(metrics, "RUNS", runs)
    monkeypatch.setattr(metrics, "DATA", data)
    monkeypatch.setattr(e7, "RESULTS", tmp_path / "e7.csv")

    e7.evaluate("e7-final")
    rows = list(csv.DictReader((tmp_path / "e7.csv").read_text(encoding="utf-8").splitlines()))
    assert [r["file_id"] for r in rows] == ["B_p01_hmm_laptop_lab_1"]
    assert {k: rows[0][k] for k in ["checklist_tp", "checklist_fp", "checklist_fn"]} == \
        {"checklist_tp": "1", "checklist_fp": "1", "checklist_fn": "1"}
