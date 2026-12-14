"""Entry point Empur.exe (packaging/empur.spec): Whisper dimuat dulu, lalu server lokal di config.APP_PORT, dan browser
terbuka setelah server siap.

Modul app di-import langsung, bukan lewat string "app:app", supaya PyInstaller ikut membundel app.py.
"""
import os
import socket
import subprocess
import sys
import threading
import time
import webbrowser
from pathlib import Path

import uvicorn

import app as app_module
import config
from asr.streaming import load_whisper

URL = f"http://127.0.0.1:{config.APP_PORT}"
CPU_ENV = "EMPUR_CPU"  # diisi saat Empur dijalankan ulang di CPU karena GPU gagal


def use_cpu() -> bool:
    """CPU tanpa mencoba GPU: proses hasil restart, atau laptop tanpa driver NVIDIA (nvcuda.dll).

    Saat GPU disembunyikan (CUDA_VISIBLE_DEVICES=-1), proses yang sudah memanggil CUDA crash sendiri (0xC0000005)
    setelah 20-70 detik, walau sedang diam. Jadi tanpa driver NVIDIA, CUDA tidak disentuh sama sekali, dan kalau GPU
    gagal, CPU dipakai di proses baru.
    """
    driver = Path(os.environ.get("SystemRoot", r"C:\Windows"), "System32", "nvcuda.dll")
    return bool(os.environ.get(CPU_ENV)) or not driver.exists()


def main() -> None:
    with socket.socket() as s:
        if s.connect_ex(("127.0.0.1", config.APP_PORT)) == 0:
            # Port sudah dipakai, jadi Empur dianggap sudah jalan. Cukup buka tab baru ke Empur yang lama.
            webbrowser.open(URL)
            return
    # faster-whisper mematikan progress bar unduhan, jadi lamanya dijelaskan di sini.
    print("Menyiapkan Empur. Pemakaian pertama mengunduh model suara sekitar 1,6 GB, jadi tunggu sebentar.", flush=True)
    if use_cpu():
        config.ASR_DEVICE, config.ASR_COMPUTE_TYPE = "cpu", config.ASR_CPU_COMPUTE_TYPE
    try:
        app_module.PRELOADED = load_whisper()
    except (RuntimeError, ValueError) as e:
        if config.ASR_DEVICE == "cpu":
            raise
        print(f"GPU tidak bisa dipakai, Empur pindah ke CPU: {e}", flush=True)
    if app_module.PRELOADED is None:
        # Proses ini sudah memanggil CUDA dan bisa crash sendiri walau diam, jadi langsung keluar tanpa membereskan
        # modul (os._exit). Proses baru tetap memakai jendela konsol ini.
        cmd = [sys.executable, *sys.argv[1:]] if config.PACKAGED else [sys.executable, *sys.argv]
        subprocess.Popen(cmd, env=os.environ | {CPU_ENV: "1"})
        os._exit(0)

    server = uvicorn.Server(uvicorn.Config(app_module.app, host="127.0.0.1", port=config.APP_PORT, log_level="warning"))

    def open_browser() -> None:
        while not server.started:
            time.sleep(0.2)
        print(f"Empur siap di {URL}. Biarkan jendela ini terbuka selama memakai Empur.", flush=True)
        webbrowser.open(URL)

    threading.Thread(target=open_browser, daemon=True).start()
    server.run()


if __name__ == "__main__":
    main()
