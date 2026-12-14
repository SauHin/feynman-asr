// Worker Cloudflare yang memegang kunci Gemini Empur dan daftar langganan. Panduan: README.md.
const GOOGLE = 'https://generativelanguage.googleapis.com'
const MAX_BODY = 1_000_000

export const normalizeCode = (code) => code.toUpperCase().replace(/[^A-Z0-9]/g, '')

export async function hashCode(code) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(normalizeCode(code)))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

// Tanggal hari ini di WIB (UTC+7) menurut jam server, jadi jam laptop pembeli tidak berpengaruh.
export const todayWib = (now = Date.now()) => new Date(now + 7 * 3600_000).toISOString().slice(0, 10)

export const statusOn = (sampai, today = todayWib()) =>
  !sampai ? 'tidak-dikenal' : today <= sampai ? 'aktif' : 'habis'

async function checkLicense(request, env) {
  const code = request.headers.get('x-empur-lisensi')
  const data = code ? await env.LISENSI.get(`lisensi:${await hashCode(code)}`, 'json') : null
  const sampai = data?.sampai ?? null
  return { status: statusOn(sampai), sampai }
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url)
    // Model utama dan model cadangan dari backend/config.py. Model lain ditolak, jadi kunci tidak bisa dipakai untuk
    // model yang lebih mahal.
    const gemini = [env.GEMINI_MODEL, env.GEMINI_FALLBACK_MODEL].map((m) => `/v1beta/models/${m}:generateContent`)
    if (request.method !== 'POST' || (pathname !== '/lisensi' && !gemini.includes(pathname))) {
      return new Response(null, { status: 404 })
    }
    const license = await checkLicense(request, env)
    if (pathname === '/lisensi' || license.status !== 'aktif') {
      return Response.json(license, { status: license.status === 'aktif' ? 200 : 403 })
    }
    const length = request.headers.get('content-length')
    if (length === null || !(Number(length) <= MAX_BODY)) return new Response(null, { status: 413 })
    // Header dibuat baru. Header dari aplikasi, termasuk x-goog-api-key palsu, tidak pernah sampai ke Google.
    // Status dan body Google diteruskan apa adanya, jadi percobaan ulang untuk 429 dan 5xx di aplikasi tetap jalan.
    return fetch(GOOGLE + pathname, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: await request.arrayBuffer(),
    })
  },
}
