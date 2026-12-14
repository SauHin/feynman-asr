import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { addMonths, extendedUntil, newCode } from './lisensi.mjs'
import worker, { hashCode, normalizeCode, statusOn, todayWib } from './worker.mjs'

const setting = (file, name) =>
  readFileSync(new URL(file, import.meta.url), 'utf8').match(new RegExp(`^${name} = "(.+)"`, 'm'))[1]
const MODEL = setting('wrangler.toml', 'GEMINI_MODEL')
const FALLBACK = setting('wrangler.toml', 'GEMINI_FALLBACK_MODEL')
const GEMINI = `/v1beta/models/${MODEL}:generateContent`
const ACTIVE = 'EMPUR-7K3P-QX9D-M2TV'
const EXPIRED = 'EMPUR-0000-0000-0001'

const kv = {
  [`lisensi:${await hashCode(ACTIVE)}`]: '{"sampai": "2999-12-31", "catatan": "tes"}',
  [`lisensi:${await hashCode(EXPIRED)}`]: '{"sampai": "2000-01-01", "catatan": "tes"}',
}
const env = {
  LISENSI: { get: async (key, type) => (type === 'json' && key in kv ? JSON.parse(kv[key]) : null) },
  GEMINI_API_KEY: 'kunci-server',
  GEMINI_MODEL: MODEL,
  GEMINI_FALLBACK_MODEL: FALLBACK,
}
const call = (path, { method = 'POST', headers = {}, body } = {}) =>
  worker.fetch(new Request(`https://empur-proxy.example${path}`, { method, headers, body }), env)
const google = (t, response) =>
  t.mock.method(globalThis, 'fetch', async () => response ?? assert.fail('Google tidak boleh dipanggil'))

test('model di wrangler.toml sama dengan backend/config.py', () => {
  assert.equal(MODEL, setting('../backend/config.py', 'GEMINI_MODEL'))
  assert.equal(FALLBACK, setting('../backend/config.py', 'GEMINI_FALLBACK_MODEL'))
})

test('model cadangan juga diteruskan ke Google', async (t) => {
  const fetch = google(t, new Response('{"candidates": []}'))
  const path = `/v1beta/models/${FALLBACK}:generateContent`
  const res = await call(path, { headers: { 'x-empur-lisensi': ACTIVE, 'content-length': '2' }, body: '{}' })
  assert.equal(res.status, 200)
  assert.equal(fetch.mock.calls[0].arguments[0], `https://generativelanguage.googleapis.com${path}`)
})

test('POST /lisensi menjawab status dan tanggal habis', async () => {
  const cases = [
    [{ 'x-empur-lisensi': ACTIVE }, 200, { status: 'aktif', sampai: '2999-12-31' }],
    [{ 'x-empur-lisensi': ' empur 7k3p-qx9d-m2tv ' }, 200, { status: 'aktif', sampai: '2999-12-31' }],
    [{ 'x-empur-lisensi': EXPIRED }, 403, { status: 'habis', sampai: '2000-01-01' }],
    [{ 'x-empur-lisensi': 'EMPUR-AAAA-BBBB-CCCC' }, 403, { status: 'tidak-dikenal', sampai: null }],
    [{}, 403, { status: 'tidak-dikenal', sampai: null }],
  ]
  for (const [headers, status, body] of cases) {
    const res = await call('/lisensi', { headers })
    assert.equal(res.status, status)
    assert.deepEqual(await res.json(), body)
  }
})

test('method atau path lain menjawab 404', async (t) => {
  google(t)
  const routes = [['GET', '/lisensi'], ['GET', GEMINI], ['POST', '/'], ['POST', '/v1beta/models/gemini-2.5-pro:generateContent']]
  for (const [method, path] of routes) {
    assert.equal((await call(path, { method, headers: { 'x-empur-lisensi': ACTIVE } })).status, 404)
  }
})

test('Gemini menolak kode yang tidak aktif tanpa memanggil Google', async (t) => {
  google(t)
  for (const [headers, body] of [
    [{ 'x-empur-lisensi': EXPIRED }, { status: 'habis', sampai: '2000-01-01' }],
    [{}, { status: 'tidak-dikenal', sampai: null }],
  ]) {
    const res = await call(GEMINI, { headers: { ...headers, 'content-length': '2' }, body: '{}' })
    assert.equal(res.status, 403)
    assert.deepEqual(await res.json(), body)
  }
})

test('body tanpa Content-Length atau di atas 1.000.000 byte ditolak dengan 413', async (t) => {
  google(t)
  for (const length of [{}, { 'content-length': '1000001' }]) {
    const res = await call(GEMINI, { headers: { 'x-empur-lisensi': ACTIVE, ...length }, body: '{}' })
    assert.equal(res.status, 413)
  }
})

test('hanya kunci server yang sampai ke Google', async (t) => {
  const fetch = google(t, new Response('{"candidates": []}'))
  const body = '{"contents": []}'
  const res = await call(`${GEMINI}?key=kunci-klien`, {
    headers: {
      'x-empur-lisensi': ACTIVE,
      'content-length': String(body.length),
      'x-goog-api-key': 'kunci-klien',
      authorization: 'Bearer kunci-klien',
    },
    body,
  })
  assert.equal(res.status, 200)
  const [url, init] = fetch.mock.calls[0].arguments
  assert.equal(url, `https://generativelanguage.googleapis.com${GEMINI}`)
  assert.deepEqual(init.headers, { 'content-type': 'application/json', 'x-goog-api-key': 'kunci-server' })
  assert.equal(new TextDecoder().decode(init.body), body)
})

test('status dan body Google diteruskan apa adanya', async (t) => {
  google(t, new Response('{"error": {"code": 429}}', { status: 429 }))
  const res = await call(GEMINI, { headers: { 'x-empur-lisensi': ACTIVE, 'content-length': '2' }, body: '{}' })
  assert.equal(res.status, 429)
  assert.equal(await res.text(), '{"error": {"code": 429}}')
})

test('kode: normalisasi, hash, dan format', async () => {
  assert.equal(normalizeCode(' empur-7k3p qx9d_m2tv '), 'EMPUR7K3PQX9DM2TV')
  assert.equal(await hashCode('empur-7k3p-qx9d-m2tv'), createHash('sha256').update('EMPUR7K3PQX9DM2TV').digest('hex'))
  assert.match(newCode(), /^EMPUR(-[0-9A-HJKMNP-TV-Z]{4}){3}$/)
  assert.notEqual(newCode(), newCode())
})

test('tanggal: WIB, status, tambah bulan, dan perpanjangan', () => {
  assert.equal(todayWib(Date.parse('2026-12-05T16:59:59Z')), '2026-12-05')
  assert.equal(todayWib(Date.parse('2026-12-05T17:00:00Z')), '2026-12-06')
  assert.equal(statusOn('2026-12-05', '2026-12-05'), 'aktif')
  assert.equal(statusOn('2026-12-05', '2026-12-06'), 'habis')
  assert.equal(statusOn(null, '2026-12-06'), 'tidak-dikenal')
  assert.equal(addMonths('2026-12-05', 1), '2027-01-05')
  assert.equal(addMonths('2027-01-31', 1), '2027-02-28')
  assert.equal(addMonths('2028-01-31', 1), '2028-02-29')
  assert.equal(extendedUntil('2027-01-20', 1, '2026-12-05'), '2027-02-20')
  assert.equal(extendedUntil('2026-11-01', 1, '2026-12-05'), '2027-01-05')
})
