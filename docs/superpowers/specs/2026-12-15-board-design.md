# Pitwall board: design

## Why
The owner wants to see at a glance what each ticket is doing (planned, building, testing, waiting on them, done) without reading comments. Later, possibly a 3D "AI office" over the same data.

## Goals / non-goals
- Goal: a live board for one owner on one computer. Reads Orca directly; nothing hosted.
- Goal: the data feed is separate from the page, so a 3D page can reuse it.
- Non-goal now: the 3D office, teammate access, a hosted page, writing to Orca from the board.
- Anti-goal: a board that goes stale or disagrees with Orca. It only shows what Orca reports.

## Approaches
1. Local script plus plain page (picked by recommendation): `npm run board` serves `http://localhost:<port>`; the page polls a `/data` route. Always current, no hosting.
2. Hosted Artifact page fed by the bots: shareable, but the bots must push every change, and it goes stale if one forgets.
3. 3D office first: more to build and judge by eye; deferred.

## Design
- `scripts/board.ts`: a small Node server. `GET /data` runs `orca bot item list --bot <name> --all --json` for each bot and `orca orchestration worker-list --json`, and returns tickets: item id, title, state, status, PR link, worker alive. `GET /` serves one static `board.html`.
- State comes from the title prefix `[building]`, `[qa]` etc., which the manager sets on every transition (small edit to `skills/manager/SKILL.md`). With no prefix, fall back to the item status.
- Columns: planned, building, fixing, qa, pr-open, waiting / needs-you, done. A card shows ticket, worker, PR link and fix round; a pulsing dot when a worker is alive.
- The page polls every 5 seconds. Bot names come from `orca bot list`.

## Left to the builder
Port, styling, and how to pick up the fix round from the item.

## Not verified
`item list --json` and `worker-list --json` exist (checked in `--help`); their output shape is not known until a bot has items, and how Orca displays an item title is not checked.
