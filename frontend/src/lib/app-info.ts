import { useSyncExternalStore } from 'react'
import type { AppInfo, License } from '../types/app-info'

// Info dari backend versi exe: device Whisper untuk peringatan CPU, dan status langganan untuk layar lisensi.
// undefined berarti belum dicek. null berarti backend tidak menjawab, misalnya backend dev mati, jadi aplikasi
// tidak dikunci dan setiap layar menampilkan error koneksinya sendiri.
let info: AppInfo | null | undefined
const listeners = new Set<() => void>()

export async function fetchInfo(): Promise<AppInfo | null> {
  try {
    const r = await fetch('/api/info')
    return r.ok ? ((await r.json()) as AppInfo) : null
  } catch {
    return null
  }
}

// Dipanggil saat aplikasi dibuka dan setiap kali layar Setup dibuka, supaya langganan yang habis langsung mengunci.
export async function refreshInfo() {
  info = await fetchInfo()
  listeners.forEach((l) => l())
}

export function useAppInfo() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => info,
    () => info,
  )
}

// Selalu menghasilkan status. Kalau backend lokal mati, hasilnya sama dengan tidak bisa mengecek.
export async function activateLicense(kode: string): Promise<License> {
  try {
    const r = await fetch('/api/lisensi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kode }),
    })
    if (r.ok) return (await r.json()) as License
  } catch {
    // Jatuh ke status offline di bawah.
  }
  return { status: 'offline', sampai: null }
}
