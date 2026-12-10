# Three new scenarios: production report

Branch `dev/three-new-scenarios` (worktree `C:\GAMES\BV-new-scenarios`), based on `25108f3`. Local commits only: nothing is pushed, nothing is published, the Pages preview has not been rebuilt, and the Supabase bundle has not been re-made.

| Case | id | Setting | Structure | Chapters | Creative docs |
|---|---|---|---|---|---|
| الوجه الذهبي | `golden-face` | Luxor, January 1924 | an antiquities theft and a cover-up; cipher → comparison → weights → tracks → calendars → shadow → report | 7 | `design/golden-face/` |
| خارج التغطية | `out-of-range` | Saint Catherine, December 2026 | a live search and rescue against the clock; photo → cell rings → sound delay → SMS checksum → stars → landing zone | 6 | `design/out-of-range/` |
| وصية العطّار | `perfumers-will` | Alexandria, November 1956 | an inheritance and a hidden identity; Greek-letter cipher → formula → tram tickets → music box → lemon ink → heir | 6 | `design/perfumers-will/` |

Each folder has `story.md` (story bible), `solution.md` (internal, host only), `audio.md`, and `cover-poster.html` (the source of the cover).

## What changed outside the scenario folders
- `packages/engine`: shared seeded helpers (`rng`, `shuffled`, `pick`, `between`, `perTeam`, `normAnswer`, `arDigits`). These are additive and existing code is unchanged.
- `scenarios/catalog/{index,server,clients,covers}.ts`, `apps/web/src/main.tsx` (theme imports), `apps/{web,server}/package.json`, `package-lock.json`: registration only. Golden Face takes the old CASE 03 "coming soon" tile.
- `apps/server/src/{golden-face,out-of-range,perfumers-will}.test.ts`: new tests.
- No file in `scenarios/black-vault`, `scenarios/last-train`, `apps/web/src/styles` or the room/clock/scoring code was edited. The multiplayer architecture is the same: every answer is checked by `ScenarioServer.act` on the server.

## Rules kept
- Server-validated, seeded per team (`createTeam({seed})`). The tests prove that teams in one room get different answers.
- The view carries only the current chapter's evidence and never an answer. Tests check this for all three cases.
- Team state must survive a JSON snapshot (`rooms.json` and online mode). A round-trip test runs at every chapter for all three cases. This test caught a real bug in Perfumer's Will (the cipher was stored as a `Map`), which is fixed in `1e1b452`.
- Wrong answers get a specific trap note. The first miss per chapter is free; after that the chapter's instrument locks for 30 s × (misses − 1), up to 120 s. Out of Range also has a fuel/time penalty on a wrong dispatch.
- Colours and fonts come only from tokens under `[data-scenario='<id>']`. Hallmark lint reports **0 FAIL / 0 REFLEX / 0 WARN** on all six new CSS files. The 2 WARNs left in the full run are in `scenarios/black-vault`, which I did not touch.

## Tools from the screenshot
| Tool | Result | Why |
|---|---|---|
| **Earshot** v1.0.0 (github.com/Leonxlnx/earshot, MIT) | **Installed** in WSL: `/root/earshot-venv`, from `/root/earshot-1.0.0.zip`, sha256 `24881ec9b2b597a9a96ca98f30179e06218a4d601d28bfa3f39accf815f36e77`. Used for every sound effect in the three cases. | It runs locally with no account, and its output is free to use. A Windows venv at `C:\Users\Salman\tools\earshot-venv` was created first but is unused (Smart App Control blocked it); it can be deleted. |
| OpenMontage | Not installed | AGPL, and a video-assembly pipeline. The game has no video, and AGPL output tooling is a poor fit for a closed product. |
| Lemo Opuscar | Not installed | Mixed MIT / CC BY-NC terms; the non-commercial part is a licence risk. |
| Remotion | Not installed | React video rendering; the company licence is paid above 3 people, and there is no video to render. |
| VideoLingo | Not installed | Apache-2.0 subtitle/dubbing pipeline; there is no video or voice-over to translate. |
| Blender | Not used | The art direction for these cases is flat print/paper and SVG. Last Train's 3D scenes were left as they are. |

Conversion for sounds: `soundfile.write(path, data, sr, format="MP3", subtype="MPEG_LAYER_III", compression_level=0.6)`.

## Assets and licences
- **Covers:** original SVG posters (`design/<id>/cover-poster.html`), rendered with headless Edge and saved as progressive JPEG q86. Sizes: golden-face 142 KB, out-of-range 78 KB, perfumers-will 116 KB (all under 150 KB).
- **In-game art:** all hand-written SVG in the chapter components. No stock images.
- **Audio:** Earshot renders (MIT tool; output free to use; its models were learned from public-domain recordings). The music-box tune is synthesised live with Web Audio.
- **Fonts:** Google Fonts, all SIL OFL: Amiri, IM Fell English (golden-face); Readex Pro (out-of-range); Reem Kufi, Aref Ruqaa, GFS Didot (perfumers-will).
- **Total assets per case:** golden-face 286 KB, out-of-range 206 KB, perfumers-will 292 KB.

## Build and run
`npm install` → `npm run dev` (play), `npm test -w @bv/server`, `npm run typecheck`, `npm run build && npm start`.

## Test results (this branch, final run)
- `npm test -w @bv/server`: **49 / 49 pass**. That includes 9 + 9 + 8 tests for the new cases: solvable in order only, every answer derivable from the evidence and unique (59 seeds), teams differ, no answers in the view, trap notes, lock escalation, junk refused, late ending through `RoomStore`, and the JSON round trip.
- `npm run typecheck`: passes.
- `npm run build`: passes. The one chunk-size warning (763 KB) is Last Train's 3D client, not one of these cases.

## Browser QA (done by hand in the app, not only through the build)
- **Every case was played end to end with two teams** (host panel + two team devices + big screen): the lobby tile, intro, every chapter solved from the evidence, trap answers, lock warnings and locks, a refresh mid-chapter or mid-lock (state kept), a host hint reaching the pager, the win ending with epilogue, and the "another team was first" ending.
- **Phone (375 px):** every chapter of all three cases, with no horizontal page overflow. Detailed figures (tickets, music box, waveform, sky, contour map, plate grid, manifest) keep a readable size and scroll sideways inside their own frame.
- **Tablet (768 px):** every chapter of Perfumer's Will. Golden Face and Out of Range share the same breakpoints and were checked at phone and desktop sizes.
- **Performance** (production build, local machine):
  - lobby LCP 252 ms, 445 KB in total including all five covers;
  - each case's JS chunk is 11–13 KB gzipped, plus 3–5 KB of CSS;
  - lemon-ink heating with 120 pointer moves produced no long tasks and a 19 MB JS heap.

## Known issues
1. **Fonts come from Google Fonts.** On a LAN with no internet, the game falls back to system fonts. It still works, but it looks plainer. Self-hosting the woff2 files would fix this.
2. **The pager covers the bottom of the screen on phones.** This is platform UI and is unchanged; players scroll past it.
3. **Out of Range, chapter 1:** the ridge silhouettes in the archive thumbnails are subtle on narrow phones (they are solvable, but slower).
4. **Out of Range, chapter 5:** the night sky is a simplified, stylised sky (the Plough-to-Polaris rule is exact; the other stars are decorative).
5. **Frame-rate numbers were not measured in a foreground tab** (the browser pane was in the background), so only long-task and heap numbers are reported.
6. **Not done without the user's yes:** push, PR, `npm run build:pages` (the static preview), and re-bundling plus deploying the Supabase function. The online (Supabase) mode needs a re-bundle before the three new cases will open there.
