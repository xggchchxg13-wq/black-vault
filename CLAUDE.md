# غسق platform

غسق (Ghasaq) is the platform; BLACK VAULT is one of its scenarios. Brand: the stamp logo, cut into `apps/web/src/assets/wordmark.webp` (bone, top bar) and `seal.webp` (icons, lobby footer, 404). Rename in one place: `PLATFORM_NAME` in `components/Brand.tsx`, plus the manifest and page titles.

Real-time team puzzle platform. Players sit in one physical room; each team plays on ONE shared device (laptop/tablet); a big screen shows the live race; the host runs the game. The user writes in Egyptian Arabic — reply in Egyptian Arabic, keep technical terms in English.

## Run
- `npm run dev` — game server (:4000) + Vite web (:5173, proxies `/socket.io`). Other devices on the Wi-Fi open `http://<LAN-IP>:5173`.
- `npm test -w @bv/server` — room/engine tests. `npm run typecheck`.
- GitHub Pages: a static look-around preview (no gameplay) is committed in `site/`; the root `index.html` redirects to it. Rebuild with `npm run build:pages` after UI changes.
- GitHub Codespaces: `.devcontainer/` builds and starts the server; steps in `design/play-codespaces.md`.
- Supabase hosting (no long-running server): `apps/server/src/online.ts` runs RoomStore per request; `supabase/` + `node scripts/bundle-function.mjs` produce the files in `deploy/`; steps in `design/deploy-supabase.md`. Re-bundle after any server or scenario change.
- Online hosting: Render Blueprint in `render.yaml`; steps in `design/deploy-render.md`.
- Production: `npm run build && npm start` — one Node process serves the built web app and the socket server on `PORT`.

## Layout
- `packages/engine` — shared contracts: `ScenarioMeta`, wire protocol (`ClientToServer` / `ServerToClient`), clock helpers. No secrets.
- `apps/server` — authoritative game server (Socket.IO). `rooms.ts` holds room state (snapshotted to `apps/server/data/rooms.json`); clients only send intents.
- `apps/web` — React + Vite, RTL Arabic UI. Pages: lobby, scenario entry, join, host panel, team device, big screen.
- `scenarios/<id>/` — one folder per scenario: `meta.ts` (public), `client/` (UI, tokens.css (theme), art), `server/` (answers, validators — never imported by web), `shared.ts` (types only). A scenario implements `ScenarioServer` (packages/engine/src/runtime.ts) and is registered in catalog `index.ts`, `covers.ts`, `server.ts`, `clients.ts`.
- `scenarios/catalog` — the ordered list the lobby shows. `coming_soon` entries are meta-only and can never open a room (enforced server-side).
- `design/<scenario>/story.md` — story bible and locked design decisions.

## Rules
- Server is the source of truth. Never send answers, unopened evidence, or tokens to a client. Every mini-game must output information the server validates.
- Teams sit near each other: puzzle answers must vary per team (seeded variants).
- Adding a scenario must not touch other scenarios. Shared systems (rooms, teams, clock, scoring, sync) stay in engine/server.
- Styling: every colour/font via tokens in `apps/web/src/styles/tokens.css`; scenario themes override tokens under `[data-scenario='<id>']`. No animated backgrounds, no heavy blur. Hallmark lint: `node ~/.claude/skills/hallmark/scripts/sloplint.mjs apps/web/src/styles/*.css scenarios/*/client/*.css --scope app`.
- Optimize art before committing it (covers ≤ ~150 KB JPEG). Raw media in IMG/VID/VO stays out of the app.
