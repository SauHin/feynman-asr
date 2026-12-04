# Panduan sesi, lembar observasi, dan wawancara

Draf untuk peneliti. Dasarnya PLAN 9. Satu sesi per peserta, sekitar 45 menit (perkiraan). Sesi ini menghasilkan Set A dan Set B sekaligus.

## Syarat peserta

- Mahasiswa Computer Science BINUS yang sedang mengambil mata kuliah dengan topik yang bisa dijelaskan.
- Bukan anggota tim. Tim terdiri dari tiga orang dengan ID s01 sampai s04, karena s01 dan s03 adalah orang yang sama. Mereka sudah tahu cara pakai aplikasi, jadi tidak bisa menguji panduan di dalamnya. Suara mereka juga ikut dilatih di `turbo-ft`, sehingga hasil ASR mereka harus dilaporkan terpisah (PLAN 8.8).

## Persiapan sebelum setiap peserta

- [ ] Laptop tersambung ke charger dan memakai mode Performance. Di mode lain, daya GPU dibatasi sekitar 15 W, sehingga latency yang dialami peserta tidak sesuai dengan sistem sebenarnya.
- [ ] Backend dan frontend menyala, dan `SESSION_SAVE = True` di `backend/config.py`.
- [ ] Chrome membuka http://localhost:5173 di tab baru. Tab peserta sebelumnya sudah ditutup.
- [ ] Mic laptop dipakai, dan pemrosesan suara Windows (*noise suppression*, *echo cancellation*) mati (PLAN 8.3).
- [ ] Sisa kuota harian Gemini cukup. Satu peserta memakai sekitar 3 panggilan: 1 ekstraksi konsep dan 2 feedback. Tombol coba lagi menambah panggilan. Batas harian: [perlu data].
- [ ] iPad terisi daya dan membuka dua naskah Task 1 peserta ini, sesuai pembagian di [naskah-dan-topik.md](naskah-dan-topik.md), serta tab ringkasan Set B.
- [ ] File ringkasan `.md` kelima topik ada di `Desktop\Materi Task 2`. Peserta p02 dan p05 tidak ditawari topik 1, karena mereka sudah membaca naskah cpu-scheduling di Task 1.
- [ ] Earphone tercolok, dan `eval/record_mics.py --list` sudah dicek untuk nomor mic laptop dan earphone.
- [ ] Link Google Forms kuesioner siap.

## Alur sesi

| Langkah | Waktu | Yang dilakukan |
| --- | --- | --- |
| Consent | 5 menit | Peneliti menjelaskan isi `consent.md`, lalu peserta menyetujuinya secara lisan. Peneliti memberi kode peserta |
| Task 1 | 6 menit | Peserta membaca dua naskah dari iPad. Peneliti merekam dengan `eval/record_mics.py`, mic laptop dan earphone sekaligus, di luar aplikasi. Setelah itu earphone dicabut |
| Task 2 | 15–18 menit | Memilih topik, membaca ringkasan di iPad sekitar 5 menit, menutup iPad, mengunggah file `.md` topiknya di aplikasi, menjelaskan 2–4 menit, membaca feedback |
| Task 3 | 6–8 menit | Membaca ringkasan lagi, menutup iPad, lalu menjelaskan topik yang sama sekali lagi |
| Kuesioner | 5 menit | Google Forms |
| Wawancara | 5–10 menit | Pertanyaan di bagian akhir dokumen ini |

Task 1 direkam di luar aplikasi, supaya Task 2 menjadi kontak pertama peserta dengan aplikasi. Dengan begitu, observasi panduan dalam aplikasi tidak terganggu.

## Aturan peneliti

Sampaikan tugas dengan kalimat yang sama untuk semua peserta:

- Task 1: "Tolong bacakan naskah ini dengan suara keras, dengan kecepatan biasa."
- Task 2: "Pilih satu topik dari daftar ini, lalu baca ringkasannya. Setelah iPad ditutup, pakai aplikasi ini untuk latihan menjelaskannya selama 2–4 menit dengan kata-katamu sendiri. Unggah file ringkasan topikmu di aplikasi."
- Task 3: "Baca feedback-nya dan ringkasannya lagi. Setelah iPad ditutup, jelaskan topik yang sama sekali lagi."

