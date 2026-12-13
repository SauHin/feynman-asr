import feedback from './data/feedback-transformer.json'
import sesi from './data/sesi-transformer.json'

// Data asli untuk tur aplikasi di iklan. Rekaman Set T s01 (topik transformer) diputar ulang ke backend dengan
// turbo-ft dan hotwords, GPU di mode Performance (eval/replay.py). Daftar konsepnya hasil ekstraksi Gemini dari
// naskah, dan feedback-nya jawaban Gemini untuk transkrip sesi penuh. Tidak ada teks yang diketik tangan.
// Semua waktu di sini detik sejak sesi mulai. Audio dialirkan 1x, jadi waktu pesan sama dengan waktu audio.

type Word = [number, number, string]
type Msg = [number, Record<string, unknown>]

export const TOPIC = 'Transformer'
export const CONCEPTS = sesi.concepts.map(({ id, name }) => ({ id, name }))
const MESSAGES = sesi.messages as Msg[]

// Potongan yang diputar di iklan: detik 16,2–32,4 rekaman, tanpa salah kata (dicek dengan normalisasi WER).
export const CLIP = { from: 16.2, to: 32.4 }
// Teks sebelum potongan yang ikut tampil di layar, mulai kalimat "Pertama, kalimat bakal dipecah ...".
export const CONTEXT_FROM = 11.4

// Kata: [mulai, akhir, teks, detik pesan yang membawanya]. Detik pesan dipakai untuk animasi muncul dan menetap.
export type ShownWord = [number, number, string, number]
export type LiveState = { confirmed: ShownWord[]; partial: ShownWord[]; covered: string[]; latencyMs: number | null; wpm: number }

// Isi layar live pada detik `at`: semua pesan server yang sudah sampai, seperti di aplikasi.
export function stateAt(at: number, messages: Msg[] = MESSAGES): LiveState {
  const s: LiveState = { confirmed: [], partial: [], covered: [], latencyMs: null, wpm: 0 }
  for (const [t, m] of messages) {
    if (t > at) break
    if (m.type === 'transcript') {
      const words = m.words as { confirmed: Word[]; partial: Word[] }
      s.confirmed.push(...words.confirmed.map((w): ShownWord => [...w, t]))
      s.partial = words.partial.map((w): ShownWord => [...w, t])
      s.latencyMs = m.latency_ms as number
    } else if (m.type === 'concept' && !s.covered.includes(m.concept_id as string)) {
      s.covered.push(m.concept_id as string)
    } else if (m.type === 'fluency') {
      s.wpm = m.wpm as number
    }
  }
  return s
}

// Detik saat tiap konsep tercentang di agenda.
export const TICKS = MESSAGES.filter(([, m]) => m.type === 'concept').map(([t, m]) => ({ id: m.concept_id as string, t }))

const coverage = feedback.feedback.concept_coverage
export const FEEDBACK = {
  correct: coverage.filter((c) => c.status === 'explained_correct').length,
  marks: CONCEPTS.map((c) => coverage.find((x) => x.concept_id === c.id)?.status ?? 'not_covered'),
  seconds: feedback.session.fluency.duration,
  wpm: feedback.session.fluency.wpm,
  pauses: feedback.session.fluency.long_pauses.length,
  fix: feedback.feedback.improvements[0],
  good: feedback.feedback.strengths[0],
}
