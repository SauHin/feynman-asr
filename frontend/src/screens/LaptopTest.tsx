import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeftIcon, ClockIcon, RetryIcon, SpeedIcon } from '../components/chalk'
import { EmpurAsks } from '../components/empur-asks'
import { clock, decimal } from '../lib/format'
import type { KapurMood } from '../lib/kapur'
import { summarize, TEST_SECONDS, type TestResult, type Timed, type Verdict } from '../lib/laptop-test'
import type { TranscriptSource } from '../lib/transcript-source'
import { startError, WebSocketTranscriptSource } from '../lib/ws-transcript-source'

type Phase = 'siap' | 'merekam' | 'menghitung' | 'hasil'

// Kalimat Empur per keadaan. Hasil tes memakai kalimat per verdict di VERDICT.
const ASK: Record<Exclude<Phase, 'hasil'>, [KapurMood, string]> = {
  siap: ['curious', 'Ngomong apa aja selama 30 detik, ya. Aku cek seberapa cepat laptopmu.'],
  merekam: ['listen', 'Terus ngomong, aku dengerin.'],
  menghitung: ['think', 'Bentar, aku hitung dulu…'],
}

const VERDICT: Record<Verdict, { mood: KapurMood; ask: string; next: string }> = {
  lancar: { mood: 'cheer', ask: 'Laptopmu lancar buat aku!', next: 'Langganan Empur Rp100.000 untuk setahun.' },
  telat: {
    mood: 'think',
    ask: 'Bisa dipakai, tapi transkripnya agak telat.',
    next: 'Sambungkan charger, pilih mode performa, dan pakai earphone kalau ada. Habis itu coba tes lagi.',
  },
  tidak: {
    mood: 'confused',
    ask: 'Laptopmu belum kuat buat transkrip live.',
    next: 'Tanpa GPU NVIDIA, transkripnya bakal telat jauh di belakang suaramu.',
  },
}

// Tes laptop gratis sebelum membeli (lib/laptop-test.ts). Tanpa kode, checklist, dan Gemini, jadi kuota Gemini aman.
export function LaptopTest({ onBack, onCode }: { onBack: () => void; onCode: () => void }) {
  const source = useMemo<TranscriptSource>(() => new WebSocketTranscriptSource(), [])
  const all = useRef<Timed[]>([])
  const stoppedAt = useRef<number | null>(null)
  const [phase, setPhase] = useState<Phase>('siap')
  const [text, setText] = useState({ confirmed: '', partial: '' })
  const [left, setLeft] = useState(TEST_SECONDS)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<TestResult | null>(null)

  useEffect(() => {
    const off = source.onMessage((msg) => {
      if (msg.type === 'transcript') {
        all.current.push({ at: performance.now(), msg })
        setText((t) => ({ confirmed: [t.confirmed, msg.confirmed].filter(Boolean).join(' '), partial: msg.partial }))
      } else if (msg.type === 'status' && msg.state === 'idle') {
        const cut = stoppedAt.current ?? Infinity
        const beforeStop = all.current.filter(({ at }) => at <= cut)
        setResult(summarize(all.current, beforeStop, source.audioStart ?? null))
        setPhase('hasil')
      }
    })
    return () => {
      off()
      source.stop()
    }
  }, [source])

  const stop = useCallback(() => {
    stoppedAt.current = performance.now()
    setPhase('menghitung')
    source.stop()
  }, [source])

  // Hitung mundur, lalu tes berhenti sendiri setelah TEST_SECONDS.
  useEffect(() => {
    if (phase !== 'merekam') return
    const id = setTimeout(() => {
      setLeft(left - 1)
      if (left <= 1) stop()
    }, 1000)
    return () => clearTimeout(id)
  }, [phase, left, stop])

  async function start() {
    all.current = []
    stoppedAt.current = null
    setText({ confirmed: '', partial: '' })
    setLeft(TEST_SECONDS)
    setError(null)
    setResult(null)
    try {
      await source.start([])
      setPhase('merekam')
    } catch (err) {
      setError(startError(err))
    }
  }

  const verdict = result && VERDICT[result.verdict]
  const [mood, ask] =
    phase !== 'hasil'
      ? ASK[phase]
      : verdict
        ? [verdict.mood, verdict.ask]
        : (['confused', 'Aku belum dengar kata apa pun.'] as const)

  return (
    <>
      <EmpurAsks mood={mood} live>
        {ask}
      </EmpurAsks>

      {phase === 'siap' && (
        <p className="mt-6 text-ink-2">Suaramu cuma diproses di laptop ini. Tes ini nggak butuh kode dan nggak dikirim ke Gemini.</p>
      )}

      {(phase === 'merekam' || phase === 'menghitung') && (
        <section aria-label="Transkrip tes" className="mt-8 flex flex-col gap-4">
          <Countdown left={left} />
          <div className="rounded-[22px] bg-card p-5 md:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h3 className="font-semibold">Kata-katamu</h3>
              <p className="text-sm text-ink-3">Teks yang pudar masih bisa berubah.</p>
            </div>
            <p className="mt-3 min-h-[5.1em] max-w-[64ch] text-[1.2rem] leading-[1.7]">
              {!text.confirmed && !text.partial && <span className="text-ink-3">Kata-katamu muncul di sini.</span>}
              {text.confirmed} {text.partial && <span className="text-ink-3">{text.partial}</span>}
            </p>
          </div>
        </section>
      )}

      {phase === 'hasil' && result && <Numbers result={result} />}
      {phase === 'hasil' && (
        <p className="mt-4 leading-relaxed text-ink-2">{verdict ? verdict.next : 'Coba lagi sambil ngomong, ya.'}</p>
      )}

      {error && (
        <p role="alert" className="mt-4 font-medium leading-snug">
          {error}
        </p>
      )}

      <div className="mt-8 flex flex-col items-center gap-3">
        {phase === 'siap' && (
          <button className="btn btn-go w-full max-w-80 text-lg" onClick={start}>
            Mulai tes
          </button>
        )}
        {phase === 'merekam' && (
          <button className="btn btn-plain w-full max-w-80" onClick={stop}>
            Berhenti
          </button>
        )}
        {phase === 'hasil' && result?.verdict === 'lancar' && (
          <button className="btn btn-go w-full max-w-80 text-lg" onClick={onCode}>
            Masukkan kode
          </button>
        )}
        {phase === 'hasil' && (
          <button className={`btn w-full max-w-80 ${result?.verdict === 'lancar' ? 'btn-plain' : 'btn-go text-lg'}`} onClick={start}>
            <RetryIcon className="size-5" />
            Tes lagi
          </button>
        )}
        {(phase === 'siap' || phase === 'hasil') && (
          <button className="flex items-center gap-1.5 rounded-full px-3 py-1.5 font-medium text-ink-2 hover:text-ink" onClick={onBack}>
            <ArrowLeftIcon className="size-4" />
            Kembali
          </button>
        )}
      </div>
    </>
  )
}

