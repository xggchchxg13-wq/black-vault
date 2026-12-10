# Out of Range: internal solution (host and designers only)

Every answer is generated per team from the room seed and the team index (`scenarios/out-of-range/server/index.ts`). The client receives only the evidence and validates nothing. `answersOf(state)` returns the answers for the tests. The view never contains them; the test "the view never carries an answer" checks this.

## Rules shared by all chapters

- One action per chapter; a later chapter's action is refused until the current one is solved.
- The first miss in a chapter is free (a specific note and a warning). Each further miss locks that chapter's device for 30 s × (misses − 1), capped at 120 s. The platform also adds its own 4 s cooldown after any wrong answer.
- Chapter 6 works differently. Each wrong dispatch locks the radio for 45 s and adds 3 minutes to the finish time. The third wrong dispatch ends the run as **lost**.

## 1 · The ransom photo (phone)

**Evidence.** A greyscale, cropped photo from the scam account, plus Nour's archive of six dated posts drawn in colour. A scene has four visible attributes:
- the ridge silhouette (4 shapes);
- the scarf (plain, stripes or dots);
- what is in her hand (a rock, a geologist's hammer, or nothing);
- the cairn (present or absent).

**Solve.** Exactly one post matches the photo in all four attributes. Each of the other five differs in exactly one, so every decoy is a near miss that a careful comparison rules out. Colour is useless (the photo is grey), which is the first hint.

**Answer.** That post's id. The reveal gives its date, more than a year before the trip, so the kidnapping is a scam.

**Traps.** The newest post (taken on the day she disappeared) is often a one-attribute decoy.

**Brute force.** At most 6 options. The second miss locks the phone for 30 s and the third for 60 s, so guessing costs more than looking.

## 2 · Last signal (map)

**Evidence.** A 10 × 10 km map with three towers and their Timing Advance values. TA × 550 m is the distance, accurate to half a unit (±275 m). The ring tool draws a circle of any radius around each tower.

**Solve.** Draw radius TA × 0.55 km around each tower. The three bands overlap in exactly one 1 km square.

**Generator guarantee.**
- An 11 × 11 sample grid per square leaves exactly one square consistent with all three bands, and it is the phone's square.
- The phone point sits at least 0.3 km from its square's edges, and more than 2.2 km from the monastery.

**Answer.** The square name, e.g. `D5`.

**Brute force.** 100 squares, and escalating locks make guessing hopeless.

## 3 · The monastery bell (recorder)

**Evidence.**
- A waveform with a 0.1 s ruler, the clock time the recording started (17:00:0x.x), and a transcript.
- A playable voice note: wind, muffled speech, then the bell and a weaker echo, synthesised live from the same timeline.
- Notebook facts: the bell strikes once at exactly 17:00:00, and sound travels at 343 m/s.

**Solve.**
- Travel time = the recording's start offset + the bell onset's position on the waveform.
- Distance = travel time × 343.

**Answer.** Within ±150 m of the true distance. The reveal states it in km and ties it to chapter 2's square.

**Traps.** Using the echo instead of the bell gets its own note: "that's the echo".

**Fairness.** The echo is always at least 1.2 s after the bell and clearly weaker.

## 4 · Salem's message (messenger)

**Evidence.**
- `POS E▯ N▯ CHK c`: the tens digits are known (same square or the next, since they walked on after 17:00); the units are lost.
- Eid's rule: CHK is the last digit of E + e + N + n.
- A zoomed map of that square on a 100 m grid, with the wadi and cliffs. Tapping an intersection drops a pin.

**Solve.**
1. For each e from 0 to 9, n is fixed by the check digit, which gives ten candidate points.
2. The message says "a cave by the wadi", and exactly one candidate is on the wadi.

**Generator guarantee.**
- The true point is within 35 m of the wadi.
- Every other check-valid reading is at least 130 m from it.

**Answer.** `{e, n}`.

**Traps.** A reading that passes the check but is off the wadi gets a note telling players to look for the wadi.

## 5 · The sky (gallery)

**Evidence.**
- A night photo above a ridge: 70 faint stars that cannot be picked, the Plough's seven stars (not pickable), and six bright pickable stars.
- Salem's saying: follow the two outer stars of the bowl five times their gap.

**Solve.** The outer bowl pair, Merak then Dubhe, extended 5 × |Merak→Dubhe| from Dubhe gives Polaris.

**Generator guarantee.**
- Star positions are rounded before Polaris is placed, so the construction is exact on the drawn positions.
- Decoys sit at 3× and 7.5× along the line and at about 5× turned ±0.45 to 0.5 rad, so a sloppy or wrong-pair reading lands on a decoy.
- Every other pickable star is more than 28 units away from the 5× point.

**Answer.** Polaris's star id. The reveal: Polaris marks north, so the cave opens north.

## 6 · The dispatch (radio)

**Evidence.**
- A contour map around the cave, with the ridge line, a 500 m scale bar and a north arrow.
- Four 40 m-radius zones.
- The pilot's card: no contour inside the circle; same side of the ridge as the cave mouth (north, from chapter 5); at most 600 m from the cave.

**Solve.** Each wrong zone breaks exactly one rule:

| Zone | Distance | Side of ridge | Contours through it | Rule broken |
|---|---|---|---|---|
| good | 280–500 m | north | none | — |
| slope | 220–470 m | north | two | flat ground |
| far | 850–970 m | north | none | 600 m |
| south | 260–480 m | behind the ridge | none | cave side |

**Generator guarantee.**
- Every zone is at least 90 m from the ridge on its side.
- The hills' contour rings are more than 70 m from every zone.
- The zones are at least 180 m apart.
- The letters are shuffled per team.

**Answer.** The good zone's letter.

**Cost of a miss.** 3 minutes and a 45 s radio lock, with a pilot note naming the broken rule. After three misses the run is lost.

## Fairness check (done)

- Each chapter was solved from evidence only, in a live browser playtest (room 22NYV, 10 Dec 2026):
  - ch 1: compared the four attributes;
  - ch 2: drew rings 4.4, 6.6 and 5.5 km; the bands overlap only in D5;
  - ch 3: marked the onset at 6.75 s; with the 1.8 s start offset, (6.75 + 1.8) × 343 ≈ 2 933 m;
  - ch 4: e + n ≡ 2 (mod 10); the only on-wadi point is 49/53;
  - ch 5: a pointer line × 5;
  - ch 6: ruled out zones by the card.
- `apps/server/src/out-of-range.test.ts` checks, over 59 seeds:
  - every chapter solves in order;
  - the evidence derives each answer and only it;
  - teams in one room get different answers;
  - no answer appears in the view;
  - the trap notes, the dispatch penalty, the lost ending and the late ending.
