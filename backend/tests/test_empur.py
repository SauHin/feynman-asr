import socket

import pytest

import app as app_module
import config
import empur


def test_cpu_without_nvidia_driver_or_after_restart(monkeypatch, tmp_path):
    monkeypatch.setenv("SystemRoot", str(tmp_path))
    monkeypatch.delenv(empur.CPU_ENV, raising=False)
    assert empur.use_cpu()
    (tmp_path / "System32").mkdir()
    (tmp_path / "System32" / "nvcuda.dll").touch()
    assert not empur.use_cpu()
    monkeypatch.setenv(empur.CPU_ENV, "1")
    assert empur.use_cpu()


def test_gpu_failure_restarts_empur_on_cpu(monkeypatch):
    def broken():
        raise RuntimeError("CUDA failed with error no CUDA-capable device is detected")

    def exit_now(code):
        raise SystemExit(code)

    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        free_port = s.getsockname()[1]
    restarts = []
    monkeypatch.setattr(config, "APP_PORT", free_port)
    monkeypatch.setattr(config, "ASR_DEVICE", "cuda")
    monkeypatch.setattr(app_module, "PRELOADED", None)
    monkeypatch.setattr(empur, "use_cpu", lambda: False)
    monkeypatch.setattr(empur, "load_whisper", broken)
    monkeypatch.setattr(empur.subprocess, "Popen", lambda cmd, env: restarts.append(env[empur.CPU_ENV]))
    monkeypatch.setattr(empur.os, "_exit", exit_now)
    with pytest.raises(SystemExit):
        empur.main()
    assert restarts == ["1"]