// Bar sisa waktu dengan gaya bilah kemajuan Setup. Tidak dibacakan tiap detik, hanya bisa dibaca saat difokus.
function Countdown({ left }: { left: number }) {
  const done = TEST_SECONDS - left
  return (
    <div className="flex items-center gap-3">
      <span
        role="progressbar"
        aria-label="Waktu tes"
        aria-valuemin={0}
        aria-valuemax={TEST_SECONDS}
        aria-valuenow={done}
        aria-valuetext={`Sisa ${left} detik`}
        className="h-2 flex-1 overflow-hidden rounded-full bg-card-2"
      >
        <span
          className="block h-full rounded-full bg-go transition-[width] duration-1000 ease-linear motion-reduce:transition-none"
          style={{ width: `${(done / TEST_SECONDS) * 100}%` }}
        />
      </span>
      <span className="text-sm font-medium tabular-nums text-ink-3">{clock(left)}</span>
    </div>
  )
}

// Dua angka hasil tes dengan gaya tile di layar feedback.
function Numbers({ result }: { result: TestResult }) {
  const tiles = [
    { Icon: SpeedIcon, value: `${decimal(result.rtf * 10)} dtk`, label: 'untuk mengolah 10 detik suara' },
    {
      Icon: ClockIcon,
      value: result.p90 === null ? '–' : `${decimal(result.p90)} dtk`,
      label: result.p90 === null ? 'teksnya belum sempat tetap' : 'sampai teksmu tetap',
    },
  ]
  return (
    <dl className="mt-8 grid grid-cols-2 gap-2">
      {tiles.map(({ Icon, value, label }) => (
        <div key={label} className="flex flex-col rounded-[20px] bg-card px-4 pb-3 pt-3.5">
          <dd className="text-[1.9rem] font-bold leading-none tabular-nums tracking-tight">{value}</dd>
          <dt className="order-1 mt-1.5 flex items-start gap-1.5 text-sm leading-snug text-ink-3">
            <Icon className="mt-0.5 size-4 shrink-0" />
            {label}
          </dt>
        </div>
      ))}
    </dl>
  )
}
