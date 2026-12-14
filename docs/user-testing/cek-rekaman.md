# Cek rekaman Set A dan Set B

Panduan ini untuk pengecek transkrip. Caranya sama dengan cek potongan data fine-tune: dengarkan potongan pendek, perbaiki teksnya di CSV, lalu ubah statusnya. Hasilnya menjadi kunci jawaban untuk mengukur akurasi ASR (F, E1–E3, E8) dan checklist (E7).

Kerjakan di laptop peneliti. Jangan menyalin audio ke laptop lain, Google Drive, atau layanan online, karena consent peserta menyatakan audio tetap di laptop peneliti.

## Pembagian kerja

| Bagian | Siapa |
| --- | --- |
| Membuat draf dan potongan audio | Peneliti, dengan `eval/cek_rekaman.py buat` |
| Mendengar dan mengoreksi `segments.csv` | Pengecek |
| Daftar istilah Set B | Otomatis. `buat` mengambil nama dan alias konsep dari log sesi, lalu `rakit` hanya menulis istilah yang muncul di transkrip yang sudah dicek |
| Merakit file label | Peneliti, dengan `eval/cek_rekaman.py rakit` |

## Folder kerja

Setiap rekaman punya satu folder di `eval/data/cek/<file_id>/`:

| File | Isi |
| --- | --- |
| `001.wav`, `002.wav`, ... | Potongan audio, masing-masing beberapa detik |
| `segments.csv` | Satu baris per potongan. Inilah yang kamu koreksi |
| `terms.txt` | Set B saja. Calon daftar istilah teknis. Jangan diubah |
| `words.json` | Set B saja. Waktu kata dari draf. Jangan diubah |

Nama folder diawali `A_` untuk Set A (membaca naskah) dan `B_` untuk Set B (penjelasan spontan). Untuk Set A, hanya rekaman earphone yang punya folder. Rekaman laptop berisi bacaan yang sama, jadi hasil cekmu dipakai untuk keduanya.

## Cara mengecek

Buka `segments.csv` di VS Code atau Notepad. Jangan buka dengan Excel, karena Excel bisa merusak format file.

| Kolom | Isi | Boleh diubah? |
| --- | --- | --- |
| `file` | Nama file audio potongan | Tidak |
| `status` | `cek` atau `ok` | Ya |
| `note` | Catatan dari skrip, atau catatanmu sendiri | Ya |
| `text` | Teks yang diucapkan | Ya |
| `asr_text` | Set A saja: transkrip draf, hanya pembanding | Tidak |
| `start`, `end` | Posisi potongan di rekaman asli, dalam detik | Tidak |

Untuk setiap potongan:

1. Putar file audionya. Klik file `.wav` di VS Code, atau double-click di File Explorer.
2. Bandingkan yang kamu dengar dengan kolom `text`.
3. Perbaiki `text` supaya sama persis dengan yang diucapkan.
4. Ubah status menjadi `ok`.

Dengarkan semua potongan, termasuk yang statusnya sudah `ok`.

- **Set A:** `text` berisi kalimat naskah. Potongan yang draf ASR-nya jauh berbeda dari naskah diberi status `cek`. Bagian lain diberi `ok`, tetapi peserta tetap bisa salah baca satu kata tanpa tertandai.
- **Set B:** `text` berisi transkrip draf dari model ASR, dan semua potongan berstatus `cek`. Draf ini sering salah di istilah Inggris, jadi jangan percaya draf.

Tidak ada status `buang`. Rekaman dievaluasi utuh, jadi setiap potongan harus punya teks. Kalau ada kata yang tidak jelas, tulis tebakan terbaikmu, lalu tulis `kurang jelas` di `note`.

### Aturan menulis `text`

