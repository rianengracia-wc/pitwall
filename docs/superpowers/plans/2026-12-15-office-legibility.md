# Pitwall office: legibility Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the map readable at a glance: one colour per state, a label over every position, rings and beams, detail by distance, a plain-language feed and a legend.

**Architecture:** Pure modules decide everything testable (`colors.ts`, `legend.ts`: places, counts, the feed diff, label fade, nearest agents); React components draw it. All of it works on the current war map.

**Tech Stack:** unchanged. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-15-board-design.md` (Revision 5).

## Global Constraints

- State colours (exact): planned `#5B8DEF`, building `#17E0B5`, fixing `#FF9F43`, qa `#FF4655`, pr-open `#C77DFF`, waiting `#8aa0b4`, needs-you `#FFD34E`, done `#7BD88F`.
- Place names and plain words (exact): planned COMMAND POST / planning; building SUPPLY YARD / building; fixing REPAIR DEPOT / fixing; qa QA RANGE / testing; pr-open CHECKPOINT / in review; waiting REST AREA / waiting; needs-you ALERT MAST / needs you; done LANDING ZONE / shipped.
- Feed: at most 8 lines, newest first; empty on first load; only real changes; one line per change.
- Label fade by camera distance: zone labels full up to 280 and gone by 400; agent tags gone beyond 90, full within 50; only the 12 nearest agents show a tag; full ticket title only within 28.
- Ticket text is rendered as React text (escaped), never HTML.
- The Labels switch and the legend state use `localStorage` inside try/catch; both work without it.
- PRs target `develop`; commit messages start `docs:`, `feat:` or `fix:`.

## Review Focus

- First load shows an empty feed; a poll with no change adds nothing; a state change adds exactly one line; a fix-round increase adds exactly one line; more than 8 events keep only the newest 8.
- With zero tickets every label shows dimmed with a count of 0, and nothing throws.
- `L` toggles the legend; it ignores the key when a modifier is held; the Labels switch hides labels, tags and the feed but not the rings.
- A zone-label or feed click flies to the right place; clicking a place with no tickets works.
- Many agents in one place: only the 12 nearest tags show.
- Low quality keeps labels, rings and the feed.

---

### Task 1: Colours and the pure legibility logic

**Files:**
- Create: `office/web/colors.ts`, `office/web/legend.ts`, `office/web/legend.test.ts`

**Interfaces:**
- Produces in `colors.ts`: `STATE_COLOR: Record<State, string>` with the exact values above.
- Produces in `legend.ts`: `PLACES: Record<State, {name: string; plain: string}>`; `summarize(tickets: Ticket[]): Record<State, {count: number; alive: number}>` (every state present, zero when empty); `type FeedItem = {id: string; text: string; state: State; ticketId: string}`; `feedFor(prev: Ticket[] | null, next: Ticket[]): FeedItem[]` (none when `prev` is null; a state change gives `"<TITLE> moved to <PLACE> (<plain>)"`; a `fixRound` increase on a fixing ticket gives `"CI failed on <TITLE>: round <n>, raiders at REPAIR DEPOT"`; a ticket that is new (not in `prev`) and not first load gives `"<TITLE> appeared at <PLACE>"`; ids are `${ticketId}:${state}:${fixRound ?? 0}`); `pushFeed(feed: FeedItem[], items: FeedItem[], max = 8): FeedItem[]` (newest first, capped, no duplicate ids); `labelFade(distance: number, kind: 'zone' | 'agent'): number` (in [0, 1], non-increasing in distance, per the constraints); `nearest<T extends {x: number; z: number}>(items: T[], from: [number, number], n: number): T[]`.

