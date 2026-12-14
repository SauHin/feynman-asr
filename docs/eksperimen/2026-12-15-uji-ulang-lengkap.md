# Uji ulang lengkap: Set A dan Set B dari p01–p05

14 Desember 2026 · Uji ulang dengan data lengkap p01–p05, dua run per kondisi. Set A dipakai untuk E1, E2, E8, dan E3. Set B dipakai untuk F, E2, E8, dan E7. Dokumen ini menggantikan angka di [hasil awal Set A](2026-12-04-set-a-awal.md), yang baru memakai p01–p03 dan rekaman p02 lama.

Konfigurasi final berubah menjadi `large-v3-turbo` dengan hotwords, tanpa fine-tuning. Alasannya, WER `turbo-ft` lebih tinggi di Set A dan Set B, sedangkan hasil checklist keduanya sama. Di Set B, yang paling mirip pemakaian nyata, WER `large-v3-turbo` dengan hotwords 7,7–7,8%, `turbo-ft` dengan hotwords 9,9%, dan baseline `small` 16,3%. Kedua konfigurasi dengan hotwords menangkap 52 dari 52 konsep checklist. `turbo-ft` masih unggul di term recall (84,7% dibanding 81,8–82,3%) dan latency confirmed p90 (2,89–2,90 dibanding 3,86–4,17 detik).

Dengan konfigurasi final, WER mic earphone 5,3% dan WER mic laptop 7,7–8,4%. Di mic earphone, konfigurasi final juga lebih akurat dari `turbo-ft` dengan hotwords (7,0%).

## Setup

| Item | Nilai |
| --- | --- |
| Set A | 20 rekaman `eval/data/A_p0*_*.wav`: 10 bacaan naskah dari p01–p05, dua per peserta. Setiap bacaan direkam serentak dengan mic laptop dan earphone. Durasi 81–140 detik per bacaan, total 18,0 menit per mic |
| Set B | 10 rekaman `eval/data/B_p0*_*.wav`: dua sesi penjelasan spontan per peserta di aplikasi, dengan mic laptop. Topiknya `mlp` (p01), `phonetics` (p04), dan `race-condition` (p02, p03, p05). Durasi 64–185 detik, total 17,4 menit |
| Lokasi | Sama di kedua set. p01, p03, dan p04 di ruang diskusi dengan noise ringan. p02 di rumah teman dan p05 di kamar, keduanya tenang |
| Rujukan | Set A: `eval/data/<file_id>.ref.txt`, 2.183 kata per mic setelah normalisasi. Set B: `<file_id>.ref.txt` dari draf Whisper large-v3 tanpa hotwords yang dikoreksi manusia, 1.905 kata |
| Daftar istilah | Set A: `eval/naskah/<topik>.terms.txt`, 12–26 istilah per naskah, 346 kemunculan istilah per mic. Set B: `<file_id>.terms.txt`, 13–21 istilah per rekaman, 203 kemunculan istilah |
| Anotasi checklist | Set B: `<file_id>.concepts.csv`, 52 konsep sesi (5–6 per sesi), dan semuanya disebut peserta. `first_mention_s` adalah akhir sebutan pertama di label (`eval/cek_rekaman.py`) |
| Tidak dipakai | `A_s01_backprop_iphone_lkc` (mic iPhone), sama seperti 12-04 |
| Konfigurasi dasar | Nilai bawaan `backend/config.py` di commit `6308b45`: `int8_float16`, beam 5, bahasa `id`, temperature 0,0 lalu 0,2, VAD aktif, dan interval inference 1 detik. Working tree juga memuat perubahan fallback Gemini yang belum di-commit. Perubahan itu tidak menyentuh setelan ASR. Model selalu dipilih dengan `--set ASR_MODEL=...` |
| Hotwords Set A | Dengan `--terms`, `eval/replay.py` mengirim daftar istilah naskah sebagai daftar konsep, lalu backend memakainya sebagai hotwords. Tanpa `--terms`, tidak ada hotwords |
| Hotwords Set B | Setiap rekaman diputar dengan daftar konsep sesinya sendiri (`--concepts eval/data/sesi/<sesi>.json`), jadi checklist selalu berjalan. `--set ASR_HOTWORDS=True` atau `False` menentukan apakah nama dan alias konsep juga menjadi hotwords |
| Hardware | RTX 3050 Laptop 6 GB, driver 566.24, charger tersambung, mode Performance. Clock GPU p50 per rekaman 1.732–1.755 MHz di semua run |
| Software | Python 3.12.4, faster-whisper 1.2.1, CTranslate2 4.8.2, jiwer 4.0.0 |
| Metrik | `eval/metrics.py` dan `eval/e7.py`. WER dihitung di level korpus. Latency adalah median dan P90 semua kata dalam satu run. VRAM adalah memory.used GPU tertinggi selama replay dikurangi memory.used sebelum model dimuat |

Setiap kondisi dijalankan dua kali. Kondisi yang konfigurasinya sama persis tidak dijalankan ulang. E2 tanpa hotwords memakai run E1 `large-v3-turbo`, dan sel `large-v3-turbo` di E8 Set A memakai run E1 dan E2. E3 `turbo-ft` menjalankan kedua mic dalam run yang sama. E3 konfigurasi final hanya menjalankan mic earphone. Mic laptop dengan konfigurasi itu sama persis dengan run E2 dengan hotwords.

Jalannya run:

