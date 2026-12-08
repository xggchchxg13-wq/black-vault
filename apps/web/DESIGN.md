# UNSEALED design system

The platform shell around every case. Direction: **double feature**. The lobby is the cases themselves, side by side at full height. Every page after that is a **title stage** over the case's art. The shell stays warm graphite and bone. Colour comes from each case's art and its `--accent`.

Source of truth: `src/styles/tokens.css` (values), `src/styles/base.css` (components), `src/styles/app.css` (page layouts). Scenario themes override tokens under `[data-scenario='<id>']` and never redefine components.

## Tokens
- **Colour:** `--bg`, `--bg-raise`, `--bg-sunk` (grounds); `--ink`, `--ink-dim`, `--ink-faint` (text); `--line`, `--line-strong` (rules); `--accent` / `--accent-ink` (the case's colour, the one primary action); `--danger`, `--ok`, `--focus`.
- **Surfaces over art:** `--plate` + `--plate-line` for control groups; `--on-art-fill` + `--on-art-line` for secondary buttons on art; `--shade-up`, `--shade-start`, `--shade-up-tall`, `--shade-panel` keep text on the dark end of the image. No blur.
- **Type:** body `IBM Plex Sans Arabic`; display `Big Shoulders Display` for Latin case titles; mono `IBM Plex Mono` for codes, clocks and scores only. Steps `--step--1` … `--step-4`, case titles `--title-lat` / `--title-ar`.
- **Space:** `--space-1` … `--space-7` (4, 8, 12, 16, 24, 36, 56) and `--gutter` for page edges.
- **Controls:** `--control-sm` 40, `--control-md` 48, `--control-lg` 56; `--radius-1` 6 (controls), `--radius-2` 12 (plates, tiles), `--radius-pill`.
- **Motion:** `--ease`, `--dur-1` 160ms (state), `--dur-2` 400ms (fades), `--dur-3` 700ms (lobby panel widening). Reduced motion collapses all of them.

## Components (base.css)
| Component | Classes | Rule |
|---|---|---|
| Button | `.btn` + `.btn-primary` / `.btn-ghost` / `.btn-on-art` / `.btn-danger`, sizes `.btn-sm` / default / `.btn-lg`, `.btn-block` | One primary per group. Use `btn-on-art` for secondary actions placed on images. Scenarios use the same classes. |
| Field | `.field` | Text inputs. |
| Room code | `<CodeInput>` → `.code-input` (+ `.code-input-sm`) | One real input drawn as five slots. Used in lobby bar, entry and join. |
| Stepper | `.stepper`, `.stepper-btn`, `.stepper-value` | − value + in one bordered group. |
| Plate | `.plate` (on art), `.panel` (on page) | The one container for grouped controls. Never nested. |
| Text roles | `.label`, `.note`, `.tagline`, `.meta` (fact line in accent), `.title-lat` / `.title-ar` via `<CaseTitle>` | Latin case titles use the display face, Arabic titles use bold body. |
| Status | `.chip`, `.team-swatch` | Compact status tokens and team identity dots. |
| Progress | `.seg` / `.seg-done` tracks, `.pips` in the team bar | One chapter grammar everywhere. |

## Pages
- **Lobby:** `.lobby-cases` flex row of `.case` panels (`ScenarioCard`). Hovering one widens it, and the whole panel is the link. Coming-soon cases are a slim drained strip with no interactive element. On ≤820px the panels stack.
- **Title stage:** `.stage-page` + `.stage-art` + `.stage-main` (scenario entry), with `.stage-art-dim` behind join and the team waiting and results screens.
- **In room:** `.team-bar` (black bar: team dot, name, pips, clock), `.pause-veil` with `.pause-mark`, host `.team-tile`s, big screen `.lane`s and `.podium`.
