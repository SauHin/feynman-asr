"""Bangun docs/diagram/latency.svg: ilustrasi definisi latency di PLAN 6 (partial, confirmation, RTF, jeda akhir sesi).
Waktunya contoh, bukan hasil ukur. Urutan partial dan confirmed mengikuti LocalAgreement-2 di backend/asr/streaming.py.
Defs (font, gradien, marker, ikon) diambil dari arsitektur.svg supaya gayanya sama.

Jalankan dari root repo: backend/.venv/Scripts/python.exe docs/diagram/latency.py
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
src = (ROOT / "docs/diagram/arsitektur.svg").read_text(encoding="utf-8")
end = '<rect width="1600" height="900" fill="#fff"/>'
head = src[: src.index(end) + len(end)] + "\n\n"
head = re.sub(r"<!-- Gambar arsitektur.*?-->", "<!-- Ilustrasi definisi latency (laporan bab 3). Dibuat oleh latency.py. -->", head, count=1, flags=re.S)
head = head.replace("</style>", (
    ".ln1{font-size:25px;font-weight:600;fill:#16161d}\n"
    ".ln2{font-size:19px;fill:#8c8c9c}\n"
    ".wd{font-size:20px;fill:#16161d;text-anchor:middle}\n"
    ".sm{font-size:19px;fill:#5c5c6e;text-anchor:middle}\n"
    ".cf{font-size:22px;font-weight:500;fill:#16161d}\n"
    ".pt{font-size:22px;fill:#9a9aa8}\n"
    ".br{font-size:22px;font-weight:600}\n"
    ".nt{font-size:21px;fill:#5c5c6e}\n"
    "</style>"))

out = []
w = out.append
f = lambda v: f"{v:.1f}".rstrip("0").rstrip(".")
X0, SCALE = 380, 1130 / 6.5  # x untuk t = 0, dan piksel per detik (sumbu 0 sampai 6,5 detik)
X = lambda t: X0 + t * SCALE

w('<rect class="col" x="40" y="30" width="1520" height="840" rx="26"/>')

# Label lajur
for icon, y, title, sub in [
    ("i-mic", 96, "Ucapan", ""),
    ("i-wave", 186, "Audio di server", "potongan 100 ms"),
    ("i-gauge", 276, "Inference (GPU)", "tiap 1 detik"),
    ("i-live", 386, "Layar", "hitam: confirmed"),
]:
    w(f'<use href="#{icon}" x="64" y="{y - 8}" width="34" height="34"/>')
    w(f'<text class="ln1" x="108" y="{y + 18}">{title}</text>')
    if sub:
        w(f'<text class="ln2" x="108" y="{y + 46}">{sub}</text>')
w('<text class="ln2" x="108" y="460">abu-abu: partial</text>')

# Ucapan: kata dengan waktu mulai dan akhir. Kata yang diikuti latency-nya diberi warna biru.
WORDS = [("jadi", 0.12, 0.47), ("backpropagation", 0.55, 1.6), ("itu", 1.68, 1.95), ("cara", 2.08, 2.43),
         ("menghitung", 2.5, 3.25), ("gradient", 3.32, 3.92), ("tiap", 4.0, 4.3), ("weight", 4.38, 4.88)]
for word, a, b in WORDS:
    hot = word == "backpropagation"
    fill = 'fill="#4b7bff" fill-opacity="0.12" stroke="#4b7bff" stroke-width="1.6"' if hot else 'class="card"'
    w(f'<rect {fill} x="{f(X(a))}" y="86" width="{f(X(b) - X(a))}" height="48" rx="12"/>')
    w(f'<text class="wd" x="{f((X(a) + X(b)) / 2)}" y="117">{word}</text>')

# Audio masuk tiap 100 ms sampai Stop
w(f'<rect x="{X0}" y="190" width="{f(X(5.6) - X0)}" height="22" rx="11" fill="url(#gb)" fill-opacity="0.35"/>')
for i in range(1, 56):
    w(f'<path d="M{f(X(i / 10))} 192V210" stroke="#fff" stroke-width="1.4"/>')

# Inference: seluruh buffer ditranskrip ulang tiap 1 detik. Blok terakhir memproses sisa audio setelah Stop.
BLOCKS = [(1.0, 1.3, "0–1 s"), (2.0, 2.35, "0–2 s"), (3.0, 3.38, "0–3 s"), (4.0, 4.42, "0–4 s"), (5.0, 5.44, "0–5 s"),
          (5.6, 6.0, "sisa")]
for a, b, label in BLOCKS:
    w(f'<rect x="{f(X(a))}" y="276" width="{f(X(b) - X(a))}" height="40" rx="10" fill="url(#gm)"/>')
    w(f'<text class="sm" x="{f((X(a) + X(b)) / 2)}" y="342">{label}</text>')

# Garis bantu: akhir kata, saat tampil, dan Stop
w(f'<path d="M{f(X(1.6))} 136V716" stroke="#4b7bff" stroke-width="2" stroke-dasharray="6 6"/>')
w(f'<path d="M{f(X(2.35))} 490V636" stroke="#4b7bff" stroke-width="2" stroke-dasharray="6 6"/>')
w(f'<path d="M{f(X(3.38))} 552V700" stroke="#22775b" stroke-width="2" stroke-dasharray="6 6"/>')
w(f'<path d="M{f(X(5.6))} 70V636" stroke="#16161d" stroke-width="2.4"/>')
w(f'<text class="br" x="{f(X(5.6) + 10)}" y="66" style="fill:#16161d">Stop</text>')
w(f'<path d="M{f(X(6.05))} 320V636" stroke="#8c8c9c" stroke-width="2" stroke-dasharray="6 6"/>')

# Layar setelah inference 1, 2, dan 3: teks confirmed hitam, partial abu-abu
SCREENS = [(1.3, "", "jadi backprop", None), (2.35, "jadi", " backpropagation itu", "p"),
           (3.38, "jadi backpropagation itu", " cara", "c")]
for i, (t, conf, part, mark) in enumerate(SCREENS):
    y = 380 + 62 * i
    width = (len(conf) + len(part)) * 11.2 + 36
    w(f'<rect class="card" x="{f(X(t))}" y="{y}" width="{f(width)}" height="48" rx="12"/>')
    w(f'<text x="{f(X(t) + 18)}" y="{y + 31}"><tspan class="cf">{conf}</tspan><tspan class="pt">{part}</tspan></text>')
    # Garis biru di bawah "backpropagation": tampil pertama sebagai partial, lalu confirmed
    if mark:
        ux = X(t) + 18 + (len("jadi ") * 11.2 if mark == "c" else len("jadi ") * 11.2)
        w(f'<path d="M{f(ux)} {y + 38}h{f(len("backpropagation") * 11)}" stroke="#4b7bff" stroke-width="2.6" stroke-linecap="round"/>')



def bracket(a, b, y, color, label, left=False):
    w(f'<path d="M{f(X(a))} {y - 10}V{y + 10}M{f(X(a))} {y}H{f(X(b))}M{f(X(b))} {y - 10}V{y + 10}" '
      f'fill="none" stroke="{color}" stroke-width="3" stroke-linecap="round"/>')
    if left:
        w(f'<text class="br" x="{f(X(a) - 14)}" y="{y + 8}" text-anchor="end" style="fill:{color}">{label}</text>')
    else:
        w(f'<text class="br" x="{f(X(b) + 14)}" y="{y + 8}" style="fill:{color}">{label}</text>')


bracket(1.6, 2.35, 650, "#4b7bff", "partial latency", left=True)
bracket(1.6, 3.38, 714, "#22775b", "confirmation latency")
bracket(5.6, 6.05, 650, "#5c5c6e", "end-of-session delay", left=True)

# Sumbu waktu
w(f'<path d="M{X0} 772H{f(X(6.5))}" stroke="#c9c9d3" stroke-width="2"/>')
for s in range(7):
    w(f'<path d="M{f(X(s))} 764V780" stroke="#8c8c9c" stroke-width="2" stroke-linecap="round"/>')
    w(f'<text class="sm" x="{f(X(s))}" y="806">{s} s</text>')
w('<text class="ln2" x="108" y="806">waktu sejak mulai</text>')

w('<text class="nt" x="64" y="850">RTF = total lebar blok inference ÷ durasi audio. Kata yang pertama tampil setelah Stop tidak dihitung.</text>')

w("</svg>")
(ROOT / "docs/diagram/latency.svg").write_text(head + "\n".join(out) + "\n", encoding="utf-8")
print("ok")
