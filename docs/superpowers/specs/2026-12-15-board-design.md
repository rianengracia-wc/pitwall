# Pitwall board: design

## Why
The owner wants to see at a glance what each ticket is doing (planned, building, testing, waiting on them, done) without reading comments. Visual style: a tactical-shooter look (Valorant-like). No 3D.

## Goals / non-goals
- Goal: a live board for one owner on one computer. Reads Orca directly; nothing hosted.
- Goal: the data feed is separate from the page, so a 3D page can reuse it.
- Non-goal: a 3D office (dropped), teammate access, a hosted page, writing to Orca from the board.
- Anti-goal: a board that goes stale or disagrees with Orca. It only shows what Orca reports.

## Approaches
1. Local script plus plain page (picked by recommendation): `npm run board` serves `http://localhost:<port>`; the page polls a `/data` route. Always current, no hosting.
2. Hosted Artifact page fed by the bots: shareable, but the bots must push every change, and it goes stale if one forgets.
3. React and Vite, or a 3D scene: not needed for a one-page board; the look is done in CSS.

## Design
- `scripts/board.ts`: a small Node server. `GET /data` runs `orca bot item list --bot <name> --all --json` for each bot and `orca orchestration worker-list --json`, and returns tickets: item id, title, state, status, PR link, worker alive. `GET /` serves one static `board.html`.
- State comes from the title prefix `[building]`, `[qa]` etc., which the manager sets on every transition (small edit to `skills/manager/SKILL.md`). With no prefix, fall back to the item status.
- Columns: planned, building, fixing, qa, pr-open, waiting / needs-you, done. A card shows ticket, worker, PR link and fix round; a pulsing dot when a worker is alive.
- The page polls every 5 seconds. Bot names come from `orca bot list`.

## Look
Inspired by the style, not copying Riot's logos, fonts or art.
- Palette: near-black navy `#0F1923` page, `#1F2326` cards, off-white `#ECE8E1` text, red `#FF4655` accent; teal `#17E0B5` for "alive" and green-free otherwise.
- Shape: sharp rectangles, clipped corners (`clip-path` diagonal cuts on cards), thin angled dividers, no rounded corners, no soft shadows.
- Type: bold condensed uppercase headings (Google Fonts `Barlow Condensed` or `Rajdhani`), small mono for ids.
- Motion: cards slide in with a quick diagonal wipe; the live-worker dot pulses; a card that needs the owner gets a red edge.
- Column headers read like a match HUD: `PLANNED`, `BUILDING`, `QA`, `NEEDS YOU`, `DONE`, each with a count.

## Left to the builder
Port, styling, and how to pick up the fix round from the item.

## Not verified
`item list --json` and `worker-list --json` exist (checked in `--help`); their output shape is not known until a bot has items, and how Orca displays an item title is not checked.
