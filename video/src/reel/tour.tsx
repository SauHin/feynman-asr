import { visualizeAudio, useAudioData } from '@remotion/media-utils'
import type { CSSProperties, ReactNode } from 'react'
import { AbsoluteFill, Easing, Html5Audio, interpolateColors, Sequence, staticFile, useVideoConfig } from 'remotion'
import { Empur, type Cue } from '../empur'
import { C, Pill, StatusIcon } from '../ui'
import { Blur, Dust, ease, exitUp, Grain, Hit, inExpo, inOut, jump, Label, mix, Odometer, Rise, spr, useT } from './kit'
import { DIVE_COLOR } from './opening'
import { CLIP, CONCEPTS as SESI, CONTEXT_FROM, FEEDBACK, stateAt, TICKS as SESI_TICKS, TOPIC } from './sesi'

// Tur aplikasi: setup dalam ruang 3D, baris konsep yang terbang ke agenda live, sesi live dengan kamera,
// lalu feedback. Copy mengikuti aplikasi (nada santai). Isi sesi live dan feedback berasal dari sesi.ts.

const at60 = (s: number) => Math.round(s * 60)
const abs = (style: CSSProperties): CSSProperties => ({ position: 'absolute', ...style })
const STAGE = 'linear-gradient(180deg, #f7f9f8 0%, #e8eeeb 100%)'
const CONCEPTS = SESI.map((c) => c.name)
const N = CONCEPTS.length
export const SUARA = 'iklan/suara-transformer.wav'

// Kotak Empur berukuran `width`, untuk diletakkan dengan left/top.
function Actor({ cues, width, from = 0, style, ...rest }: { cues: Cue[]; width: number; from?: number; style?: CSSProperties } & Omit<Parameters<typeof Empur>[0], 'cues' | 'style'>) {
  return (
    <div style={abs({ width, height: width * 1.25, ...style })}>
      <Sequence from={at60(from)} layout="none">
        <Empur cues={cues} {...rest} style={{ width: '100%', height: '100%' }} />
      </Sequence>
    </div>
  )
}

function Chapter({ t, at, n, text }: { t: number; at: number; n: number; text: string }) {
  const p = spr(t, at, 'bouncy')
  return (
    <div style={abs({ left: 140, top: 104, display: 'flex', alignItems: 'center', gap: 18, opacity: Math.min(1, p * 2), transform: `translateX(${(1 - p) * -40}px)` })}>
      <div style={{ width: 64, height: 64, borderRadius: 64, background: '#FFD84D', display: 'grid', placeItems: 'center', fontSize: 32, fontWeight: 700, color: C.ink, transform: `scale(${p})` }}>{n}</div>
      <span style={{ fontSize: 34, fontWeight: 600, color: C.ink }}>{text}</span>
    </div>
  )
}

// ---------- 4. Setup ----------

// Kartu setup saat sudah rata (sebelum diserahkan ke live). Baris konsep ke-i ada di SETUP_ROW(i).
const CARD = { x: 900, y: 140, w: 880, h: 830 }
const LIST_Y = 436
const STEP = 54
const SETUP_ROW = (i: number) => ({ x: CARD.x + 52, y: CARD.y + LIST_Y + STEP * i, w: 776, h: 46 })
const TYPE = 0.62
const THROW = 2.0
const LAND = 2.5
const BURST = 3.45
const DOCK = (i: number) => 3.85 + 0.07 * i
export const HANDOFF = 5.4

