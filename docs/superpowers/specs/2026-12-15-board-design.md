# Pitwall office: design

## Why
The owner wants to see at a glance what each ticket is doing (planned, building, testing, waiting on them, done) without reading comments. A 3D office in a tactical-shooter style (Valorant-like), where each ticket's state is a place on the map.

## Goals / non-goals
- Goal: a live board for one owner on one computer. Reads Orca directly; nothing hosted.
- Goal: the data feed is separate from the scene, so another view (a flat board) can reuse it.
- Non-goal: teammate access, a hosted page, writing to Orca from the board.
- Anti-goal: a board that goes stale or disagrees with Orca. It only shows what Orca reports.

## Approaches
1. Local script plus one page that draws a 3D scene with three.js (picked): `npm run board` serves `http://localhost:<port>`; the page polls `/data`. Always current, no hosting, no framework.
2. Hosted Artifact page fed by the bots: shareable, but the bots must push every change, and it goes stale if one forgets.
3. React with react-three-fiber: worth it only if the scene grows into an app; a single scene does not need it.

## Design
- `scripts/board.ts`: a small Node server. `GET /data` runs `orca bot item list --bot <name> --all --json` for each bot and `orca orchestration worker-list --json`, and returns tickets: item id, title, state, status, PR link, worker alive. `GET /` serves one static `office.html` that loads three.js from a pinned CDN version.
- State comes from the title prefix `[building]`, `[qa]` etc., which the manager sets on every transition (small edit to `skills/manager/SKILL.md`). With no prefix, fall back to the item status.
- Columns: planned, building, fixing, qa, pr-open, waiting / needs-you, done. A card shows ticket, worker, PR link and fix round; a pulsing dot when a worker is alive.
- The page polls every 5 seconds. Bot names come from `orca bot list`.

## Look
Inspired by the style; no Riot logos, characters, maps or fonts.
- Scene: a low-poly tactical map built from boxes and capsules, no modelled assets. Palette: navy `#0F1923` floor, off-white `#ECE8E1` walls, red `#FF4655` accents, teal `#17E0B5` for "alive". Angular geometry, hard edges, no curves except the figures.
- Zones, one per state: PLANNED = briefing table; BUILDING = workbench bays; FIXING = a repair bay beside them; QA = a shooting range, with the QA worker facing targets; PR OPEN = a review gate; NEEDS YOU = a plant site with a pulsing red beacon; DONE = a podium wall.
- Workers are figures standing in the zone of their ticket. A live worker animates; a stopped one is dim. Idle desks stay empty.
- Camera: fixed three-quarter view with drag to orbit. Clicking a figure opens a corner card with ticket, PR link and fix round.
- HUD: a top bar styled like a match scoreboard with counts per state, in bold condensed uppercase type (Google Fonts `Barlow Condensed`).
- Fallback: if WebGL is unavailable, show the same data as a flat list.

## Left to the builder
Port, exact geometry, animation, and how to pick up the fix round from the item.

## Not verified
How the scene looks: I cannot see a render, so the owner reviews it and I adjust. `item list --json` and `worker-list --json` exist (checked in `--help`); their output shape is not known until a bot has items, and how Orca displays an item title is not checked.
