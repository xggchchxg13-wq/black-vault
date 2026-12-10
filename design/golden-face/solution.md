# الوجه الذهبي · answer key (internal, never ship to clients)

Server: `scenarios/golden-face/server/index.ts`. Tests: `apps/server/src/golden-face.test.ts`.
All answers are generated per team from `(room seed, teamIndex)`; six teams in one room get different answers
(tested). Wrong answers: the first miss in a chapter is free, then the chapter's instrument locks for 30 s, 60 s, 90 s,
120 s max (plus the room's 4 s cooldown). Hints are sent by the host from the host panel, three per chapter.

## 1 · The telegram (device: codebook)
- **Evidence:** five code words on the tape; a codebook of ~27 entries sorted alphabetically; flyleaf Rule 4:
  "an inspector sending a private message transmits each code word written backwards".
- **Solve:** reverse each tape word letter by letter, look it up. Gives STOP ALL SEALING / THE FACE IS FALSE /
  COMPARE AGAINST / GLASS PLATE NUMBER / <plate number, per team 21–38>.
- **Answer:** the five entry ids in order.
- **Trap:** reading the tape as written hits real entries too: SEAL AND SHIP TODAY / THE FACE IS SOUND / (no match) /
  (no match) / a wrong number. The miss note points at the flyleaf. Code words are never palindromes and never the
  reverse of another word, so the decode is unique.
- **Brute force:** ~27^5 orderings; impossible by hand.

## 2 · The light table (device: lighttable)
- **Evidence:** the glass plate (a negative, stored flipped) and the replica mask; five marks of age, one per kind:
  crack→brow, chip→cheek, lost bead→collar, worn stripe→lappet, dent→eye, each on a random side.
- **Solve:** invert colours, flip until the notch sits top-right (box-lid rule in Marcel's hand). The inscription then reads
  the same on both. Compare each mark: two match, three are on the opposite side.
- **Answer:** the three replica regions holding the moved marks (e.g. `brow-r, collar-l, eye-l`).
- **Trap:** selecting the inscription band → note: the writing reads correctly once the plate is flipped. Comparing the
  uncorrected plate gives the complementary (wrong) set.

## 3 · The scale (device: scale)
- **Evidence:** eight crates (numbers 3–24, per team) with manifest, declared and weighed kg; unit-weight card; Hassan's
  note with the real mask weight (9.6–11.2 kg per team).
- **Solve:** expected = empty crate + Σ count × unit. Ignore ±0.1 kg. Two differences are explained in the margin
  (+1 small jar by the foreman, −1 cast by Evelyn). Two remain unexplained: the mask crate is light by mask − replica,
  and the plates crate for Marseille is heavy by mask − removed plates × 0.25.
- **Answer:** the plates crate number. Choosing the mask crate gives a specific note ("that's the copy, where did the
  real one go?").

## 4 · The tracks (device: sketch)
- **Evidence:** Evelyn's sketch of three tracks A/B/C (letters shuffled per team) with length in inches (¼ steps) and
  notes; a boot lineup in cm: Hartley hob, Marcel hob, Hassan star-heel, Evelyn heel 24, foreman slipper, cook slipper,
  Younis barefoot 25.
- **Solve:** star → Hassan. Hob: inches × 2.54 matches Marcel (Hartley is +2.5 or +3 cm, more than ¼ inch rounding can
  hide). Slipper: matches the foreman (the cook is ±2 cm).
- **Answer:** `{star track: hassan, hob track: marcel, slipper track: reis}`.

## 5 · The receipt (device: almanac)
- **Evidence:** receipt dated `d كيهك ١٦٤٠ للشهداء`, d per team from {9, 11, 13, 14, 16, 18, 20, 23, 25, 27}; almanac table
  (1 Kiahk 1640 = 11 Dec 1923); Younis's errand notebook from 18 Dec to 9 Jan.
- **Solve:** d ≤ 21 → (10 + d) December; d ≥ 22 → (d − 21) January. That day's errand: "الحاج متولي ... للخواجة مارسيل".
- **Answer:** the Gregorian day + month.
- **Trap:** reading Kiahk as December (day d, Dec) lands on Evelyn's errand when d ≥ 18. Hartley's and the foreman's
  Metwalli errands are on other days (watch chain, his wife's ring), so only the true date points at Marcel.

## 6 · The last plate (device: darkroom)
- **Evidence:** the developed plate: stake grid A–Q / 0–16, 1 m squares, 2 m pole at C2, shadow to a tip; north arrow;
  Evelyn's table of shadow length every 15 min from 14:00 to 16:30 (Luxor 25.7°N, 13 Jan, solar noon 11:58).
- **Solve:** shadow length = √(east² + north²) in metres; pick the nearest table row.
- **Answer:** per team one of 15:00, 15:15, 15:30, 15:45, 16:00, 16:15. The tip is the half-metre grid point nearest the
  table length (tested: the nearest row is always the answer). Marcel's darkroom alibi (3 to 6) collapses.

## 7 · The report (device: telegraph)
- **Answer:** culprit `marcel`, crate = chapter 3 answer, time = chapter 6 answer, hid = `reis`.
- Each wrong field gives its own note; the culprit check comes first.

## Fairness check (done 2026-12-10)
- Each chapter's answer derives only from on-screen evidence of that chapter (plus the case file for chapter 7).
- Unique answer per chapter: enforced by construction and by `golden-face.test.ts` (39 seeds solve in order;
  decode-is-unique, one unexplained heavy crate, ≥2.5 cm between hobnail boots, nearest shadow row, receipt date
  carries Marcel's errand).
- Red herrings are explained by the time the report is filed: Hartley (boot size), Evelyn (trap date, heel, the
  explained cast), the foreman (dawn track on top; he hid the receipt to protect Younis).
