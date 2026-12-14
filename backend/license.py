"""Langganan Empur versi exe: kode lisensi pembeli disimpan di laptopnya dan dicek ke Cloudflare Worker (proxy/).

Worker yang menentukan kode aktif atau habis, dengan jam server, jadi mengubah jam laptop tidak berpengaruh. Di dev,
lisensi tidak diwajibkan dan status() mengembalikan None.
"""
import json

import httpx

import config

HEADER = "x-empur-lisensi"
STATUSES = ("aktif", "habis", "tidak-dikenal")
OFFLINE = {"status": "offline", "sampai": None}


def load() -> str | None:
    try:
        return json.loads(config.LICENSE_FILE.read_text(encoding="utf-8"))["kode"]
    except (OSError, ValueError, KeyError, TypeError):
        return None


def save(code: str) -> None:
    config.LICENSE_FILE.parent.mkdir(parents=True, exist_ok=True)
    config.LICENSE_FILE.write_text(json.dumps({"kode": code}), encoding="utf-8")


def check(code: str) -> dict:
    """Status kode menurut Worker. "offline" kalau Worker tidak bisa dihubungi atau jawabannya tidak dikenali."""
    if not config.WORKER_URL:
        return OFFLINE
    try:
        r = httpx.post(f"{config.WORKER_URL.rstrip('/')}/lisensi", headers={HEADER: code},
                       timeout=config.LICENSE_TIMEOUT_S)
        data = r.json()
    except (httpx.HTTPError, ValueError):
        return OFFLINE
    if r.status_code not in (200, 403) or not isinstance(data, dict) or data.get("status") not in STATUSES:
        return OFFLINE
    return {"status": data["status"], "sampai": data.get("sampai")}


def status() -> dict | None:
    if not config.LICENSE_REQUIRED:
        return None
    code = load()
    return check(code) if code else {"status": "belum", "sampai": None}
