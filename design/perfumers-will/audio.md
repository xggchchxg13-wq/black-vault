# وصية العطّار — audio

All effects were rendered locally with **Earshot v1.0.0** (MIT, installed in WSL at `/root/earshot-venv`), then converted to MP3 with soundfile/libsndfile. No third-party recordings were used.

| File | Earshot sound | Use |
|---|---|---|
| `assets/audio/sea.mp3` (20 s loop) | waves on rocks | ambience under play, volume 0.16 |
| `drop.mp3` | water drop | each drop on the bench |
| `cork.mp3` | cork pop | each reveal |
| `page.mp3` | page turn | intro and the ch3 reveal |
| `match.mp3` | match strike | the lamp in ch5 |
| `key.mp3` | key | typewriter keys in ch6 |
| `wrong.mp3` | error knock | a wrong answer |

The music-box tune is synthesised live in the browser (Web Audio, C-major notes, one note per tooth), so the tune always matches the team's seeded pins.

Mute state is stored in `localStorage['pw-muted']`. Audio starts only after a user gesture.
