import { useEffect, useState, type ComponentType } from 'react'
import { visualizeAudio, useAudioData } from '@remotion/media-utils'
import { AbsoluteFill, continueRender, delayRender, Html5Audio, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { FONT } from '../ui'
import { Finale, FINALE_SECONDS, Privasi, PRIVASI_SECONDS } from './finale'
import { LevelContext } from './kit'
import { DROP, EXPLAIN, Problem, PROBLEM_SECONDS, Reveal, REVEAL_SECONDS } from './opening'
import { Feedback, FEEDBACK_SECONDS, HANDOFF, LEAD, Live, PUSH, Setup } from './tour'

// Lagu: "Business Technology No Copyright" oleh MiroMaxMusic (Pixabay), sekitar 92 BPM, satu birama 2,6 detik.
// Intronya tenang, groove masuk di birama 7 (detik 18,28 lagu), dan bagian penutup lagu mulai di birama 63.
// Lagu sengaja pelan: energi iklan dibawa efek suara, bukan musik.
export const MUSIK = 'iklan/musik.mp3'
const BAR = 2.6004
const FIRST_BEAT = 0.078
const songBar = (k: number) => FIRST_BEAT + k * BAR

// Linimasa dalam detik. Adegan berikutnya menutupi adegan sebelumnya dengan transisinya sendiri.
const REVEAL = PROBLEM_SECONDS - 0.25
const DROP_AT = REVEAL + DROP
// Lagu diputar mulai MUSIC_START supaya groove-nya masuk tepat saat drop Empur.
const MUSIC_START = DROP_AT - songBar(7)
const adBar = (k: number) => MUSIC_START + songBar(k)
const SETUP = REVEAL + REVEAL_SECONDS - 0.05
const LIVE = SETUP + HANDOFF
const FEEDBACK = LIVE + PUSH[0]
const PRIVASI = FEEDBACK + FEEDBACK_SECONDS - 0.2
// Kartu harga mulai di awal birama, bersamaan dengan bagian penutup lagu.
const FINALE = adBar(Math.ceil((PRIVASI + PRIVASI_SECONDS - 0.3 - MUSIC_START - FIRST_BEAT) / BAR))
const OUTRO_BAR = 63
export const IKLAN_SECONDS = FINALE + FINALE_SECONDS

const VOICE = [LIVE + LEAD, LIVE + LEAD + 16.2]

const SCENES: [ComponentType, number, number][] = [
  [Problem, 0, PROBLEM_SECONDS],
  [Reveal, REVEAL, REVEAL_SECONDS],
  [Setup, SETUP, 6.1],
  [Live, LIVE, PUSH[1] + 0.05],
  [Feedback, FEEDBACK, FEEDBACK_SECONDS],
  [Privasi, PRIVASI, PRIVASI_SECONDS],
  [Finale, FINALE, FINALE_SECONDS],
]

// Volume lagu bagian utama pada detik iklan s: diam di bagian masalah, masuk pelan di "Coba jelasin.",
// naik sedikit setelah drop, turun di bawah suara penjelasan, lalu pudar ke bagian penutup lagu.
const BED = 0.16
export function musicVolume(s: number) {
  const at = (pts: [number, number][]) => interpolate(s, pts.map((p) => p[0]), pts.map((p) => p[1]), { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return at([
    [EXPLAIN, 0],
    [EXPLAIN + 1.5, 0.1],
    [DROP_AT - 0.05, 0.12],
    [DROP_AT, BED],
    [VOICE[0] - 0.3, BED],
    [VOICE[0], 0.06],
    [VOICE[1], 0.06],
    [VOICE[1] + 0.6, BED],
    [FINALE - 0.15, BED],
    [FINALE + 0.1, 0],
  ])
}

export function Iklan() {
  const [handle] = useState(() => delayRender('Lexend'))
  useEffect(() => {
    void document.fonts.load('700 40px "Lexend Variable"').then(() => continueRender(handle))
  }, [handle])

  // Level lagu per frame untuk visual yang ikut berdenyut (cahaya reveal, bar laptop privasi).
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const s = frame / fps
  const audio = useAudioData(staticFile(MUSIK))
  const songAt = s < FINALE ? s - MUSIC_START : songBar(OUTRO_BAR) + s - FINALE
  const levels = audio && songAt > 0 ? visualizeAudio({ fps, frame: Math.round(songAt * fps), audioData: audio, numberOfSamples: 16, smoothing: true }) : []

  return (
    <LevelContext.Provider value={levels}>
      <AbsoluteFill style={{ background: '#000', fontFamily: FONT }}>
        {SCENES.map(([Scene, from, length]) => (
          <Sequence key={from} from={Math.round(from * fps)} durationInFrames={Math.round(length * fps)}>
            <Scene />
          </Sequence>
        ))}
        <Sequence from={Math.round(MUSIC_START * fps)} durationInFrames={Math.round((FINALE + 0.2 - MUSIC_START) * fps)} layout="none">
          <Html5Audio src={staticFile(MUSIK)} volume={(f) => musicVolume(MUSIC_START + f / fps)} />
        </Sequence>
        <Sequence from={Math.round(FINALE * fps)} layout="none">
          <Html5Audio src={staticFile(MUSIK)} trimBefore={Math.round(songBar(OUTRO_BAR) * fps)} volume={(f) => interpolate(f / fps, [0, 0.12], [0, BED], { extrapolateRight: 'clamp' })} />
        </Sequence>
      </AbsoluteFill>
    </LevelContext.Provider>
  )
}
