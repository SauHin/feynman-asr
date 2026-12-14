import csv
import json

import pytest

import cek_rekaman
import metrics
from cek_rekaman import checked_ids, chunk_words, first_mention, word_times


def row(set_, speaker, topik, mic, lokasi="lab", sesi=""):
    return {"set": set_, "speaker_id": speaker, "topik": topik, "mic": mic, "lokasi": lokasi, "sesi": sesi}


def test_set_a_checks_one_mic_per_reading_and_set_b_each_recording():
    meta = {
        "A_p01_gan_earphone_lab": row("A", "p01", "gan", "earphone"),
        "A_p01_gan_laptop_lab": row("A", "p01", "gan", "laptop"),
        "A_s01_gan_iphone_kos": row("A", "s01", "gan", "iphone", "kos"),
        "B_p01_lock_laptop_lab_1": row("B", "p01", "lock", "laptop"),
        "T_s01_cnn_laptop_kos": row("T", "s01", "cnn", "laptop", "kos"),
    }
    assert checked_ids(meta) == {
        "A_p01_gan_earphone_lab": ["A_p01_gan_earphone_lab", "A_p01_gan_laptop_lab"],
        "A_s01_gan_iphone_kos": ["A_s01_gan_iphone_kos"],
        "B_p01_lock_laptop_lab_1": ["B_p01_lock_laptop_lab_1"],
    }


def words_every(n, step=1.0, gap_at=None, gap=1.0):
    out, t = [], 0.0
    for i in range(n):
        out.append((f"w{i}", t, t + step * 0.8))
        t += step + (gap if i == gap_at else 0.0)
    return out


def test_chunks_cut_at_a_pause_after_the_target_length():
    spans = chunk_words(words_every(20, gap_at=9), target_s=8.0, max_s=15.0)
    assert len(spans) == 2
    assert spans[0][1] == pytest.approx((9.8 + 11.0) / 2)  # tengah jeda setelah w9
    assert spans[1][0] == spans[0][1]


def test_chunks_never_exceed_the_maximum_without_a_pause():
    words = words_every(40, step=0.5)  # tidak ada jeda >= 0,4 detik
    for s, e in chunk_words(words, target_s=8.0, max_s=15.0):
        assert e - s <= 15.0 + 0.6


def test_words_without_any_gap_still_make_long_chunks():
    words = [(f"w{i}", i * 0.5, (i + 1) * 0.5) for i in range(60)]  # 30 detik, kata menempel
    spans = chunk_words(words, target_s=8.0, max_s=15.0)
    assert len(spans) == 2  # dulu jadi 60 potongan satu kata
    assert all(4.0 <= e - s <= 15.0 + 0.6 for s, e in spans)


def test_corrected_words_keep_draft_times_and_new_words_are_interpolated():
    draft = [("pakai", 0.0, 0.5), ("mutek", 0.6, 1.0), ("supaya", 1.2, 1.6), ("aman", 1.7, 2.0)]
    timed = word_times("pakai mutex lock supaya aman", 0.0, 2.2, draft)
    assert [t for t, _ in timed] == ["pakai", "mutex", "lock", "supaya", "aman"]
    assert timed[0][1] == 0.5 and timed[3][1] == 1.6
    assert 0.5 < timed[1][1] < timed[2][1] < 1.6


def test_first_mention_is_the_earliest_of_name_alias_or_other_phrase():
    timed = [("jadi", 1.0), ("pakai", 2.0), ("kunci", 3.0), ("lalu", 4.0), ("mutex", 5.0), ("lock", 6.0)]
    assert first_mention(timed, ["Mutex lock", "kunci"]) == 3.0
    assert first_mention(timed, ["Mutex lock"]) == 6.0
    assert first_mention(timed, ["semaphore"]) is None


@pytest.fixture
def workspace(tmp_path, monkeypatch):
    data = tmp_path / "data"
    monkeypatch.setattr(metrics, "DATA", data)
    monkeypatch.setattr(cek_rekaman, "CEK", data / "cek")
    return data


