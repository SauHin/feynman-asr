import { describe, expect, it } from 'vitest'
import { lockDelays, p90, summarize, verdict, type Timed } from './laptop-test'

// Pesan transkrip palsu: diterima pada detik ke-at (sejak audio mulai), dengan kata yang dikunci berakhir di ends.
const msg = (at: number, t: number, compute_s: number, ends: number[] = []): Timed => ({
  at: at * 1000,
  msg: {
    type: 'transcript',
    confirmed: ends.map(() => 'kata').join(' '),
    partial: '',
    t,
    latency_ms: 0,
    words: { confirmed: ends.map((e) => [e - 0.3, e, 'kata'] as [number, number, string]), partial: [] },
    compute_s,
  },
})

describe('verdict', () => {
  it.each([
    [0.62, 4.0, 'lancar'], // RTX 3050 di uji ulang
    [0.62, 5.5, 'telat'],
    [0.85, 4.0, 'telat'],
    [0.99, null, 'telat'],
    [1.14, 44.3, 'tidak'], // CPU Ryzen 7 8845HS
    [1.0, null, 'tidak'],
  ])('RTF %s dan p90 %s menjadi %s', (rtf, late, expected) => {
    expect(verdict(rtf, late)).toBe(expected)
  })
})

describe('summarize', () => {
  it('menghitung RTF dari compute_s terakhir dan delay kata dikunci dari waktu terima pesan', () => {
    const timed = [msg(3, 2, 0.6, [1.5]), msg(6, 5, 1.8, [4, 4.5]), msg(31, 30, 18, [29])]
    expect(lockDelays(timed, 0)).toEqual([1.5, 2, 1.5, 2])
    expect(p90([1.5, 2, 1.5, 2, 3])).toBe(3)
    // Pesan terakhir datang setelah tes berhenti, jadi katanya tidak ikut dihitung.
    expect(summarize(timed, timed.slice(0, 2), 0)).toEqual({ rtf: 0.6, p90: 2, verdict: 'lancar' })
  })

  it('tetap menilai laptop lambat walau belum ada kata yang dikunci sebelum tes berhenti', () => {
    const timed = [msg(12, 5, 6), msg(45, 30, 34, [3, 8])]
    expect(summarize(timed, [], 0)?.verdict).toBe('tidak')
  })

  it('belum menilai kalau user belum bicara', () => {
    expect(summarize([msg(31, 30, 15)], [msg(31, 30, 15)], 0)).toBeNull()
    expect(summarize([], [], 0)).toBeNull()
  })
})
