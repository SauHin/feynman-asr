import type { KapurMood } from '../lib/kapur'
import { Kapur } from './kapur'

// Empur di samping balon kalimatnya, sama dengan layar Setup. Balon muncul ulang setiap kali kalimatnya berganti.
// live: kalimat baru dibacakan pembaca layar, untuk layar yang berganti keadaan tanpa pindah halaman.
export function EmpurAsks({ mood, children, live = false }: { mood: KapurMood; children: string; live?: boolean }) {
  return (
    <div className="mt-8 flex items-center gap-4 md:gap-6">
      <Kapur mood={mood} className="h-28 w-[5.6rem] shrink-0 md:h-36 md:w-28" />
      <h2
        key={children}
        aria-live={live ? 'polite' : undefined}
        className="bubble text-[1.4rem] font-semibold leading-snug tracking-tight md:text-[1.75rem]"
      >
        {children}
      </h2>
    </div>
  )
}

// Ikon pilihan bergaya datar dengan gradasi, sama dengan ikon materi di Setup dan ikon tahap di beranda.
export function ChoiceIcon({ kind, className = 'size-12' }: { kind: 'tes' | 'kode'; className?: string }) {
  const [a, b] = { tes: ['#B8F5D6', '#12B886'], kode: ['#FFE27A', '#FF9F43'] }[kind]
  const g = `url(#pilih-${kind})`
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={`pilih-${kind}`} x1="0" y1="0" x2="0.5" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      {kind === 'tes' && (
        <>
          <rect x="6" y="7" width="28" height="20" rx="4.5" fill={g} />
          <rect x="3" y="29" width="34" height="4.5" rx="2.25" fill={b} />
          <rect x="13" y="14.5" width="3" height="6" rx="1.5" fill="#fff" opacity="0.9" />
          <rect x="18.5" y="11.5" width="3" height="12" rx="1.5" fill="#fff" opacity="0.9" />
          <rect x="24" y="14.5" width="3" height="6" rx="1.5" fill="#fff" opacity="0.9" />
        </>
      )}
      {kind === 'kode' && (
        <>
          <rect x="19" y="17.5" width="17" height="5" rx="2.5" fill={g} />
          <rect x="27.5" y="21" width="3.5" height="6" rx="1.5" fill={b} />
          <rect x="32.5" y="21" width="3.5" height="4.5" rx="1.5" fill={b} />
          <circle cx="13" cy="20" r="9" fill={g} />
          <circle cx="13" cy="20" r="3.2" fill="#fff" opacity="0.9" />
        </>
      )}
    </svg>
  )
}