- [ ] **Step 1: Write failing tests** in `legend.test.ts`: all eight colours exist, are distinct, and match the exact values; `PLACES` names and plain words match the constraints; `summarize` counts per state and alive workers and returns zeros for empty input; `feedFor(null, x)` is `[]`; an unchanged list gives `[]`; a state change gives exactly one line with the right text; a `fixRound` increase gives exactly one line mentioning the round; a new ticket gives one "appeared" line; `pushFeed` keeps 8 newest and drops a duplicate id; `labelFade(0,'agent')` is 1, `labelFade(90,'agent')` is 0, `labelFade(70,'agent')` is strictly between and it never increases with distance; `labelFade(280,'zone')` is 1 and `labelFade(400,'zone')` is 0; `nearest` returns the n closest in order.
- [ ] **Step 2: Run** `npx tsx --test office/web/legend.test.ts`. Expected: FAIL (modules missing).
- [ ] **Step 3: Implement** `colors.ts` and `legend.ts`.
- [ ] **Step 4: Run the tests, expect PASS; commit** `feat: state colours and legibility logic`.

### Task 2: Show it

**Files:**
- Create: `office/web/world/ZoneLabels.tsx`, `office/web/world/Rings.tsx`, `office/web/ui/Feed.tsx`, `office/web/ui/Legend.tsx`
- Modify: `office/web/ui/Hud.tsx`, `office/web/ui/Panel.tsx`, `office/web/ui/Card.tsx`, `office/web/ui/Minimap.tsx`, `office/web/ui/Controls.tsx`, `office/web/scene/Person.tsx`, `office/web/scene/Crew.tsx`, `office/web/scene/Scene.tsx`, `office/web/App.tsx`, `office/web/styles.css`, `README.md`

**Interfaces:**
- Consumes: Task 1 exports; `ZONES`; `heightAt`.
- Produces: `<ZoneLabels summary onGo labels />` (one `Html` label per place: name, plain word, count chip in the state colour, opacity from `labelFade` set per frame without re-rendering); `<Rings summary />` (flat ring per place, bright when active, plus a thin additive beam over active places); `<Feed items onGo />`; `<Legend open onClose />`; `Controls` gains `labels`, `onLabels`, `onLegend`.

- [ ] **Step 1: Colour everything.** Scoreboard cells, panel badges, card timeline chips and minimap squares use `STATE_COLOR`; the project tint stays only as a small dot on agent tags and panel group headers.
- [ ] **Step 2: Zone labels and rings.** Labels sit 9 units above each position; clicking one calls `onGo`; empty places show dimmed with 0; rings and beams per the spec.
- [ ] **Step 3: Agent tags.** The tag's border uses the state colour with a project dot; opacity follows `labelFade(distance,'agent')`; only the 12 nearest (`nearest`, recomputed about four times a second in `Crew`) show; the full title shows only within 28, otherwise a shortened title.
- [ ] **Step 4: Feed.** In `App`, keep the previous tickets in a ref; on each poll push `feedFor(prev, tickets)` through `pushFeed` (skipped on first load); render `<Feed>` bottom-centre; a line click flies to `ZONES[item.state]`.
- [ ] **Step 5: Legend and switch.** The `L` key (no modifier) and a button toggle the legend; a Labels switch hides labels, tags and the feed (rings stay); both remembered in `localStorage` inside try/catch.
- [ ] **Step 6: Verify:** tests pass; both typechecks clean; build; DevTools screenshots at overview, mid and close range with synthetic tickets, with Labels on and off, with the legend open, and with zero tickets; confirm the first-load feed is empty and a change adds one line by driving the stub; commit `feat: zone labels, rings, feed and legend`.
- [ ] **Step 7:** Update the README controls section; whole-branch review (fresh reviewer, most capable model); fix Critical and Important in one pass; hand off with what was not run and ask before pushing.

## Self-review

- **Spec coverage:** one colour per state, zone labels, rings and beams, detail by distance with the 12-nearest cap, the feed rules, the legend and Labels switch, persistence with a fallback: Tasks 1 and 2.
- **Types:** `FeedItem`, `feedFor`, `pushFeed`, `summarize`, `labelFade`, `nearest`, `PLACES`, `STATE_COLOR` are defined in Task 1 and used unchanged in Task 2.
- **Open risks:** the look next to fire and smoke is judged by eye; 8 `Html` labels are cheap but crowd the overview if the camera is very close to two places; headless rendering is slow so label fade is seen as stills at fixed distances.
