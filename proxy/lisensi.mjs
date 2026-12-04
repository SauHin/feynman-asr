// CLI pengembang untuk daftar langganan di Workers KV, lewat `npx wrangler kv key`. Panduan: README.md.
import { execSync } from 'node:child_process'
import { webcrypto } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { parseArgs } from 'node:util'
import { hashCode, todayWib } from './worker.mjs'

globalThis.crypto ??= webcrypto // Node 18 belum punya crypto global.

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ' // Crockford base32: tanpa I, L, O, U
const USAGE = `Pemakaian:
  node lisensi.mjs buat --bulan 1 --catatan "nama pembeli"
  node lisensi.mjs perpanjang EMPUR-XXXX-XXXX-XXXX --bulan 1
  node lisensi.mjs cabut EMPUR-XXXX-XXXX-XXXX`

// 256 habis dibagi 32, jadi setiap huruf punya peluang yang sama.
export function newCode() {
  const chars = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => ALPHABET[b % 32]).join('')
  return `EMPUR-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8)}`
}

// Tanggal yang tidak ada di bulan tujuan menjadi hari terakhir bulan itu: 31 Januari + 1 bulan = 28 Februari.
export function addMonths(date, months) {
  const [y, m, d] = date.split('-').map(Number)
  const lastDay = new Date(Date.UTC(y, m + months, 0)).getUTCDate()
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, lastDay))).toISOString().slice(0, 10)
}

// Perpanjangan dihitung dari tanggal habis atau hari ini, mana yang lebih akhir.
export const extendedUntil = (sampai, months, today = todayWib()) => addMonths(sampai > today ? sampai : today, months)

// npx di Windows berupa file .cmd yang butuh shell, jadi perintahnya dirakit sebagai satu string.
// Isinya hanya huruf, angka, dan titik dua, kecuali path file sementara yang diberi tanda kutip.
// cwd folder ini, supaya wrangler menemukan wrangler.toml dari folder mana pun skrip dijalankan.
function wrangler(args, capture = false) {
  return execSync(`npx --yes wrangler kv key ${args} --binding LISENSI --remote`, {
    cwd: new URL('.', import.meta.url),
    encoding: 'utf8',
    stdio: ['inherit', capture ? 'pipe' : 'inherit', 'inherit'],
  })
}

// `kv key get` menulis nilai mentah ke stdout tanpa banner. Kunci yang tidak ada membuat wrangler gagal
// atau mencetak "Value not found". Keduanya menghentikan perintah sebelum ada data yang berubah.
function read(key) {
  const json = wrangler(`get ${key}`, true).match(/\{[\s\S]*\}/)?.[0]
  return json ? JSON.parse(json) : null
}

// Nilai dikirim lewat file, karena tanda kutip JSON di baris perintah cmd.exe mudah rusak.
function write(key, value) {
  const dir = mkdtempSync(join(tmpdir(), 'empur-'))
  const file = join(dir, 'nilai.json')
  try {
    writeFileSync(file, JSON.stringify(value))
    wrangler(`put ${key} --path "${file}"`)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

async function main(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { bulan: { type: 'string' }, catatan: { type: 'string', default: '' } },
  })
  const [command, code] = positionals
  const months = Number(values.bulan)
  if (!['buat', 'perpanjang', 'cabut'].includes(command) || (command !== 'buat' && !code)) throw new Error(USAGE)
  if (command !== 'cabut' && !(Number.isInteger(months) && months > 0)) {
    throw new Error('Isi --bulan dengan bilangan bulat positif, misalnya --bulan 1.')
  }

  if (command === 'buat') {
    const created = newCode()
    const sampai = addMonths(todayWib(), months)
    write(`lisensi:${await hashCode(created)}`, { sampai, catatan: values.catatan })
    console.log(`Kode baru: ${created}\nAktif sampai ${sampai}.`)
    return
  }

  const key = `lisensi:${await hashCode(code)}`
  const data = read(key)
  if (!data) throw new Error(`Kode ${code} tidak dikenal.`)
  if (command === 'cabut') {
    wrangler(`delete ${key}`)
    console.log(`Kode ${code} dicabut.`)
    return
  }
  const sampai = extendedUntil(data.sampai, months)
  write(key, { ...data, sampai })
  console.log(`Kode ${code} aktif sampai ${sampai}.`)
}

if (basename(process.argv[1] ?? '') === 'lisensi.mjs') {
  main(process.argv.slice(2)).catch((e) => {
    console.error(e.message)
    process.exitCode = 1
  })
}