def write(path, columns, rows):
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=columns)
        w.writeheader()
        w.writerows(rows)


def test_rakit_waits_for_checked_segments_then_writes_labels(workspace, monkeypatch, capsys):
    fid = "B_p01_lock_laptop_lab_1"
    meta = {fid: row("B", "p01", "lock", "laptop", sesi="x")}
    monkeypatch.setattr(cek_rekaman.config, "SESSION_DIR", workspace / "sesi")
    (workspace / "sesi").mkdir(parents=True)
    (workspace / "sesi" / "x.json").write_text(json.dumps({"concepts": [
        {"id": "lock", "name": "Lock", "aliases": ["mutex lock"]},
        {"id": "semaphore", "name": "Semaphore", "aliases": []}]}), encoding="utf-8")
    out = workspace / "cek" / fid
    segs = [{"file": "001.wav", "status": "ok", "note": "", "text": "kita pakai mutex lock", "start": 0.0, "end": 3.0},
            {"file": "002.wav", "status": "cek", "note": "", "text": "supaya aman", "start": 3.0, "end": 5.0}]
    write(out / "segments.csv", cek_rekaman.COLUMNS_B, segs)
    (out / "terms.txt").write_text("lock\nmutex lock\nsemaphore\n", encoding="utf-8")
    (out / "words.json").write_text(json.dumps(
        [["kita", 0.2, 0.5], ["pakai", 0.6, 1.0], ["mutex", 1.1, 1.5], ["lock", 1.6, 2.0],
         ["supaya", 3.2, 3.8], ["aman", 3.9, 4.5]]), encoding="utf-8")

    assert cek_rekaman.check(meta) == 1
    cek_rekaman.rakit(meta)
    assert not (workspace / f"{fid}.ref.txt").exists()  # potongan 002 belum didengar

    segs[1]["status"] = "ok"
    write(out / "segments.csv", cek_rekaman.COLUMNS_B, segs)
    cek_rekaman.rakit(meta)
    assert (workspace / f"{fid}.ref.txt").read_text(encoding="utf-8") == "kita pakai mutex lock\nsupaya aman\n"
    # "semaphore" tidak pernah diucapkan, jadi tidak ikut ditulis
    assert (workspace / f"{fid}.terms.txt").read_text(encoding="utf-8") == "lock\nmutex lock\n"
    assert cek_rekaman.check(meta) == 0
    with open(workspace / f"{fid}.concepts.csv", encoding="utf-8") as f:
        concepts = list(csv.DictReader(f))
    assert concepts == [{"concept_id": "lock", "name": "Lock", "first_mention_s": "2.00"},
                        {"concept_id": "semaphore", "name": "Semaphore", "first_mention_s": ""}]
    assert "tidak ditemukan: Semaphore" in capsys.readouterr().out

    (out / "sebutan.txt").write_text("semaphore: supaya aman\n", encoding="utf-8")
    cek_rekaman.rakit(meta)
    with open(workspace / f"{fid}.concepts.csv", encoding="utf-8") as f:
        assert list(csv.DictReader(f))[1]["first_mention_s"] == "4.50"
    (out / "sebutan.txt").write_text("semafor: supaya aman\n", encoding="utf-8")
    with pytest.raises(ValueError, match="semafor"):
        cek_rekaman.rakit(meta)


def test_rakit_set_a_writes_the_checked_reference_for_every_mic(workspace):
    meta = {"A_p01_gan_earphone_lab": row("A", "p01", "gan", "earphone"),
            "A_p01_gan_laptop_lab": row("A", "p01", "gan", "laptop")}
    write(workspace / "cek" / "A_p01_gan_earphone_lab" / "segments.csv", cek_rekaman.COLUMNS_A,
          [{"file": "001.wav", "status": "ok", "note": "", "text": "GAN punya generator.", "asr_text": "",
            "start": 0.0, "end": 2.0}])
    cek_rekaman.rakit(meta)
    for mic in ["earphone", "laptop"]:
        assert (workspace / f"A_p01_gan_{mic}_lab.ref.txt").read_text(encoding="utf-8") == "GAN punya generator.\n"
