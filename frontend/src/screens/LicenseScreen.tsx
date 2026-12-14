import { useState, type ReactNode } from 'react'
import { AppBar } from '../components/app-bar'
import { ClockIcon, CloseIcon, CloudIcon, LaptopIcon } from '../components/chalk'
import { activateLicense, refreshInfo, useAppInfo } from '../lib/app-info'
import { longDate } from '../lib/format'
import type { License } from '../types/app-info'
import { LaptopTest } from './LaptopTest'

// Versi exe: semua layar terkunci sampai langganan aktif (backend/license.py). Di dev, lisensi null, jadi terbuka.
export function LicenseGate({ children }: { children: ReactNode }) {
  const info = useAppInfo()
  if (info === undefined) {
    return <p className="grid min-h-dvh place-items-center px-5 text-ink-3">Bentar, Empur lagi ngecek langgananmu…</p>
  }
  if (info?.lisensi && info.lisensi.status !== 'aktif') return <LicenseScreen license={info.lisensi} />
  return children
}

// Pesan per status. Ikon ikut menandai jenis masalah, jadi status tidak dibedakan lewat warna saja.
const MESSAGE: Partial<Record<License['status'], (l: License) => ReactNode>> = {
  'tidak-dikenal': () => (
    <>
      <CloseIcon className="size-5 shrink-0" />
      Kodenya nggak dikenal. Cek lagi hurufnya, ya.
    </>
  ),
  habis: (l) => (
    <>
      <ClockIcon className="size-5 shrink-0" />
      Langgananmu habis{l.sampai ? ` tanggal ${longDate(l.sampai)}` : ''}. Perpanjang dulu, terus masukkan kodenya di
      sini.
    </>
  ),
  offline: () => (
    <>
      <CloudIcon className="size-5 shrink-0" />
      Empur nggak bisa ngecek kodenya. Pastikan internet nyala, terus coba lagi.
    </>
  ),
}

function LicenseScreen({ license }: { license: License }) {
  const [code, setCode] = useState('')
  const [result, setResult] = useState(license)
  const [checking, setChecking] = useState(false)
  const [testing, setTesting] = useState(false)
  const message = MESSAGE[result.status]?.(result)
  return (
    <div className="flex min-h-dvh flex-col">
      <AppBar title="Empur" />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-5 pb-14 pt-6 md:px-8">
        {testing ? (
          <LaptopTest onClose={() => setTesting(false)} />
        ) : (
          <>
            <h2 className="text-[1.9rem] font-bold leading-tight tracking-tight">Masukkan kode langgananmu</h2>
            <p className="mt-2 text-ink-2">Kodenya kamu dapat setelah pembayaran masuk. Cukup sekali di laptop ini.</p>
            <form
              className="mt-8 flex flex-col gap-3"
              onSubmit={async (e) => {
                e.preventDefault()
                setChecking(true)
                const r = await activateLicense(code.trim())
                if (r.status === 'aktif') await refreshInfo()
                setResult(r)
                setChecking(false)
              }}
            >
              <label htmlFor="kode" className="sr-only">
                Kode langganan
              </label>
              <input
                id="kode"
                autoFocus
                autoComplete="off"
                spellCheck={false}
                maxLength={64}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Contoh: EMPUR-7K3P-QX9D-M2TV"
                className="field px-5 py-4 text-xl"
              />
              {message && (
                <p role="alert" className="flex items-start gap-2 font-medium leading-snug">
                  {message}
                </p>
              )}
              <button className="btn btn-go mx-auto mt-6 w-full max-w-80 text-lg" disabled={!code.trim() || checking}>
                {checking ? 'Bentar, lagi dicek…' : 'Aktifkan'}
              </button>
            </form>
            {/* Tes laptop gratis sebelum membeli (LaptopTest.tsx). */}
            <button className="btn btn-plain mx-auto mt-3" onClick={() => setTesting(true)}>
              <LaptopIcon className="size-5" />
              Belum beli? Tes laptopmu dulu, gratis
            </button>
          </>
        )}
      </main>
    </div>
  )
}