- Tulis persis yang diucapkan, termasuk kalimat yang diulang atau tidak selesai.
- Tulis filler leksikal seperti "jadi", "nah", "kayak", dan "gitu", karena kata ini ikut dihitung.
- Jangan tulis suara ragu seperti "eee" atau "emm".
- Kata tidak baku ditulis sesuai ucapan, misalnya "kek" dan "dapet". Jangan dibakukan menjadi "kayak" atau "dapat".
- Kalau peserta salah ucap lalu mengoreksi, tulis keduanya. Contoh: "25 detik eh milidetik". "eh" boleh ditulis atau tidak, karena `eval/normalize.py` membuangnya.
- Angka boleh ditulis dengan digit atau kata. `eval/normalize.py` mengubah keduanya menjadi digit sebelum WER.
- Satuan ditulis dalam bentuk baku, misalnya "milidetik", bukan "mili detik".
- Istilah Inggris ditulis dengan ejaan Inggris yang benar. Contoh: "weight-nya", bukan "wetnya".
- Singkatan ditulis dengan huruf besar, misalnya HMM, PCB, dan MSE.
- Kalau `text` berisi koma, teksnya ada di dalam tanda kutip `"..."`. Jangan hapus tanda kutipnya.
- Satu kata yang terpotong di batas dua potongan cukup ditulis di salah satu potongan.

### Selesai kalau

Peneliti menjalankan perintah ini, dan rekamanmu tertulis `siap`:

```powershell
backend/.venv/Scripts/python.exe eval/cek_rekaman.py check
```

## Untuk peneliti

### Membuat draf

Daftarkan rekaman di `eval/data/metadata.csv` dulu. Rekaman Set B wajib punya kolom `sesi`. Lalu jalankan dari root repo:

```powershell
backend/.venv/Scripts/python.exe eval/cek_rekaman.py buat
```

Perintah ini membuat folder untuk semua rekaman A dan B yang belum punya folder. Run pertama mengunduh model large-v3, sekitar 3 GB. Draf memakai large-v3 tanpa hotwords, bukan model aplikasi, supaya kesalahan sistem yang dievaluasi tidak ikut masuk ke kunci jawaban.

Folder yang sudah ada tidak ditimpa. Untuk membuat ulang satu draf, hapus foldernya dulu. Hasil cek di folder itu ikut hilang.

### Konsep (Set B)

Tidak ada yang perlu diisi. `rakit` membaca daftar konsep dari log sesi. Lalu skrip mencari nama dan alias setiap konsep di transkrip yang sudah dicek, dan mencatat waktu sebutan pertamanya. `eval/e7.py` membandingkan waktu ini dengan saat checklist aplikasi menyala.

Kalau nama dan alias sebuah konsep tidak ditemukan, `rakit` menuliskannya di layar. Konsep itu dihitung tidak disebut, jadi centang aplikasi untuk konsep itu dihitung salah (FP) di E7.

Kadang peserta menyebut konsep dengan bentuk lain, misalnya "spektogram" untuk Spectrogram. Untuk kasus ini, buat `sebutan.txt` di folder rekaman itu. Tulis satu sebutan per baris dengan format `concept_id: sebutan`, misalnya `spectrogram: spektogram`. Ambil `concept_id` dari kolom pertama `<file_id>.concepts.csv`. Lalu jalankan `rakit` lagi.

### Merakit label

```powershell
backend/.venv/Scripts/python.exe eval/cek_rekaman.py rakit
```

| File di `eval/data/` | Dari | Dipakai oleh |
| --- | --- | --- |
| `<file_id>.ref.txt` | Gabungan `text` semua potongan. Set A ditulis untuk semua mic | `eval/metrics.py` (WER, term recall) |
| `<file_id>.terms.txt` | `terms.txt` (Set B) | `eval/metrics.py` (term recall) |
| `<file_id>.concepts.csv` | Waktu sebutan pertama tiap konsep (Set B) | `eval/e7.py` |

`VARIANTS` di `eval/normalize.py` sudah menyamakan bentuk lisan yang umum, misalnya `pake`, `kalo`, `udah`, dan `kek`. Sebelum menghitung WER, cari kata tidak baku lain yang sering muncul di transkrip, lalu tambahkan ke daftar itu.

`rakit` melewati rekaman yang masih punya potongan berstatus selain `ok`. `rakit` boleh dijalankan berkali-kali. Setiap kali, file label ditulis ulang dari folder cek.

Catat di `AI_LOG.md` bahwa draf transkrip dibuat Whisper large-v3, dan bahwa daftar istilah diusulkan Claude.
