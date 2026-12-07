# Puzzle Library

How each puzzle family from the brief can be built **in the existing platform** (React client + authoritative server), which proposal uses it, and the extra mechanics invented for these three scenarios. Everything marked *(new)* is a proposed small addition; everything else uses patterns BLACK VAULT already has (per-team seeded variants, validated `act()` calls, pager hints, drag components, audio playback, zoomable documents).

**Universal implementation rule.** The client renders a view and sends an *intent* (a text, a set, an order, a tap list). The server's `ScenarioServer.act()` normalises it and compares with that team's own answer. Answers and unopened evidence are never in the view.

---

## A. Audio puzzles

| Type | Browser implementation | No-audio alternative | Used in |
|---|---|---|---|
| Morse code | Pre-rendered knock/beep audio plus a canvas strip of short/long bars | Dots and dashes as text with gap rules | Last Broadcast B3 |
| Hidden audio message | Layered stems pre-mixed offline; play button | Transcript tab | Last Broadcast B5 (tones under speech) |
| Reverse audio | `AudioBuffer` reversed client-side from the same asset | The passage transcribed letter-by-letter, to be read backwards | Last Broadcast B4 |
| Audio analysis (identify a sound) | Clip player with a labelled transcript | Transcript describing the sounds | Last Broadcast B1 |
| Multiple recordings | Several clips side by side with metadata slate | Transcripts | Last Broadcast B1, B7 |
| Spectrogram messages | Canvas image rendered at **build time** by a Node script (FFT 2048) and shown with a cursor frequency readout (new) | The image *is* the alternative; no audio needed | Last Broadcast B5 |
| Frequency / transmission pairs | Dual-tone pairs read from the spectrogram against a printed table | Table of nominal frequencies | Last Broadcast B5 |
| Audio timeline | Draggable clips, ordered by in-clip cues (chimes, slate readings) | Transcripts with the same cues | Last Broadcast B1 |

Production note: all audio is generated or recorded offline and committed already optimised (mono, 22–44 kHz, 64 kbps). No external software at play time.

## B. Visual investigation

| Type | Implementation | Used in |
|---|---|---|
| Spot the difference | Two images with server-held hot-spot polygons; the client sends tap coordinates (the server decides what counts) | Midnight Express M4; Perfect Heist H2 (a "no difference" variant) |
| Hidden symbols | Zoomable image with hot-spots | Available (not used) |
| Evidence connections | Drag-to-connect board; the server compares the edge **set** | Midnight Express M7; Perfect Heist H6 |
| Image reconstruction | Drag torn pieces (as BLACK VAULT's tape splice) | Available |
| Document examination | Document view + checkbox set or text input | Midnight Express M1; Last Broadcast B7; Perfect Heist H1, H7, H8 |
| Map investigation | Dimensioned plan (vector) + arithmetic | Last Broadcast B6 |
| Visual pattern recognition | Image + marks | Available |
| Optical / layered messages | Two translucent images the player can slide | Available |

## C. Logic and deduction

| Type | Implementation | Used in |
|---|---|---|
| Three witnesses / liar | Radio buttons; server holds the unique truth table | Midnight Express M3; Perfect Heist H3 |
| Timeline reconstruction | Drag-to-sort cards with T+minutes | Midnight Express M8 |
| Seating / positioning | Grid with drag tokens | Available |
| Elimination grid | Tick grid | Available |
| Impossible alibi | Log table + one-word answer | Perfect Heist H1; Last Broadcast B7 |
| Relationship deduction | The evidence board above | M7, H6 |
| Cause and effect | Ordered chain | Available |
| Conflicting testimonies | Statement sheets + record cross-check | Last Broadcast B7 |

## D. Cryptographic puzzles

All ciphers ship with their key *context* in the world (a plaque, a manual page, a chart), so no outside knowledge is required.

| Type | Implementation | Used in |
|---|---|---|
| Morse | Chart in the manual | B3 |
| Acrostic | Plain letter; first letters | M5 |
| Vigenère | Square table component with highlight | H4 |
| DTMF (a *new* cipher family: dual-tone) | Frequency pairs vs a 4×3 table | B5 |
| Caesar, Pigpen, book, binary, grid, double-layer, symbol substitution | Available from BLACK VAULT's existing cipher bench; not needed here | — |

## E. Interactive and unusual

| Type | Implementation | Used in |
|---|---|---|
| File ordering | Drag-sort | M8 |
| Stopped clock | Document + a numeric offset | M2 |
| Fragment assembly | Drag pieces | Available |
| Password discovery | Multi-input derived from earlier answers | B5→B8 |
| False evidence | A document that fails a cross-check (dates, logo, timetable) | M6, H6 |
| Multi-document investigation | Pack with tabs | B7, H5, H8 |
| Shared knowledge | Per-team different fragments combined at the host | Optional extension |
| Hidden metadata | Visible file properties (dates, serials, prefixes) | M6 (serial prefix) |
| Environmental puzzle | Plan arithmetic | B6 |
| Multi-layered final | Form with required evidence citations *(new)* | M9, B8, H9 |

---

## Additional original mechanics

1. **The Evidence-Citation Form** *(new)*. Every final conclusion must cite at least one unlocked evidence item. The server stores which evidence IDs each team has "unlocked", so a team cannot cite what it never found. Defeats guessing and rewards the path.
2. **Slow Watch / Known Offset**. A character's honest-but-wrong clock gives the true time only after one subtraction (M2).
3. **Slate Chain**. A monotonic logger reading (pressure) orders unlabelled clips (B1).
4. **Window Offset Survey**. A hidden space is revealed because one measurement chain first disagrees (B6).
5. **Weight Anomaly**. Hidden objects are found by *how much an ordinary thing weighs* against its own history (H5).
6. **The No-Difference Puzzle**. The solution is that *nothing* differs; players learn to doubt perfect footage (H2).
7. **Forged-by-the-Calendar**. Fakes exposed by a logo date or a non-existent day (H6).
8. **Tone-Pair Door Code**. A keypad's own beeps are the key (B5).
