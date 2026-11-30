import csv
import json

import pytest

import e7
import metrics
from e7 import checklist, pauses, read_labels

LOG = {"overrides": {}, "messages": [
    [12.4, {"type": "concept", "concept_id": "viterbi", "status": "mentioned", "t": 11.9}],
    [30.0, {"type": "concept", "concept_id": "trellis", "status": "mentioned", "t": 29.5}],
    [40.0, {"type": "fluency", "wpm": 120, "filler_count": 0, "t": 40.0, "long_pause": {"start": 35.0, "duration": 2.4}}],
    [60.0, {"type": "fluency", "wpm": 118, "filler_count": 1, "t": 60.0, "long_pause": {"start": 55.0, "duration": 3.0}}],
]}
CONCEPTS = [{"concept_id": "viterbi", "first_mention_s": "11.5"},  # disebut dan menyala 0,9 detik kemudian
            {"concept_id": "trellis", "first_mention_s": ""},      # tidak disebut, tetapi menyala
            {"concept_id": "hmm", "first_mention_s": "5.0"}]       # disebut, tetapi tidak menyala
LABELS = [(35.2, 37.3, "jeda"), (45.0, 46.6, "jeda"), (55.1, 58.0, "jeda"), (50.0, 50.4, "eee")]


def test_checklist_counts_hits_false_alarms_and_misses():
    tp, fp, fn, delays = checklist(CONCEPTS, LOG)
    assert (tp, fp, fn) == (1, 1, 1)
    assert delays == pytest.approx([0.9])


def test_pauses_match_by_overlap_and_follow_the_threshold():
    assert pauses(LABELS, LOG, 2.0) == (2, 0, 0)  # jeda 1,6 detik di 45,0 di bawah ambang aplikasi
    assert pauses(LABELS, LOG, 1.5) == (2, 0, 1)


def test_audacity_labels_skip_frequency_lines(tmp_path):
    path = tmp_path / "x.labels.txt"
    path.write_text("1.000000\t2.500000\tjeda\n\\\t100.0\t2000.0\n3.0\t3.4\teee\n", encoding="utf-8")
    assert read_labels(path) == [(1.0, 2.5, "jeda"), (3.0, 3.4, "eee")]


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
    (data / "B_p01_hmm_laptop_lab_1.labels.txt").write_text(
        "".join(f"{s}\t{e}\t{t}\n" for s, e, t in LABELS), encoding="utf-8")
    monkeypatch.setattr(metrics, "RUNS", runs)
    monkeypatch.setattr(metrics, "DATA", data)
    monkeypatch.setattr(e7, "RESULTS", tmp_path / "e7.csv")

    e7.evaluate("e7-final")
    rows = list(csv.DictReader((tmp_path / "e7.csv").read_text(encoding="utf-8").splitlines()))
    assert [r["file_id"] for r in rows] == ["B_p01_hmm_laptop_lab_1"]
    assert {k: rows[0][k] for k in ["checklist_tp", "checklist_fp", "checklist_fn", "pause_tp", "pause_fn"]} == \
        {"checklist_tp": "1", "checklist_fp": "1", "checklist_fn": "1", "pause_tp": "2", "pause_fn": "0"}
