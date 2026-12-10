# الوجه الذهبي · audio

All seven sounds were rendered locally with **Earshot v1.0.0** (github.com/Leonxlnx/earshot, MIT; rendered output free
for any use, sound models learned from CC0/public-domain recordings). Converted to mono MP3 (libsndfile 1.2.2). Total
~143 KB. Files: `scenarios/golden-face/assets/audio/`. Player: `client/sound.ts` (mute toggle in the chapter header,
remembered in localStorage; nothing plays before the first tap).

| File | Earshot sound | Length | Used for |
|---|---|---|---|
| wind.mp3 | "wind over desert sand" (seamless loop) | 12 s | quiet bed under the whole game |
| shutter.mp3 | camera shutter | 0.4 s | entering the case from the intro |
| stamp.mp3 | gavel/strike | 0.6 s | «ثابت» stamp on chapters 1–6 |
| tick.mp3 | page/turn | 1.1 s | turning codebook pages / evidence |
| glass.mp3 | tick/glass | 0.7 s | light-table flip/invert |
| wrong.mp3 | soft thump | 0.1 s | wrong answer |
| horn.mp3 | ship_horn/blast, cut to 4.5 s with fade | 4.5 s | the steamer: both endings (held at the quay / sailing) |

Regenerate (inside WSL, where Earshot is installed at `/root/earshot-venv`):
`earshot make "sound=ship_horn/blast" -o gf_horn.wav`, then the conversion snippet in the production report.
