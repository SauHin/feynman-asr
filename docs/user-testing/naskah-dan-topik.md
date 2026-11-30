# Naskah Set A dan topik user testing

Semua topik diambil dari kisi-kisi UTS Speech Recognition dan Deep Learning di repo mentoring, dan dari latihan UTS Sistem Operasi. Tidak ada topik yang sama dengan 14 topik Set T (PLAN 8.8). Dengan begitu, peserta sekaligus berlatih untuk UTS.

## Naskah Set A

Set A direkam di Task 1 user testing, jadi tidak ada sesi rekaman terpisah. Naskah ditampilkan lengkap di iPad, satu naskah per layar. Isinya ada di `eval/naskah/<topik>.txt`, dan daftar istilahnya di `eval/naskah/<topik>.terms.txt`.

| Topik | Mata kuliah | Kata | Istilah |
| --- | --- | --- | --- |
| `asr-pipeline` | Speech Recognition, kisi soal 1 | 210 | 26 |
| `word-error-rate` | Speech Recognition, kisi soal 5 | 201 | 12 |
| `gan` | Deep Learning | 199 | 17 |
| `cpu-scheduling` | Sistem Operasi | 215 | 20 |
| `backpropagation` | Deep Learning, naskah pilot | 201 | 21 |

Empat naskah pertama disusun dengan bantuan AI dari catatan kisi-kisi. Sebelum dicetak, satu anggota tim membaca setiap naskah dengan suara keras. Isi yang salah dan kata yang sulit diucapkan diperbaiki saat itu juga.

Di Task 1, setiap peserta membaca dua naskah, direkam dengan mic laptop dan earphone sekaligus:

| Peserta | Naskah |
| --- | --- |
| P1 | `asr-pipeline`, `gan` |
| P2 | `word-error-rate`, `cpu-scheduling` |
| P3 | `backpropagation`, `asr-pipeline` |
| P4 | `gan`, `word-error-rate` |
| P5 | `cpu-scheduling`, `backpropagation` |
| P6–P8 | Ulangi urutan P1–P3 |

Anggota tim juga merekam kelima naskah dengan dua mic, supaya data Set A cukup tanpa menambah tugas peserta. Hasil mereka dilaporkan terpisah (PLAN 8.8).

## Cara merekam

Semua naskah direkam dengan `eval/record_mics.py`. Skrip ini merekam beberapa mic sekaligus, lalu menyimpan satu file WAV 16 kHz mono per mic di `eval/data/`. Rekaman yang sudah ada tidak pernah ditimpa.

1. Colok earphone, lalu matikan Audio enhancements untuk kedua mic (Settings > System > Sound > pilih mic).
2. Lihat nomor setiap mic:

   ```powershell
   .\backend\.venv\Scripts\python.exe eval\record_mics.py --list
   ```

3. Rekam dengan nomor dari langkah 2:

   ```powershell
   .\backend\.venv\Scripts\python.exe eval\record_mics.py --speaker p01 --topik gan --lokasi lab --mic laptop=1 --mic earphone=3
   ```

4. Pembicara diam sekitar 1 detik, lalu membaca naskah. Tekan Enter setelah selesai.
5. Kalau output menulis `PERIKSA`, dengarkan file itu. Kalau rekamannya rusak, hapus file-nya, lalu rekam ulang.
6. Salin baris yang dicetak ke `eval/data/metadata.csv`, lalu isi kolom kondisi dan consent.

Pakai earphone yang sama untuk semua pembicara, dan catat apakah earphone itu berkabel atau Bluetooth. Mic Bluetooth merekam dengan kualitas lebih rendah, dan hal itu memengaruhi hasil E3.

Cabut earphone setelah Task 1 selesai. Kalau earphone masih tercolok, Chrome bisa memakai mic earphone di Task 2.

## Topik Task 2

Peserta memilih satu topik dari daftar ini. Peserta membaca catatan topik itu di iPad sekitar 3 menit, lalu iPad ditutup, dan peserta menjelaskan dengan kata-kata sendiri. Pertanyaannya diambil dari kisi-kisi UTS. Slide dosen disalin ke laptop tim sebelum sesi.

| No | Topik | Mata kuliah | Pertanyaan | Materi untuk diunggah |
| --- | --- | --- | --- | --- |
| 1 | HMM dan Viterbi | Speech Recognition | Jelaskan cara kerja HMM, dan cara algoritma Viterbi mencari path terbaik. | `Automatic Speech Recognition.pptx`, slide 14–43 |
| 2 | Phonetics dan spectrogram | Speech Recognition | Jelaskan cara suara manusia dihasilkan, dan cara membaca spectrogram. | `Phonetics.pptx`, slide 20–57 |
| 3 | Autoencoder dan deteksi anomali | Deep Learning | Jelaskan cara kerja autoencoder, dan cara memakainya untuk deteksi anomali. | `Autoencoders and Representation Learning.pptx`, slide 5–28 |
| 4 | MLP untuk regression dan classification | Deep Learning | Jelaskan perbedaan output dan loss MLP untuk regression dan classification, termasuk MSE dan MAE. | `Regression and Classification with MLP.pptx`, slide 9–19 |
| 5 | Process, PCB, dan context switch | Sistem Operasi | Jelaskan apa yang terjadi saat CPU berpindah dari satu process ke process lain. | Tidak ada slide. Pakai mode tanpa materi, atau tempel catatan OS |