1. Run 12-04 dipindah ke `eval/runs/_arsip-2026-12-04/`, dan 96 barisnya dihapus dari `results.csv`. Log p02 lama memakai `file_id` yang sudah tidak ada di `metadata.csv`, jadi `metrics.py` akan berhenti dengan KeyError. Baris lama itu masih ada di commit `eee4807`.
2. Putaran 1 mulai pukul 01.25. Set B selesai pukul 02.58, lalu E1 dan E2 selesai pukul 04.11.
3. Pukul 04.25, Windows Update me-restart laptop untuk memasang KB5143579. Run `e8-ft-1` terhenti di tengah jalan.
4. Mulai pukul 07.34, skrip lanjutan menjalankan ulang `e8-ft-1` dari awal, lalu sisa putaran 1, seluruh putaran 2, dan E7. Semua selesai pukul 12.45 tanpa panggilan yang gagal.
5. Setelah semua run selesai, keputusan E8 berubah. Karena itu, E3 dijalankan lagi dengan konfigurasi final pukul 15.30–16.07, hanya untuk mic earphone. Tidak ada panggilan yang gagal.
6. Jadi run 1 untuk Set B, E1, dan E2 berjalan malam hari, dan run E3 konfigurasi final berjalan sore hari. Run lainnya berjalan pagi sampai siang. Dampaknya dibahas di [Batasan](#batasan).

## E1: ukuran model (T1)

`large-v3-turbo` tetap dipilih. Model ini paling akurat, dan latency confirmed-nya paling rendah di kedua run.

| Model | Run | WER | CER | Term recall | Partial p50 / p90 | Confirmed p50 / p90 | RTF | VRAM |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `small` | 1 | 24,3% | 14,2% | 198/346 (57,2%) | 0,97 / 1,93 dtk | 2,14 / 4,93 dtk | 0,41 | 737 MB |
| `small` | 2 | 24,1% | 14,6% | 202/346 (58,4%) | 0,95 / 1,77 dtk | 2,14 / 4,70 dtk | 0,40 | 737 MB |
| `medium` | 1 | 13,6% | 5,6% | 263/346 (76,0%) | 1,30 / 2,29 dtk | 2,41 / 4,21 dtk | 0,79 | 1.697 MB |
| `medium` | 2 | 13,4% | 5,4% | 266/346 (76,9%) | 1,31 / 2,31 dtk | 2,43 / 4,26 dtk | 0,79 | 1.697 MB |
| `large-v3-turbo` | 1 | 9,7% | 4,6% | 258/346 (74,6%) | 1,05 / 1,63 dtk | 2,13 / 3,25 dtk | 0,57 | 1.185 MB |
| `large-v3-turbo` | 2 | 9,7% | 4,6% | 257/346 (74,3%) | 1,06 / 1,64 dtk | 2,13 / 3,23 dtk | 0,57 | 1.153 MB |

1. `large-v3-turbo` paling akurat. WER-nya 9,7% di kedua run (211 dan 212 error), sedangkan `medium` 13,4–13,6% dan `small` 24,1–24,3%.
2. Latency confirmed `large-v3-turbo` paling rendah. P90-nya 3,23–3,25 detik, sedangkan `medium` 4,21–4,26 detik dan `small` 4,70–4,93 detik. RTF `large-v3-turbo` 0,57, lebih rendah dari `medium` (0,79).
3. Term recall `medium` sedikit lebih tinggi, 263–266 dibanding 257–258 dari 346 kemunculan istilah. Di 12-04 keduanya sama. Selisih 1,4–2,6 poin ini tidak menutup kelemahan `medium`: WER-nya 3,7–3,9 poin lebih tinggi, dan p90-nya sekitar 1 detik lebih lambat.
4. `small` tetap paling lemah di p01 asr-pipeline, dengan WER 60,5% di run 1 dan 54,8% di run 2. Di 12-04, rekaman ini memicu pengulangan keluaran dengan WER 56,2% dan 129,5%. Kali ini tidak ada rekaman dengan WER di atas 100%.
5. RTF `small` paling rendah (0,40–0,41), tetapi latency confirmed-nya paling tinggi, sama seperti di 12-04.
6. VRAM semua model di bawah 2 GB dari 6 GB. `large-v3-turbo` memakai 1.153–1.185 MB, lebih kecil dari `medium` (1.697 MB).

## E2: hotwords (T2)

Hotwords tetap dipakai. Dengan `--terms`, term recall `large-v3-turbo` naik dari 74,3–74,6% ke 85,5–86,4%, dan WER turun dari 9,7% ke 7,7–8,4%.

| Kondisi | Run | WER | CER | Term recall | Error istilah / lain | Partial p50 / p90 | Confirmed p50 / p90 | RTF |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Tanpa hotwords | 1 | 9,7% | 4,6% | 258/346 (74,6%) | 20,3% / 5,3% | 1,05 / 1,63 dtk | 2,13 / 3,25 dtk | 0,57 |
| Tanpa hotwords | 2 | 9,7% | 4,6% | 257/346 (74,3%) | 20,6% / 5,3% | 1,06 / 1,64 dtk | 2,13 / 3,23 dtk | 0,57 |
| Dengan hotwords | 1 | 7,7% | 3,6% | 299/346 (86,4%) | 10,6% / 5,9% | 1,13 / 1,93 dtk | 2,16 / 3,37 dtk | 0,65 |
| Dengan hotwords | 2 | 8,4% | 4,1% | 296/346 (85,5%) | 11,7% / 5,9% | 1,13 / 1,89 dtk | 2,16 / 3,41 dtk | 0,65 |

Error istilah adalah jumlah substitusi dan deletion di token istilah, dibagi jumlah token istilah. Error lain dihitung dengan cara yang sama untuk token lain (PLAN 8.4).

1. Perbaikannya ada di istilah. Error token istilah turun dari 20,3–20,6% ke 10,6–11,7%. Error token lain naik sedikit, dari 5,3% ke 5,9%.
2. Term recall naik untuk kelima pembicara dan kelima topik. Kenaikan terkecil ada di p02 (83,6% ke 86,9%), dan terbesar di p03 (68,4% ke 84,8%).
3. Biaya latency kecil. Latency confirmed p90 naik dari 3,23–3,25 ke 3,37–3,41 detik, dan RTF naik dari 0,57 ke 0,65.
4. Dengan hotwords, kedua run berbeda 14 error (169 dan 183). Tanpa hotwords, bedanya 1 error (211 dan 212). Pola ini sama dengan 12-04 dan [uji temperature](2026-10-17-uji-temperature.md): hotwords lebih sering memicu fallback temperature, dan fallback memakai sampling acak.
5. Recall checklist, kolom ketiga T2, diukur di [Set B](#e2-di-set-b-hotwords-dan-checklist-t2).

## E8: fine-tuning dan hotwords (T7)

Keputusan E8 berubah. Dengan hotwords, `turbo-ft` masih memberi term recall tertinggi, 87,6%. Tetapi WER-nya 9,6%, lebih tinggi dari `large-v3-turbo` dengan hotwords (7,7–8,4%).

| Model | Hotwords | Run | WER | Term recall | Error istilah / lain | Partial p50 / p90 | Confirmed p50 / p90 | RTF |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `large-v3-turbo` | Tanpa | 1 | 9,7% | 258/346 (74,6%) | 20,3% / 5,3% | 1,05 / 1,63 dtk | 2,13 / 3,25 dtk | 0,57 |
| `large-v3-turbo` | Tanpa | 2 | 9,7% | 257/346 (74,3%) | 20,6% / 5,3% | 1,06 / 1,64 dtk | 2,13 / 3,23 dtk | 0,57 |
| `large-v3-turbo` | Dengan | 1 | 7,7% | 299/346 (86,4%) | 10,6% / 5,9% | 1,13 / 1,93 dtk | 2,16 / 3,37 dtk | 0,65 |
| `large-v3-turbo` | Dengan | 2 | 8,4% | 296/346 (85,5%) | 11,7% / 5,9% | 1,13 / 1,89 dtk | 2,16 / 3,41 dtk | 0,65 |
| `turbo-ft` | Tanpa | 1 | 11,4% | 277/346 (80,1%) | 16,7% / 7,7% | 1,08 / 1,64 dtk | 2,15 / 3,28 dtk | 0,57 |
| `turbo-ft` | Tanpa | 2 | 11,4% | 277/346 (80,1%) | 16,7% / 7,7% | 1,07 / 1,63 dtk | 2,14 / 3,28 dtk | 0,57 |
| `turbo-ft` | Dengan | 1 | 9,6% | 303/346 (87,6%) | 10,0% / 8,2% | 1,08 / 1,65 dtk | 2,14 / 3,33 dtk | 0,61 |
| `turbo-ft` | Dengan | 2 | 9,6% | 303/346 (87,6%) | 10,0% / 8,2% | 1,08 / 1,67 dtk | 2,15 / 3,38 dtk | 0,61 |

1. Tanpa hotwords, fine-tuning menaikkan term recall dari 74,3–74,6% ke 80,1%. Error token istilah turun dari 20,3–20,6% ke 16,7%. Tetapi error token lain naik dari 5,3% ke 7,7%, jadi WER naik dari 9,7% ke 11,4% (211–212 menjadi 248 error).
2. Jawaban Q7: fine-tuning memperbaiki pengenalan istilah, tetapi perbaikannya belum melebihi hotwords. Term recall naik 5,5–5,8 poin dengan fine-tuning, dan 10,9–12,1 poin dengan hotwords.
3. Gabungan keduanya memberi term recall tertinggi, 1,2–2,1 poin di atas `large-v3-turbo` dengan hotwords. Tetapi WER-nya 1,2–1,9 poin lebih tinggi (209 error, dibanding 169–183 error).
4. Sebagian kenaikan error token lain berasal dari ejaan. `turbo-ft` menulis "proses" sebagai "process" 16–17 kali per run, sedangkan `large-v3-turbo` tidak pernah. Rinciannya ada di [Temuan untuk normalisasi](#temuan-untuk-normalisasi).
5. Keunggulan term recall `turbo-ft` tidak lagi konsisten. Dengan hotwords, `turbo-ft` lebih tinggi untuk p01 dan p03, sama untuk p02 dan p04, dan lebih rendah untuk p05. Per topik, `turbo-ft` lebih tinggi di 3 dari 5 topik.
6. Latency di Set A sekarang sama. Dengan hotwords, confirmed p90 `turbo-ft` 3,33–3,38 detik dan `large-v3-turbo` 3,37–3,41 detik. Di 12-04, `turbo-ft` 0,6–0,8 detik lebih cepat. RTF-nya 0,61, sedangkan `large-v3-turbo` 0,65.
7. `turbo-ft` memberi akurasi yang sama persis di kedua run, di semua kondisinya. VRAM-nya 1.121–1.153 MB.
8. Data ini tidak memuat pembicara Set T (s01–s04), jadi tidak ada hasil Set T yang perlu dipisah.

## WER per pembicara

Angka adalah gabungan dua run Set A dengan mic laptop. Angka dalam kurung adalah run 1 / run 2, kalau keduanya berbeda.

| Kondisi | p01 | p02 | p03 | p04 | p05 |
| --- | --- | --- | --- | --- | --- |
| `small` | 45,7% (47,2% / 44,3%) | 12,1% (11,0% / 13,2%) | 26,9% | 23,0% | 16,4% (16,6% / 16,1%) |
| `medium` | 21,3% (22,1% / 20,4%) | 10,4% | 16,8% | 12,8% (12,6% / 13,0%) | 7,6% (7,5% / 7,7%) |
| `large-v3-turbo` | 17,8% | 4,3% | 14,1% | 7,2% (7,1% / 7,3%) | 6,4% |
| `large-v3-turbo` dengan hotwords | 14,4% | 3,7% | 12,1% | 5,2% | 6,0% (4,6% / 7,5%) |
| `turbo-ft` | 16,5% | 6,7% | 17,0% | 8,1% | 9,5% |
| `turbo-ft` dengan hotwords | 13,1% | 6,3% | 13,6% | 7,6% | 8,1% |

1. WER tertinggi ada di p01 untuk empat kondisi, dan di p03 untuk kedua kondisi `turbo-ft`. p01 dan p03 merekam di ruang diskusi dengan noise ringan.
2. p02, yang direkam ulang di tempat tenang, punya WER terendah di lima dari enam kondisi. Pengecualiannya `medium`, dengan p05 terendah. Di 12-04, rekaman p02 lama punya WER tertinggi di semua kondisi selain `small`.
3. Dengan hotwords, `turbo-ft` lebih buruk dari `large-v3-turbo` untuk p02–p05. Hanya p01 yang lebih baik dengan `turbo-ft` (13,1% dibanding 14,4%).

## E3: jenis mic (T3)

Mic earphone lebih akurat. Dengan konfigurasi final, WER earphone 5,3% di kedua run, sedangkan WER mic laptop 7,7–8,4%.

| Mic | Run | WER | CER | Term recall | Error istilah / lain | Confirmed p50 / p90 |
| --- | --- | --- | --- | --- | --- | --- |
| Laptop | 1 | 7,7% | 3,6% | 299/346 (86,4%) | 10,6% / 5,9% | 2,16 / 3,37 dtk |
| Laptop | 2 | 8,4% | 4,1% | 296/346 (85,5%) | 11,7% / 5,9% | 2,16 / 3,41 dtk |
| Earphone | 1 | 5,3% | 2,2% | 317/346 (91,6%) | 6,5% / 4,0% | 2,11 / 2,91 dtk |
| Earphone | 2 | 5,3% | 2,2% | 317/346 (91,6%) | 6,5% / 4,0% | 2,10 / 2,90 dtk |

Baris mic laptop adalah run E2 dengan hotwords (`e2-turbo-terms-1` dan `-2`). Baris earphone berasal dari run `e3-turbo-terms-1` dan `-2`.

1. Dari mic laptop ke earphone, WER turun 2,4–3,1 poin (169 dan 183 error menjadi 115 error). Pengaruh ini sedikit lebih besar daripada hotwords, yang menurunkan WER 1,3–2,0 poin di E2.
2. Error istilah dan error token lain sama-sama turun. Error istilah turun dari 10,6–11,7% ke 6,5%, dan error token lain dari 5,9% ke 4,0%.
3. Selisih WER datang dari p01, p03, dan p05. WER p01 turun dari 14,4% ke 6,1%, p03 dari 12,1% ke 6,7%, dan p05 dari 6,0% ke 3,1%. Untuk p02, WER kedua mic hampir sama (3,7% dan 3,9%).
4. p04 justru lebih buruk dengan earphone, 7,1% dibanding 5,2% (30 dan 22 error). p04 merekam di ruang diskusi seperti p01 dan p03, jadi noise ruangan saja belum menjelaskan pola ini. Penyebabnya belum dicek.
5. Term recall earphone 91,6%, sedangkan mic laptop 85,5–86,4%. Earphone lebih tinggi untuk p01–p04 dan sama untuk p05. WER earphone lebih rendah di kelima topik, tetapi di word-error-rate selisihnya hanya 0,2 poin.
6. Latency confirmed p90 earphone juga lebih rendah, 2,90–2,91 detik dibanding 3,37–3,41 detik. Arahnya sama dengan E3 `turbo-ft`, yang mengukur kedua mic dalam run yang sama. Penyebabnya belum dicek.
7. Kedua run earphone memberi akurasi yang sama persis (115 error). Di mic laptop, kedua run berbeda 14 error, dan semuanya dari p05 (22 dan 36 error).

E3 juga dijalankan dengan `turbo-ft` dan hotwords, konfigurasi final saat uji ulang dimulai. Kedua mic diukur dalam run yang sama (`e3-ft-terms-1` dan `-2`).

| Konfigurasi | Mic | WER | Term recall | Confirmed p90 |
| --- | --- | --- | --- | --- |
| `large-v3-turbo` + hotwords (final) | Laptop | 7,7–8,4% | 85,5–86,4% | 3,37–3,41 dtk |
| `large-v3-turbo` + hotwords (final) | Earphone | 5,3% | 91,6% | 2,90–2,91 dtk |
| `turbo-ft` + hotwords | Laptop | 9,6% | 87,6% | 3,37–3,45 dtk |
| `turbo-ft` + hotwords | Earphone | 7,0% | 91,0% | 2,67–2,68 dtk |

1. Konfigurasi final lebih akurat di kedua mic. Di mic earphone, WER-nya 5,3% dibanding 7,0% (115 dan 153 error). Jadi keputusan E8 juga berlaku di mic earphone.
2. Di mic earphone, term recall konfigurasi final juga lebih tinggi (91,6% dibanding 91,0%). Di mic laptop, term recall `turbo-ft` yang lebih tinggi.
3. Selisih antar-mic hampir sama: 2,4–3,1 poin untuk konfigurasi final dan 2,6 poin untuk `turbo-ft`. `turbo-ft` hanya dilatih dengan rekaman mic laptop, tetapi selisih antar-mic-nya tidak lebih kecil.
4. Pembicara yang diuntungkan earphone berbeda. Dengan `turbo-ft`, keuntungannya hanya ada di p01 dan p03, dan WER p05 sama di kedua mic (8,1%).
5. Latency confirmed p90 `turbo-ft` di mic earphone sedikit lebih rendah, 2,67–2,68 detik dibanding 2,90–2,91 detik.
6. Mic laptop di E3 `turbo-ft` memberi akurasi yang sama persis dengan run E8 (209 error, 303/346).

## Set B

Set B berisi penjelasan spontan, bukan bacaan naskah. Setiap rekaman diputar dengan daftar konsep sesinya sendiri. Daftar itu selalu dipakai checklist, dan menjadi hotwords hanya kalau `ASR_HOTWORDS=True`.

### F: baseline dan konfigurasi final (T5)

Kedua kandidat konfigurasi final jauh lebih akurat daripada baseline `small` tanpa hotwords. Kandidat pertama adalah final 12-04 (`turbo-ft` dengan hotwords). Kandidat kedua adalah final baru (`large-v3-turbo` dengan hotwords).

| Kondisi | Run | WER | CER | Term recall | Error istilah / lain | Partial p50 / p90 | Confirmed p50 / p90 | RTF | VRAM |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Baseline: `small` | 1 | 16,3% | 7,4% | 128/203 (63,1%) | 29,9% / 11,5% | 0,90 / 1,57 dtk | 2,02 / 3,59 dtk | 0,34 | 481 MB |
| Baseline: `small` | 2 | 16,3% | 7,4% | 128/203 (63,1%) | 29,9% / 11,5% | 0,90 / 1,56 dtk | 2,03 / 3,59 dtk | 0,34 | 545 MB |
| Final 12-04: `turbo-ft` + hotwords | 1 | 9,9% | 5,7% | 172/203 (84,7%) | 12,7% / 7,7% | 1,03 / 1,58 dtk | 2,09 / 2,89 dtk | 0,56 | 1.153 MB |
| Final 12-04: `turbo-ft` + hotwords | 2 | 9,9% | 5,7% | 172/203 (84,7%) | 12,7% / 7,7% | 1,04 / 1,59 dtk | 2,09 / 2,90 dtk | 0,56 | 1.153 MB |
| Final baru: `large-v3-turbo` + hotwords | 1 | 7,7% | 4,3% | 166/203 (81,8%) | 14,4% / 4,5% | 1,08 / 1,92 dtk | 2,15 / 3,86 dtk | 0,60 | 1.185 MB |
| Final baru: `large-v3-turbo` + hotwords | 2 | 7,8% | 4,4% | 167/203 (82,3%) | 14,1% / 4,5% | 1,08 / 1,89 dtk | 2,15 / 4,17 dtk | 0,60 | 1.185 MB |

1. WER turun dari 16,3% ke 9,9% (`turbo-ft`) atau 7,7–7,8% (`large-v3-turbo`). Term recall naik dari 63,1% ke 84,7% atau 81,8–82,3%.
2. Error istilah turun lebih banyak daripada error token lain. Di baseline, error istilah 29,9% dan error token lain 11,5%. Di `turbo-ft` keduanya menjadi 12,7% dan 7,7%. Di `large-v3-turbo` keduanya menjadi 14,1–14,4% dan 4,5%.
3. Token istilah adalah token yang cocok dengan daftar istilah rekaman (PLAN 8.4). Sebagian besar berupa istilah Inggris, tetapi daftar Set B juga memuat istilah Indonesia seperti "pita suara" dan "saluran vokal". Token lain sebagian besar kata bahasa Indonesia.
4. Latency kedua kandidat berbeda arah. `turbo-ft` lebih cepat dari baseline, dengan confirmed p90 2,89–2,90 detik dibanding 3,59 detik. `large-v3-turbo` lebih lambat, 3,86–4,17 detik. Partial p50 semua kondisi 0,90–1,08 detik.
5. Biaya hardware naik. VRAM naik dari 481–545 MB ke 1.153–1.185 MB, dan RTF dari 0,34 ke 0,56–0,60. RTF tetap di bawah 1, jadi transkripsi tetap lebih cepat dari waktu nyata.
6. Recall checklist naik dari 49/52 ke 52/52 di kedua kandidat. Rinciannya ada di [E7](#e7-validasi-checklist-t4).

### E2 di Set B: hotwords dan checklist (T2)

Dengan hotwords, checklist menangkap semua 52 konsep di kedua model dan kedua run. Tanpa hotwords, `large-v3-turbo` melewatkan 2 konsep dan `turbo-ft` 1 konsep.

| Model | Hotwords | Run | WER | Term recall | Recall checklist |
| --- | --- | --- | --- | --- | --- |
| `large-v3-turbo` | Tanpa | 1 | 8,1% | 150/203 (73,9%) | 50/52 (96,2%) |
| `large-v3-turbo` | Tanpa | 2 | 8,3% | 150/203 (73,9%) | 50/52 (96,2%) |
| `large-v3-turbo` | Dengan | 1 | 7,7% | 166/203 (81,8%) | 52/52 (100%) |
| `large-v3-turbo` | Dengan | 2 | 7,8% | 167/203 (82,3%) | 52/52 (100%) |
| `turbo-ft` | Tanpa | 1 | 11,1% | 160/203 (78,8%) | 51/52 (98,1%) |
| `turbo-ft` | Tanpa | 2 | 11,1% | 160/203 (78,8%) | 51/52 (98,1%) |
| `turbo-ft` | Dengan | 1 | 9,9% | 172/203 (84,7%) | 52/52 (100%) |
| `turbo-ft` | Dengan | 2 | 9,9% | 172/203 (84,7%) | 52/52 (100%) |

1. Semua konsep yang terlewat ada di sesi kedua p05. Kedua model menulis "race condition" sebagai "risk condition", dan `large-v3-turbo` juga menulis "lock" sebagai "log". Dengan hotwords, kedua konsep itu tercentang.
2. Hotwords juga memperpendek delay terburuk. Tanpa hotwords, "race condition" di kedua sesi p03 tertulis "rest condition" atau "risk condition". Konsep itu baru tercentang 60,6–79,1 detik setelah sebutan pertama, saat disebut lagi. Di run 1 `turbo-ft` dengan hotwords, sebutan pertama tertulis "race condition", dan centangnya menyala 2,0–2,7 detik kemudian.
3. Dengan hotwords, delay terpanjang 15,6–17,9 detik. Itu konsep MSE di sesi kedua p01, yang telat 15,5–17,9 detik di semua kondisi. Di run yang dicek, sebutan pertama "MSE" tertulis "MSI" (`large-v3-turbo` tanpa hotwords) atau hilang (`turbo-ft` dengan hotwords).
4. Term recall naik 7,9–8,4 poin untuk `large-v3-turbo` dan 5,9 poin untuk `turbo-ft`. WER turun 0,3–0,6 poin dan 1,2 poin. Kenaikan term recall ini lebih kecil daripada di Set A, sesuai [Batasan](#batasan) nomor 1.
5. Hotwords menurunkan term recall p02 di kedua model. Dengan `large-v3-turbo`, angkanya turun dari 42 ke 40 dari 64 kemunculan. Dengan `turbo-ft`, turun dari 54 ke 52. Penyebabnya belum dicek.

### E8 di Set B (T7)

Polanya sama dengan Set A. `turbo-ft` menaikkan term recall, tetapi WER-nya lebih tinggi, dengan maupun tanpa hotwords.

| Model | Hotwords | Run | WER | Term recall | Error istilah / lain | Partial p50 / p90 | Confirmed p50 / p90 | RTF |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `large-v3-turbo` | Tanpa | 1 | 8,1% | 150/203 (73,9%) | 21,3% / 4,6% | 1,01 / 1,50 dtk | 2,04 / 2,70 dtk | 0,54 |
| `large-v3-turbo` | Tanpa | 2 | 8,3% | 150/203 (73,9%) | 21,3% / 4,8% | 1,02 / 1,52 dtk | 2,05 / 2,74 dtk | 0,55 |
| `large-v3-turbo` | Dengan | 1 | 7,7% | 166/203 (81,8%) | 14,4% / 4,5% | 1,08 / 1,92 dtk | 2,15 / 3,86 dtk | 0,60 |
| `large-v3-turbo` | Dengan | 2 | 7,8% | 167/203 (82,3%) | 14,1% / 4,5% | 1,08 / 1,89 dtk | 2,15 / 4,17 dtk | 0,60 |
| `turbo-ft` | Tanpa | 1 | 11,1% | 160/203 (78,8%) | 17,5% / 8,0% | 1,04 / 1,59 dtk | 2,13 / 3,21 dtk | 0,54 |
| `turbo-ft` | Tanpa | 2 | 11,1% | 160/203 (78,8%) | 17,5% / 8,0% | 1,04 / 1,59 dtk | 2,12 / 3,21 dtk | 0,54 |
| `turbo-ft` | Dengan | 1 | 9,9% | 172/203 (84,7%) | 12,7% / 7,7% | 1,03 / 1,58 dtk | 2,09 / 2,89 dtk | 0,56 |
| `turbo-ft` | Dengan | 2 | 9,9% | 172/203 (84,7%) | 12,7% / 7,7% | 1,04 / 1,59 dtk | 2,09 / 2,90 dtk | 0,56 |

1. Tanpa hotwords, `turbo-ft` menaikkan term recall dari 73,9% ke 78,8%, tetapi WER naik dari 8,1–8,3% ke 11,1%. Dengan hotwords, term recall naik dari 81,8–82,3% ke 84,7%, tetapi WER naik dari 7,7–7,8% ke 9,9%.
2. Kenaikan WER datang dari token lain. Error token lain `large-v3-turbo` 4,5–4,8%, sedangkan `turbo-ft` 7,7–8,0%. Sebagian berasal dari "proses" yang ditulis "process", 15–19 kali per run `turbo-ft`.
3. Latency di Set B berbeda dari Set A. Dengan hotwords, `turbo-ft` lebih cepat: confirmed p90 2,89–2,90 detik, sedangkan `large-v3-turbo` 3,86–4,17 detik. Tanpa hotwords, `large-v3-turbo` yang lebih cepat: 2,70–2,74 detik dibanding 3,21 detik.
4. Jadi hotwords menaikkan p90 `large-v3-turbo` sekitar 1,1–1,5 detik, tetapi tidak menaikkan p90 `turbo-ft`. Dugaannya, hotwords lebih sering memicu fallback temperature di `large-v3-turbo`. Log replay tidak mencatat fallback, jadi dugaan ini belum dicek.
5. `turbo-ft` kembali memberi angka yang sama persis di kedua run. `large-v3-turbo` berbeda 3–4 error antar-run (154 dan 158 tanpa hotwords, 146 dan 149 dengan hotwords).

WER Set B per pembicara, gabungan dua run:

| Kondisi | p01 | p02 | p03 | p04 | p05 |
| --- | --- | --- | --- | --- | --- |
| `small` | 27,6% | 12,6% | 13,2% | 17,2% | 7,6% |
| `large-v3-turbo` | 12,8% (12,3% / 13,3%) | 6,5% | 8,7% | 5,5% | 7,0% |
| `large-v3-turbo` dengan hotwords | 9,1% (8,9% / 9,4%) | 7,3% (7,3% / 7,4%) | 7,0% | 8,9% | 5,3% |
| `turbo-ft` | 13,1% | 9,2% | 9,5% | 13,0% | 12,3% |
| `turbo-ft` dengan hotwords | 12,6% | 9,7% | 9,2% | 8,9% | 7,6% |

1. p01 punya WER tertinggi di kelima kondisi, sama seperti di Set A.
2. Dengan hotwords, `large-v3-turbo` lebih akurat dari `turbo-ft` untuk p01, p02, p03, dan p05. Untuk p04, WER keduanya sama (8,9%).
3. Hotwords tidak selalu menurunkan WER per pembicara. Dengan `large-v3-turbo`, WER p02 naik dari 6,5% ke 7,3%, dan p04 dari 5,5% ke 8,9%. Penyebabnya belum dicek.

### E7: validasi checklist (T4)

TP adalah konsep yang tercentang dan memang disebut. FP adalah konsep yang tercentang tetapi tidak disebut. FN adalah konsep yang disebut tetapi tidak tercentang. Delay adalah waktu pesan concept diterima dikurangi akhir sebutan pertama di label. p50 dan p90 dihitung dari semua konsep yang tercentang dalam satu run, sama dengan ringkasan yang dicetak `eval/e7.py`. `e7.csv` menyimpan angka per rekaman.

| Kondisi | Run | Presisi | Recall | Delay p50 / p90 |
| --- | --- | --- | --- | --- |
| `small` tanpa hotwords | 1 | 49/49 (100%) | 49/52 (94,2%) | 2,26 / 5,16 dtk |
| `small` tanpa hotwords | 2 | 49/49 (100%) | 49/52 (94,2%) | 2,25 / 5,16 dtk |
| `large-v3-turbo` tanpa hotwords | 1 | 50/50 (100%) | 50/52 (96,2%) | 2,20 / 3,88 dtk |
| `large-v3-turbo` tanpa hotwords | 2 | 50/50 (100%) | 50/52 (96,2%) | 2,21 / 3,92 dtk |
| `large-v3-turbo` dengan hotwords | 1 | 52/52 (100%) | 52/52 (100%) | 2,16 / 3,98 dtk |
| `large-v3-turbo` dengan hotwords | 2 | 52/52 (100%) | 52/52 (100%) | 2,16 / 5,00 dtk |
| `turbo-ft` tanpa hotwords | 1 | 51/51 (100%) | 51/52 (98,1%) | 2,23 / 4,40 dtk |
| `turbo-ft` tanpa hotwords | 2 | 51/51 (100%) | 51/52 (98,1%) | 2,24 / 4,41 dtk |
| `turbo-ft` dengan hotwords | 1 | 52/52 (100%) | 52/52 (100%) | 2,15 / 3,26 dtk |
| `turbo-ft` dengan hotwords | 2 | 52/52 (100%) | 52/52 (100%) | 2,15 / 3,26 dtk |

1. Kedua konfigurasi dengan hotwords menangkap semua konsep yang disebut. Baseline melewatkan 3 dari 52 konsep: cross entropy di sesi pertama p01, dan lock di kedua sesi p05.
2. Delay p50 hampir sama di semua kondisi, 2,15–2,26 detik. Angka ini dekat dengan latency confirmed p50 Set B (2,02–2,15 detik), karena checklist hanya membaca teks confirmed.
3. Delay p90 paling rendah di `turbo-ft` dengan hotwords (3,26 detik) dan paling tinggi di baseline (5,16 detik). `large-v3-turbo` dengan hotwords memberi 3,98 dan 5,00 detik di dua run. Dengan 52 konsep, p90 ditentukan oleh sekitar lima delay terpanjang, jadi angka ini mudah bergeser.
4. Tidak ada centang yang menyala sebelum konsepnya selesai disebut. Delay terpendek 1,23 detik.
5. Presisi 100% belum menguji apa pun. Semua 52 konsep sesi disebut peserta, jadi tidak ada konsep yang bisa tercentang palsu. Untuk menguji presisi, sesi perlu memuat konsep yang tidak dibahas.

## Perbandingan dengan hasil 4 Desember

1. Datanya berubah. p02 direkam ulang di rumah teman, lalu p04 dan p05 ditambahkan. Set A per mic naik dari 8,9 ke 18,0 menit, dan kemunculan istilah dari 223 ke 346.
2. Akurasi Set A naik karena data baru lebih mudah dikenali. WER `large-v3-turbo` turun dari 17,1% ke 9,7%. WER p01 dan p03 tetap 17,8% dan 14,1%, karena rekamannya sama. p02 baru, p04, dan p05 memberi 4,3%, 7,2%, dan 6,4%.
3. Keputusan E1 dan E2 tidak berubah. `large-v3-turbo` tetap model terbaik, dan hotwords tetap dipakai. Kenaikan term recall karena hotwords lebih kecil, yaitu 10,9–12,1 poin, dibanding 16,1–16,6 poin di 12-04.
4. Keputusan E8 berubah. Di 12-04, `turbo-ft` dengan hotwords punya WER hampir sama (13,9% dibanding 14,0–14,2%) dan term recall 6,7–7,2 poin lebih tinggi. Sekarang WER-nya 1,2–1,9 poin lebih tinggi di Set A dan 2,1–2,2 poin di Set B, sedangkan term recall-nya hanya 1,2–2,9 poin lebih tinggi. Keunggulan latency `turbo-ft` di Set A juga hilang.
5. Selisih mic mengecil. Di 12-04, `turbo-ft` dengan hotwords memberi selisih 7,8 poin WER. Sekarang selisihnya 2,6 poin dengan model yang sama, dan 2,4–3,1 poin dengan konfigurasi final.

Urutan lima kondisi yang diuji di kedua set (`medium` tidak diuji di Set B):

| Urutan | WER Set A | WER Set B | Term recall Set A | Term recall Set B |
| --- | --- | --- | --- | --- |
| 1 | `large-v3-turbo` + hotwords (7,7–8,4%) | `large-v3-turbo` + hotwords (7,7–7,8%) | `turbo-ft` + hotwords (87,6%) | `turbo-ft` + hotwords (84,7%) |
| 2 | `turbo-ft` + hotwords (9,6%) | `large-v3-turbo` (8,1–8,3%) | `large-v3-turbo` + hotwords (85,5–86,4%) | `large-v3-turbo` + hotwords (81,8–82,3%) |
| 3 | `large-v3-turbo` (9,7%) | `turbo-ft` + hotwords (9,9%) | `turbo-ft` (80,1%) | `turbo-ft` (78,8%) |
| 4 | `turbo-ft` (11,4%) | `turbo-ft` (11,1%) | `large-v3-turbo` (74,3–74,6%) | `large-v3-turbo` (73,9%) |
| 5 | `small` (24,1–24,3%) | `small` (16,3%) | `small` (57,2–58,4%) | `small` (63,1%) |

1. Urutan term recall sama persis di kedua set.
2. Urutan WER sama di posisi teratas dan terbawah. Yang bertukar hanya `turbo-ft` dengan hotwords dan `large-v3-turbo` tanpa hotwords. Di Set A keduanya hampir sama (209 dan 211–212 error). Di Set B, `large-v3-turbo` tanpa hotwords lebih baik (154–158 dan 188 error).
3. Urutan latency berbeda. Di Set A, confirmed p90 keempat kondisi model besar ada di 3,23–3,41 detik. Di Set B, `large-v3-turbo` dengan hotwords paling lambat (3,86–4,17 detik), bahkan lebih lambat dari `small` (3,59 detik).

## Keputusan konfigurasi final

| Langkah | Keputusan | Dasar |
| --- | --- | --- |
| E1 | `large-v3-turbo` (tetap) | WER 9,7% dan latency confirmed p90 3,23–3,25 detik, terbaik dari tiga model. Term recall `medium` 1,4–2,6 poin lebih tinggi, tetapi WER-nya 3,7–3,9 poin lebih tinggi dan p90-nya sekitar 1 detik lebih lambat |
| E2 | Hotwords dipakai (tetap) | Set A: term recall naik 10,9–12,1 poin dan WER turun 1,3–2,0 poin. Set B: recall checklist naik dari 50/52 ke 52/52, dan term recall naik 7,9–8,4 poin |
| E8 | `large-v3-turbo` tanpa fine-tuning (berubah) | Dengan hotwords, WER `turbo-ft` 1,2–1,9 poin lebih tinggi di Set A, 2,1–2,2 poin di Set B, dan 1,7 poin di mic earphone (E3). Term recall-nya hanya 1,2–2,9 poin lebih tinggi di mic laptop, dan recall checklist sama (52/52) |

Konfigurasi final memakai `ASR_MODEL = "large-v3-turbo"` dengan hotwords dari daftar konsep sesi (`ASR_HOTWORDS = True`). Keduanya sudah menjadi nilai bawaan `config.py`, jadi `config.py` tidak perlu diubah. Model ini juga diunduh faster-whisper dari namanya, sedangkan `turbo-ft` harus dibagikan sendiri.

Konfigurasi ini punya dua kelemahan yang terukur:

1. Latency di Set B lebih tinggi daripada `turbo-ft` dengan hotwords. Confirmed p90-nya 3,86–4,17 detik dibanding 2,89–2,90 detik, dan delay checklist p90 3,98–5,00 detik dibanding 3,26 detik.
2. Hasilnya berubah antar-run: 169 dan 183 error di Set A, serta 146 dan 149 error di Set B. `turbo-ft` memberi angka yang sama persis di setiap run.

Kalau latency di Set B nanti dinilai lebih penting daripada WER, `turbo-ft` dengan hotwords adalah alternatifnya.

## Temuan untuk normalisasi

Normalisasi dibekukan selama uji ulang ini. `eval/normalize.py` dan `VARIANTS` tidak diubah, dan semua angka di atas memakai aturan di commit `6308b45`. Pola di bawah diambil dari daftar substitusi teratas di alignment WER mic laptop, lalu dihitung per run. Pola ini hanya dicatat.

1. Ejaan serapan Indonesia dan Inggris. Yang paling sering adalah "proses" yang ditulis "process": 15–19 kali per run `turbo-ft`, dan tidak pernah di run `large-v3-turbo`. Pasangan lain (rujukan/ASR): sampel/sample (dua arah), transkrip/transcript, koefisien/coefficient, energy/energi, diskriminator/discriminator (dua arah), reference/referens, sistem/system, teks/text, acoustic/akustik, gradien/gradient, hypothesis/hipotesis, calculus/kalkulus, dan formant/forman.
2. Bentuk lisan dan bentuk baku yang belum ada di `VARIANTS`: sebenernya/sebenarnya (dua arah), cuman/cuma, teman/temen, ngubah/mengubah, ngukur/mengukur, ngeakses/mengakses, dan maksa/memaksa. Termasuk juga "spektogram" yang diucapkan p04 dan ditulis "spektrogram" oleh ASR. Karena label memakai "spektogram", kemunculan istilah ini juga terhitung terlewat di term recall.
3. Spasi. ASR menulis "dilock" sebagai "di lock" dan "diunlock" sebagai "di unlock". Sebaliknya, "di reference" di rujukan ditulis "direference". Kata majemuk juga berbeda: milidetik/mili detik, multi layer/multilayer, dan multitasking/multi tasking. Bunyi tiruan "zzz" ditulis "z z z".
4. Mata uang. Di sesi pertama p02, peserta mengucapkan "lima puluh ribu" dan "seratus ribu" tanpa "rupiah". ASR menulis "Rp50.000" dan "Rp100.000", lalu normalisasi mengubah "Rp" menjadi kata "rupiah". Kata itu terhitung sebagai insertion.

Dampak pola ini pada run dengan hotwords:

| Run | Error | WER | Error dari pola | WER tanpa pola |
| --- | --- | --- | --- | --- |
| `e2-turbo-terms-1` | 169 | 7,7% | 35 | 6,1% |
| `e2-turbo-terms-2` | 183 | 8,4% | 35 | 6,8% |
| `e8-ft-terms-1` dan `-2` | 209 | 9,6% | 48 | 7,4% |
| `b-turbo-hot-1` | 146 | 7,7% | 20 | 6,6% |
| `b-turbo-hot-2` | 149 | 7,8% | 20 | 6,8% |
| `b-ft-hot-1` dan `-2` | 188 | 9,9% | 34 | 8,1% |

1. Di semua run `large-v3-turbo` dan `turbo-ft`, pola ini menyumbang 20–48 error per run, atau 1,0–2,2 poin WER.
2. Tanpa pola ini, selisih WER `turbo-ft` dan `large-v3-turbo` dengan hotwords mengecil, tetapi tidak hilang. Di Set A, selisihnya turun dari 1,2–1,9 ke 0,6–1,3 poin. Di Set B, selisihnya turun dari 2,1–2,2 ke 1,3–1,5 poin. Jadi keputusan E8 tetap sama walaupun pola ini dinormalisasi.
3. WER tanpa pola hanya dipakai untuk menilai temuan ini. Angka resminya tetap angka di `results.csv`.

## Batasan

1. Hotwords Set A berisi istilah yang sama dengan istilah yang dihitung term recall. Jadi kenaikan term recall di Set A cenderung lebih besar daripada saat aplikasi dipakai. Hotwords Set B berasal dari daftar konsep sesi, jadi lebih dekat ke pemakaian nyata. Kenaikan term recall karena hotwords 7,5–12,1 poin di Set A dan 5,9–8,4 poin di Set B.
2. Datanya kecil: lima peserta, 18,0 menit per mic di Set A, dan 17,4 menit di Set B. Selisih yang lebih kecil dari sekitar 1 poin WER belum bisa dianggap nyata. Checklist hanya mencakup 52 konsep, jadi satu konsep bernilai 1,9 poin recall.
3. Set B p02 dan p05 direkam di tempat tenang. p01, p03, dan p04 direkam di ruang diskusi dengan noise ringan.
4. Label Set B berasal dari draf Whisper large-v3 tanpa hotwords, lalu dikoreksi manusia. Daftar istilah Set B diusulkan Claude, lalu dicek manusia. Draf dari Whisper bisa membuat label condong ke ejaan model dasar. Rujukan Set A berasal dari naskah, bukan dari ASR, dan hasil E8-nya searah dengan Set B.
5. Presisi checklist belum teruji, karena semua konsep sesi disebut peserta.
6. Setiap kondisi baru dua run. `turbo-ft` di semua kondisi dan `small` di Set B memberi akurasi yang sama persis di kedua run. Kondisi lain berbeda 1–14 error antar-run.
7. Run 1 untuk Set B, E1, dan E2 berjalan malam hari, dan run E3 konfigurasi final sore hari. Run lainnya berjalan pagi sampai siang karena restart Windows Update. Clock GPU sama di semua run. Untuk kondisi yang run 1-nya malam hari, confirmed p90 run 2 berselisih −0,23 sampai +0,31 detik dari run 1. Dua selisih terbesar ada di kondisi yang jumlah error-nya juga berubah antar-run, yaitu `small` di Set A dan `large-v3-turbo` dengan hotwords di Set B.
8. Di E3 konfigurasi final, kedua mic diukur di run yang berbeda. Clock GPU-nya sama, tetapi perbandingan latency antar-mic tidak sekuat di E3 `turbo-ft`, yang mengukur kedua mic dalam run yang sama.
9. Set A berupa bacaan naskah, sedangkan Set B berupa penjelasan spontan.
10. Windows tidak melaporkan VRAM per proses, jadi yang diukur adalah VRAM total GPU.

## Perintah

Jalankan dari Git Bash di root repo, dengan charger tersambung dan mode Performance. Uji ulang ini memakai skrip yang membungkus setiap panggilan dengan log, batas waktu, dan catatan kegagalan. Perintah intinya ada di bawah. Putaran 1 menjalankan semua kondisi, Set B lebih dulu, lalu putaran 2 mengulanginya. Seluruh run butuh sekitar 8 jam. E3 konfigurasi final dijalankan sesudahnya, selama sekitar 37 menit.

```bash
PY=backend/.venv/Scripts/python.exe
FT=finetune/models/turbo-ft

# Run 12-04 dipindah dulu. Log p02 lama memakai file_id yang tidak ada lagi di metadata.csv,
# jadi metrics.py akan berhenti dengan KeyError. Baris lamanya juga dihapus dari results.csv.
mkdir -p eval/runs/_arsip-2026-12-04
for i in 1 2; do
  for r in e1-small e1-medium e1-turbo e2-turbo-terms e8-ft e8-ft-terms e3-ft-terms; do
    mv eval/runs/$r-$i eval/runs/_arsip-2026-12-04/
  done
done
grep -Ev '^(e1-(small|medium|turbo)|e2-turbo-terms|e8-ft|e8-ft-terms|e3-ft-terms)-[12],' eval/results/results.csv \
  > results.tmp && mv results.tmp eval/results/results.csv

# Set B: setiap rekaman diputar dengan daftar konsep sesinya sendiri (kolom sesi di metadata.csv).
mapfile -t SETB < <(tr -d '\r' < eval/data/metadata.csv | awk -F, '$2 == "B" {print $1, $10}' | sort)
set_b() {
  local run=$1 id sesi; shift
  for entry in "${SETB[@]}"; do
    read -r id sesi <<< "$entry"
    $PY eval/replay.py --run "$run" "$@" --concepts "eval/data/sesi/$sesi.json" "eval/data/$id.wav"
  done
}

for i in 1 2; do
  set_b b-small-$i     --set ASR_MODEL=small          --set ASR_HOTWORDS=False
  set_b b-turbo-$i     --set ASR_MODEL=large-v3-turbo --set ASR_HOTWORDS=False
  set_b b-turbo-hot-$i --set ASR_MODEL=large-v3-turbo --set ASR_HOTWORDS=True
  set_b b-ft-$i        --set ASR_MODEL=$FT            --set ASR_HOTWORDS=False
  set_b b-ft-hot-$i    --set ASR_MODEL=$FT            --set ASR_HOTWORDS=True

  # E1. large-v3-turbo menjadi run e1-turbo-<i>.
  for m in small medium large-v3-turbo; do
    $PY eval/replay.py --run e1-${m/large-v3-/}-$i --set ASR_MODEL=$m eval/data/A_p0*_laptop_*.wav
  done
  # E2, E8, dan E3 di Set A.
  $PY eval/replay.py --run e2-turbo-terms-$i --set ASR_MODEL=large-v3-turbo --terms eval/data/A_p0*_laptop_*.wav
  $PY eval/replay.py --run e8-ft-$i --set ASR_MODEL=$FT eval/data/A_p0*_laptop_*.wav
  $PY eval/replay.py --run e8-ft-terms-$i --set ASR_MODEL=$FT --terms eval/data/A_p0*_laptop_*.wav
  $PY eval/replay.py --run e3-ft-terms-$i --set ASR_MODEL=$FT --terms eval/data/A_p0*_*.wav
done

# E3 dengan konfigurasi final, setelah keputusan E8 berubah. Hanya mic earphone, karena
# mic laptop dengan konfigurasi ini sama persis dengan run e2-turbo-terms-<i>.
for i in 1 2; do
  $PY eval/replay.py --run e3-turbo-terms-$i --set ASR_MODEL=large-v3-turbo --terms eval/data/A_p0*_earphone_*.wav
done

# E7. Checklist Set B dibanding anotasi, ditulis ke eval/results/e7.csv.
for i in 1 2; do
  for r in b-small b-turbo b-turbo-hot b-ft b-ft-hot; do
    $PY eval/e7.py $r-$i
  done
done
```
