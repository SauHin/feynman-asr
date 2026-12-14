# Empur (Feynman Speech Coach)

Empur adalah aplikasi web untuk berlatih menjelaskan satu konsep secara lisan. Contohnya, user menjelaskan *backpropagation* selama 2–5 menit. Whisper menulis transkripnya secara *real-time* di laptop. Setelah sesi, user melihat konsep yang terlewat dan bagian yang kurang lancar.

Project ini adalah final project mata kuliah COMP6822001 Speech Recognition di BINUS University. README ini masih sementara.

## Showreel

[![Showreel Empur](https://img.youtube.com/vi/IcO9DE_Yo7w/maxresdefault.jpg)](https://youtu.be/IcO9DE_Yo7w)

## Screenshot

Semua screenshot di bawah masih memakai *mock data*.

| Beranda | Pilih topik |
| --- | --- |
| ![Beranda](docs/screenshots/1-beranda.png) | ![Pilih topik](docs/screenshots/2-setup.png) |
| Sesi live | Feedback |
| ![Sesi live](docs/screenshots/3-live.png) | ![Feedback](docs/screenshots/4-feedback.png) |

## Latar belakang

Metode Feynman adalah teknik belajar dengan cara menjelaskan konsep memakai bahasa sederhana. Bagian yang macet saat dijelaskan biasanya bagian yang belum dipahami.

Masalahnya, belajar sendiri dengan metode ini tidak memberi *feedback*. Tidak ada yang memberi tahu konsep mana yang terlewat atau istilah mana yang dipakai tanpa dijelaskan.

## Cara kerja

Satu sesi punya empat tahap:

1. Pilih topik. User mengetik topik, lalu aplikasi menyusun 4–8 konsep kunci sebagai *checklist*.
2. Jelaskan. User bicara ke mic. Transkrip muncul di layar selama user bicara, dan *checklist* berubah saat konsep dibahas.
3. Cek feedback. Setelah Stop, user melihat cakupan konsep dan metrik kelancaran, misalnya jumlah jeda dan *filler*.
4. Jelaskan ulang dengan daftar konsep yang sama, lalu bandingkan hasilnya.

## Arsitektur

```
Browser (mic)  --PCM 16 kHz-->  FastAPI /ws/transcribe  -->  faster-whisper (GPU)
               <---- JSON -----   transcript, status
```

### Keputusan desain

- ASR berjalan lokal. Aturan mata kuliah melarang API *speech recognition* eksternal. Akibatnya, audio user juga tidak pernah keluar dari laptop.
- Whisper bukan model *streaming*, jadi server memakai aturan *LocalAgreement-2*. *LocalAgreement-2* adalah aturan untuk memutuskan kata mana yang sudah pasti. Setiap 1 detik, server mentranskrip ulang seluruh *buffer* audio. Kata yang sama di dua hasil berturut-turut menjadi *confirmed*. Kata lainnya tetap *partial* dan masih bisa berubah.
- *Buffer* dipotong setelah lebih dari 15 detik. Tanpa pemotongan, waktu transkripsi ikut naik seiring panjang sesi, karena seluruh *buffer* ditranskrip ulang setiap detik.
- VAD (*voice activity detection*) membuang bagian hening sebelum audio masuk ke Whisper. Tanpa VAD, Whisper menambahkan "Terima kasih." di akhir rekaman pilot, padahal kalimat itu tidak diucapkan.
- Frontend tidak mengakses WebSocket langsung. Semua data transkrip lewat interface `TranscriptSource`. Karena itu, UI bisa dikembangkan dengan *mock data* sebelum backend selesai.
- Gemini hanya membaca teks transkrip setelah sesi, untuk menilai isi penjelasan. Metrik yang bisa dihitung dari suara, seperti jeda dan *speech rate*, tetap dihitung lokal.

### Tech stack

| Bagian | Teknologi |
| --- | --- |
| ASR | faster-whisper `large-v3-turbo`, `int8_float16`, Silero VAD |
| Backend | Python 3.12, FastAPI, WebSocket |
| Frontend | React, Vite, TypeScript, Tailwind |
| Analisis isi | Gemini |
| Evaluasi | jiwer untuk WER dan CER |
| Video | Remotion |

## Hasil eksperimen

Uji ulang 14 Desember 2026 memakai rekaman lima peserta (p01–p05), dengan dua run per kondisi. Set B berisi 10 penjelasan spontan di aplikasi dengan mic laptop, total 17,4 menit, jadi paling mirip pemakaian nyata. Hardware-nya RTX 3050 Laptop 6 GB dengan charger tersambung dan mode Performance.

*Word error rate* (WER) adalah persentase kata yang salah dibandingkan transkrip rujukan. *Term recall* adalah persentase istilah teknis yang tertulis benar di transkrip. *Hotwords* adalah daftar istilah dari konsep sesi yang diberikan ke Whisper supaya lebih mudah dikenali. Checklist menghitung konsep yang tercentang dari 52 konsep yang disebut peserta.

| Konfigurasi di Set B | WER | Term recall | Checklist |
| --- | --- | --- | --- |
| Baseline `small` tanpa *hotwords* | 16,3% | 63,1% | 49/52 |
| `large-v3-turbo` dengan *hotwords* (final) | 7,7–7,8% | 81,8–82,3% | 52/52 |

Temuan:

- Konfigurasi final menurunkan WER dari 16,3% ke 7,7–7,8%, dan semua 52 konsep yang disebut peserta tercentang.
- Model hasil *fine-tuning* (`turbo-ft`) tidak dipakai. Dengan *hotwords*, WER-nya 9,9% di Set B, lebih tinggi dari `large-v3-turbo`.
- Mic earphone lebih akurat. Di Set A, WER mic earphone 5,3%, sedangkan mic laptop 7,7–8,4%.

Detail lengkapnya ada di [docs/eksperimen/2026-12-15-uji-ulang-lengkap.md](docs/eksperimen/2026-12-15-uji-ulang-lengkap.md).

## Status

- [x] Transkripsi *streaming* dari mic ke server Whisper lokal
- [x] Replay rekaman ke pipeline *streaming* untuk menghitung WER, CER, *term recall*, dan *latency*
- [x] UI empat layar, termasuk ekstraksi konsep dari topik dan materi (PDF, PPTX, TXT, MD) dengan Gemini.
- [x] Pipeline *fine-tuning* LoRA untuk Whisper. Data rekamannya masih dikumpulkan.
- [x] Metrik kelancaran live dan analisis isi dengan Gemini. Kalau Gemini gagal, aplikasi memakai *feedback* lokal.
- [x] *Checklist* konsep live dengan dua status, belum dan dibahas, serta *hotwords* dari daftar konsep
- [x] Eksperimen resmi dan user testing dengan minimal 5 user

## Unduh

Empur versi unduhan berjalan di Windows 10 dan 11 (64-bit). Paketnya Rp100.000 untuk satu tahun, dibayar di depan lewat transfer bank. Kode langganan dikirim setelah transfer masuk.

1. Unduh zip Empur dari halaman [Releases](https://github.com/SauHin/feynman-asr/releases), lalu ekstrak.
2. Buka `Empur.exe`. Kalau Windows menampilkan "Windows protected your PC", klik "More info", lalu "Run anyway". Peringatan ini muncul karena exe belum punya tanda tangan digital.
3. Tunggu sampai browser terbuka. Pemakaian pertama mengunduh model suara sekitar 1,6 GB.
4. Belum beli? Klik "Tes laptopmu dulu, gratis", lalu bicara selama 30 detik. Empur menilai apakah laptopmu cukup cepat untuk transkrip live. Tes ini tidak butuh kode dan tidak memakai Gemini.
5. Masukkan kode langgananmu.

Biarkan jendela konsol terbuka selama memakai Empur. Tutup jendela itu untuk keluar.

Syarat:

- GPU NVIDIA. Di RTX 3050 Laptop 6 GB dengan charger tersambung dan mode Performance, Empur memakai VRAM paling banyak 1.217 MB. Transkripsinya butuh 60–65% durasi audio.
- Kata pertama tampil sekitar 1,1 detik setelah diucapkan. Kata dikunci sekitar 2,2 detik setelah diucapkan, dan 90% kata sudah dikunci dalam 4,2 detik. Centang checklist muncul sekitar 2,2 detik setelah konsep disebut.
- Tanpa GPU NVIDIA, Empur tetap jalan di CPU, tetapi tidak real time. Di Ryzen 7 8845HS dengan 8 thread, transkripsinya lebih lama dari durasi audio, dan 10% kata baru dikunci lebih dari 44 detik setelah diucapkan.
- Ruang kosong sekitar 3 GB: 1,2 GB untuk aplikasi dan 1,6 GB untuk model.
- Internet, untuk unduhan model pertama, cek langganan, dan feedback Gemini.

Saran:

- Pakai earphone yang ada mic-nya kalau ada. Di uji kami, WER mic earphone 5,3%, sedangkan mic laptop 7,7–8,4%.
- Sambungkan charger dan pilih mode performa di laptop. Mode senyap atau hemat baterai menurunkan clock GPU, jadi transkrip bisa lebih telat.

## Setup

Requirements: GPU NVIDIA, Python 3.12, dan Node.js. CUDA Toolkit tidak perlu diinstal, karena cuBLAS ikut terpasang lewat pip. Perintah di bawah untuk Windows dengan Git Bash.

Backend:

```bash
python -m venv backend/.venv
backend/.venv/Scripts/pip install -r backend/requirements.txt
backend/.venv/Scripts/python -m uvicorn app:app --app-dir backend --port 8000
```

Saat pertama dijalankan, faster-whisper mengunduh model dari Hugging Face. Semua parameter ada di `backend/config.py`. Kalau VRAM tidak cukup, ganti `ASR_MODEL` ke `small`. Model ini hanya butuh 385 MB di pilot.

Frontend:

```bash
npm --prefix frontend install
npm --prefix frontend run dev
```

Buka `http://localhost:5173`. Untuk fitur Gemini, salin `.env.example` menjadi `.env`, lalu isi `GEMINI_API_KEY`.

Testing:

```bash
backend/.venv/Scripts/python -m pytest backend eval finetune
npm --prefix frontend test
node --test proxy/*.test.mjs
```

Build `Empur.exe`. `WORKER_URL` di `backend/config.py` harus berisi alamat Worker yang aktif (lihat `proxy/README.md`).

```bash
npm --prefix frontend run build
backend/.venv/Scripts/pyinstaller packaging/empur.spec --noconfirm --distpath packaging/dist --workpath packaging/build
```

Hasilnya ada di `packaging/dist/Empur`. Zip folder itu, lalu unggah ke GitHub Releases.

## Struktur folder

| Folder | Isi |
| --- | --- |
| `backend/` | Server FastAPI dan pipeline ASR *streaming* |
| `frontend/` | Aplikasi React |
| `eval/` | Replay rekaman, normalisasi teks, dan perhitungan metrik |
| `finetune/` | Pipeline *fine-tuning* LoRA dan notebook Colab |
| `video/` | Video promo dan showreel |
| `docs/` | Rencana project, hasil eksperimen, dan wireframe |

Rencana lengkap project ada di [docs/PLAN.md](docs/PLAN.md).