Cadangan untuk peserta keenam dan seterusnya:

- wav2vec 2.0 dan eksperimen ASR (Speech Recognition, kisi soal 3), dengan materi `Fondation Model and SpeechBrain Training.pptx`.
- System bus dan siklus instruksi (Sistem Operasi), tanpa slide.

## Catatan Task 2

Peserta belum tentu menguasai topiknya, jadi daftar kata kunci saja tidak cukup. Di iPad, setiap topik punya catatan singkat: satu kalimat inti, penjelasan per poin, dan satu contoh. Catatan ini bisa dibaca dalam sekitar 3 menit. Isinya ada di tab "iPad: Ringkasan Set B" pada dokumen panduan (https://claude.ai/artifact/NdYdpi3PzzdX7X31A3RTvD).

Catatan ditutup saat peserta menjelaskan, jadi ucapannya tetap spontan, bukan bacaan. Daftar di bawah ini adalah poin yang dibahas setiap catatan.

**1. HMM dan Viterbi**

- Markov chain: state terlihat, transition probability
- HMM: state tersembunyi, yang terlihat hanya observation
- Komponen: transition probability, observation likelihood, state awal
- Peluang satu path: P(O, Q)
- Decoding: urutan state paling mungkin
- Viterbi: dynamic programming, trellis, ambil maksimum tiap langkah
- Backtrace dari akhir ke awal
- HMM untuk speech: phone, 3 subphone, self-loop

**2. Phonetics dan spectrogram**

- Phone, IPA, ARPAbet
- Produksi suara: paru-paru, pita suara, saluran vokal
- Voiced dan voiceless
- Place dan manner of articulation
- Vokal: posisi lidah
- Prosody: intonasi, tekanan
- Fundamental frequency (F0) dan pitch
- Source-filter model, formant
- Spectrogram: waktu, frekuensi, energi

**3. Autoencoder dan deteksi anomali**

- Tanpa label: input direkonstruksi sendiri
- Encoder, latent space (bottleneck), decoder
- Reconstruction loss (MSE)
- Jenis: vanilla, denoising, sparse, VAE
- Deteksi anomali: latih dengan data normal saja
- Error rekonstruksi tinggi berarti anomali
- Threshold dari error data normal

**4. MLP untuk regression dan classification**

- Hidden layer sama, output layer berbeda
- Regression: satu neuron linear, MSE atau MAE
- MSE dan MAE: pengaruh outlier
- Binary classification: satu neuron sigmoid, binary cross entropy
- Multiclass: softmax, cross entropy

**5. Process, PCB, dan context switch**

- Process: program yang sedang berjalan
- Status: new, ready, running, waiting, terminated
- PCB: program counter, register, status, info memory
- Context switch: simpan register ke PCB lama, muat PCB baru
- Pemicu: interrupt, time quantum habis, menunggu I/O
- Overhead: CPU tidak mengerjakan pekerjaan user

**Cadangan: wav2vec 2.0**

- Self-supervised: audio tanpa label
- CNN feature encoder, transformer
- Masking dan contrastive loss, quantization
- Fine-tuning dengan CTC
- HuBERT dan XLS-R

**Cadangan: system bus dan siklus instruksi**

- CPU, main memory, I/O module
- Data bus, address bus, control bus
- Register: PC, IR, MAR, MBR, AC
- Siklus fetch dan execute

## Aturan

- iPad hanya dibuka sebelum peserta menekan Mulai. Saat menjelaskan, iPad ditutup, supaya peserta melihat checklist di aplikasi, dan ucapannya tetap spontan. Sebelum Task 3, ringkasan boleh dibuka lagi.
- Topik Task 2 harus berbeda dari naskah Task 1 peserta yang sama. Kalau sama, penjelasan spontannya ikut meniru naskah. Kedua daftar di atas tidak punya topik yang sama, jadi aturan ini otomatis terpenuhi.
- Untuk topik 4, hanya slide 9–19 yang diunggah. Pada uji 24 November 2026, rentang 5–24 membuat Gemini menggabungkan MSE dan MAE ke dalam satu konsep "Loss Function", padahal kisi-kisi menanyakan keduanya. Dengan slide 9–19, MSE dan MAE muncul sebagai konsep sendiri. Rentang ini juga tidak memuat slide 25–29 tentang precision dan recall, yang termasuk topik Set T.
- Topik 5 tidak punya slide dosen, jadi daftar konsepnya dibuat Gemini tanpa materi. Layar setup menandai hal ini.
