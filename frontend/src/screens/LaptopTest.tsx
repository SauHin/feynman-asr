import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowLeftIcon, ClockIcon, RetryIcon } from '../components/chalk'
import { StatusIcon } from '../components/marks'
import { clock, decimal } from '../lib/format'
import { summarize, TEST_SECONDS, type TestResult, type Timed, type Verdict } from '../lib/laptop-test'
import type { TranscriptSource } from '../lib/transcript-source'
import { startError, WebSocketTranscriptSource } from '../lib/ws-transcript-source'

type Phase = 'siap' | 'merekam' | 'menghitung' | 'hasil'

// Ikon ikut membedakan hasil, jadi hasil tidak dibedakan lewat warna saja.
const VERDICT: Record<Verdict, { icon: ReactNode; title: string }> = {
  lancar: { icon: <StatusIcon status="explained" className="size-8 shrink-0" />, title: 'Laptop ini lancar buat Empur.' },
  telat: { icon: <ClockIcon className="size-8 shrink-0" />, title: 'Bisa dipakai, tapi transkripnya agak telat.' },
  tidak: { icon: <StatusIcon status="wrong" className="size-8 shrink-0" />, title: 'Laptop ini belum kuat buat transkrip live.' },
}

function detail(r: TestResult) {
  const share = `Transkripsinya butuh ${Math.round(r.rtf * 100)}% durasi suaramu`
  return r.p90 === null ? `${share}, jadi makin lama makin ketinggalan.` : `${share}, dan 90% kata dikunci dalam ${decimal(r.p90)} detik.`
}

// Tes laptop gratis sebelum membeli (lib/laptop-test.ts). Tanpa kode, checklist, dan Gemini, jadi kuota Gemini aman.
export function LaptopTest({ onClose }: { onClose: () => void }) {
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

  // Hitung mundur, lalu tes berhenti sendiri setelah TEST_SECONDS.
  useEffect(() => {
    if (phase !== 'merekam') return
    const id = setTimeout(() => {
      setLeft(left - 1)
      if (left > 1) return
      stoppedAt.current = performance.now()
      setPhase('menghitung')
      source.stop()
    }, 1000)
    return () => clearTimeout(id)
  }, [phase, left, source])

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

  return (
    <section aria-labelledby="judul-tes" className="flex flex-col">
      <h2 id="judul-tes" className="text-[1.9rem] font-bold leading-tight tracking-tight">
        Tes laptopmu dulu, gratis
      </h2>
      <p className="mt-2 text-ink-2">
        Ngomong apa aja selama {TEST_SECONDS} detik. Empur ngecek seberapa cepat transkripnya di laptop ini. Suaramu
        cuma diproses di laptop ini.
      </p>

      {(phase === 'merekam' || phase === 'menghitung') && (
        <div className="mt-6 rounded-[22px] bg-card p-5">
          <p className="text-sm font-medium tabular-nums text-ink-3" aria-live="polite">
            {phase === 'merekam' ? `Sisa ${clock(left)}` : 'Bentar, lagi dihitung…'}
          </p>
          <p className="mt-2 min-h-24 text-lg leading-relaxed">
            {text.confirmed} <span className="text-ink-3">{text.partial}</span>
          </p>
        </div>
      )}

      {phase === 'hasil' && (
        <div role="status" className="mt-6 flex items-start gap-3 rounded-[22px] bg-card p-5">
          {result ? (
            <>
              {VERDICT[result.verdict].icon}
              <div>
                <p className="text-lg font-semibold leading-snug">{VERDICT[result.verdict].title}</p>
                <p className="mt-1 text-ink-2">{detail(result)}</p>
              </div>
            </>
          ) : (
            <p className="font-medium">Belum ada kata yang kebaca. Coba lagi sambil ngomong, ya.</p>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 font-medium leading-snug">
          {error}
        </p>
      )}

      <div className="mt-8 flex flex-col items-center gap-3">
        {(phase === 'siap' || phase === 'hasil') && (
          <button className="btn btn-go w-full max-w-80 text-lg" onClick={start}>
            {phase === 'hasil' && <RetryIcon className="size-5" />}
            {phase === 'hasil' ? 'Tes lagi' : 'Mulai tes'}
          </button>
        )}
        {phase !== 'merekam' && phase !== 'menghitung' && (
          <button className="btn btn-plain" onClick={onClose}>
            <ArrowLeftIcon className="size-5" />
            Masukkan kode
          </button>
        )}
      </div>
    </section>
  )
}
