# الوجه الذهبي · Golden Face

Story bible for scenario 3 of UNSEALED (written 2026-12-10). Answer key: `solution.md`. Audio: `audio.md`.
Original story; every name, place-detail and object is invented for this game. No real excavation, tomb or person is depicted.

## The case in one paragraph
Luxor, west bank, 13 January 1924. A small Anglo-French dig led by **Mr. Hartley** found an intact burial with a gold
funerary mask in December. Today at noon the steamer «دلتا» leaves with the sealed crates. At 14:40 yesterday the
antiquities inspector **حسن لبيب** sent an urgent telegram; an hour and a half later he was found alive, unconscious, at the
bottom of the tomb shaft. Everyone calls it an accident. The truth: the photographer **مارسيل دونوا** made a gilded plaster
replica, packed the real mask between glass negatives in "his" crate for Marseille, and pushed Hassan when Hassan
compared the replica against an old glass plate. The players are the Qena office's investigators; seven chapters,
each one an instrument on the dig-house table.

## Why
- Marcel owes a gambling debt in Cairo to a dealer called **كومباس**. A gold mask in a crate "nobody opens" pays it.
- Glass plates are fragile and private: nobody inspects a photographer's crate. Hassan's last words: «قال لي محدش بيفتّش صندوق إزاز».
- Marcel made the replica from two sources: Evelyn's correct drawings and his own prints, which he printed **flipped** from
  the plate. So three marks of age on the replica sit on the wrong side. He corrected the inscription so it reads properly,
  which hides the mirror at a glance.

## Cast
| Person | Role | Secret / function |
|---|---|---|
| حسن لبيب | antiquities inspector, the victim | Alive. Sent the coded telegram at 14:40, his watch stopped in the fall. |
| مستر هارتلي | dig director | Knew about Marcel's debts and kept quiet; his London backer wants the mask. Big hobnail boots. |
| مارسيل دونوا | photographer, the culprit | Hobnail boots, smaller than Hartley's. Alibi: "in the darkroom 3 to 6". His own camera disproves it. |
| إيفلين هارتلي | Hartley's niece, draughtswoman | Sent an anonymous letter to the Antiquities Service; afraid for her uncle. Prints plates for drawing. Took one cast out of crate 4 to finish a drawing. |
| الريّس عبد الصمد | foreman | Found Hassan first at dawn, climbed down, and hid a gold-leaf receipt found in the sand because he thought his son was involved. |
| يونس | the foreman's son, errand boy | Fetched 40 leaves of gold from the goldsmith for "Marcel's frames". Innocent; his notebook dates every errand. |
| عم بخيت | cook | Witness to the foreman's bloody, sandy hands at dawn. Wears slippers like the foreman. |
| الحاج متولي الدهّاب | Luxor goldsmith | Off-stage. His receipt is dated in the Coptic calendar. |

## Hidden relationships (delivered on the pager as chapters close)
1. The telegram went out from the dig house through Younis (the foreman's son).
2. Evelyn wrote the anonymous letter.
3. The foreman: Marcel claimed the glass crate as his own, "nobody touch it".
4. The cook saw the foreman at dawn with sand and blood on his hands.
5. Younis: the gold leaf was for Marcel; his father beat him for it and told him to keep quiet.
6. Hartley: Marcel's debts to Coumbas.

## Chapters
| # | Chapter | Instrument (device) | What the players learn |
|---|---|---|---|
| 1 | البرقية | كتاب الشفرة | Hassan's message: STOP ALL SEALING · THE FACE IS FALSE · COMPARE AGAINST GLASS PLATE NUMBER n. |
| 2 | ترابيزة النور | ترابيزة النور | The mask in the crate is a mirrored copy: three marks moved sides. |
| 3 | الميزان | الميزان | The mask crate is light; the plates crate for Marseille is heavy by the mask's weight. |
| 4 | الآثار | كراسة الرسم | Three tracks at the shaft: Hassan (no return), Marcel (ran back), the foreman (dawn, on top). |
| 5 | الإيصال | النتيجة | The gold leaf was bought for Marcel on a date only the Coptic almanac gives. |
| 6 | اللوح الأخير | الدارك روم | The last plate in Marcel's holder was shot at the shaft at the time Hassan fell. |
| 7 | التقرير | التلغراف | Report to Qena: culprit, crate, time, who hid the receipt. |

## Endings
- **Solved** (first team to file a correct report): the steamer is held, the crate opened, the real mask is found in black
  cloth between glass plates; Marcel is arrested on the gangway; Hassan wakes in Luxor hospital. Epilogue lines for six
  characters (Hartley resigns, Evelyn's drawings go to the museum, the foreman and Younis keep their jobs...).
- **Late** (the clock runs out or another team wins first): the steamer sails at noon; the case file stays open.

## Fair-play notes
- Everything needed is on screen: rules in the codebook flyleaf, the box-lid rule for the notch, unit weights, shoe sizes
  in cm, the almanac, Evelyn's shadow table and the grid scale. No outside knowledge needed beyond 1 inch = 2.54 cm (also
  stated in hints) and Pythagoras (stated in hints).
- The culprit is the one person who is on every thread: crate owner, darkroom prints, gold leaf, hobnail size, plate time.
  Hartley is the obvious red herring (boss, hobnails, backer) and is cleared by boot size; Evelyn is cleared by the
  receipt trap date and the heel; the foreman is cleared by his track being on top of the others (later, at dawn).

## Visual direction
Daylight, not night: a 1924 field desk. Cream paper (`--gf-paper`), sepia ink, cyanotype blue for photographic material,
ochre sand, gold only on the mask. Fonts: Amiri for documents, IM Fell English for the English telegram/codebook. Glass
negatives drawn as true negatives (inverted, flipped) until the players correct them. Cover: an illustrated poster built
from the game's own mask drawing (`client/Mask.tsx`): the gold mask on limestone paper, Hassan's telegram strip, and
plate 31 behind it as a mirrored negative, so the crack sits on the other brow (the twist, hidden in plain sight). Source:
`design/golden-face/cover-poster.html`, rendered with Edge headless at 1600×1000, JPEG q86 (142 KB). Three Blender
attempts (an MPFB-based gold head with a modelled headcloth, and an SVG relief) were rejected as looking like a
mannequin or a cardboard cut-out. Light theme for the shell: shell tokens overridden under `[data-scenario='golden-face']`.
