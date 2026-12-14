import type { CSSProperties } from 'react'
import { AbsoluteFill, Easing, Img, random, Sequence } from 'remotion'
import logo from '../../../frontend/public/logo.svg'
import { Empur } from '../empur'
import { Blur, Dust, ease, Grain, Hit, inOut, mix, Rise, spr, useBass, useLevels, useT } from './kit'
import { GREEN } from './opening'

// Dua adegan penutup: privasi (suara tetap di laptop) dan kartu harga.

const abs = (style: CSSProperties): CSSProperties => ({ position: 'absolute', ...style })

// ---------- 7. Privasi ----------

export const PRIVASI_SECONDS = 2.35

export function Privasi() {
  const t = useT()
  const levels = useLevels()
  const enter = ease(t, [0, 0.4], [0, 1], inOut)
  const lock = spr(t, 0.5, 'bouncy')
  const ring = ease(t, [0.55, 1.3])
  return (
    <AbsoluteFill style={{ transform: `translateY(${1080 * (1 - enter)}px)` }}>
      <Blur y={60 * Math.sin(Math.PI * enter)}>
        <AbsoluteFill style={{ background: '#173d30' }}>
          <div style={abs({ left: 960 - 300, top: 190, width: 600, height: 380, transform: 'scale(1.15)', transformOrigin: '50% 0%' })}>
            <div style={abs({ left: 40, top: 0, width: 520, height: 330, borderRadius: 26, background: '#2a2a2e', padding: 16 })}>
              <div style={{ width: '100%', height: '100%', borderRadius: 14, background: '#101413', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9 }}>
                {Array.from({ length: 22 }, (_, i) => (
                  <div key={i} style={{ width: 10, height: 14 + 150 * Math.min(1, (levels[(i % 11) + 1] ?? 0) * 2.8), borderRadius: 10, background: '#4fae8a' }} />
                ))}
              </div>
            </div>
            <div style={abs({ left: 0, top: 330, width: 600, height: 26, borderRadius: '6px 6px 22px 22px', background: '#3a3a40' })} />
            <div style={abs({ right: 0, top: -30, width: 112, height: 112, borderRadius: 112, background: '#22775b', display: 'grid', placeItems: 'center', transform: `scale(${lock})`, boxShadow: `0 0 0 ${8 + 30 * ring}px rgba(79,174,138,${0.35 * (1 - ring)})` })}>
              <svg viewBox="0 0 24 24" width="54" height="54">
                <rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="#fff" />
                <path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5" fill="none" stroke="#fff" strokeWidth="2.4" />
              </svg>
            </div>
          </div>
          <div style={abs({ left: 0, right: 0, top: 700, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 })}>
            <Rise text="Suaramu tetap di laptop." t={t} at={0.35} size={76} color="#fff" stagger={0.06} />
            <Rise text="Yang dikirim ke Gemini cuma teksnya." t={t} at={0.75} size={40} weight={500} color="rgba(255,255,255,0.72)" stagger={0.05} />
          </div>
          <Grain opacity={0.07} />
        </AbsoluteFill>
      </Blur>
      <Hit at={0.2} name="geser" volume={0.45} />
      <Hit at={0.55} name="gembok" volume={0.55} />
    </AbsoluteFill>
  )
}

// ---------- 8. Harga ----------

const LOGO = { x: 960, y: 400 }
// Harga muncul tepat di awal birama berikutnya (Iklan.tsx menaruh adegan ini di awal birama).
const PRICE = 2.6
export const FINALE_SECONDS = 7.0

