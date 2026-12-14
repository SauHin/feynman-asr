# Lisensi audio iklan

Audio iklan (komposisi `Iklan`) berasal dari rekaman, bukan sintesis. File-filenya ada di `public/iklan/` dan tidak di-commit. Lisensi Sonniss dan Pixabay melarang file dibagikan sebagai file lepas. Suara anggota tim juga tidak diunggah ke repo publik. Semua file diunduh pada 10 Desember 2026.

## Sumber

| Sumber | Lisensi | Kredit | Catatan |
| --- | --- | --- | --- |
| [Sonniss GDC 2026 Game Audio Bundle](https://gdc.sonniss.com/), 5 zip | Royalty-free, boleh untuk iklan dan trailer, proyek tanpa batas | Tidak wajib | Tidak boleh dijual atau dibagikan lagi sebagai efek suara, dan tidak boleh dipakai melatih AI |
| [Kenney Interface Sounds](https://kenney.nl/assets/interface-sounds) | CC0 | Tidak wajib | |
| [Business Technology No Copyright](https://pixabay.com/music/corporate-business-technology-no-copyright-636611/), MiroMaxMusic | Pixabay Content License | Tidak wajib | Tidak terdaftar Content ID dan tidak berlabel AI saat diunduh |

Arsip asli disimpan di `D:\sem-5\aset-audio\`, di luar repo.

## File di `public/iklan/`

| File | Asal | Pustaka |
| --- | --- | --- |
| `musik.mp3` | `miromaxmusic-business-technology-no-copyright-636611.mp3` | Pixabay |
| `suara-transformer.wav` | Detik 16,2–32,4 dari `finetune/data/T_s01_transformer_laptop_kos.wav` | Rekaman tim (Set T s01) |
| `sfx/geser.wav` | Woosh Sweep Slide Infographics Basic | Cinematic Sound Design, Ultra Transitions & Impacts |
| `sfx/lempar.wav` | Woosh Debris | Cinematic Sound Design, Colossal Impacts |
| `sfx/whoosh.wav` | WINDDsgn_Wind, Rush, Whoosh, Long x5 01 | 344 Audio, Elemental Palette Designed Vol. 1 |
| `sfx/regang.wav` | Cartoon Pull Swoosh Readout | Cinematic Sound Design, Cartoon & Animation Vol 2 |
| `sfx/hantam.wav` | Impact Cut Sweep | Cinematic Sound Design, Colossal Impacts |
| `sfx/jatuh.wav` | Cartoon Pops Random Sequence Reverb | Cinematic Sound Design, Cartoon Impacts |
| `sfx/kertas.wav` | Encyclopedia Glossy Page Turn Muted | Cinematic Sound Design, Paper Foley |
| `sfx/jam.wav` | CLOCKTick_You're Running Late | 344 Audio, Antique Clocks |
| `sfx/blank.wav` | DSGNBass_Tone Downer (Reverb) | 344 Audio, Bass Drops & Downers Vol. 3 |
| `sfx/pecah.wav` | Transition Frantic Shaker Snap | Cinematic Sound Design, Colossal Impacts |
| `sfx/riak.wav` | Readout Thin Long | Cinematic Sound Design, User Interface |
| `sfx/kilau.wav` | DSGNStngr_Power Up Bright Positive Successful Light Saturation Crash Shimmer 05 | Epic Stock Media, Anime Game |
| `sfx/riser.wav` | EffectiveTrailer_Booms_Vol2_075, ekornya dibalik | Federico Soler, Effective Trailer Booms Vol. 2 |
| `sfx/drop.wav` | EffectiveTrailer_Booms_Vol2_075 | Federico Soler, Effective Trailer Booms Vol. 2 |
| `sfx/pop.wav` | Interface Pop High Short | Cinematic Sound Design, Interface & Infographics |
| `sfx/konfeti.wav` | Cofetti Whoosh Pluck Spill | Cinematic Sound Design, Hybrid Game & UI Elements |
| `sfx/ruang.wav` | Roomtone Space Ship Interior Muted | Cinematic Sound Design, Sci-Fi Drones |
| `sfx/harga.wav` | Game Entry Happy Short | Cinematic Sound Design, Hybrid Game & UI Elements |
| `sfx/gembok.wav` | MECHLtch_Click Deep Mechanism Latch Button Nearfield Thunk 02 | Epic Stock Media, HD Lock And Mechanism |
| `sfx/centang.wav` | Interface Accept Glassy Snap | Cinematic Sound Design, Interface & Infographics |
| `sfx/skor.wav` | Button Arp Twinkle | Cinematic Sound Design, User Interface |
| `sfx/konsep.wav` | Interface Plucks Happy | Cinematic Sound Design, User Interface |
| `sfx/muncul.wav` | Interface Percussion Snap | Cinematic Sound Design, Interface & Infographics |
| `sfx/ketik.wav` | click_003.ogg | Kenney Interface Sounds |
| `sfx/ketuk.wav` | tick_002.ogg | Kenney Interface Sounds |
| `sfx/label.wav` | select_002.ogg | Kenney Interface Sounds |
| `sfx/kartu.wav` | scroll_002.ogg | Kenney Interface Sounds |
| `sfx/mendarat.wav` | drop_002.ogg | Kenney Interface Sounds |
| `sfx/klik.wav` | click_005.ogg | Kenney Interface Sounds |

Setiap efek suara hanya dipotong, diberi fade, dan diubah ke 48 kHz. Puncaknya disetel ke -1 dBFS. Level akhir diatur lewat volume di kode.