export function Setup() {
  const t = useT()
  const iris = ease(t, [0, 0.55], [0, 1300])
  const enter = spr(t, 0.2, 'soft')
  const flat = ease(t, [5.0, 5.35], [0, 1], inOut)
  const rotY = mix(mix(-26, -9, ease(t, [0.2, 5.0], [0, 1], inOut)), 0, flat)
  const rotX = mix(mix(9, 3, ease(t, [0.2, 5.0], [0, 1], inOut)), 0, flat)
  const recede = ease(t, [HANDOFF, 5.75], [0, 1], inExpo)
  return (
    <AbsoluteFill style={{ background: DIVE_COLOR }}>
      <AbsoluteFill style={{ clipPath: `circle(${iris}px at 960px 540px)`, background: STAGE }}>
        <div style={abs({ left: 1100, top: -300, width: 1200, height: 1200, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,216,77,0.22), transparent 62%)' })} />
        <div style={{ opacity: 1 - recede }}>
          <Chapter t={t} at={0.25} n={1} text="Pilih topik" />
          <div style={abs({ left: 140, top: 380, width: 660 })}>
            <div style={exitUp(t, 1.62)}>{t < 2.0 && <Rise text="Ketik topiknya." t={t} at={0.35} size={84} />}</div>
          </div>
          <div style={abs({ left: 140, top: 380, width: 660 })}>
            <div style={exitUp(t, 3.25)}>{t > 1.9 && t < 3.6 && <Rise text="Lempar catatanmu." t={t} at={2.0} size={84} />}</div>
          </div>
          <div style={abs({ left: 140, top: 380, width: 660 })}>
            <div style={exitUp(t, 5.0)}>{t > 3.5 && <Rise text="Empur bikin daftar konsepnya." t={t} at={3.6} size={84} />}</div>
          </div>
        </div>

        <AbsoluteFill style={{ perspective: 1800, perspectiveOrigin: '1340px 540px' }}>
          <div
            style={abs({
              left: CARD.x,
              top: CARD.y,
              width: CARD.w,
              height: CARD.h,
              transformStyle: 'preserve-3d',
              transformOrigin: '50% 50%',
              opacity: Math.min(1, enter * 1.5) * (1 - recede),
              transform: `translateX(${(1 - enter) * 500}px) rotateY(${rotY}deg) rotateX(${rotX}deg) scale(${1 - 0.08 * recede})`,
            })}
          >
            <Actor
              width={150}
              from={0.5}
              style={{ left: 54, top: -128 }}
              cues={[
                { at: 0, mood: 'wave' },
                { at: at60(TYPE - 0.5), mood: 'listen', gaze: [1.5, 1.5] },
                { at: at60(THROW - 0.5), mood: 'curious', gaze: [-2, 0.5] },
                { at: at60(2.85 - 0.5), mood: 'think' },
                { at: at60(4.4 - 0.5), mood: 'happy' },
              ]}
            />
            <div style={abs({ inset: 0, borderRadius: 40, background: '#fff', boxShadow: '0 60px 120px -50px rgba(22,22,29,0.45), 0 0 0 1.5px #e7e7ec' })}>
              <div style={abs({ left: 52, top: 46, fontSize: 36, fontWeight: 600, color: C.ink })}>Halo! Mau jelasin topik apa hari ini?</div>
              <Field t={t} />
              <div style={abs({ left: 52, top: 214, fontSize: 22, color: C.ink3 })}>Satu subtopik aja, biar cukup 2–5 menit.</div>
              <DropZone t={t} />
              <div style={abs({ left: 52, top: LIST_Y - 40, fontSize: 24, fontWeight: 600, color: C.ink3, opacity: ease(t, [BURST, BURST + 0.3]) })}>Daftar konsep</div>
              {t < HANDOFF && <Chips t={t} />}
            </div>
          </div>
        </AbsoluteFill>
        <Grain opacity={0.05} />
      </AbsoluteFill>

      <Hit at={0.25} name="geser" volume={0.35} />
      {Array.from(TOPIC, (_, i) => (
        <Hit key={i} at={TYPE + i * 0.05} name="ketik" volume={0.3} rate={1 + 0.04 * (i % 3)} />
      ))}
      <Hit at={THROW} name="lempar" volume={0.5} />
      <Hit at={LAND} name="mendarat" volume={0.55} />
      <Hit at={BURST} name="muncul" volume={0.5} />
      {CONCEPTS.map((_, i) => (
        <Hit key={`n${i}`} at={DOCK(i) + 0.22} name="konsep" volume={0.32} rate={1 + 0.06 * i} />
      ))}
      <Hit at={5.0} name="geser" volume={0.3} />
    </AbsoluteFill>
  )
}

function Field({ t }: { t: number }) {
  const n = Math.max(0, Math.min(TOPIC.length, Math.floor((t - TYPE) / 0.05) + 1))
  const focus = t > TYPE - 0.2 && t < TYPE + 1.3
  return (
    <div
      style={abs({
        left: 52,
        top: 116,
        width: 776,
        height: 86,
        borderRadius: 20,
        border: `2px solid ${focus ? '#4b7bff' : C.line}`,
        boxShadow: focus ? '0 0 0 5px rgba(75,123,255,0.18)' : undefined,
        display: 'flex',
        alignItems: 'center',
        padding: '0 26px',
        fontSize: 34,
        color: n ? C.ink : C.ink3,
      })}
    >
      {n ? TOPIC.slice(0, n) : 'Misalnya: Backpropagation'}
      {focus && Math.floor(t * 4) % 2 === 0 && <span style={{ width: 3, height: 40, marginLeft: 3, background: C.go, borderRadius: 2 }} />}
    </div>
  )
}

// Zona unggah dan file yang dilempar dari luar kartu: melengkung, berputar, lalu mendarat memantul.
function DropZone({ t }: { t: number }) {
  const fly = ease(t, [THROW, LAND], [0, 1], (u) => u)
  const landed = t >= LAND
  const squash = landed ? 1 - spr(t, LAND, 'jelly') : 0
  const [x, y] = landed ? [0, 0] : [mix(-1150, 0, fly), mix(260, 0, fly) - 340 * Math.sin(Math.PI * fly)]
  const rot = landed ? 0 : -540 * (1 - Math.sin((fly * Math.PI) / 2))
  const ring = ease(t, [LAND, LAND + 0.7])
  const scan = ease(t, [2.85, 3.35], [-0.2, 1.2], inOut)
  return (
    <div style={abs({ left: 52, top: 262, width: 776, height: 116, borderRadius: 24, border: `2.5px dashed rgba(34,119,91,${landed ? 0.22 : 0.45})`, background: `rgba(34,119,91,${0.04 + 0.12 * (landed ? 1 - ring : 0)})` })}>
      {!landed && t < THROW + 0.2 && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 25, color: C.go, fontWeight: 500 }}>Taruh PDF atau PPTX di sini</div>}
      {landed && ring < 1 && <div style={abs({ left: 388 - 200 * (0.5 + ring), top: 58 - 60 * (0.5 + ring), width: 400 * (0.5 + ring), height: 120 * (0.5 + ring), borderRadius: '50%', border: `3px solid ${C.go}`, opacity: 1 - ring })} />}
      {t >= THROW && (
        <div style={abs({ left: 388 - 250, top: 12, width: 500, height: 92, transform: `translate(${x}px, ${y}px) rotate(${rot}deg) scale(${1 + 0.18 * squash}, ${1 - 0.22 * squash})`, transformOrigin: '50% 100%' })}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, height: '100%', padding: '0 24px 0 14px', borderRadius: 20, background: '#fff', boxShadow: '0 18px 36px -18px rgba(22,22,29,0.45), 0 0 0 1.5px #e7e7ec', overflow: 'hidden', position: 'relative' }}>
            <div style={{ width: 56, height: 66, borderRadius: 12, background: '#F04438', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 17, fontWeight: 700, flexShrink: 0 }}>PDF</div>
            <div>
              <div style={{ fontSize: 27, fontWeight: 600, color: C.ink }}>catatan-transformer.pdf</div>
              <div style={{ fontSize: 21, color: C.ink3 }}>Materi kuliah</div>
            </div>
            {scan > -0.2 && scan < 1.2 && <div style={abs({ top: 0, bottom: 0, left: `${scan * 100 - 20}%`, width: '22%', background: 'linear-gradient(90deg, transparent, rgba(255,216,77,0.55), transparent)' })} />}
          </div>
        </div>
      )}
      <Dust t={t} at={LAND} x={388} y={100} n={14} spread={170} seed="drop" />
    </div>
  )
}