export function Finale() {
  const t = useT()
  const bass = useBass()
  const land = 0.45
  const fall = t < land ? -900 * (1 - ease(t, [0.05, land], [0, 1], Easing.bezier(0.5, 0, 1, 1))) : 0
  const squash = t >= land ? 1 - spr(t, land, 'jelly') : 0
  const go = ease(t, [1.0, 1.45], [0, 1], Easing.bezier(0.5, 0, 0.6, 1))
  const merge = spr(t, 1.45, 'bouncy')
  const slide = ease(t, [1.8, 2.4], [0, 1], inOut)
  const reveal = ease(t, [1.95, 2.55], [0, 1], inOut)
  const float = Math.sin(t * 1.6) * 5 * ease(t, [3, 4])
  const price = spr(t, PRICE, 'bouncy')
  const logoX = LOGO.x - 330 * slide
  const w = 260
  const foot = mix(860, LOGO.y + 110, go) - 300 * Math.sin(Math.PI * go)
  return (
    <AbsoluteFill style={{ background: GREEN, overflow: 'hidden' }}>
      <div style={abs({ left: 960 - 900, top: 430 - 900, width: 1800, height: 1800, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.14), transparent 58%)', opacity: 0.4 + bass, transform: `scale(${1 + bass * 0.1})` })} />
      <Burst t={t} at={0} x={960} y={560} n={90} power={1500} />

      {go < 1 && (
        <div style={abs({ left: 960 - w / 2, top: foot - (132 / 120) * w + fall, width: w, height: w * 1.25, transformOrigin: '50% 88%', transform: `scale(${(1 - 0.8 * go) * (1 + 0.2 * squash)}, ${(1 - 0.8 * go) * (1 - 0.24 * squash)})` })}>
          <Sequence from={0} layout="none">
            <Empur enter={false} cues={[{ at: 0, mood: 'cheer' }]} style={{ width: '100%', height: '100%' }} />
          </Sequence>
        </div>
      )}
      <Dust t={t} at={land} x={960} y={860} n={16} spread={180} seed="fin" />

      {t > 1.35 && (
        <div style={abs({ left: logoX - 110, top: LOGO.y - 110 + float, width: 220, height: 220, transform: `scale(${merge})` })}>
          <Img src={logo} style={{ width: '100%', height: '100%', borderRadius: 52, boxShadow: '0 0 0 6px rgba(255,255,255,0.25), 0 40px 80px -30px rgba(0,0,0,0.55)' }} />
        </div>
      )}
      {t > 1.45 && t < 2.2 && <div style={abs({ left: LOGO.x - 250 * ease(t, [1.45, 2.15]), top: LOGO.y - 250 * ease(t, [1.45, 2.15]), width: 500 * ease(t, [1.45, 2.15]), height: 500 * ease(t, [1.45, 2.15]), borderRadius: '50%', border: '6px solid #fff', opacity: 1 - ease(t, [1.45, 2.15]) })} />}
      <div style={abs({ left: logoX + 150, top: LOGO.y - 120 + float, clipPath: `inset(0 ${100 - reveal * 100}% 0 0)`, fontSize: 210, fontWeight: 800, color: '#fff', letterSpacing: '-0.04em', lineHeight: 1.1, transform: `translateX(${(1 - reveal) * -60}px)` })}>Empur</div>

      {/* Hanya harga. Ajakan mencoba disampaikan presenter. */}
      <div style={abs({ left: 0, right: 0, top: 640 + float, display: 'flex', justifyContent: 'center', opacity: Math.min(1, price * 2), transform: `translateY(${(1 - price) * 40}px) scale(${0.85 + 0.15 * price})` })}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 22, padding: '26px 56px', borderRadius: 999, background: '#fff', boxShadow: '0 30px 60px -30px rgba(0,0,0,0.5)' }}>
          <span style={{ fontSize: 96, fontWeight: 800, color: '#16161d', letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' }}>Rp100.000</span>
          <span style={{ fontSize: 44, fontWeight: 500, color: '#5c5c6e' }}>per tahun</span>
        </div>
      </div>

      <div style={abs({ left: 1600 - 130, top: 1080 - 210 + 260 * (1 - spr(t, PRICE + 0.4, 'jelly')), width: 260, height: 325 })}>
        <Sequence from={Math.round((PRICE + 0.4) * 60)} layout="none">
          <Empur cues={[{ at: 0, mood: 'wave' }]} enter={false} style={{ width: '100%', height: '100%' }} />
        </Sequence>
      </div>
      <AbsoluteFill style={{ background: '#fff', opacity: 1 - ease(t, [0, 0.35]) }} />
      <Grain opacity={0.08} />

      <Hit at={0} name="konfeti" volume={0.45} />
      <Hit at={land} name="mendarat" volume={0.5} />
      <Hit at={1.2} name="whoosh" volume={0.45} />
      <Hit at={1.45} name="kilau" volume={0.45} />
      <Hit at={1.45} name="pop" volume={0.45} />
      <Hit at={1.95} name="geser" volume={0.3} />
      <Hit at={PRICE} name="harga" volume={0.7} />
      <Hit at={PRICE + 0.4} name="pop" volume={0.3} rate={1.2} />
    </AbsoluteFill>
  )
}

// Konfeti yang meledak dari satu titik: terlempar, berputar, lalu jatuh oleh gravitasi.
function Burst({ t, at, x, y, n, power }: { t: number; at: number; x: number; y: number; n: number; power: number }) {
  const d = t - at
  if (d < 0 || d > 4.5) return null
  const colors = ['#FFD84D', '#93D5FF', '#DCC2FF', '#FF93AE', '#A7F3D0', '#FF7F3F', '#ffffff']
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const a = -Math.PI / 2 + (random(`ba${at}${i}`) - 0.5) * Math.PI * 0.9
        const v = power * (0.35 + random(`bv${at}${i}`) * 0.65)
        const drag = (1 - Math.exp(-2.2 * d)) / 2.2
        const px = x + Math.cos(a) * v * drag + Math.sin(d * 3 + i) * 18
        const py = y + Math.sin(a) * v * drag + 0.5 * 900 * d * d * 0.55
        return (
          <div
            key={i}
            style={abs({
              left: px,
              top: py,
              width: 20,
              height: 10,
              borderRadius: 4,
              background: colors[i % colors.length],
              opacity: 1 - ease(d, [3.4, 4.5]),
              transform: `rotate(${d * (300 + (i % 7) * 90) + i * 37}deg) scaleX(${Math.cos(d * 6 + i)})`,
            })}
          />
        )
      })}
    </>
  )
}
