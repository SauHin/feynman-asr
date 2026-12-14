# PyInstaller spec untuk Empur.exe (onedir, dengan jendela konsol). Jalankan dari root repo setelah build frontend:
#   npm --prefix frontend run build
#   backend/.venv/Scripts/pyinstaller packaging/empur.spec --noconfirm --distpath packaging/dist --workpath packaging/build
import sysconfig
from pathlib import Path

from PyInstaller.utils.hooks import collect_data_files, collect_dynamic_libs, copy_metadata

ROOT = Path(SPECPATH).parent
SITE = Path(sysconfig.get_paths()["purelib"])
# CTranslate2 memuat cuBLAS berdasarkan nama saat inference pertama, jadi PyInstaller tidak menemukannya sendiri.
# DLL ditaruh di folder aslinya, supaya loop PATH di backend/asr/__init__.py tetap menemukannya.
CUDA = [(str(dll), dll.parent.relative_to(SITE).as_posix()) for dll in SITE.glob("nvidia/*/bin/*.dll")]

a = Analysis(
    [str(ROOT / "backend" / "empur.py")],
    pathex=[str(ROOT / "backend")],
    binaries=collect_dynamic_libs("ctranslate2"),
    datas=[
        (str(ROOT / "frontend" / "dist"), "frontend/dist"),
        *CUDA,
        *collect_data_files("faster_whisper"),  # model Silero VAD
        *copy_metadata("hf_xet"),  # tanpa metadata ini, huggingface_hub mengunduh model lewat HTTP biasa
    ],
)
pyz = PYZ(a.pure)
exe = EXE(pyz, a.scripts, [], exclude_binaries=True, name="Empur", console=True, upx=False)
coll = COLLECT(exe, a.binaries, a.datas, name="Empur", upx=False)