// Konsep meletup dari file, melayang, lalu mendarat satu per satu di baris daftar.
const SCATTER: [number, number, number][] = [
  [-140, 120, -12],
  [700, 20, 10],
  [-230, 470, 8],
  [760, 410, -9],
  [300, 620, 6],
  [-90, 720, -7],
  [660, 700, 9],
]
function Chips({ t }: { t: number }) {
  return (
    <>
      {CONCEPTS.map((name, i) => {
        if (t < BURST) return null
        const burst = spr(t, BURST + i * 0.03, 'bouncy')
        const dock = spr(t, DOCK(i), 'soft')
        const origin = [388 - 130 + 52, 262 + 58 - 23]
        const [sx, sy, sr] = SCATTER[i]
        const free = [mix(origin[0], sx, burst), mix(origin[1], sy, burst)]
        const x = mix(free[0], 52, dock)
        const y = mix(free[1], LIST_Y + STEP * i, dock) - 60 * Math.sin(Math.PI * Math.min(1, dock))
        const w = mix(260, 776, dock)
        return (
          <div
            key={name}
            style={abs({
              left: x,
              top: y,
              minWidth: w,
              height: 46,
              whiteSpace: 'nowrap',
              gap: 24,
              borderRadius: 16,
              background: dock > 0.9 ? C.card : '#fff',
              boxShadow: `0 ${16 * (1 - dock)}px ${30 * (1 - dock)}px -14px rgba(22,22,29,0.4)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 18px 0 22px',
              fontSize: 23,
              fontWeight: 600,
              color: C.ink,
              transform: `rotate(${sr * (1 - dock) * burst}deg) scale(${0.4 + 0.6 * Math.min(1, burst)})`,
              opacity: Math.min(1, burst * 3),
            })}
          >
            {name}
            <span style={{ opacity: ease(dock, [0.7, 1]) }}>
              <StatusIcon status="none" size={26} />
            </span>
          </div>
        )
      })}
    </>
  )
}

// ---------- 5. Live ----------

const WIN = { x: 120, y: 70, w: 1680, h: 940 }
const AGENDA = { x: 32, y: 112, w: 500, h: 700 }
const ROW0 = 112
const ROW = 72
const TRANS = { x: 556, y: 112, w: 1092, h: 700 }
const LIVE_ROW = (i: number) => ({ x: WIN.x + AGENDA.x + 24, y: WIN.y + AGENDA.y + ROW0 + ROW * i, w: AGENDA.w - 48, h: 60 })
const HOME = { x: TRANS.x + 40, y: TRANS.y + 488, w: 160 }
const HAND = { x: ((120 - 114) / 120) * HOME.w, y: (77.5 / 150) * HOME.w * 1.25 }
const DOCKED = 0.75

// Suara mulai di LEAD, setelah baris konsep berlabuh. Detik adegan t sama dengan detik sesi wallAt(t).
export const LEAD = 0.9
const wallAt = (t: number) => CLIP.from + Math.max(0, t - LEAD)
const sceneAt = (s: number) => LEAD + s - CLIP.from
export const PUSH = [19.4, 19.8] as const
const TICKS = SESI_TICKS.map((k) => ({ i: SESI.findIndex((c) => c.id === k.id), t: sceneAt(k.t) })).filter((k) => k.t > 0 && k.t < PUSH[0])
const TRAVEL = 0.4
const DRAW = 0.37
const WRITE = 1.15
const RECENT = 5 // RECENT_SECONDS di lib/kapur.ts
const covered = (i: number, t: number) => TICKS.some((k) => k.i === i && k.t + DRAW <= t)

// Kamera: [detik, skala, fokus x, fokus y di layar]. Setiap ruas ease in-out. Fokus pindah ke agenda tepat
// sebelum tiap centang, dan ke transkrip saat teks pudar berganti.
const CAMERA: [number, number, number, number][] = [
  [0, 1, 960, 540],
  [1.6, 1, 960, 540],
  [2.2, 1.35, 600, 440],
  [4.0, 1.35, 600, 440],
  [4.6, 1.3, 1180, 430],
  [6.5, 1.3, 1180, 430],
  [6.95, 1.35, 600, 470],
  [8.6, 1.35, 600, 470],
  [9.3, 1, 960, 540],
  [12.2, 1, 960, 540],
  [12.8, 1.3, 1180, 450],
  [15.6, 1.3, 1180, 450],
  [16.4, 1.12, 900, 520],
  [17.4, 1.12, 900, 520],
  [17.9, 1.35, 600, 520],
  [19.2, 1.35, 600, 520],
  [19.6, 1, 960, 540],
]
function camera(t: number) {
  const i = Math.max(0, CAMERA.findLastIndex(([s]) => s <= t))
  const [t0, ...a] = CAMERA[i]
  const [t1, ...b] = CAMERA[Math.min(i + 1, CAMERA.length - 1)]
  const u = t1 === t0 ? 0 : inOut(Math.min(1, (t - t0) / (t1 - t0)))
  const [s, x, y] = a.map((v, k) => v + (b[k] - v) * u)
  return { s, x, y }
}
const project = (cam: ReturnType<typeof camera>, x: number, y: number): [number, number] => [960 + (x - cam.x) * cam.s, 540 + (y - cam.y) * cam.s]

export function Live() {
  const t = useT()
  const wall = wallAt(t)
  const state = stateAt(wall)
  const cam = camera(t)
  const appear = ease(t, [0.1, 0.42], [0, 1], inOut)
  const push = ease(t, [PUSH[0], PUSH[1]], [0, 1], inOut)
  // Kabur kedalaman: kartu yang tidak sedang difokus kamera sedikit kabur.
  const zoom = Math.max(0, cam.s - 1)
  const blurAgenda = cam.x > 850 ? zoom * 9 : 0
  const blurTrans = cam.x < 800 ? zoom * 7 : 0

  const tick = TICKS.findLast((e) => e.t <= t && t < e.t + WRITE + TRAVEL)
  const go = tick ? ease(t, [tick.t, tick.t + TRAVEL], [0, 1], Easing.bezier(0.16, 1, 0.3, 1)) * (1 - ease(t, [tick.t + WRITE, tick.t + WRITE + TRAVEL], [0, 1], Easing.bezier(0.16, 1, 0.3, 1))) : 0
  const writing = !!tick && t < tick.t + WRITE
  const target = tick ? { x: AGENDA.x + AGENDA.w - 24 - 18 - 2, y: AGENDA.y + ROW0 + tick.i * ROW + 30 } : { x: 0, y: 0 }
  const reach = { x: (target.x - HOME.x - HAND.x) * go, y: (target.y - HOME.y - HAND.y) * go }

  // Kalimat Empur mengikuti lib/kapur.ts: "Yes! X kebahas." selama 5 detik setelah centang, lalu saran konsep berikutnya.
  const cues: Cue[] = [{ at: 0, mood: 'listen' }]
  TICKS.forEach((e, k) => {
    cues.push({ at: at60(e.t), mood: 'happy', tick: true }, { at: at60(e.t + WRITE), mood: 'happy' })
    if (k === TICKS.length - 1 || TICKS[k + 1].t > e.t + RECENT) cues.push({ at: at60(e.t + RECENT), mood: 'listen' })
  })
  const last = TICKS.findLast((e) => e.t <= t)
  const recent = !!last && t - last.t < RECENT
  const next = SESI.find((_, i) => !covered(i, t))
  const line = recent ? `Yes! ${CONCEPTS[last.i]} kebahas.` : next ? `Lanjut! Habis ini bisa bahas ${next.name}.` : 'Terus, aku nyimak.'
  const lineAt = recent ? last.t + WRITE + TRAVEL : last ? last.t + RECENT : 0.9

  return (
    <AbsoluteFill>
      <Blur x={70 * Math.sin(Math.PI * push)}>
        <AbsoluteFill style={{ transform: `translateX(${-1920 * push}px)` }}>
          <AbsoluteFill style={{ background: '#eef5f1', opacity: appear }} />
          <AbsoluteFill style={{ perspective: 2400, opacity: appear }}>
            <div style={abs({ inset: 0, transformOrigin: '0 0', transform: `translate(960px, 540px) scale(${cam.s}) translate(${-cam.x}px, ${-cam.y}px)` })}>
              <div style={abs({ left: WIN.x, top: WIN.y, width: WIN.w, height: WIN.h, borderRadius: 36, background: '#fff', boxShadow: '0 70px 140px -60px rgba(23,82,63,0.5), 0 0 0 1.5px #e3ebe7', transform: `rotateX(${(1 - appear) * 10}deg) scale(${1 + 0.05 * (1 - appear)})` })}>
                <TopBar t={t} wall={wall} latencyMs={state.latencyMs} />
                <div style={abs({ left: AGENDA.x, top: AGENDA.y, width: AGENDA.w, height: AGENDA.h, borderRadius: 30, background: C.card, padding: 28, filter: blurAgenda > 0.3 ? `blur(${blurAgenda}px)` : undefined })}>
                  <div style={{ fontSize: 27, fontWeight: 600, color: C.ink }}>Agenda</div>
                  <div style={{ fontSize: 17, color: C.ink3, marginTop: 4 }}>Centangnya sementara, nanti dicek ulang.</div>
                  {t >= DOCKED &&
                    CONCEPTS.map((name, i) => {
                      const on = covered(i, t)
                      const k = TICKS.find((e) => e.i === i)
                      return (
                        <div key={name} style={abs({ left: 24, top: ROW0 + i * ROW, width: AGENDA.w - 48, height: 60, borderRadius: 18, background: '#fff', display: 'flex', alignItems: 'center', padding: '0 16px 0 22px' })}>
                          {/* Yang belum dibahas paling tegas; yang sudah dibahas meredup, sama dengan agenda di aplikasi. */}
                          <span style={{ fontSize: 23, fontWeight: on ? 500 : 600, color: on ? C.ink3 : C.ink, flex: 1, whiteSpace: 'nowrap' }}>{name}</span>
                          <span style={{ fontSize: 17, color: C.ink3, marginRight: 12 }}>{on ? 'dibahas' : 'belum'}</span>
                          <StatusIcon status={on ? 'explained' : 'none'} size={32} drawAt={k ? at60(k.t + DRAW) : -99} />
                        </div>
                      )
                    })}
                  <div style={abs({ left: 28, bottom: 24, display: 'flex', gap: 22, fontSize: 18, color: C.ink2, alignItems: 'center' })}>
                    {(['none', 'explained'] as const).map((s) => (
                      <span key={s} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <StatusIcon status={s} size={24} />
                        {s === 'none' ? 'belum' : 'dibahas'}
                      </span>
                    ))}
                  </div>
                </div>
                {TICKS.map((e) => (
                  <Dust key={e.t} t={t} at={e.t + DRAW} x={AGENDA.x + AGENDA.w - 56} y={AGENDA.y + ROW0 + e.i * ROW + 30} n={16} spread={120} seed={`k${e.i}`} />
                ))}

                <div style={abs({ left: TRANS.x, top: TRANS.y, width: TRANS.w, height: TRANS.h, borderRadius: 30, border: `1.5px solid ${C.line}`, background: '#fff', padding: '30px 36px', filter: blurTrans > 0.3 ? `blur(${blurTrans}px)` : undefined })}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <span style={{ fontSize: 23, fontWeight: 600, color: C.ink }}>Penjelasanmu</span>
                    <span style={{ fontSize: 17, color: C.ink3 }}>Teks yang pudar masih bisa berubah.</span>
                  </div>
                  <Transcript wall={wall} confirmed={state.confirmed} partial={state.partial} />
                </div>

                <div style={abs({ left: HOME.x, top: HOME.y, transform: `translate(${reach.x}px, ${reach.y}px) rotate(${4 * go}deg)`, transformOrigin: `${HAND.x}px ${HAND.y}px` })}>
                  <Actor cues={cues} width={HOME.w} mirror={writing} quiet={writing} style={{ position: 'relative' }} />
                </div>
                {!tick && t > 0.9 && <Bubble t={t} at={lineAt} text={line} />}
                <Footer wpm={state.wpm} />
              </div>
            </div>
          </AbsoluteFill>

          {/* Baris konsep dari setup terbang dan berlabuh di agenda. */}
          {t < DOCKED && CONCEPTS.map((name, i) => <Flying key={name} t={t} i={i} name={name} />)}

          {/* Label tanpa garis, di ruang kosong tepat di bawah baris transkrip yang sedang difokus kamera. Centang
              tidak diberi label: balon Empur ("Yes! … kebahas.") sudah menjelaskannya, dan label akan menimpa Empur. */}
          <Label t={t} at={4.9} out={6.2} x={project(cam, WIN.x + TRANS.x + 36, 0)[0]} y={720} text="Teksnya langsung muncul" />
          <Label t={t} at={13.3} out={15.0} x={project(cam, WIN.x + TRANS.x + 36, 0)[0]} y={720} text="Teks pudar masih bisa berubah" />
        </AbsoluteFill>
      </Blur>

      <Sequence from={at60(LEAD)} layout="none">
        <Html5Audio src={staticFile(SUARA)} volume={(f) => ease(f / 60, [0, 0.05])} />
      </Sequence>
      <Hit at={0.25} name="geser" volume={0.35} />
      {CONCEPTS.map((_, i) => (
        <Hit key={i} at={0.5 + 0.03 * i} name="ketuk" volume={0.18} rate={1 + 0.05 * i} />
      ))}
      {TICKS.map((e, k) => (
        <Hit key={e.t} at={e.t + DRAW} name="centang" volume={0.6} rate={1 + 0.12 * k} />
      ))}
      {[4.9, 13.3].map((s) => (
        <Hit key={`c${s}`} at={s} name="label" volume={0.28} />
      ))}
      <Hit at={PUSH[0]} name="geser" volume={0.5} />
    </AbsoluteFill>
  )
}

function Flying({ t, i, name }: { t: number; i: number; name: string }) {
  const p = ease(t, [0.02 * i, 0.55 + 0.03 * i], [0, 1], inOut)
  const [a, b] = [SETUP_ROW(i), LIVE_ROW(i)]
  const lift = Math.sin(Math.PI * p)
  return (
    <div
      style={abs({
        left: mix(a.x, b.x, p),
        top: mix(a.y, b.y, p) - 120 * lift,
        width: mix(a.w, b.w, p),
        height: mix(a.h, b.h, p),
        borderRadius: 16,
        background: p > 0.5 ? '#fff' : C.card,
        boxShadow: `0 ${30 * lift}px ${50 * lift}px -20px rgba(22,22,29,${0.45 * lift})`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: `0 ${mix(18, 16, p)}px 0 22px`,
        fontSize: 23,
        fontWeight: 600,
        whiteSpace: 'nowrap',
        color: C.ink,
        transform: `rotate(${(i % 2 ? 3 : -3) * lift}deg) scale(${1 + 0.06 * lift})`,
      })}
    >
      {name}
      <StatusIcon status="none" size={mix(26, 32, p)} />
    </div>
  )
}

// Kata konsep diberi stabilo setelah tetap, seperti .term-mark di aplikasi.
const NAMES = SESI.map((c) => c.name.toLowerCase().split(/[\s,]+/).filter(Boolean))
const clean = (w: string) => w.toLowerCase().replace(/[.,!?…]/g, '')
function termMarks(words: string[]) {
  const mark = words.map(() => false)
  words.forEach((_, i) => {
    for (const n of NAMES) if (n.every((p, k) => clean(words[i + k] ?? '') === p)) n.forEach((_, k) => (mark[i + k] = true))
  })
  return mark
}

type Shown = [number, number, string, number]
function Transcript({ wall, confirmed, partial }: { wall: number; confirmed: Shown[]; partial: Shown[] }) {
  const conf = confirmed.filter((w) => w[0] >= CONTEXT_FROM)
  const marks = termMarks(conf.map((w) => w[2]))
  const word = (w: Shown, style: CSSProperties, key: string) => (
    <span key={key}>
      <span style={style}>{w[2]}</span>{' '}
    </span>
  )
  return (
    <div style={{ marginTop: 24, fontSize: 34, lineHeight: 1.6, color: C.ink, maxWidth: 1000 }}>
      {conf.map((w, i) => {
        const c = ease(wall, [w[3], w[3] + 0.18])
        return word(
          w,
          {
            color: interpolateColors(c, [0, 1], [C.ink3, C.ink]),
            ...(marks[i]
              ? {
                  backgroundImage: 'linear-gradient(transparent 58%, rgb(255 216 77 / 0.6) 58%, rgb(255 216 77 / 0.6) 92%, transparent 92%)',
                  backgroundRepeat: 'no-repeat',
                  backgroundSize: `${ease(wall, [w[3] + 0.1, w[3] + 0.4], [0, 100])}% 100%`,
                }
              : {}),
          },
          `c${i}`,
        )
      })}
      {partial.map((w, i) => word(w, { color: C.ink3, opacity: ease(wall, [w[3], w[3] + 0.12]), filter: 'blur(0.6px)' }, `p${i}`))}
    </div>
  )
}

function Bubble({ t, at, text }: { t: number; at: number; text: string }) {
  const p = spr(t, Math.max(at, 0.9), 'bouncy')
  return (
    <div
      style={abs({
        left: HOME.x + HOME.w + 16,
        top: HOME.y + 40,
        maxWidth: 560,
        padding: '18px 24px',
        borderRadius: 22,
        border: `1.5px solid ${C.line}`,
        background: '#fff',
        boxShadow: '0 16px 36px -22px rgba(0,0,0,0.45)',
        fontSize: 25,
        fontWeight: 500,
        lineHeight: 1.35,
        color: C.ink,
        opacity: Math.min(1, p * 2),
        transformOrigin: '0% 80%',
        transform: `scale(${0.7 + 0.3 * p})`,
      })}
    >
      {text}
    </div>
  )
}

// Bar level mic membaca suara klip itu sendiri, jadi bergerak hanya saat ada ucapan.
function useVoiceLevels(t: number) {
  const { fps } = useVideoConfig()
  const audio = useAudioData(staticFile(SUARA))
  if (!audio || t < LEAD) return []
  return visualizeAudio({ fps, frame: Math.round((t - LEAD) * fps), audioData: audio, numberOfSamples: 16, smoothing: true })
}

function TopBar({ t, wall, latencyMs }: { t: number; wall: number; latencyMs: number | null }) {
  const levels = useVoiceLevels(t)
  const done = SESI.filter((_, i) => covered(i, t)).length
  const latency = latencyMs === null ? '–' : `${(latencyMs / 1000).toFixed(1).replace('.', ',')} dtk`
  return (
    <div style={abs({ left: 32, right: 32, top: 24, height: 68, display: 'flex', alignItems: 'center', gap: 22 })}>
      <div style={{ width: 52, height: 52, borderRadius: 99, border: `1.5px solid ${C.line}`, display: 'grid', placeItems: 'center', fontSize: 26, color: C.ink }}>×</div>
      <div style={{ width: 240 }}>
        <div style={{ fontSize: 25, fontWeight: 600, color: C.ink }}>{TOPIC}</div>
        <div style={{ fontSize: 17, color: C.ink3 }}>Pakai suaramu</div>
      </div>
      <div>
        <div style={{ display: 'flex', gap: 8 }}>
          {/* Bagian ke-i terisi saat centang ke-i, seperti bilah kemajuan di aplikasi yang menghitung jumlah. */}
          {CONCEPTS.map((_, i) => (
            <div key={i} style={{ width: 62, height: 12, borderRadius: 99, background: C.card2, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${(TICKS[i] ? ease(t, [TICKS[i].t + DRAW, TICKS[i].t + DRAW + 0.5]) : 0) * 100}%`, background: C.go, borderRadius: 99 }} />
            </div>
          ))}
        </div>
        <div style={{ fontSize: 17, color: C.ink3, marginTop: 8 }}>
          {done} dari {N} konsep dibahas
        </div>
      </div>
      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 16, background: C.card, borderRadius: 99, padding: '12px 24px', fontSize: 20, color: C.ink }}>
        <span style={{ width: 12, height: 12, borderRadius: 12, background: C.stop, opacity: 0.55 + 0.45 * Math.cos(t * 6) }} />
        <span style={{ fontWeight: 600 }}>Merekam</span>
        <span style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 22 }}>
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i} style={{ width: 4, borderRadius: 4, background: C.go, height: 4 + 18 * Math.min(1, (levels[i + 2] ?? 0) * 3.2) }} />
          ))}
        </span>
        <span style={{ display: 'flex', fontVariantNumeric: 'tabular-nums' }}>
          0:<Odometer value={Math.floor(wall)} digits={2} />
        </span>
        <span style={{ color: C.ink3 }}>Delay</span>
        <span style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{latency}</span>
      </div>
    </div>
  )
}

