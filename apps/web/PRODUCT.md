# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Host**: runs a live game night for a group sitting in one physical room (friends, a company team, an escape-room style event). Opens a room, watches every team, sends hints, pauses, ends.
- **Teams**: typically 4 teams of about 3 players. Each team shares ONE device (laptop or tablet) on a table; the whole team reads the same screen together.
- **The room**: a projector or TV shows the big screen (join code, then the live race, then the winner) to everyone at once.

## Product Purpose
غسق (Ghasaq) is a platform of cinematic team mystery scenarios. Teams race on the same case at the same time; the first team to finish wins. Success = a night where the group is gripped by the story, never confused by the interface, and the room reacts to the race on the big screen.

## Positioning
Not a quiz app and not a SaaS dashboard: each scenario is a deep, story-led case (lore, documents, voices, 2D/3D scenes) played as a physical-room event with a shared big screen. The platform is the "house" that presents many cases; each case brings its own world.

## Operating Context
- Co-located: teams sit near each other, so answers vary per team (server-seeded).
- Played at night, in a room with the lights low, on laptops/tablets on a table and a projector on the wall.
- Arabic (Egyptian) UI, RTL. Scenario titles may be Latin (BLACK VAULT) or Arabic (القطار الأخير).
- Flow: lobby → scenario entry (open room / join) → join by 5-letter code → pick team → team device (waiting → play → results); host panel; big screen.

## Capabilities and Constraints
- Live scenarios: BLACK VAULT (Cairo 1995 spy noir, 7 chapters, tungsten-lit archive theme) and The Last Train (1998 sleeper-train mystery, 9 stages, brass and lamplight theme). More come as `coming_soon` cards.
- Scenario themes override platform tokens under `[data-scenario]`; the platform chrome must sit well around both.
- Must be fast on phones and tablets: no animated backgrounds, no heavy blur.
- Every colour and font goes through tokens.
- Hosted as static web (GitHub Pages) + server; no gameplay regressions allowed.

## Brand Commitments
- Platform name غسق ("dusk"). Logo: a rough, angular Arabic brush wordmark inside a red double-ring rubber stamp, supplied by the user. Assets: `src/assets/wordmark.webp` (the lettering in bone, for the top bar) and `src/assets/seal.webp` (the full stamp on a bone disc, for icons and brand moments).
- Mood: noir, cinematic, premium. The user dislikes generic SaaS / dashboard looks.

## Evidence on Hand
- Scenario cover art in `scenarios/*/client/` (covers ≤150 KB JPEG), Last Train 3D scene, BLACK VAULT props imagery.
- No testimonials, stats or press exist; none may be invented.

## Product Principles
1. The story is the product; the platform presents it like a premiere, then steps back during play.
2. One shared screen per team: legible from arm's length by three people at once.
3. The room is part of the game: the big screen must read from across a dark room.
4. Each scenario owns its colour; the house stays consistent around it.

## Accessibility & Inclusion
RTL Arabic throughout; large touch targets for tablets; readable contrast in a dark room; respects reduced motion.
