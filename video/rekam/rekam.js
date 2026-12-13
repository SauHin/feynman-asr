// Rekam satu sesi asli Empur (frontend cabang feat/hapus-filler + backend lokal) dengan Chromium Playwright.
// Suara Set T diputar sebagai input mic palsu, jadi audionya lewat pipeline yang sama dengan mic sungguhan.
// Setiap frame layar disimpan sebagai JPEG beserta waktunya, lalu Remotion memotongnya jadi loop demo.
// Argumen: folder frame, file WAV untuk mic, file catatan yang diunggah di setup.
const fs = require('fs')
const path = require('path')
// shortcut: path Playwright dan Chrome milik laptop tim; ganti kalau dijalankan di mesin lain.
const { chromium } = require('C:/Users/jonat/AppData/Local/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core')

const [, , OUT, WAV, CATATAN] = process.argv
// Chromium bawaan Playwright diblokir di laptop ini (Permission denied), jadi pakai Google Chrome dengan profil sementara.
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const BASE = 'http://localhost:5175'
const SUARA_DETIK = 115.4 // 1 dtk sunyi + 111,4 dtk bacaan + 3 dtk sunyi
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// Kursor tiruan: Chromium headless tidak menggambar kursor, jadi panah ini mengikuti event mouse.
const KURSOR = `addEventListener('DOMContentLoaded', () => {
  const c = document.createElement('div')
  c.id = '__kursor'
  c.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;transform:translate(-200px,-200px)'
  c.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30" style="display:block;filter:drop-shadow(0 4px 6px rgba(0,0,0,.3));transition:transform 90ms"><path d="M4 3l14.5 8.2-6.4 1.6 3.6 6.6-2.6 1.4-3.6-6.6L4.8 18.6Z" fill="#fff" stroke="#16161d" stroke-width="1.6" stroke-linejoin="round"/></svg>'
  document.documentElement.appendChild(c)
  addEventListener('mousemove', (e) => { c.style.transform = 'translate(' + (e.clientX - 5) + 'px,' + (e.clientY - 4) + 'px)' }, true)
  addEventListener('mousedown', () => { c.firstChild.style.transform = 'scale(0.82)' }, true)
  addEventListener('mouseup', () => { c.firstChild.style.transform = '' }, true)
})`

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      `--use-file-for-fake-audio-capture=${WAV}%noloop`,
      '--autoplay-policy=no-user-gesture-required',
      '--force-color-profile=srgb',
      '--hide-scrollbars',
    ],
  })
  const context = await browser.newContext({
    viewport: { width: 1536, height: 864 },
    deviceScaleFactor: 1.25,
    permissions: ['microphone'],
    colorScheme: 'light',
    locale: 'id-ID',
  })
  await context.addInitScript(KURSOR)
  const page = await context.newPage()

  const ev = []
  const mark = (n, extra = {}) => {
    ev.push({ t: Date.now() / 1000, n, ...extra })
    console.log(new Date().toISOString().slice(11, 19), n)
  }
  page.on('websocket', (ws) => {
    mark('ws', { url: ws.url() })
    ws.on('framereceived', (f) => {
      try {
        const m = JSON.parse(f.payload)
        ev.push({ t: Date.now() / 1000, n: 'pesan', m: m.type === 'transcript' ? { type: m.type, t: m.t } : m })
      } catch {}
    })
  })
  page.on('pageerror', (e) => mark('pageerror', { pesan: String(e) }))

  const frames = []
  const cdp = await context.newCDPSession(page)
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    const nama = String(frames.length).padStart(5, '0') + '.jpg'
    fs.writeFileSync(path.join(OUT, nama), Buffer.from(data, 'base64'))
    frames.push([metadata.timestamp, nama])
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
  })

  // Gerak kursor berkurva ease-in-out, lalu klik di tengah elemen.
  let mx = 1180
  let my = 640
  const gerak = async (x, y, ms = 700) => {
    const langkah = Math.max(8, Math.round(ms / 16))
    const [x0, y0] = [mx, my]
    for (let i = 1; i <= langkah; i++) {
      const u = i / langkah
      const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2
      mx = x0 + (x - x0) * e
      my = y0 + (y - y0) * e
      await page.mouse.move(mx, my)
      await sleep(ms / langkah)
    }
  }
  const klik = async (loc, ms = 700) => {
    await loc.waitFor({ state: 'visible', timeout: 120000 })
    const b = await loc.boundingBox()
    await gerak(b.x + b.width / 2, b.y + b.height / 2, ms)
    await sleep(150)
    await page.mouse.down()
    await sleep(90)
    await page.mouse.up()
  }
  const kursor = (on) => page.evaluate((v) => { const c = document.getElementById('__kursor'); if (c) c.style.display = v ? '' : 'none' }, on)
  // Gemini kadang sibuk (503). Aplikasi punya tombol Coba lagi; tekan setelah jeda, sampai berhasil.
  const tungguGemini = async (sukses, nama) => {
    for (let k = 0; k < 10; k++) {
      const gagal = page.getByRole('button', { name: 'Coba lagi' })
      const hasil = await Promise.race([
        sukses.waitFor({ timeout: 180000 }).then(() => 'ok', () => 'habis'),
        gagal.waitFor({ timeout: 180000 }).then(() => 'gagal', () => 'habis'),
      ])
      if (hasil === 'ok') return
      if (hasil === 'habis') throw new Error(nama + ': Gemini tidak menjawab')
      mark('gemini-gagal', { nama, k })
      await sleep(15000)
      await klik(gagal, 700)
      mark('coba-lagi', { nama, k })
    }
    throw new Error(nama + ': Gemini gagal 10 kali')
  }
  const gulir = async (dy, ms = 900) => {
    const langkah = Math.round(ms / 16)
    for (let i = 0; i < langkah; i++) {
      await page.mouse.wheel(0, dy / langkah)
      await sleep(ms / langkah)
    }
  }

  try {
    await page.goto(BASE + '/')
    await page.waitForLoadState('networkidle')
    await page.mouse.move(mx, my)
    await sleep(600)
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 86, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 })
    mark('beranda')
    await sleep(3000)
    await klik(page.getByRole('link', { name: 'Yuk, mulai' }), 1100)
    mark('klik-yuk-mulai')

    // Setup: topik.
    const topik = page.getByPlaceholder('Misalnya: Backpropagation')
    await topik.waitFor({ timeout: 20000 })
    await sleep(900)
    await klik(topik, 600)
    mark('ketik-topik')
    await page.keyboard.type('Transformer', { delay: 110 })
    await sleep(500)
    await klik(page.getByRole('button', { name: 'Lanjut', exact: true }), 600)
    mark('topik-lanjut')

    // Setup: materi diunggah.
    const unggah = page.getByRole('button').filter({ hasText: 'Upload file' })
    await unggah.waitFor({ timeout: 20000 })
    await sleep(900)
    await klik(unggah, 650)
    await sleep(500)
    await page.locator('input[type=file]').setInputFiles(CATATAN)
    mark('file-terpasang')
    await sleep(1300)
    await klik(page.getByRole('button', { name: 'Cari konsepnya' }), 650)
    mark('cari-konsep')

    // Gemini menyusun konsep, lalu daftar konsep tampil.
    const mulaiJelasin = page.getByRole('button', { name: 'Mulai jelasin' })
    await tungguGemini(mulaiJelasin, 'konsep')
    await page.waitForFunction(() => {
      const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Mulai jelasin')
      return b && !b.disabled
    }, null, { timeout: 120000 })
    mark('konsep-siap')
    await sleep(2500)
    await gerak(1180, 560, 500)
    await gulir(620, 1800)
    await sleep(900)
    await mulaiJelasin.scrollIntoViewIfNeeded()
    await sleep(300)
    await klik(mulaiJelasin, 800)
    mark('mulai-jelasin')

    // Live: tekan Mulai, suara Set T masuk lewat mic palsu.
    const mulai = page.getByRole('button', { name: 'Mulai', exact: true })
    await mulai.waitFor({ timeout: 30000 })
    await sleep(1800)
    await klik(mulai, 800)
    mark('klik-mulai')
    await sleep(300)
    await kursor(false) // kursor disembunyikan selama sesi supaya tidak menutupi transkrip
    await gerak(1250, 700, 300)
    await sleep((SUARA_DETIK - 2.4) * 1000)
    await kursor(true)
    await klik(page.getByRole('button', { name: 'Berhenti' }), 900)
    mark('klik-berhenti')

    const lihat = page.getByRole('link', { name: 'Lihat feedback' })
    await lihat.waitFor({ timeout: 60000 })
    await sleep(1800)
    await klik(lihat, 800)
    mark('lihat-feedback')

    // Feedback dari Gemini.
    await tungguGemini(page.getByRole('heading', { name: 'Penjelasanmu udah aku baca. Ini feedback-nya!' }), 'feedback')
    mark('feedback-siap')
    await gerak(1500, 840, 500)
    await sleep(3500)
    await gulir(430, 1100)
    mark('gulir-feedback')
    await sleep(4000)
    mark('selesai')
  } catch (e) {
    mark('gagal', { pesan: String(e) })
    process.exitCode = 1
  } finally {
    await cdp.send('Page.stopScreencast').catch(() => {})
    await page.screenshot({ path: path.join(OUT, 'akhir.png') }).catch(() => {})
    fs.writeFileSync(path.join(OUT, 'indeks.json'), JSON.stringify({ frames, ev }))
    console.log('frame:', frames.length)
    await browser.close()
  }
})()
