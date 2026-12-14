import type { TranscriptMessage } from '../types/server-message'

// Tes laptop gratis sebelum membeli: sekitar 30 detik transkrip live, tanpa kode, checklist, dan Gemini.
// Batas hasil di bawah adalah usulan (14 Desember 2026), bukan hasil uji. Patokannya uji ulang 14 Desember:
// RTX 3050 Laptop memberi RTF 0,60–0,65 dan kata dikunci p90 3,9–4,2 detik, sedangkan CPU Ryzen 7 8845HS
// memberi RTF 1,14 dan p90 44,3 detik.
export const TEST_SECONDS = 30
const SMOOTH_RTF = 0.8
const SMOOTH_P90_S = 5
const REALTIME_RTF = 1

export type Verdict = 'lancar' | 'telat' | 'tidak'
// rtf: waktu transkripsi dibagi durasi audio. p90: 90% kata dikunci dalam sekian detik, null kalau belum ada.
export type TestResult = { rtf: number; p90: number | null; verdict: Verdict }

// Pesan transkrip beserta waktu terimanya (ms, jam performance.now()).
export type Timed = { at: number; msg: TranscriptMessage }

export function verdict(rtf: number, p90: number | null): Verdict {
  if (rtf >= REALTIME_RTF) return 'tidak'
  return rtf < SMOOTH_RTF && p90 !== null && p90 < SMOOTH_P90_S ? 'lancar' : 'telat'
}

// Detik dari akhir kata diucapkan sampai pesan yang mengunci kata itu diterima, seperti confirmation latency di
// eval/metrics.py. audioStart: waktu detik 0 audio direkam (ms, jam yang sama dengan at).
export function lockDelays(timed: Timed[], audioStart: number) {
  return timed.flatMap(({ at, msg }) => (msg.words?.confirmed ?? []).map(([, end]) => (at - audioStart) / 1000 - end))
}

export function p90(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.ceil(sorted.length * 0.9) - 1]
}

// beforeStop: pesan yang tiba sebelum tes berhenti. Kata yang baru dikunci setelah berhenti tidak dihitung,
// sama seperti di eval, karena delay-nya bergantung pada kapan tes berhenti. allMessages dipakai untuk RTF.
// null berarti belum bisa dinilai, biasanya karena user belum bicara.
export function summarize(allMessages: Timed[], beforeStop: Timed[], audioStart: number | null): TestResult | null {
  const audio = Math.max(0, ...allMessages.map(({ msg }) => msg.t))
  if (!audio) return null
  const rtf = Math.max(0, ...allMessages.map(({ msg }) => msg.compute_s ?? 0)) / audio
  const delays = audioStart === null ? [] : lockDelays(beforeStop, audioStart)
  const late = delays.length ? p90(delays) : null
  // Di laptop yang terlalu lambat, kata baru dikunci setelah tes berhenti, jadi p90 kosong tapi RTF sudah cukup.
  if (late === null && rtf < REALTIME_RTF) return null
  return { rtf, p90: late, verdict: verdict(rtf, late) }
}