function Footer({ wpm }: { wpm: number }) {
  const chip = (value: ReactNode, label: string) => (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, background: C.card, borderRadius: 99, padding: '12px 24px' }}>
      <span style={{ fontSize: 26, fontWeight: 700, color: C.ink, fontVariantNumeric: 'tabular-nums' }}>{value}</span>
      <span style={{ fontSize: 19, color: C.ink3 }}>{label}</span>
    </div>
  )
  return (
    <div style={abs({ left: 32, right: 32, top: 840, height: 72, display: 'flex', alignItems: 'center', gap: 14 })}>
      {chip(wpm, 'kata/menit')}
      {chip(0, 'jeda panjang')}
      <Pill bg={C.stop} edge="#b42318" size={24} style={{ marginLeft: 'auto' }}>
        Berhenti
      </Pill>
    </div>
  )
}

// ---------- 6. Feedback ----------

// Kamera feedback: dekati kartu "Perbaiki ini dulu", lalu kembali.
const FB_CAMERA: [number, number, number, number][] = [
  [0, 1, 960, 540],
  [2.9, 1, 960, 540],
  [3.5, 1.28, 660, 780],
  [4.9, 1.28, 660, 780],
  [5.4, 1, 960, 540],
]
export const FEEDBACK_SECONDS = 5.75

