"""Bangun rekaman-loop.json untuk komposisi DemoRekaman* dan salin frame yang dipakai ke public/demo-rekaman.
Argumen: folder proyek video, folder frame mentah (berisi indeks.json). Waktu potongan diambil dari tanda peristiwa
yang ditulis rekam.js, jadi tidak ada angka yang ditebak dari layar."""
import bisect
import json
import os
import shutil
import sys

VIDEO, MENTAH = sys.argv[1], sys.argv[2]
FPS = 60
x = json.load(open(os.path.join(MENTAH, 'indeks.json'), encoding='utf-8'))
ts = [f[0] for f in x['frames']]
nm = [f[1] for f in x['frames']]
ev = {}
for e in x['ev']:
    if e['n'] != 'pesan':
        ev.setdefault(e['n'], e['t'])


def frame(t):
    return nm[max(0, bisect.bisect_right(ts, t) - 1)]


def halus(u):
    u = min(1.0, max(0.0, u))
    return u * u * (3 - 2 * u)


def bangun(potongan, X=0.4, F=0.7):
    """Potongan [(a, b)] dalam waktu rekaman. Antarpotongan bersilang X detik; F detik terakhir memudar ke frame awal."""
    assert potongan[-1][1] - potongan[-1][0] > X + F
    T = [0.0]
    for k in range(1, len(potongan)):
        T.append(T[-1] + (potongan[k - 1][1] - potongan[k - 1][0]) - X)
    D = T[-1] + (potongan[-1][1] - potongan[-1][0])
    awal = frame(potongan[0][0])
    keluar = []
    for i in range(round(D * FPS)):
        t = i / FPS
        k = max(j for j in range(len(potongan)) if T[j] <= t + 1e-9)
        a, _ = potongan[k]
        u = t - T[k]
        utama, timpa, kuat = frame(a + u), None, 0.0
        if k > 0 and u < X:
            utama, timpa, kuat = frame(potongan[k - 1][1] - X + u), frame(a + u), halus(u / X)
        if D - t < F:
            timpa, kuat = awal, halus(1 - (D - t) / F)
        keluar.append([utama, timpa, round(kuat, 3)])
    return keluar


m = ev['klik-mulai']
LOOP = {
    'beranda': ([(ev['beranda'] + 0.3, ev['klik-yuk-mulai'] + 1.2)], [0, 0, 1536]),
    # Utuh tanpa potongan: Gemini menyusun konsep dalam 4,4 dtk di rekaman ini.
    'setup': ([(ev['klik-yuk-mulai'] + 0.8, ev['mulai-jelasin'] + 0.9)], [0, 0, 1536]),
    'transkrip': ([(m + 3.0, m + 22.0)], [256, 0, 1280]),
    # Detik 78–100,6: agenda naik dari 4/6 ke 6/6, dan teks pudar bersih dari halusinasi "Terima kasih telah menonton"
    # yang muncul sesaat di detik 24, 26, 39, 53, dan 101 (lihat log sesi 20261210-235150-c410).
    'checklist': ([(m + 78.0, m + 100.6)], [0, 0, 1536]),
    # Utuh tanpa potongan: feedback Gemini siap dalam 5,4 dtk di rekaman ini.
    'feedback': ([(ev['lihat-feedback'] - 0.4, ev['selesai'])], [0, 0, 1536]),
}
if len(sys.argv) > 3:
    LOOP.update(json.loads(sys.argv[3]))

hasil = {}
dipakai = set()
for nama, (potongan, crop) in LOOP.items():
    frames = bangun(potongan)
    hasil[nama] = {'frames': frames, 'crop': crop}
    for u, t, _ in frames:
        dipakai.add(u)
        if t:
            dipakai.add(t)
    print(f'{nama:10s} {len(frames) / FPS:5.1f} dtk, potongan {[(round(a - ev["beranda"], 2), round(b - ev["beranda"], 2)) for a, b in potongan]}')

tujuan = os.path.join(VIDEO, 'public', 'demo-rekaman')
shutil.rmtree(tujuan, ignore_errors=True)
os.makedirs(tujuan)
for f in dipakai:
    shutil.copy(os.path.join(MENTAH, f), os.path.join(tujuan, f))
json.dump(hasil, open(os.path.join(VIDEO, 'src', 'reel', 'data', 'rekaman-loop.json'), 'w', encoding='utf-8'))
print('frame unik disalin:', len(dipakai))
