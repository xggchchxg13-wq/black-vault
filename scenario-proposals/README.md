# Scenario Proposals: UNSEALED

Three complete scenario designs, written for review **before** anything is built. Nothing outside this folder was changed. The existing game, its server, its UI and BLACK VAULT are untouched.

| File | What it is |
|---|---|
| [01-midnight-express.md](01-midnight-express.md) | القطار الأخير, psychological mystery |
| [02-last-broadcast.md](02-last-broadcast.md) | البث الأخير, audio/tech mystery |
| [03-perfect-heist.md](03-perfect-heist.md) | السرقة المستحيلة, crime investigation |
| [puzzle-library.md](puzzle-library.md) | Puzzle families, browser implementation, new mechanics |
| [quality-control.md](quality-control.md) | Answer checks, timelines, fairness |

## What the existing project already gives us

Read from `CLAUDE.md`, `packages/engine`, `apps/server`, `scenarios/black-vault` and `design/black-vault`:

- Teams of players share **one device** each; a big screen shows the race; the host runs the game.
- A scenario implements `ScenarioServer`: per-team seeded state, a `view()` with no answers, an `act()` that validates every intent, `progress()` with prepared hints.
- Hints arrive on a diegetic **pager** and cost penalties; chapters, timer, penalties, the lost-state and the two-ending logic already exist.
- The UI is RTL Arabic, documents are in English, art and audio are pre-optimised.
- A scenario can be added without touching others (`meta.ts`, `client/`, `server/`, `shared.ts`, then catalog registration).
- **Assumption:** the brief says "two teams"; the platform supports more. Each proposal works for 2–4.
- **Proposed new features** are small and listed per scenario: an *evidence-citation form* (shared by two scenarios), a *spectrogram canvas* and *reverse-audio button* (Broadcast), a *Vigenère table* component (Heist).

## Comparison

| | **Midnight Express** | **Last Broadcast** | **Perfect Heist** |
|---|---|---|---|
| Premise | A passenger vanishes from a locked compartment on a night train | A radio station goes silent after a strange final transmission | A priceless stone disappears from a sealed case with perfect CCTV |
| Genre | Psychological mystery | Technological thriller | Crime / heist investigation |
| Main mystery | Where did he go, and who helped? | Where are the staff, and what is the message? | Who did it, how, and what was actually stolen? |
| Puzzles | 8 + final | 8 + final | 8 + final |
| Puzzle types | Documents, stopped clock, liar logic, spot-the-difference, acrostic, false evidence, evidence board, timeline | Audio timeline, circuit log, Morse, reverse audio, spectrogram/DTMF, plan arithmetic, impossible alibi | Impossible alibi, loop-spotting, liar logic, Vigenère, weight anomaly, forged documents, density, money trail |
| Difficulty | Medium | Medium–Hard | Medium–Hard |
| Playtime | 55–75 min | 60–80 min | 60–80 min |
| Biggest strength | Human, warm, emotionally clean solution | Sound *is* the game; a race to a door | The most layered "fair surprise" |
| Twist | He left on purpose, and the stop was arranged | The knocking is the missing staff calling for help | The stolen stone was glass; the director staged it |
| Different because | No villain; the truth is spread across five people | Almost no reading: you listen and read signals | A three-layer conspiracy with forged evidence |

## Key differences

- **Express** is the quietest: witnesses, timetables, a letter. Needs no new technology.
- **Broadcast** is the most atmospheric and the most asset-heavy (voice, audio, a spectrogram image).
- **Heist** is the most intellectually dense: ciphers, calculations, and spotting forgeries.

## Suggested implementation order

1. **The Midnight Express** first: no new engine features, only the citation form; fastest path to a second playable scenario.
2. **The Perfect Heist** second: adds a Vigenère component and the citation form is already built.
3. **The Last Broadcast** last: needs recorded audio and the spectrogram canvas.

## Recommendations (yours to decide)

- **Most immersive:** *The Last Broadcast*. Players hear the evidence.
- **Most intellectually challenging:** *The Perfect Heist*. Three layers and two forged documents.
- **Most suitable for the existing game:** *The Midnight Express*. Same toolkit, no new mechanics.
- **Most memorable competitive experience:** *The Last Broadcast*. The finish is a rescue: the first team to open the door wins while people are inside.

You can choose one, two or all three, or ask for revisions before anything is built.
