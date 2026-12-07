# Quality Control

Every answer below was **recomputed by script** (not just by hand) while writing the proposals: Morse strings, the reversed phrase, the dual-tone pairs, the Vigenère ciphertext and its decryption, all three logic tables, the cartridge weights, the density, the plan arithmetic and the clock arithmetic. Results are listed with each check.

---

## 1. Answer verification

### The Midnight Express

| Puzzle | Answer | How verified |
|---|---|---|
| M1 | GHONEIM | Only one ticket row carries "CHANGED". |
| M2 | 03:42 | Offset = 20:58 − 20:47 = 11 min; 03:31 + 11 = 03:42; matches log "03:42 → 03:46". |
| M3 | SALWA | Brute-force over all three suspects: liar counts are Mourad 2, **Salwa 1**, Laila 2. Unique. |
| M4 | FOLDER, BAG, COAT, BED, BLIND | Item table: five changes, four decoys. |
| M5 | NOT AT ASWAN | First letters of the ten lines: N O T A T A S W A N. |
| M6 | BENI SUEF | Timetable: 23:10 falls between Beni Suef dep 22:54 and Minya arr 00:21; the serial prefix "BS" shows through. |
| M7 | {A–B, A–C, A–D, D–E} | Each edge justified in the text; F has no edge. |
| M8 | D,H,G,F,C,A,E,B | T+75 = 22:15; T+150 = 23:30 (computed). Order by clock: 21:00, 21:50, 22:15, 22:50, 23:30, 00:24, 03:42, 08:55. |
| M9 | see form | Each option consistent with Sections 2 and 4. |

### The Last Broadcast

| Puzzle | Answer | How verified |
|---|---|---|
| B1 | 3,5,1,4,2 | Pressure 1008 > 1004 > 998 > 993 > 989; chimes 9 and 11 consistent. |
| B2 | STUDIO B, 22:35 | Only C7 changes once and persists; C4 is a single-sample burst; C5 cycles. |
| B3 | TONES ARE THE KEY | Morse generated from the string by script and decoded back. |
| B4 | 57 | "TONES AT FIFTY SEVEN" reversed letter by letter = `NEVES YTFIF TA SENOT` (script). |
| B5 | 2607 | DTMF pairs (script): 2→697/1336, 6→770/1477, 0→941/1336, 7→852/1209. |
| B6 | Between Tape Library and Transmitter Hall | Plan = 3.0+4.5+5.5+4.0+5.0 + 4×0.5 + 2×0.5 = 25.0; survey 28.5; window centres 2.0, 6.25, 11.75, 17.0 match; the fifth should be 22.0 and is 25.5 (+3.5). |
| B7 | S1, S2, S4, S5 | S3 and S6 agree with the records. |
| B8 | 2607 + four evidenced answers | Consistent with Sections 2 and 4. |

### The Perfect Heist

| Puzzle | Answer | How verified |
|---|---|---|
| H1 | H-0417 | Exit 17:31, hatch 17:50, no re-entry. |
| H2 | LOOP | Five of six everyday details identical across two nights. |
| H3 | TAMER | Brute-force over {Tamer, Hossam, Wael}: truth counts 2, 1, 3. Unique with exactly two truths. |
| H4 | PACKAGE LEAVES WITH THE GEL AT SIX THIRTY | Encrypted and decrypted by script with key AMUNET: `PMWXE ZEXYN ZXSIC GLMHQ ARPTT ECKXA IDNL`. |
| H5 | 8.3 g = 41.5 ct | Mean of six = 1.5300; 1.5383 − 1.5300 = 8.3 g; 8.3 ÷ 0.2 = 41.5. |
| H6 | D1, D2, D3, D4 | D5: logo introduced 1 Jan 2019, letter dated 12 Mar 2018. D6: 31 June does not exist. |
| H7 | GLASS | 8.30 ÷ 3.32 = 2.50 g/cm³; a sapphire of that mass would displace 2.07 mL. |
| H8 | HARTMANN GEMS AG | Only large foreign deposit; 12 Feb 2015 is 3 days after the 9 Feb return. |
| H9 | see form | Each option consistent with Sections 2 and 4. |

---

## 2. Timeline validation

