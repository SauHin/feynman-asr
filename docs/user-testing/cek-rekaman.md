# Cek rekaman Set A dan Set B

Panduan ini untuk pengecek transkrip. Caranya sama dengan cek potongan data fine-tune: dengarkan potongan pendek, perbaiki teksnya di CSV, lalu ubah statusnya. Hasilnya menjadi kunci jawaban untuk mengukur akurasi ASR (F, E1–E3, E8) dan checklist (E7).

Kerjakan di laptop peneliti. Jangan menyalin audio ke laptop lain, Google Drive, atau layanan online, karena consent peserta menyatakan audio tetap di laptop peneliti.

## Pembagian kerja

| Bagian | Siapa |
| --- | --- |
| Membuat draf dan potongan audio | Peneliti, dengan `eval/cek_rekaman.py buat` |
| Mendengar dan mengoreksi `segments.csv` | Pengecek |
| Mengoreksi `terms.txt` (Set B) | Claude mengusulkan dari transkrip yang sudah dicek, lalu pengecek mencoret yang salah |
| Mengisi `konsep.csv` (Set B) | Peneliti |
| Merakit file label | Peneliti, dengan `eval/cek_rekaman.py rakit` |

## Folder kerja

Setiap rekaman punya satu folder di `eval/data/cek/<file_id>/`:

| File | Isi |
| --- | --- |
| `001.wav`, `002.wav`, ... | Potongan audio, masing-masing beberapa detik |
| `segments.csv` | Satu baris per potongan. Inilah yang kamu koreksi |
| `konsep.csv` | Set B saja. Diisi peneliti, jangan diubah pengecek |
| `terms.txt` | Set B saja. Daftar istilah teknis |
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
- Angka ditulis dengan digit, misalnya "25", bukan "dua puluh lima". Whisper biasanya menulis digit, dan normalisasi tidak menyamakan digit dengan kata.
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

### Mengisi konsep (Set B)

Isi `konsep.csv` setelah transkrip selesai dicek, dan sebelum membuka feedback Gemini, checklist sesi, atau hasil E7. Hasil sistem bisa membuatmu ikut menilai sama dengan sistem.

| Kolom | Isi |
| --- | --- |
| `concept_id`, `name`, `aliases` | Dari log sesi. Jangan diubah |
| `status` | `not_covered`, `mentioned`, `explained_correct`, atau `explained_incorrect` |
| `sebutan_lain` | Kata lain yang dipakai peserta untuk konsep ini, di luar nama dan alias. Pisahkan dengan `;`. Contoh: `kunci; gembok` |
| `catatan` | Bukti singkat, atau kesalahan isi untuk `explained_incorrect` |

| Status | Label di aplikasi | Arti |
| --- | --- | --- |
| `not_covered` | belum | Tidak disebut dan tidak dijelaskan |
| `mentioned` | disebut | Disebut, tetapi tidak dijelaskan apa itu, cara kerjanya, atau gunanya |
| `explained_correct` | jelas | Minimal satu kalimat menjelaskan apa itu, cara kerjanya, atau gunanya, tanpa kesalahan isi |
| `explained_incorrect` | masih keliru | Ada penjelasan, tetapi memuat kesalahan isi |

Waktu sebutan pertama tidak perlu diisi. `rakit` mencarinya di transkrip yang sudah dicek, dari nama, alias, dan `sebutan_lain`, lalu mengambil waktu kata terakhir sebutan itu. Konsep yang dijelaskan tanpa pernah disebut namanya tidak punya waktu sebutan, tetapi statusnya tetap diisi.

### Merakit label

```powershell
backend/.venv/Scripts/python.exe eval/cek_rekaman.py rakit
```

| File di `eval/data/` | Dari | Dipakai oleh |
| --- | --- | --- |
| `<file_id>.ref.txt` | Gabungan `text` semua potongan. Set A ditulis untuk semua mic | `eval/metrics.py` (WER, term recall) |
| `<file_id>.terms.txt` | `terms.txt` (Set B) | `eval/metrics.py` (term recall) |
| `<file_id>.concepts.csv` | `konsep.csv` dan waktu sebutan pertama (Set B) | `eval/e7.py` |

Sebelum menghitung WER, cari pasangan kata tidak baku yang sering muncul, misalnya `kek` dan `kayak`. Tambahkan pasangan itu ke `VARIANTS` di `eval/normalize.py`, supaya bentuk baku dari Whisper tidak dihitung salah.

`rakit` melewati rekaman yang masih punya potongan berstatus selain `ok`. `.concepts.csv` baru ditulis setelah semua status konsep terisi. `rakit` boleh dijalankan berkali-kali. Setiap kali, file label ditulis ulang dari folder cek.

Catat di `AI_LOG.md` bahwa draf transkrip dibuat Whisper large-v3, dan bahwa daftar istilah diusulkan Claude.
