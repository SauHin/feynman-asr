// Jawaban GET /api/info dan POST /api/lisensi (backend/app.py, backend/license.py).

// "belum": belum ada kode tersimpan. "offline": backend tidak bisa menghubungi server langganan.
export type LicenseStatus = 'belum' | 'aktif' | 'habis' | 'tidak-dikenal' | 'offline'

// sampai: tanggal terakhir langganan aktif, format YYYY-MM-DD.
export type License = { status: LicenseStatus; sampai: string | null }

// lisensi null berarti lisensi tidak diwajibkan (mode dev). device null kalau backend belum tahu.
export type AppInfo = { device: 'cuda' | 'cpu' | null; lisensi: License | null }
