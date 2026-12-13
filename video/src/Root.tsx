import '@fontsource-variable/lexend'
import './video.css'
import { Composition } from 'remotion'
import { DURATION, Promo } from './Promo'
import { FPS } from './motion'
import { IKLAN_SECONDS, Iklan } from './reel/Iklan'
import { REEL_FPS } from './reel/kit'
import { LEBAR, REKAMAN, Rekaman, TINGGI } from './reel/rekaman'

export const Root = () => (
  <>
    <Composition id="Promo" component={Promo} durationInFrames={DURATION} fps={FPS} width={1920} height={1080} />
    <Composition id="Iklan" component={Iklan} durationInFrames={Math.round(IKLAN_SECONDS * REEL_FPS)} fps={REEL_FPS} width={1920} height={1080} />
    {/* Loop demo dari rekaman layar aplikasi asli, satu per fitur. */}
    {Object.entries(REKAMAN).map(([id, l]) => (
      <Composition key={id} id={`Demo-${id}`} component={Rekaman} defaultProps={{ id }} durationInFrames={l.frames.length} fps={60} width={LEBAR} height={TINGGI} />
    ))}
  </>
)
