"""Entry point Empur.exe (packaging/empur.spec): server lokal di config.APP_PORT, lalu browser terbuka setelah model siap.

Objek app di-import langsung, bukan lewat string "app:app", supaya PyInstaller ikut membundel app.py.
"""
import socket
import threading
import time
import webbrowser

import uvicorn

import config
from app import app

URL = f"http://127.0.0.1:{config.APP_PORT}"


def main() -> None:
    with socket.socket() as s:
        if s.connect_ex(("127.0.0.1", config.APP_PORT)) == 0:
            # Port sudah dipakai, jadi Empur dianggap sudah jalan. Cukup buka tab baru ke Empur yang lama.
            webbrowser.open(URL)
            return
    # faster-whisper mematikan progress bar unduhan, jadi lamanya dijelaskan di sini.
    print("Menyiapkan Empur. Pemakaian pertama mengunduh model suara sekitar 1,6 GB, jadi tunggu sebentar.", flush=True)
    server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=config.APP_PORT, log_level="warning"))

    def open_browser() -> None:
        while not server.started:  # uvicorn baru membuka port setelah model selesai dimuat
            time.sleep(0.2)
        print(f"Empur siap di {URL}. Biarkan jendela ini terbuka selama memakai Empur.", flush=True)
        webbrowser.open(URL)

    threading.Thread(target=open_browser, daemon=True).start()
    server.run()


if __name__ == "__main__":
    main()
