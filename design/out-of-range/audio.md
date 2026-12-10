# Out of Range: audio

All files are original renders from **Earshot v1.0.0** (MIT, procedural sound synthesis; installed in WSL Ubuntu at `/root/earshot-venv`). The renders are generated, not sampled, so no third-party recording licences apply. They were converted to mono MP3 with soundfile/libsndfile 1.2.2 (`compression_level=0.6`).

| File | Earshot sound id | Length | Size | Used for |
|---|---|---|---|---|
| `wind.mp3` | `wind/mountain` | 12.0 s, seamless loop | 84 KB | ambience bed after entering the ops room |
| `ping.mp3` | `countdown/beep` | 0.38 s | 3 KB | entering; each confirmed step |
| `wrong.mp3` | `ui/error_buzz` (rendered as error/knock) | 0.58 s | 5 KB | a wrong answer |
| `rotor.mp3` | `helicopter/rotor`, last 1 s faded out | 4.5 s | 36 KB | the rescue |

Render: `earshot make "sound=<id>" -o file.wav`, then `sf.write(..., format="MP3", subtype="MPEG_LAYER_III")`.

**The voice note in chapter 3 is synthesised live with Web Audio** (`client/chapters.tsx`, `playRecording`). It plays filtered noise for the wind, band-passed noise for Nour's muffled speech, and inharmonic partials (311 Hz × 1, 2, 2.4, 3, 4.2) for the bell and its quieter echo. Both are scheduled from the same timeline that draws the waveform, so what players hear lines up exactly with what they measure.

A mute toggle sits in the chapter header and is stored in `localStorage` (`or-muted`). With no audio the game is still fully solvable: the waveform carries the information.
