import { useState, type ReactNode } from 'react'
import { AppBar } from '../components/app-bar'
import { ArrowLeftIcon, ClockIcon, CloseIcon, CloudIcon } from '../components/chalk'
import { ChoiceIcon, EmpurAsks } from '../components/empur-asks'
import { Kapur } from '../components/kapur'
import { activateLicense, refreshInfo, useAppInfo } from '../lib/app-info'
import { longDate } from '../lib/format'
import type { KapurMood } from '../lib/kapur'
import type { License, LicenseStatus } from '../types/app-info'
import { LaptopTest } from './LaptopTest'

// Versi exe: semua layar terkunci sampai langganan aktif (backend/license.py). Di dev, lisensi null, jadi terbuka.
export function LicenseGate({ children }: { children: ReactNode }) {
  const info = useAppInfo()
  if (info === undefined) {
    return (
      <div className="grid min-h-dvh place-content-center justify-items-center gap-4 px-5 text-ink-3">
        <Kapur mood="think" className="h-28 w-[5.6rem]" />
        <p>Bentar, Empur lagi ngecek langgananmu…</p>
      </div>
    )
  }
  if (info?.lisensi && info.lisensi.status !== 'aktif') return <LicenseScreen license={info.lisensi} />
  return children
}

// Pembeli baru memilih dulu: tes laptop gratis atau memasukkan kode. Pembeli yang kodenya habis langsung ke kolom kode.
type View = 'pilih' | 'kode' | 'tes'

function LicenseScreen({ license }: { license: License }) {
  const [view, setView] = useState<View>(license.status === 'belum' ? 'pilih' : 'kode')
  const back = license.status === 'belum' ? () => setView('pilih') : () => setView('kode')
  return (
    <div className="flex min-h-dvh flex-col">
      <AppBar title={view === 'tes' ? 'Tes laptop' : 'Aktifkan Empur'} />
      <main className="mx-auto flex w-full max-w-[44rem] flex-1 flex-col px-5 pb-12 pt-4">
        {view === 'pilih' && <Choices onPick={setView} />}
        {view === 'kode' && <CodeForm license={license} onBack={license.status === 'belum' ? back : undefined} />}
        {view === 'tes' && <LaptopTest onBack={back} onCode={() => setView('kode')} />}
      </main>
    </div>
  )
}

function Choices({ onPick }: { onPick: (v: View) => void }) {
  const options = [
    { kind: 'tes', title: 'Tes laptopku dulu', note: 'Gratis, 30 detik, tanpa kode' },
    { kind: 'kode', title: 'Aku udah punya kode', note: 'Dari pembelian langganan' },
  ] as const
  return (
    <>
      <EmpurAsks mood="wave">Halo! Mau coba laptopmu dulu, atau udah punya kode?</EmpurAsks>
      <div className="mt-8 grid grid-cols-2 gap-2.5 md:gap-3">
        {options.map((o) => (
          <button
            key={o.kind}
            onClick={() => onPick(o.kind)}
            className="flex flex-col items-center gap-3 rounded-[22px] bg-card px-3 py-6 text-center transition-colors duration-150 hover:bg-card-2 md:py-7"
          >
            <ChoiceIcon kind={o.kind} />
            <span className="font-semibold leading-snug">{o.title}</span>
            <span className="-mt-2 text-sm leading-snug text-ink-2">{o.note}</span>
          </button>
        ))}
      </div>
      <p className="mt-6 text-center text-sm text-ink-3">Langganan Empur Rp100.000 untuk setahun.</p>
    </>
  )
}

// Kalimat Empur dan mood-nya per status. Rincian dan langkah berikutnya ada di pesan di bawah kolom kode.
const ASK: Record<LicenseStatus, [KapurMood, string]> = {
  belum: ['curious', 'Masukkan kode langgananmu, ya.'],
  aktif: ['happy', 'Kodenya aktif. Yuk, mulai!'],
  'tidak-dikenal': ['confused', 'Hmm, kodenya nggak aku kenal.'],
  habis: ['confused', 'Langgananmu udah habis.'],
  offline: ['confused', 'Aku nggak bisa ngecek kodenya.'],
}

// Ikon ikut menandai jenis masalah, jadi status tidak dibedakan lewat warna saja.
const MESSAGE: Partial<Record<LicenseStatus, (l: License) => ReactNode>> = {
  'tidak-dikenal': () => (
    <>
      <CloseIcon className="size-5 shrink-0" />
      Cek lagi hurufnya, ya.
    </>
  ),
  habis: (l) => (
    <>
      <ClockIcon className="size-5 shrink-0" />
      {l.sampai ? `Masa aktifnya sampai ${longDate(l.sampai)}. ` : ''}Perpanjang dulu, terus masukkan kodenya di sini.
    </>
  ),
  offline: () => (
    <>
      <CloudIcon className="size-5 shrink-0" />
      Pastikan internet nyala, terus coba lagi.
    </>
  ),
}

function CodeForm({ license, onBack }: { license: License; onBack?: () => void }) {
  const [code, setCode] = useState('')
  const [result, setResult] = useState(license)
  const [checking, setChecking] = useState(false)
  const [mood, ask] = checking ? (['think', 'Bentar, aku cek dulu…'] as const) : ASK[result.status]
  const message = MESSAGE[result.status]?.(result)
  return (
    <>
      <EmpurAsks mood={mood} live>
        {ask}
      </EmpurAsks>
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
        {message && !checking && (
          <p role="alert" className="flex items-start gap-2 font-medium leading-snug">
            {message}
          </p>
        )}
        <button className="btn btn-go mx-auto mt-6 w-full max-w-80 text-lg" disabled={!code.trim() || checking}>
          Aktifkan
        </button>
      </form>
      {onBack && (
        <button className="mx-auto mt-4 flex items-center gap-1.5 rounded-full px-3 py-1.5 font-medium text-ink-2 hover:text-ink" onClick={onBack}>
          <ArrowLeftIcon className="size-4" />
          Kembali
        </button>
      )}
    </>
  )
}
