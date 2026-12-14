// Render lima loop Demo-* dan still-nya dari satu bundle, supaya frame rekaman (420 MB) tidak disalin berulang.
// Argumen: folder proyek video, folder keluaran, lalu daftar "id:frameStill" (contoh beranda:150).
const path = require('path')
const VIDEO = process.argv[2]
const OUT = process.argv[3]
const minta = process.argv.slice(4).map((s) => s.split(':'))
const nm = (p) => require(path.join(VIDEO, 'node_modules', p))
const { bundle } = nm('@remotion/bundler')
const { renderMedia, renderStill, selectComposition } = nm('@remotion/renderer')

;(async () => {
  const serveUrl = await bundle({
    entryPoint: path.join(VIDEO, 'src', 'index.ts'),
    // Sama dengan remotion.config.ts: satu salinan React.
    webpackOverride: (config) => ({
      ...config,
      resolve: {
        ...config.resolve,
        alias: { ...config.resolve?.alias, react: path.join(VIDEO, 'node_modules/react'), 'react-dom': path.join(VIDEO, 'node_modules/react-dom') },
      },
    }),
    publicDir: path.join(VIDEO, 'public'),
  })
  for (const [id, still] of minta) {
    const composition = await selectComposition({ serveUrl, id: `Demo-${id}`, inputProps: { id } })
    await renderStill({ composition, serveUrl, output: path.join(OUT, `rekaman-${id}.png`), frame: Number(still), inputProps: { id } })
    if (process.env.HANYA_STILL) continue
    await renderMedia({
      composition,
      serveUrl,
      codec: 'h264',
      crf: 18,
      muted: true,
      outputLocation: path.join(OUT, `rekaman-${id}.mp4`),
      inputProps: { id },
    })
    console.log('selesai', id, composition.durationInFrames, 'frame')
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
