import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion'
import data from './data/rekaman-loop.json'

// Loop demo untuk slide, dari rekaman layar aplikasi asli (1536 × 864, 60 fps). Isi tiap frame keluaran dihitung
// di luar Remotion (rekaman-loop.json): frame utama, frame yang ditimpa di atasnya, dan kekuatan timpaannya. Timpaan
// dipakai untuk sambungan antarpotongan dan untuk memudar ke frame pertama, jadi loop tersambung tanpa terlihat.

type Loop = { frames: [string, string | null, number][]; crop: [number, number, number] }
export const REKAMAN = data as unknown as Record<string, Loop>
export const LEBAR = 1536
export const TINGGI = 864

export function Rekaman({ id }: { id: string }) {
  const f = useCurrentFrame()
  const { frames, crop } = REKAMAN[id]
  const [utama, timpa, kuat] = frames[Math.min(f, frames.length - 1)]
  const [x, y, w] = crop
  const gaya = {
    position: 'absolute',
    left: 0,
    top: 0,
    width: LEBAR,
    height: TINGGI,
    transformOrigin: '0 0',
    transform: `scale(${LEBAR / w}) translate(${-x}px, ${-y}px)`,
  } as const
  return (
    <AbsoluteFill style={{ background: '#fff', overflow: 'hidden' }}>
      <Img src={staticFile(`demo-rekaman/${utama}`)} style={gaya} />
      {timpa && kuat > 0 && <Img src={staticFile(`demo-rekaman/${timpa}`)} style={{ ...gaya, opacity: kuat }} />}
    </AbsoluteFill>
  )
}