export function Feedback() {
  const t = useT()
  const enter = ease(t, [0, 0.4], [0, 1], inOut)
  const hop = jump(t, 0.5, 0.9, 70)
  const i = Math.max(0, FB_CAMERA.findLastIndex(([s]) => s <= t))
  const [t0, ...a] = FB_CAMERA[i]
  const [t1, ...b] = FB_CAMERA[Math.min(i + 1, FB_CAMERA.length - 1)]
  const u = t1 === t0 ? 0 : inOut(Math.min(1, (t - t0) / (t1 - t0)))
  const [s, cx, cy] = a.map((v, k) => v + (b[k] - v) * u)
  const score = ease(t, [1.0, 1.6], [0, FEEDBACK.correct], (x) => x)
  const mins = Math.floor(FEEDBACK.seconds / 60)
  const tiles: [number, ReactNode, string][] = [
    [1.0, <>{mins}:<Odometer value={ease(t, [1.15, 1.7], [0, Math.round(FEEDBACK.seconds % 60)], (x) => x)} digits={2} /></>, 'durasi'],
    [1.06, <Odometer value={ease(t, [1.2, 1.8], [0, FEEDBACK.wpm], (x) => x)} digits={3} />, 'kata/menit'],
    [1.12, <Odometer value={FEEDBACK.pauses} />, 'jeda panjang'],
  ]
  const mark = (m: string) => (m === 'explained_correct' ? 'explained' : m === 'mentioned' ? 'mentioned' : 'none') as 'explained' | 'mentioned' | 'none'
  return (
    <AbsoluteFill style={{ transform: `translateX(${1920 * (1 - enter)}px)` }}>
      <Blur x={70 * Math.sin(Math.PI * enter)}>
        <AbsoluteFill style={{ background: STAGE, overflow: 'hidden' }}>
          <AbsoluteFill style={{ transformOrigin: '0 0', transform: `translate(960px, 540px) scale(${s}) translate(${-cx}px, ${-cy}px)` }}>
            <Chapter t={t} at={0.45} n={3} text="Cek feedback" />
            <div style={abs({ left: 960 - 75, top: 70, width: 150, height: 187.5, transformOrigin: '50% 88%', transform: `translateY(${hop.y}px) scale(${hop.sx}, ${hop.sy})` })}>
              <Sequence from={at60(0.3)} layout="none">
                <Empur cues={[{ at: 0, mood: 'happy' }]} style={{ width: '100%', height: '100%' }} />
              </Sequence>
            </div>
            <div style={abs({ left: 0, right: 0, top: 262, display: 'flex', justifyContent: 'center' })}>
              <Rise text="Penjelasanmu udah aku baca. Ini feedback-nya!" t={t} at={0.55} size={46} stagger={0.04} />
            </div>
            {/* Layout tanpa filler: skor konsep sebagai pita lebar di atas, lalu tiga kotak sejajar. */}
            <div style={abs({ left: 360, top: 340, width: 1200, perspective: 1600 })}>
              <Flip t={t} at={0.8} style={{ height: 150, background: '#e8f2ed', padding: '0 40px', display: 'flex', alignItems: 'center', gap: 28 }}>
                <div style={{ fontSize: 100, fontWeight: 700, color: C.ink, lineHeight: 1, display: 'flex', alignItems: 'baseline' }}>
                  <Odometer value={score} />
                  <span style={{ fontSize: 50, color: C.ink3 }}>/{N}</span>
                </div>
                <div style={{ fontSize: 28, color: C.ink, flex: 1 }}>konsep udah tepat</div>
                <div style={{ display: 'flex', gap: 10 }}>
                  {FEEDBACK.marks.map((m, k) => (
                    <div key={k} style={{ transform: `scale(${spr(t, 1.1 + k * 0.08, 'bouncy')})` }}>
                      <StatusIcon status={mark(m)} size={40} drawAt={at60(1.1 + k * 0.08)} />
                    </div>
                  ))}
                </div>
              </Flip>
            </div>
            <div style={abs({ left: 360, top: 510, width: 1200, display: 'flex', gap: 20, perspective: 1600 })}>
              {tiles.map(([at, value, label]) => (
                <Flip key={label} t={t} at={at} style={{ flex: 1, background: '#fff', boxShadow: '0 0 0 1.5px #e7e7ec', padding: '22px 28px' }}>
                  <div style={{ fontSize: 54, fontWeight: 700, color: C.ink, display: 'flex' }}>{value}</div>
                  <div style={{ fontSize: 22, color: C.ink3, marginTop: 2 }}>{label}</div>
                </Flip>
              ))}
            </div>
            <div style={abs({ left: 360, top: 668, width: 1200, display: 'flex', gap: 20 })}>
              {(
                [
                  ['Perbaiki ini dulu', FEEDBACK.fix, 2.0],
                  ['Ini udah keren', FEEDBACK.good, 2.2],
                ] as const
              ).map(([title, item, at], k) => (
                <Flip key={title} t={t} at={at - 0.15} style={{ flex: 1, background: '#fff', boxShadow: '0 30px 60px -30px rgba(22,22,29,0.35), 0 0 0 1.5px #e7e7ec', padding: '26px 30px', height: 230 }}>
                  <div style={{ fontSize: 27, fontWeight: 600, color: C.ink }}>{title}</div>
                  <div style={{ display: 'flex', gap: 16, marginTop: 16, fontSize: 24, lineHeight: 1.45, color: C.ink, clipPath: `inset(0 ${ease(t, [at, at + 0.5], [100, 0])}% 0 0)` }}>
                    {k === 0 ? (
                      <span style={{ flexShrink: 0, width: 36, height: 36, borderRadius: 36, background: '#FFF1C9', color: '#7A5200', display: 'grid', placeItems: 'center', fontSize: 19, fontWeight: 700 }}>1</span>
                    ) : (
                      <StatusIcon status="explained" size={36} />
                    )}
                    {item}
                  </div>
                </Flip>
              ))}
            </div>
            <div style={abs({ right: 360, top: 935, display: 'flex', gap: 20, opacity: Math.min(1, spr(t, 2.6, 'bouncy') * 2), transform: `translateY(${(1 - spr(t, 2.6, 'bouncy')) * 30}px)` })}>
              <Pill bg={C.card} edge={C.card2} color={C.ink} size={26}>
                Ganti topik
              </Pill>
              <Pill size={26}>Jelasin lagi</Pill>
            </div>
            <Dust t={t} at={0.9} x={960} y={240} n={12} spread={140} seed="fb" />
          </AbsoluteFill>
          <Grain opacity={0.05} />
        </AbsoluteFill>
      </Blur>
      <Hit at={0.2} name="geser" volume={0.4} />
      <Hit at={0.9} name="mendarat" volume={0.45} />
      {FEEDBACK.marks.map((_, k) => (
        <Hit key={k} at={1.1 + k * 0.08 + 0.08} name="konsep" volume={0.26} rate={1 + 0.05 * k} />
      ))}
      <Hit at={1.75} name="skor" volume={0.5} />
      {[0.8, 1.0, 1.06, 1.12].map((x) => (
        <Hit key={x} at={x} name="kartu" volume={0.22} />
      ))}
      <Hit at={1.85} name="kartu" volume={0.3} />
      <Hit at={2.9} name="geser" volume={0.28} />
    </AbsoluteFill>
  )
}

// Kartu yang berputar turun dari engsel atas (rotateX) lalu memantul.
function Flip({ t, at, style, children }: { t: number; at: number; style?: CSSProperties; children: ReactNode }) {
  const p = spr(t, at, 'bouncy')
  return (
    <div style={{ borderRadius: 30, transformOrigin: '50% 0%', transform: `rotateX(${(1 - p) * -95}deg)`, opacity: Math.min(1, p * 4), ...style }}>
      {children}
    </div>
  )
}
