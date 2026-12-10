# وصية العطّار — internal solution (host only)

Every value below is **seeded per team** in `scenarios/perfumers-will/server/index.ts` (`perfumersWill.createTeam({seed})`). The server validates every step. The client never receives an answer, and never receives evidence before its chapter (each view carries only one evidence key). `answersOf(state)` returns a team's answers for the tests and the host doc.

## 1 · The Greek note → a bottle (`notebook`)
- Data: a seeded 24-letter chart (Greek letter → Arabic letter; ا/أ, ه/ة, ي/ى share a key), and the note text encoded letter by letter.
- Plain text: `يا ابني، المفتاح مش في ال{decoy}. المفتاح في ال{answer}.`
- Answer: the bottle `{answer}`, one of 12 essences.
- Trap: picking `{decoy}` gives «الكلمة دي في الورقة فعلًا، بس اقروا الجملة لآخرها.»
- Playtest seed BZ783 / team 1: decoy فل, answer ليمون.

## 2 · Winter formula → drop counts (`bench`)
- Card: summer parts for ياسمين، عنبر، ليمون، صندل. Rule: in winter (Nov–Feb), amber ×2 and lemon ÷2. The batch was made 1 Nov.
- Drops = winter parts × k, with total = flask size (24–60). Example: 4/2/2/2 becomes 4/4/1/2, a sum of 11, so 55 drops gives k=5 and the mix 20/20/5/10.
- Trap: the summer proportions scaled up get their own note. Any other total gets the "flask is N" note.

## 3 · Tram tickets → station + day + month (`tin`)
- 14 tickets. Six share one day/month (never November), come from six different years in 1946–55, and go to one station: the **answer**. Three go to the "home" station on different dates; five are random. Every non-ritual date is unique, so the repeated date is unambiguous.
- Trap: the home station gives «المحطة دي متكررة، بس كل مرة في يوم مختلف…». A right station with the wrong date gives its own note.
- Reading: the hole sits *on* the number, so the number is the gap in the row. Rows run right to left.

## 4 · Music box → 4-digit number (`musicbox`)
- 16 columns; teeth 1–8. Eight real pins sit at `notch + 2i (mod 16)`, which plays the 4-digit tune twice. Two bent pins in odd columns do not sound.
- Answer: the teeth read from the mark (notch) onward. The four digits are chosen so that no rotation of the tune equals the tune.
- Traps: a rotation (reading from the cylinder edge or another pin) gives «الأرقام صح بس البداية غلط. الصندوق بيبتدي يلعب من العلامة.» A non-4-digit answer gets the bent-pin/repeat note. The ▶ button plays the tune from the mark in Web Audio.

## 5 · Four claims + lemon ink → claim number (`lamp`)
- Claims carry seeded 3-digit numbers. The hidden ink appears under pointer heat or the «قرّبوا اللمبة» button:
  - ستافروس: no ink at all.
  - محمود: right name, right date, **wrong number** (a rotation).
  - فوتيني: right name, right number, **wrong date**.
  - مريم: right name, date and number, **plus the station**.
- Answer: Maryam's claim number. The other claims each get a note naming what is wrong.

## 6 · Label → Greek letters + heir (`typewriter`)
- Answer: يحيى written in the team's chart: ي ح ي ي, where ى uses ي's key. Example: chart ي=κ, ح=η gives κηκκ. The heir is **مريم**.
- Traps: spelling يني (the false name) gets a "that's the name he lived under" note; the right name with the wrong heir gets «الوصية للّي عارف الاسم والحكاية».

## Penalties and timing
- The platform applies a 4 s cooldown after any wrong answer.
- Device lock per wrong answer: the first miss is free, then 30 s × (wrong − 1), capped at 120 s.
- The first team to finish wins. Other teams get the `late` ending via `timeUp`.

## Fairness check (done)
- Each step has exactly one answer; this is verified over 59 seeds in `apps/server/src/perfumers-will.test.ts`. The tests decode the note from the chart, recompute the winter mix, find the unique repeated date, read the box from the notch, find the single fully-correct claim, and spell the name from the chart.
- Brute force: ch1 has 12 options, but each miss escalates the lock. Ch2–4 and ch6 have large spaces. Ch5 has 4 options with a lock.
- All information needed is on screen in that chapter, or in the case file (reveals) from earlier chapters.
