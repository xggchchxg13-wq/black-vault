# غسق design system

The platform shell around every case. Direction: **bento**. The lobby is a grid of rounded art tiles: every case tile is the same size. The case page is the art tile plus one card with both ways in. Buttons are pills, cards are borderless and rounded. Each fact appears once per screen. The shell stays warm graphite and bone. Colour comes from each case's art and its `--accent`.

Source of truth: `src/styles/tokens.css` (values), `src/styles/base.css` (components), `src/styles/app.css` (page layouts). Scenario themes override tokens under `[data-scenario='<id>']` and never redefine components.

## Brand
The identity is a **case-file stamp**. The logo is a rough Arabic wordmark inside a red double-ring seal, like a rubber stamp on a kraft folder. Two cuts of it:
- **Wordmark** (`wordmark.webp`, bone lettering, transparent): the top bar, 52px tall, via `<Brand>`.
- **Seal** (`seal.webp`, the whole stamp on a bone disc): `<Seal>` in the lobby footer and the 404 page, rotated -7° like a real stamp. Also the app icons (dark ground, seal at ~75%).
`--stamp` (the ring's red) and `--paper` (the disc's bone) are brand ornament, never body text; the case's own `--accent` still drives buttons and facts. Don't recolour or redraw the lettering; use the supplied assets.

## Tokens
- **Colour:** `--bg`, `--bg-raise`, `--bg-sunk` (grounds); `--ink`, `--ink-dim`, `--ink-faint` (text); `--line`, `--line-strong` (rules); `--accent` / `--accent-ink` (the case's colour, the one primary action); `--danger`, `--ok`, `--focus`.
- **Surfaces over art:** `--plate` + `--plate-line` for control groups; `--on-art-fill` + `--on-art-line` for secondary buttons on art; `--shade-up`, `--shade-start`, `--shade-up-tall`, `--shade-panel` keep text on the dark end of the image. No blur.
- **Type:** body `IBM Plex Sans Arabic`; display `Big Shoulders Display` for Latin case titles; mono `IBM Plex Mono` for codes, clocks and scores only. Steps `--step--1` … `--step-4`, case titles `--title-lat` / `--title-ar`.
- **Space:** `--space-1` … `--space-7` (4, 8, 12, 16, 24, 36, 56) and `--gutter` for page edges.
- **Controls:** `--control-sm` 40, `--control-md` 48, `--control-lg` 56.
- **Radius:** `--radius-pill` (buttons, chips, code pill, choice), `--radius-field` 12 (fields, code slots), `--radius-card` 20 (panels, team tiles, pager), `--radius-tile` 28 (art tiles, main cards). `--radius-1` / `--radius-2` keep their old 6 / 12 for scenario screens only. `--tile-gap` 14 between tiles.
- **Motion:** `--ease`, `--dur-1` 160ms (state), `--dur-2` 400ms (fades), `--dur-3` 700ms (lobby panel widening). Reduced motion collapses all of them.

## Components (base.css)
| Component | Classes | Rule |
|---|---|---|
| Button | `.btn` (pill) + `.btn-primary` / `.btn-ink` / `.btn-ghost` / `.btn-on-art` / `.btn-danger`, sizes `.btn-sm` / default / `.btn-lg`, `.btn-block` | One primary per group. `btn-ink` (bone fill) for the strong secondary, like the code pill's ادخل. Scenarios use the same classes. |
| Field | `.field` | Text inputs. |
| Room code | `<CodeInput>` → `.code-input` (+ `.code-input-sm`) | One real input drawn as five slots. Used in lobby bar, entry and join. |
| Choice | `.choice` + `.choice-opt` (`role=radio`) | Segmented pill for a small number, like the team count. |
| Stepper | `.stepper`, `.stepper-btn`, `.stepper-value` | − value + in one pill group. |
| Tile | `.tile` + `.tile-art`, `.tile-feature` (case page hero), `.tile-locked`, `.tile-cta` | Rounded art card, text at the bottom. The whole tile is the link. |
| Card | `.panel` (on page, borderless), `.plate` (over art) | The one container for grouped controls. Never nested. `.or-rule` divides two ways in. |
| Text roles | `.label`, `.note`, `.tagline`, `.meta` (fact line in accent), `.title-lat` / `.title-ar` via `<CaseTitle>` | Latin case titles use the display face, Arabic titles use bold body. |
| Status | `.chip`, `.team-swatch` | Compact status tokens and team identity dots. |
| Progress | `.seg` / `.seg-done` tracks, `.pips` in the team bar | One chapter grammar everywhere. |

## Pages
- **Lobby:** `.bento` of equal `ScenarioCard` tiles, three to a row (two under 1100px, one under 820px), with a short last row centred. Every tile has the same build: facts, title, two-line tagline, العب. The whole tile is the link. Coming-soon tiles are drained, with no interactive element. Tile text is always `--tile-ink` (white) over the dark `--shade-tile`, whatever the case's own theme. The bar holds the logo and the `.code-pill`.
- **Case page:** `.entry-grid` = the art tile (`.entry-hero`) + `.entry-card` (team-count choice, افتح روم, or-rule, code, دخول).
- **Title stage:** `.stage-page` + `.stage-art` (with `.stage-art-dim`) behind join and the team waiting and results screens.
- **In room:** `.team-bar` (black bar: team dot, name, pips, clock), `.pause-veil` with `.pause-mark`, host `.team-tile`s, big screen `.lane`s and `.podium`.
