import { expect, test } from 'vitest'
import { CLIP, CONCEPTS, FEEDBACK, stateAt, TICKS } from './sesi'

const text = (words: [number, number, string, number][]) => words.map((w) => w[2]).join(' ')

test('agenda tercentang mengikuti pesan concept, bukan waktu ucapan', () => {
  expect(stateAt(17.9).covered).toEqual([])
  expect(stateAt(18).covered).toEqual(['tokenizer'])
  expect(TICKS.filter((k) => k.t > CLIP.from && k.t < CLIP.to + 1.5).map((k) => k.id)).toEqual(['tokenizer', 'embedding', 'positional-encoding'])
})

test('teks pudar lama diganti teks tetap, seperti di layar live', () => {
  expect(text(stateAt(19.6).partial)).toBe('terus diubah jalanan.')
  expect(text(stateAt(21.6).confirmed.filter((w) => w[0] >= CLIP.from))).toBe('Tiap token terus diubah jadi vector yang namanya')
})

test('teks tetap di dalam potongan sama dengan ucapannya', () => {
  const end = stateAt(CLIP.to + 1.5)
  const clip = end.confirmed.filter((w) => w[0] >= CLIP.from && w[0] < CLIP.to)
  expect(text(clip)).toBe(
    'Tiap token terus diubah jadi vector yang namanya embedding. karena transformer nggak baca kalimat satu per satu kayak RNN, informasi urutan katanya ditambahin lewat positional encoding.',
  )
})

test('feedback asli: tujuh konsep tepat dan saran pertama ada', () => {
  expect(CONCEPTS).toHaveLength(7)
  expect(FEEDBACK.correct).toBe(7)
  expect(FEEDBACK.fix).toMatch(/softmax/)
})
