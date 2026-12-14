# Proxy Gemini dan langganan

Worker Cloudflare ini memegang kunci Gemini dan daftar langganan Empur. Aplikasi di laptop pembeli tidak pernah menyimpan kunci Gemini. Setiap panggilan Gemini lewat Worker ini, dan Worker hanya meneruskannya kalau kode lisensinya aktif.

Kode aktif sampai akhir tanggal habisnya, menurut jam WIB di server Cloudflare. Mengubah jam laptop tidak berpengaruh.

| Permintaan | Jawaban |
| --- | --- |
| `POST /lisensi` dengan header `x-empur-lisensi` | 200 dengan `{"status": "aktif", "sampai": "2027-01-05"}`. 403 dengan status `habis` atau `tidak-dikenal`. |
| `POST /v1beta/models/gemini-3.1-flash-lite:generateContent`, atau model cadangan `gemini-3.5-flash-lite` | Diteruskan ke Gemini kalau kode aktif. *Body* tanpa `Content-Length` atau di atas 1.000.000 byte ditolak dengan 413. |
| Selain itu | 404. |

## Pemasangan pertama

Jalankan semua perintah di folder `proxy/`.

1. Login ke Cloudflare. Browser terbuka untuk memberi izin ke wrangler.

   ```powershell
   npx wrangler login
   ```

2. Buat *namespace* KV untuk daftar lisensi.

   ```powershell
   npx wrangler kv namespace create LISENSI
   ```

   Salin nilai `id` dari keluarannya ke baris `id` di bagian `[[kv_namespaces]]` pada `wrangler.toml`. Worker dan `lisensi.mjs` memakai id ini untuk menemukan daftar lisensi.

3. *Deploy* Worker. Kalau diminta, pilih nama *subdomain* workers.dev.

   ```powershell
   npx wrangler deploy
   ```

   Alamat Worker muncul di akhir, misalnya `https://empur-proxy.<subdomain>.workers.dev`. Isi alamat ini ke `WORKER_URL` di `backend/config.py`, tanpa garis miring di akhir.

4. Simpan kunci Gemini sebagai *secret*. Ketik kuncinya saat diminta. Kunci hanya tersimpan di Cloudflare, tidak di file mana pun.

   ```powershell
   npx wrangler secret put GEMINI_API_KEY
   ```

   Worker baru bisa memanggil Gemini setelah langkah ini.

## Setelah pembeli membayar

Paket Empur Rp100.000 untuk satu tahun, dibayar di depan. Buat kode untuk 12 bulan:

```powershell
node lisensi.mjs buat --bulan 12 --catatan "nama pembeli"
```

Skrip mencetak kode seperti `EMPUR-7K3P-QX9D-M2TV`. Kirim kode itu ke pembeli, lalu simpan bersama bukti bayarnya. KV hanya menyimpan *hash* kode, jadi kode yang hilang tidak bisa dibaca lagi dari Cloudflare.

Perpanjang satu tahun:

```powershell
node lisensi.mjs perpanjang EMPUR-7K3P-QX9D-M2TV --bulan 12
```

Perpanjangan dihitung dari tanggal habis atau hari ini, mana yang lebih akhir. Pembeli yang membayar sebelum kodenya habis tidak kehilangan sisa harinya.

Cabut kode yang tersebar:

```powershell
node lisensi.mjs cabut EMPUR-7K3P-QX9D-M2TV
```

Kode yang salah ketik menghentikan `perpanjang` dan `cabut` dengan pesan error, tanpa mengubah data. Perubahan bisa butuh sampai 60 detik sebelum terbaca di semua lokasi Cloudflare.

## Tes

Dari folder repo:

```powershell
node --test proxy/*.test.mjs
```

Node 21 ke atas menganggap `node --test proxy/` sebagai nama modul, jadi bentuk itu gagal sebelum tes jalan.
