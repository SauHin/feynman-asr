import { afterEach, describe, expect, it, vi } from 'vitest'
import { activateLicense, fetchInfo } from './app-info'
import { longDate } from './format'

describe('fetchInfo', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('membaca device dan status langganan dari backend', async () => {
    const body = { device: 'cpu', lisensi: { status: 'habis', sampai: '2026-11-30' } }
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(Response.json(body))))
    expect(await fetchInfo()).toEqual(body)
  })

  it.each([
    () => Promise.reject(new TypeError('Failed to fetch')), // backend dev mati
    () => Promise.resolve(new Response('', { status: 502 })), // proxy Vite saat backend mati
  ])('tidak mengunci aplikasi kalau backend tidak menjawab (%#)', async (reply) => {
    vi.stubGlobal('fetch', vi.fn(reply))
    expect(await fetchInfo()).toBeNull()
  })
})

describe('activateLicense', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('mengirim kode dan mengembalikan statusnya', async () => {
    const fetch = vi.fn(() => Promise.resolve(Response.json({ status: 'aktif', sampai: '2027-01-05' })))
    vi.stubGlobal('fetch', fetch)
    expect(await activateLicense('EMPUR-7K3P-QX9D-M2TV')).toEqual({ status: 'aktif', sampai: '2027-01-05' })
    const init = (fetch.mock.calls[0] as unknown as [string, RequestInit])[1]
    expect(JSON.parse(init.body as string)).toEqual({ kode: 'EMPUR-7K3P-QX9D-M2TV' })
  })

  it('menganggap backend lokal yang mati sama dengan tidak bisa mengecek', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))))
    expect(await activateLicense('EMPUR-7K3P-QX9D-M2TV')).toEqual({ status: 'offline', sampai: null })
  })
})

describe('longDate', () => {
  it('menulis tanggal langganan dalam bahasa Indonesia', () => {
    expect(longDate('2027-01-05')).toBe('5 Januari 2027')
  })
})
