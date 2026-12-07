"""Bangun docs/diagram/whisper-lora.svg: arsitektur Whisper large-v3-turbo dan posisi adapter LoRA di turbo-ft.
Defs (font, gradien, marker, ikon) diambil dari arsitektur.svg supaya gayanya sama. Teksnya lebih besar dari
diagram lain, karena gambar ini dipakai selebar halaman laporan.

Jalankan dari root repo: backend/.venv/Scripts/python.exe docs/diagram/whisper_lora.py
"""
import math
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
src = (ROOT / "docs/diagram/arsitektur.svg").read_text(encoding="utf-8")
end = '<rect width="1600" height="900" fill="#fff"/>'
head = src[: src.index(end) + len(end)] + "\n\n"
head = re.sub(r"<!-- Gambar arsitektur.*?-->", "<!-- Arsitektur Whisper large-v3-turbo dan LoRA (laporan bab 2 dan 4). Dibuat oleh whisper_lora.py. -->", head, count=1, flags=re.S)
head = head.replace("</style>", (
    ".t1{font-size:30px;font-weight:600;fill:#16161d}\n"
    ".t2{font-size:23px;fill:#5c5c6e}\n"
    ".t3{font-size:21px;fill:#8c8c9c}\n"
    ".pill{font-size:21px;fill:#22775b;font-weight:500}\n"
    ".tg{font-size:19px;font-weight:600;fill:#22775b}\n"
    "</style>"))

out = []
w = out.append
f = lambda v: f"{v:.1f}".rstrip("0").rstrip(".")


def tag(x, y, text):
    tw = len(text) * 10.5 + 26
    w(f'<rect x="{x}" y="{y - 21}" width="{f(tw)}" height="30" rx="15" fill="#22775b" fill-opacity="0.12"/>')
    w(f'<text class="tg" x="{f(x + tw / 2)}" y="{y}" text-anchor="middle">{text}</text>')
    return x + tw


def pill(x, y, width, text):
    w(f'<rect x="{x}" y="{y}" width="{width}" height="44" rx="22" fill="#eef8f3" stroke="#bfe6d4" stroke-width="1.2"/>')
    w(f'<text class="pill" x="{x + width / 2}" y="{y + 29}" text-anchor="middle">{text}</text>')


def step(cx, cy, n):
    w(f'<circle cx="{cx}" cy="{cy}" r="15" fill="#22775b"/>')
    w(f'<text x="{cx}" y="{cy + 6}" text-anchor="middle" style="font-size:17px;font-weight:600;fill:#fff">{n}</text>')


def lora(x, y, s=14):
    w(f'<rect x="{f(x)}" y="{f(y)}" width="{s}" height="{s}" rx="3.5" fill="url(#gl)"/>')


w('<rect class="col" x="40" y="30" width="1520" height="540" rx="26"/>')

# Audio, lalu log-Mel spectrogram (kolom kiri, dibaca dari atas)
w('<rect class="card" x="64" y="54" width="320" height="230" rx="18"/>')
w('<use href="#i-mic" x="84" y="74" width="36" height="36"/>')
w('<text class="t1" x="130" y="104">Audio</text>')
pts = []
for i in range(253):
    t = i / 252
    pts.append(f"{f(92 + i)} {f(178 - 34 * (0.35 + 0.65 * math.sin(math.pi * t) ** 0.7) * math.sin(2 * math.pi * 6.5 * t))}")
w(f'<path d="M{" L".join(pts)}" fill="none" stroke="#4b7bff" stroke-width="2.6" stroke-linecap="round"/>')
w('<text class="t2" x="88" y="260">16 kHz, maks 30 detik</text>')
w('<path class="ln" d="M224 288V310" marker-end="url(#mg)"/>')

w('<rect class="card" x="64" y="316" width="320" height="230" rx="18"/>')
step(103, 354, 1)
w('<text class="t1" x="128" y="364">Log-Mel</text>')
SHADES = ["#f1f7f4", "#d3f0e2", "#a6e3c7", "#62c99f", "#22a077", "#13704f"]
cols, rows, mx, my, mw, mh = 34, 8, 88, 384, 272, 84
for c in range(cols):
    t = c / (cols - 1)
    for r in range(rows):
        low = (rows - 1 - r) / (rows - 1)
        ridge = math.exp(-((low - (0.55 + 0.25 * math.sin(2 * math.pi * t * 2.3))) ** 2) / 0.03)
        v = (0.55 * low + 0.6 * ridge) * (0.7 + 0.3 * math.sin(7 * t + r))
        lvl = max(0, min(len(SHADES) - 1, int(v * len(SHADES))))
        w(f'<rect x="{f(mx + c * mw / cols)}" y="{f(my + r * mh / rows)}" width="{f(mw / cols - 1)}" height="{f(mh / rows - 1)}" rx="1.5" fill="{SHADES[lvl]}"/>')
w('<text class="t2" x="88" y="500">128 mel × 3000 frame</text>')
w('<text class="t3" x="88" y="530">window 25 ms, hop 10 ms</text>')

