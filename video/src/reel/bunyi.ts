// Palet bunyi iklan: nama peran -> file rekaman berlisensi di public/iklan/sfx/. File-file itu tidak di-commit
// (lisensinya melarang dibagikan sebagai file lepas). Sumber dan lisensi tiap file ada di audio/LISENSI.md.
// [file, detik bunyi, titik sinkron]. Titik sinkron adalah detik di dalam file yang harus jatuh tepat di momen
// visual: transien untuk hantaman, puncak untuk whoosh, dan akhir file untuk riser. Detik bunyi lebih dari 3
// untuk bunyi panjang seperti riser dan suasana ruang.
export const BUNYI: Record<string, [string, number?, number?]> = {
  // UI: Kenney Interface Sounds (CC0) dan Cinematic Sound Design (Sonniss GDC 2026)
  ketik: ['ketik.wav'],
  ketuk: ['ketuk.wav'],
  konsep: ['konsep.wav'],
  centang: ['centang.wav'],
  label: ['label.wav'],
  kartu: ['kartu.wav'],
  skor: ['skor.wav'],
  klik: ['klik.wav'],
  gembok: ['gembok.wav'],
  muncul: ['muncul.wav'],
  mendarat: ['mendarat.wav'],
  // Transisi dan foley: Sonniss GDC 2026
  geser: ['geser.wav', 3, 0.05],
  lempar: ['lempar.wav', 3, 0.2],
  whoosh: ['whoosh.wav', 3, 0.08],
  hantam: ['hantam.wav', 3, 0.85],
  jatuh: ['jatuh.wav'],
  kertas: ['kertas.wav', 3, 0.15],
  jam: ['jam.wav', 8],
  blank: ['blank.wav', 4.5],
  pecah: ['pecah.wav', 3, 0.2],
  riak: ['riak.wav'],
  kilau: ['kilau.wav', 3, 0.05],
  riser: ['riser.wav', 3.1, 3.0],
  drop: ['drop.wav', 5],
  regang: ['regang.wav', 3, 0.95],
  pop: ['pop.wav'],
  konfeti: ['konfeti.wav', 3, 0.15],
  ruang: ['ruang.wav', 14],
  harga: ['harga.wav'],
}
