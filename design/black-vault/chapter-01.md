# Chapter 1 — محل الورّاق (The Bookbinder's Shop) — draft v0.1

**Story clock:** 02:00 → 02:40 · **Target:** 12–18 min · **Role in the game:** teach the interface, set the mood, plant the first doubt.

## Setting
"الورّاق — تجليد وترميم الكتب القديمة". A narrow shop in a downtown Cairo arcade (ممر)، metal shutter half-down. The Archive broke the lock an hour ago; the team arrives to an empty shop lit by one desk lamp. Shelves to the ceiling, a book press on the workbench, glue pots, a radio, a wall calendar stopped on a date.

The team sees the shop as one illustrated scene with hotspots (laptop: click; tablet: tap). Zoom into any object.

## Diegetic hint channel: the pager (بيجر)
A 1997 pager sits in the corner of the team screen. Story messages from "الأرشيف" arrive there, and **admin hints arrive there too**, as pager messages from the Archive. Hints never break the fiction.
Opening message: `الأرشيف: ابدأوا بالمحل. الورّاق كان بيخبّي كل حاجة جوه الكتب.`

## Puzzle chain

### 1.1 — The typed note + cipher wheel
- On the workbench: a typed card with a line of shifted letters (Caesar).
- Next to it: a brass **cipher wheel** (two concentric alphabet rings). Interactive: drag to rotate the inner ring.
- The shift is not given. Zooming on the wheel reveals a tiny scratch pairing two letters (e.g. A↔D) — the bookbinder's own setting.
- Decoded (English, like all documents): `THE KEY IS IN THE BOOK HE NEVER FINISHED`
- **Per-team variant:** different shift + scratch per team.
- **Unlocks:** the unfinished book on the press becomes interactive.

### 1.2 — The unfinished book (collation marks)
- Real bookbinding craft: every folded section (كرّاسة / signature) carries a small black mark on its spine fold. Stacked in order, the marks form a perfect diagonal staircase.
- The book on the press is unbound: 8 signatures, scrambled. **Drag to reorder** the stack (side view).
- When the staircase is perfect, the stack's spine edge shows letters written across all 8 folds: one word only readable in the right order.
- Word example: `GREEN` + a small drawn shelf number → points to a specific green book on the shelves.
- **Per-team variant:** different mark layout and different word/shelf.
- **Unlocks:** the bookshelf.

### 1.3 — The green book (pinprick message)
- Real historical tradecraft: tiny pinholes under letters of a printed book spell a hidden message.
- The shelf: ~30 spines; the right one is identified by colour + shelf from 1.2. Open it: an old English travel book about Cairo.
- Flip pages. A **"hold to the lamp"** toggle backlights the page: pinholes glow under certain letters. Read them in order across 2–3 pages.
- Message: `IF YOU READ THIS SOMEONE SENT YOU ASK WHO` + a 5-letter word, e.g. `VELUM`.
- The first sentence is the **first doubt**; the 5-letter word is the drawer code.
- **Per-team variant:** different pinpricked code word.

### 1.4 — Lock: the hidden drawer
- Under the workbench: a drawer with a 5-wheel **letter combination lock** (scroll/drag each wheel).
- Server validates the word. Opens with a mechanical clunk.
- **Inside:** four old mobile phones wrapped in cloth (→ Chapter 2), and the first torn journal page from the bookbinder's diary (lore, Arabic handwriting).
- Pager buzzes: `الأرشيف: لقيتوا إيه؟ بلّغوا فورًا.` (the Handler starts watching)
- Story clock jumps to 02:40.

## What it teaches
Scene exploration → zoom → manipulate an object → read a document → enter a code on a physical lock. Every later chapter reuses this grammar.

## Anti-cheat notes
- Each team's variant is generated server-side from a seed; the client receives only the rendered content of what is unlocked.
- 1.2 ordering and 1.3 pinholes are presentation; only the final word/code is validated server-side.

## Assets needed
See the asset list in the chat thread / to be moved into `assets.md` once approved.
