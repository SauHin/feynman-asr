"""Normalisasi teks sebelum WER (PLAN 8.4). Reference dan hasil ASR melewati aturan yang sama."""
import re

# Ejaan berbeda untuk ucapan yang sama. Kiri diubah ke bentuk kanan (bentuk baku) sebelum dibandingkan.
VARIANTS = {
    "disini": "di sini",
    "disana": "di sana",
    "dimana": "di mana",
    "back propagation": "backpropagation",
    "data set": "dataset",
    # Bentuk lisan dan bentuk baku dari kata yang sama. Pengecek menulis sesuai ucapan, Whisper sering membakukan.
    "pake": "pakai",
    "sampe": "sampai",
    "kalo": "kalau",
    "kek": "kayak",
    "dapet": "dapat",
    "bener": "benar",
    "pinter": "pintar",
    "abis": "habis",
    "udah": "sudah",
    "gak": "nggak",
    "ga": "nggak",
    "enggak": "nggak",
}
UNITS = {"nol": 0, "satu": 1, "dua": 2, "tiga": 3, "empat": 4, "lima": 5,
         "enam": 6, "tujuh": 7, "delapan": 8, "sembilan": 9}
SE = {"sepuluh": 10, "sebelas": 11}
# Suara ragu tidak dihitung dalam WER. Filler leksikal seperti "jadi" atau "kayak" tetap dihitung.
VOCAL_FILLER = re.compile(r"^(e{2,}|eh+|em+|ehm+|hm+|uh+|um+)$")


def is_vocal_filler(token: str) -> bool:
    # Huruf besar semua berarti singkatan, misalnya HMM (hidden Markov model) atau EM, bukan suara ragu.
    return bool(VOCAL_FILLER.match(token.lower())) and not token.isupper()


def _below_1000(toks: list[str], i: int) -> tuple[int | None, int]:
    """Membaca bilangan di bawah 1000 mulai dari toks[i]. Mengembalikan (nilai, indeks sesudahnya)."""
    def word(j):
        return toks[j] if j < len(toks) else None

    def digit(j, lo=2):  # satuan lo..9 di toks[j]
        u = UNITS.get(word(j))
        return u if u is not None and u >= lo else None

    start, v = i, 0
    if word(i) == "seratus":
        v, i = 100, i + 1
    elif digit(i) and word(i + 1) == "ratus":
        v, i = digit(i) * 100, i + 2
    if word(i) in SE:
        return v + SE[word(i)], i + 1
    if digit(i) and word(i + 1) == "belas":
        return v + digit(i) + 10, i + 2
    if digit(i) and word(i + 1) == "puluh":
        v, i = v + digit(i) * 10, i + 2
        if digit(i, 1):
            v, i = v + digit(i, 1), i + 1
        return v, i
    if digit(i, 1 if v else 0) is not None:
        return v + UNITS[word(i)], i + 1
    return (v, i) if i > start else (None, start)


def _number(toks: list[str], i: int) -> tuple[int | None, int]:
    if toks[i] == "seribu":
        v, i = 1000, i + 1
    else:
        v, j = _below_1000(toks, i)
        if v is None or j >= len(toks) or toks[j] != "ribu" or v == 0:
            return v, j
        v, i = v * 1000, j + 1
    rest, j = _below_1000(toks, i)
    return (v + rest, j) if rest else (v, i)


def numbers_to_digits(toks: list[str]) -> list[str]:
    # Whisper kadang menulis "25", kadang "dua puluh lima". Kedua sisi diubah ke digit.
    # Kata seperti "salah satu" ikut jadi "salah 1", tetapi sama di kedua sisi, jadi WER tidak berubah.
    out, i = [], 0
    while i < len(toks):
        if toks[i].isdigit() and toks[i + 1:i + 2] == ["ribu"]:  # "50 ribu" sama dengan "lima puluh ribu"
            out.append(str(int(toks[i]) * 1000))
            i += 2
            continue
        v, j = _number(toks, i)
        if v is None:
            out.append(toks[i])
            i += 1
        else:
            out.append(str(v))
            i = j
    return out


def normalize(text: str) -> list[str]:
    # Filler dibuang sebelum huruf kecil, karena hanya huruf besar yang membedakan "HMM" dari "hmm".
    text = re.sub(r"\w+", lambda m: "" if is_vocal_filler(m.group()) else m.group(), text)
    text = text.lower()
    # ASR kadang menulis "network-nya", kadang "networknya". Imbuhan bertanda hubung disatukan.
    text = re.sub(r"(?<=\w)\s*-\s*(nya|in|an|kan)\b", r"\1", text)
    text = re.sub(r"(?<=\w)\s+nya\b", "nya", text)  # "nya" tidak pernah berdiri sendiri
    text = re.sub(r"\b(di|ke|ter|nge|se)\s*-\s*(?=\w)", r"\1", text)
    text = text.replace("%", " persen ")
    # Angka ditulis seperti yang diucapkan: "3,5" menjadi "3 koma 5", dan titik ribuan "1.200" menjadi "1200".
    text = re.sub(r"(?<=\d),(?=\d)", " koma ", text)
    # Whisper menulis "lima puluh ribu rupiah" sebagai "Rp50.000". Titik ribuan dibuang, "rp" jadi "rupiah".
    text = re.sub(r"(?<=\d)\s*\.(?=\d{3}(?!\d))", "", text)
    text = re.sub(r"\brp\s*(\d+)", r"\1 rupiah", text)
    text = " ".join(re.sub(r"[^\w\s]", " ", text.replace("-", " ")).split())
    for variant, standard in VARIANTS.items():
        text = re.sub(rf"\b{variant}\b", standard, text)
    return numbers_to_digits(text.split())
