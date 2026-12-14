import httpx
import pytest

import config
import license


@pytest.fixture(autouse=True)
def worker(monkeypatch, tmp_path):
    monkeypatch.setattr(config, "WORKER_URL", "https://worker.test/")
    monkeypatch.setattr(config, "LICENSE_FILE", tmp_path / "Empur" / "lisensi.json")


def reply(monkeypatch, status_code=200, body=None, error=None):
    """Worker palsu untuk POST /lisensi."""
    def post(url, headers, timeout):
        assert url == "https://worker.test/lisensi" and headers == {"x-empur-lisensi": "EMPUR-AAAA"}
        if error:
            raise error
        return httpx.Response(status_code, json=body) if body is not None else httpx.Response(status_code, text="<html>")

    monkeypatch.setattr(license.httpx, "post", post)


@pytest.mark.parametrize("code, body", [
    (200, {"status": "aktif", "sampai": "2027-01-05"}),
    (403, {"status": "habis", "sampai": "2026-11-30"}),
    (403, {"status": "tidak-dikenal", "sampai": None}),
])
def test_worker_answers_become_statuses(monkeypatch, code, body):
    reply(monkeypatch, code, body)
    assert license.check("EMPUR-AAAA") == body


@pytest.mark.parametrize("kwargs", [
    {"error": httpx.ConnectError("internet mati")},
    {"status_code": 500, "body": {"error": "x"}},
    {"status_code": 200},  # bukan JSON, misalnya halaman login wifi kampus
])
def test_unreachable_or_odd_worker_means_offline(monkeypatch, kwargs):
    reply(monkeypatch, **kwargs)
    assert license.check("EMPUR-AAAA") == license.OFFLINE


def test_worker_not_deployed_yet_means_offline(monkeypatch):
    monkeypatch.setattr(config, "WORKER_URL", "")
    assert license.check("EMPUR-AAAA") == license.OFFLINE


def test_code_survives_restart_and_broken_file_is_ignored():
    assert license.load() is None
    license.save("EMPUR-AAAA")
    assert license.load() == "EMPUR-AAAA"
    config.LICENSE_FILE.write_text("{rusak", encoding="utf-8")
    assert license.load() is None


def test_status_is_null_in_dev_and_belum_without_code(monkeypatch):
    monkeypatch.setattr(config, "LICENSE_REQUIRED", False)
    assert license.status() is None
    monkeypatch.setattr(config, "LICENSE_REQUIRED", True)
    assert license.status() == {"status": "belum", "sampai": None}