- **Midnight Express.** All stop times are inside the working timetable (Beni Suef 22:49–22:54; Minya 00:21–00:26; Asyut 02:08–02:18). The signal hold (03:42–03:46) sits between Asyut (dep 02:18) and Sohag (arr 04:05). Sohag arrival is shown as 04:06 in the dispatcher's log (one minute late after the hold), consistent with a one-minute delay.
- **Last Broadcast.** Order of events: 22:00 guard sent home → 22:30 library search → 22:35 lock → 22:41 argument → 22:52 call → 23:00 knocking and line fault → 23:05 grid fails → 23:57 tones → 23:58:40 carrier drop → 02:10 arrival. The lock (22:35) precedes the argument clip (22:41) by six minutes: intentional, because the clip is the tail of the argument that began earlier. The statement S5 ("spoke to no one after 20:00") is contradicted by the 22:41 clip and the 22:52 call.
- **Perfect Heist.** 17:31 exit → 17:50 hatch (19 minutes, no re-entry) → 18:30–18:32 dock; the humidity cycle is 17:50–18:00 and the alarm arms at 18:00, so the swap needs no alarm override. The loop starts 23:52 and ends 07:00; the 02:14 alarm falls inside it.

## 3. Character statement validation

| Statement | Truth value | Cross-check |
|---|---|---|
| Fawkia: "squeal at 03:31" | True on her watch | Offset 11 → 03:42. |
| Salwa: "saw nothing in the corridor" | **Lie** | M3. |
| Laila: "grey coat + Dr. Salwa in the corridor" | True | M3, M4 (coat gone). |
| Mourad: "telegram from Minya" | **Lie** | M6. |
| Anwar: S1, S2, S4, S5 | **Lies** | B1, B2, register, phone log. |
| Fathy: "sent home at 22:00" | True | Guard book. |
| Tamer: "I know nothing about the hatch" | **Lie** | H1, H3. |
| Rania: "left at 17:30, noticed the missing engraving at 07:10" | True but incomplete | H7. |
| Barakat: "devastated" | Performance | H8. |

## 4. Consistency checks

- No puzzle depends on a document the team has not unlocked at that point.
- The final of each scenario uses only evidence from earlier puzzles.
- Names are unique across scenarios, except coincidences by design: none (Hany in the Express vs Hossam in the Heist; Sorour only in the Broadcast).
- No character is both victim and perpetrator.
- Twists never contradict earlier facts: the Express's passenger leaves voluntarily and the first scenes show his coat/bag gone; the Broadcast's "haunting" is introduced as knocking and explained as Morse; the Heist's "night crime" is shown as a loop before it is revealed as a decoy.

## 5. Fairness checklist

| Check | Express | Broadcast | Heist |
|---|---|---|---|
| Every puzzle has one intended answer (or a validated set) | ✔ | ✔ | ✔ |
| Cipher keys given in-world | ✔ (acrostic: none needed) | ✔ (chart p.3, table p.14) | ✔ (plaque AMUNET + square) |
| Audio puzzles have transcripts or a visual alternative | n/a | ✔ | n/a |
| Visual puzzles readable at laptop size | ✔ (large hot-spots) | ✔ (labelled grid) | ✔ (sliders) |
| No outside knowledge | ✔ (timetable given) | ✔ (DTMF table given) | ✔ (density table given) |
| Difficulty rises | Easy → Hard | Easy → Hard | Easy → Very Hard |
| Final cannot be won by guessing | 4⁵ + citations | 10⁴ code + 4 cited answers | 4⁵ + citations |

## 6. Multiplayer fairness checks

- **Same evidence, same difficulty.** Variants change *numbers and wording*, never structure (list per puzzle).
- **Neighbour overhearing.** Different answers per team for numeric/cipher puzzles (offset, tone code, clip labels, serials, weights). For story-fixed answers (names, station), the *choice order* and card labels are shuffled; overhearing "GHONEIM" gives away little because it is not a solving shortcut for the later puzzles.
- **No path dependence on speed alone.** Optional bonus puzzles pay −60 s credit; mandatory puzzles gate the final.
- **Hints.** Two per puzzle; the second costs a flat 60 s. Both teams pay the same.
- **Wrong answers.** Rate-limited per puzzle (3 wrong → 10-second lockout, doubling) and 90-second penalty per wrong final.
- **No leaks.** Answers, evidence not yet opened, and per-team seeds live on the server only; the client receives only the current view.

## 7. Open risks (for the reviewer)

1. **Voice assets** (Last Broadcast) need real recordings or a tested Egyptian-Arabic TTS; the text in the proposal is the script, not the delivery.
2. **Spectrogram legibility.** The four tone bursts must be clearly visible over speech in the rendered image; the build script should be tuned and eye-checked before any implementation.
3. **"Platform assumptions".** The prompt says "two teams"; BLACK VAULT supports more. The proposals work with 2–4 teams. Hosting, scoring and pager remain exactly as in the current game.
4. **Midnight Express setting.** Real Egyptian rail names are used for stations; the signal post and the overpass collapse are **fictional**. The collapse is invented and should not be shown as a real event.
5. **Gemstone chemistry** (Heist): the density table is simplified and fine for a game; no real museum or dealer is named.