# Encoder: dibaca dari bawah (Conv1D) ke atas, seperti gambar Transformer pada umumnya
w('<rect class="card" x="420" y="54" width="480" height="492" rx="18"/>')
step(459, 94, 3)
w('<text class="t1" x="484" y="104">Encoder</text>')
tag(614, 102, "32 blok")
w('<text class="t3" x="444" y="140">1 batang hijau = 1 blok Transformer</text>')
for i in range(32):
    bx = 444 + i * 13.5
    w(f'<rect x="{f(bx)}" y="172" width="10" height="266" rx="5" fill="url(#gm)" fill-opacity="0.75"/>')
    lora(bx - 2, 190)
w('<path class="ln" d="M660 462V446" marker-end="url(#mg)"/>')
pill(444, 466, 432, "konvolusi: 3000 → 1500 posisi")
step(472, 488, 2)
w('<path class="ln" d="M384 488H436" marker-end="url(#mg)"/>')

# Keluaran encoder ke setiap blok decoder lewat cross-attention
w('<path class="ln" d="M900 305H940"/>')
w('<path class="ln" d="M940 212V404"/>')

# Decoder: 4 blok di turbo, 32 blok di large-v3
w('<rect class="card" x="976" y="54" width="560" height="492" rx="18"/>')
step(1015, 94, 4)
w('<text class="t1" x="1040" y="104">Decoder</text>')
x = tag(1172, 102, "4 blok")
w(f'<text class="t3" x="{f(x + 14)}" y="102">large-v3: 32 blok</text>')
pill(1000, 122, 512, "hotwords + teks confirmed sebelumnya")
w('<path class="ln" d="M1256 168V180" marker-end="url(#mg)"/>')
for i in range(4):
    by = 186 + 64 * i
    w(f'<rect x="1000" y="{by}" width="512" height="52" rx="12" fill="#eef8f3" stroke="#bfe6d4" stroke-width="1.2"/>')
    lora(1016, by + 19)
    w(f'<text class="t3" x="1038" y="{by + 33}" style="fill:#5c5c6e">self-attention</text>')
    lora(1210, by + 19)
    w(f'<text class="t3" x="1232" y="{by + 33}" style="fill:#5c5c6e">cross-attention</text>')
    w(f'<text class="t3" x="1430" y="{by + 33}" style="fill:#5c5c6e">MLP</text>')
# Panah ke blok decoder digambar sesudah kartunya, supaya ujung panah tidak tertutup.
for cy in (212, 276, 340, 404):
    w(f'<path class="ln" d="M940 {cy}H994" marker-end="url(#mg)"/>')
w('<path class="ln" d="M1256 442V460" marker-end="url(#mg)"/>')
pill(1000, 466, 512, "teks + waktu setiap kata")
step(1028, 488, 5)

# LoRA: W beku ditambah B·A yang dilatih
w('<rect class="col" x="40" y="600" width="1520" height="270" rx="26"/>')
w('<rect x="84" y="628" width="200" height="200" rx="14" fill="#ececf0" stroke="#c9c9d3" stroke-width="1.5"/>')
w('<use href="#i-lock" x="244" y="636" width="32" height="32"/>')
w('<text x="184" y="738" text-anchor="middle" style="font-size:44px;font-weight:600;fill:#5c5c6e">W</text>')
w('<text class="t3" x="184" y="772" text-anchor="middle">1280 × 1280</text>')
w('<text class="t3" x="184" y="858" text-anchor="middle">beku</text>')
w('<text x="322" y="744" text-anchor="middle" style="font-size:44px;font-weight:600;fill:#8c8c9c">+</text>')
w('<rect x="362" y="628" width="26" height="200" rx="7" fill="url(#gl)"/>')
w('<text class="t2" x="398" y="652" style="font-weight:600;fill:#6d3fd6">B</text>')
w('<rect x="410" y="716" width="200" height="26" rx="7" fill="url(#gl)"/>')
w('<text class="t2" x="510" y="704" text-anchor="middle" style="font-weight:600;fill:#6d3fd6">A</text>')
w('<text class="t3" x="510" y="772" text-anchor="middle">r = 16</text>')
w('<text class="t3" x="486" y="858" text-anchor="middle">dilatih</text>')

w('<text class="t1" x="680" y="664">LoRA: hanya tambahan kecil yang dilatih</text>')
lora(682, 697, 16)
w('<text class="t2" x="708" y="712">= proyeksi query dan value yang diberi adapter (80 buah).</text>')
lines = [
    "Bobot asli W dibekukan. Yang dilatih hanya B dan A (r = 16).",
    "Dilatih 3.276.800 dari 812.154.880 parameter (0,40%).",
    "Setelah training, B·A digabung ke W. Arsitektur tidak berubah.",
]
for i, line in enumerate(lines):
    w(f'<text class="t2" x="680" y="{754 + 42 * i}">{line}</text>')

w("</svg>")
(ROOT / "docs/diagram/whisper-lora.svg").write_text(head + "\n".join(out) + "\n", encoding="utf-8")
print("ok")
