from types import SimpleNamespace

import numpy as np
import pytest

import config
from asr import streaming
from asr.streaming import StreamingTranscriber, Word, hotwords, to_words

SECOND = np.zeros(config.SAMPLE_RATE, dtype=np.float32)


def scripted(*hyps):
    """Transcribe palsu: tiap panggilan mengembalikan hipotesis berikutnya, timestamp relatif terhadap buffer."""
    calls = iter(hyps)
    prompts = []

    def transcribe(audio, prompt, hotwords):
        prompts.append(prompt)
        return [Word(s, e, t) for s, e, t in next(calls)]

    return transcribe, prompts


def texts(words):
    return [w.text for w in words]


def test_words_confirm_when_two_hypotheses_agree():
    st = StreamingTranscriber(
        scripted(
            [(0.0, 0.4, "Halo"), (0.5, 0.9, "dunia")],
            [(0.0, 0.4, "halo,"), (0.5, 0.9, "dunia"), (1.0, 1.4, "ini")],
            [(0.0, 0.4, "halo"), (0.5, 0.9, "dunia"), (1.0, 1.4, "ini"), (1.5, 1.9, "tes")],
            [(0.0, 0.4, "halo"), (0.5, 0.9, "dunia"), (1.0, 1.4, "ini"), (1.5, 1.9, "tes"), (2.0, 2.4, "lagi")],
        )[0]
    )
    st.insert(SECOND)
    assert st.process() == [] and texts(st.partial) == ["Halo", "dunia"]
    st.insert(SECOND)
    assert texts(st.process()) == ["halo,", "dunia"]  # beda tanda baca dan huruf besar tetap sepakat
    assert texts(st.partial) == ["ini"]
    st.insert(SECOND)
    assert texts(st.process()) == ["ini"]  # kata yang sudah confirmed tidak dihitung dua kali
    assert texts(st.finish()) == ["tes", "lagi"]
    assert texts(st.confirmed) == ["halo,", "dunia", "ini", "tes", "lagi"]


def test_hyphen_suffix_joins_previous_word():
    raw = [SimpleNamespace(start=s, end=e, word=t) for s, e, t in
           [(0.0, 0.4, " learning"), (0.5, 0.8, " rate"), (0.8, 1.0, "-nya"), (1.1, 1.5, " itu"),
            (1.6, 1.9, " loss"), (1.9, 2.1, " nya")]]
    words = to_words(raw)
    assert texts(words) == ["learning", "rate-nya", "itu", "lossnya"]
    assert (words[1].start, words[1].end) == (0.5, 1.0)


def test_buffer_trims_at_last_confirmed_word(monkeypatch):
    monkeypatch.setattr(config, "STREAM_TRIM_S", 1.5)
    transcribe, prompts = scripted(
        [(0.2, 0.6, "satu"), (1.0, 1.4, "dua")],
        [(0.2, 0.6, "satu"), (1.0, 1.4, "dua"), (1.6, 1.8, "tiga")],
        [(0.2, 0.4, "tiga")],  # relatif terhadap buffer baru yang mulai di 1,4 detik
    )
    st = StreamingTranscriber(transcribe)
    st.insert(np.concatenate([SECOND, SECOND]))
    st.process()
    st.process()
    assert st.offset == pytest.approx(1.4)
    assert st.audio_end == pytest.approx(2.0)
    assert texts(st.process()) == ["tiga"]
    assert prompts[-1] == "satu dua"  # teks yang sudah keluar dari buffer menjadi konteks


def test_hotwords_are_unique_and_reach_every_inference():
    assert hotwords(["Chain rule", " chain RULE ", "", "aturan rantai"]) == "Chain rule, aturan rantai"
    seen = []
    st = StreamingTranscriber(lambda audio, prompt, hw: seen.append(hw) or [])
    st.hotwords = "Chain rule"
    st.insert(SECOND)
    st.process()
    st.finish()
    assert seen == ["Chain rule", "Chain rule"]


class FakeModel:
    """WhisperModel palsu: GPU yang gagal saat inference pertama, seperti cuBLAS yang hilang."""

    def __init__(self, name, device, compute_type):
        self.model = SimpleNamespace(device=device)

    def transcribe(self, audio, **kwargs):
        if self.model.device == "cuda":
            raise RuntimeError("Library cublas64_12.dll is not found or cannot be loaded")
        return iter([]), None


def test_packaged_gpu_errors_show_up_while_loading(monkeypatch):
    # empur.py hanya bisa pindah ke CPU kalau error GPU muncul sebelum server jalan.
    monkeypatch.setattr(streaming, "WhisperModel", FakeModel)
    monkeypatch.setattr(config, "PACKAGED", True)
    monkeypatch.setattr(config, "ASR_DEVICE", "cuda")
    with pytest.raises(RuntimeError):
        streaming.load_whisper()
    monkeypatch.setattr(config, "ASR_DEVICE", "cpu")
    assert streaming.load_whisper().device == "cpu"


def test_fixed_device_keeps_gpu_errors_visible(monkeypatch):
    # Run eksperimen memakai device tetap, jadi error GPU tidak boleh diam-diam diganti CPU.
    def broken(name, device, compute_type):
        raise RuntimeError("CUDA failed with error out of memory")

    monkeypatch.setattr(streaming, "WhisperModel", broken)
    monkeypatch.setattr(config, "ASR_DEVICE", "cuda")
    with pytest.raises(RuntimeError):
        streaming.load_whisper()