iPad ditutup selama peserta menjelaskan. Peserta melihat checklist di aplikasi, bukan ringkasan, dan ucapannya tetap spontan.

Selama task:

- Jangan menjelaskan cara pakai aplikasi. Kalau peserta bertanya, jawab: "Coba ikuti petunjuk di aplikasinya dulu, ya."
- Kalau peserta macet lebih dari 60 detik di langkah yang sama, peneliti boleh membantu. Catat setiap bantuan, karena bantuan berarti panduan gagal di titik itu.
- Saat setup dan saat membaca feedback, minta peserta menyuarakan apa yang dipikirkannya. Jangan minta ini saat menjelaskan, karena ucapannya ikut masuk ke rekaman.
- Catat jam saat peserta menekan Mulai, sampai detik, dari jam laptop. Nama file sesi di `eval/data/sesi/` diawali tanggal dan jam yang sama, misalnya `20261018-140322-a3f9`.

## Lembar observasi

Satu lembar per peserta. Cetak, atau isi langsung di laptop kedua.

Lembar ini hanya mencatat hal yang tidak terekam otomatis. Durasi bicara, transkrip, waktu tunggu feedback, dan daftar konsep sudah tersimpan di log sesi (`eval/data/sesi/`).

| Data | Isi |
| --- | --- |
| Kode peserta dan topik | |
| Jam Mulai Task 2 dan Task 3 | __:__:__ dan __:__:__ (untuk mencocokkan id sesi) |

Kata yang dibaca berbeda dari naskah di Task 1 tidak dicatat di sini. Tim mengeceknya dari rekaman, dengan cara yang sama seperti rekaman fine-tuning.

| Yang diamati | Catatan |
| --- | --- |
| Macet atau bingung: di layar mana, dan berapa lama | |
| Bantuan dari peneliti: berapa kali, dan di langkah mana | |
| Reaksi terhadap checklist saat menjelaskan | (kutip komentar spontan) |
| Reaksi terhadap feedback: dibaca semua, sebagian, atau dilewati | (kutip komentar spontan) |
| Masalah yang terlihat: istilah salah, transkrip terlambat, atau error | |

Saat menganalisis, kelompokkan setiap catatan ke kategori di panduan mata kuliah bagian 7. Kategorinya: usability, recognition, latency, interaksi membingungkan, fitur berguna, fitur kurang, dan kepuasan.

## Wawancara (5–10 menit)

Ajukan pertanyaan terbuka. Jangan menyarankan jawaban, dan catat kutipan apa adanya. Kalau ada kejadian di lembar observasi, tanyakan juga. Contoh: "Tadi kamu berhenti cukup lama di layar setup. Apa yang kamu cari?"

Wawancara dilakukan setelah kuesioner dan tidak mengulang isinya. Kuesioner mengukur seberapa baik, wawancara menggali kenapa.

1. Bagian mana dari aplikasi ini yang paling membantu? Kenapa?
2. Ada bagian yang membingungkan saat kamu memakai aplikasi? Kalau di lembar observasi ada titik macet, tanyakan juga.
3. Fitur apa yang menurutmu kurang?
4. Untuk setiap nilai 1 atau 2 di kuesioner: "Tadi kamu memberi nilai rendah untuk [pernyataan]. Boleh cerita kenapa?" Lewati kalau tidak ada nilai rendah.
5. Kenapa kamu memilih jawaban harga tadi?

Jawaban pertanyaan 4 dicek dengan data teknis (PLAN 9):

| Nilai rendah di | Dicek dengan |
| --- | --- |
| A2 (transkrip cepat) | Latency per kata dari log sesi (`eval/metrics.py`) |
| A3 (transkrip akurat) | Term recall dan WER token istilah rekaman peserta itu |
| A4 (checklist membantu) | Pesan concept di log sesi dan anotasi konsep: centang tepat waktu, terlambat, atau salah |
| A7 (feedback sesuai) | Transkrip dan log sesi: apakah feedback yang dianggap salah berasal dari salah dengar ASR |

## Setelah setiap sesi

1. Cocokkan jam mulai Task 2 dan Task 3 dengan nama file di `eval/data/sesi/`, lalu tulis id sesinya di lembar observasi.
2. Lengkapi catatan observasi pada hari yang sama, selagi masih ingat.
3. Lanjutkan ke cek rekaman Set A dan Set B (`cek-rekaman.md`).
