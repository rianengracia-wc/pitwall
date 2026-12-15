# Pitwall office: war map Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the walled-room scene with a large 3D war map (heightmap terrain, trenches, river and bridge, roads, obstacles) where each ticket state is a position on the map and agents travel along roads.

**Architecture:** Pure modules hold the world (`terrain.ts` height function, `layout.ts` positions, obstacles and road graph) and routing (`path.ts`, Dijkstra over the road graph); both are unit tested. React components draw terrain, roads, water, obstacles, set pieces and atmosphere from that same data, so rendering and routing never disagree. The data feed, UI and Soldier stay.

**Tech Stack:** unchanged (React 19.3.1, three 0.187.0, @react-three/fiber 9.8.2, drei 10.7.9, postprocessing 3.2.2, Vite 8.4.3, `node:test` via tsx). No new npm dependencies.

**Spec:** `docs/superpowers/specs/2026-12-15-board-design.md` (the "Revision 3" section).

## Global Constraints

- Map extents: x in [-150, 150], z in [-100, 100]; the south-west road start is the entrance.
- `heightAt` is deterministic (seeded value noise, no `Math.random`) so tests and renders agree.
- One source of truth: obstacles, roads and positions are data in `layout.ts`; rendering and routing both read it.
- Everything bundled locally; vendored assets are CC0 (Poly Haven) with a `LICENSES.md`; total `office/web/public/war` size at most 20 MB (textures at 512 px).
- No per-frame allocation in hot paths (reuse vectors); terrain and props use instancing.
- The data feed, ticket mapping, project filter, side panel, card, scoreboard, banners, flat-list fallback and Soldier stay unchanged. A missing model must not blank the scene (each prop sits in an error boundary).
- Low quality: no bloom, no shadows, no ambient effects, terrain at half resolution.
- No military insignia, real-world maps or flags.
- PRs target `develop`; commit messages start `docs:`, `feat:` or `fix:`.

## Review Focus

- A route never crosses water except over the bridge, and never crosses an obstacle footprint.
- Every station is on dry ground, on a slope under 0.45, and clear of obstacles; overflow agents share spots rather than leaving the cleared area.
- An agent's height equals the terrain height at its position (no sinking, no floating) while walking and standing.
- A missing glTF or texture shows a plain fallback and the rest of the scene still renders.
- No WebGL: the flat list still shows. Orca down and zero tickets: the banners still show.
- Minimap click outside the map or on water does not throw, and flies to the nearest valid point.
- Low quality really removes bloom, shadows and ambient effects.

---

### Task 1: World model (pure)

**Files:**
- Create: `office/web/world/terrain.ts`, `office/web/world/layout.ts`, `office/web/world/terrain.test.ts`, `office/web/world/layout.test.ts`
- Modify: `office/web/model.ts` (re-export `ZONES` from layout; `stationFor` uses the new world), `office/web/props.ts` (delete; obstacles replace it)

**Interfaces:**
- Produces in `terrain.ts`: `MAP = {minX: -150, maxX: 150, minZ: -100, maxZ: 100}`; `WATER_LEVEL: number`; `heightAt(x: number, z: number): number`; `slopeAt(x: number, z: number): number`; `isWater(x: number, z: number): boolean` (height below `WATER_LEVEL`, and not on the bridge deck); `RIVER`, `TRENCHES: [number, number][][]`, `CRATERS: {x: number; z: number; r: number; depth: number}[]`.
- Produces in `layout.ts`: `type Obstacle = {kind: 'ruin'|'wire'|'trap'|'tree'|'rock'|'wreck'|'bunker'|'sandbag'|'tent'|'building'; x: number; z: number; r: number}`; `OBSTACLES: Obstacle[]`; `ZONES: Record<State, [number, number]>`; `ROAD_NODES: Record<string, [number, number]>`; `ROAD_EDGES: [string, string][]`; `ANCHOR: Record<State, string>` (road node each position hangs off); `BRIDGE: {from: [number, number]; to: [number, number]}`; `ENTRANCE: [number, number]`.
- Produces in `model.ts`: `stationFor(state: State, index: number): [number, number]` (same signature as today): spots come from a deterministic grid around `ZONES[state]` (3 columns, spacing 2.4 by 2, up to radius 9), keeping only spots that are dry, have `slopeAt < 0.45`, and are at least `r + 0.8` from every obstacle; agents beyond the free count share spots.

- [ ] **Step 1: Write failing tests.** `terrain.test.ts`: `heightAt` returns the same value on two calls; the HQ plateau (`ZONES.planned` within 6) is flat (max minus min height under 0.4 over a 6-unit ring) and at least 8 above `WATER_LEVEL`; a point on the `RIVER` centerline is under `WATER_LEVEL` and a point 15 units off it is above; a point on a trench centerline is at least 1.2 lower than 3 units either side; a crater centre is `depth` lower than its rim. `layout.test.ts`: every `ZONES` entry is within `MAP` and dry; every `ANCHOR` value is a key of `ROAD_NODES`; every edge references known nodes; the road graph is connected; no obstacle is closer than `r` to a road node; for every state and indexes 0..40, `stationFor` is dry, slope under 0.45 and at least `r + 0.8` from every obstacle (these use the Review Focus rules).
- [ ] **Step 2: Run** `npx tsx --test office/web/world/*.test.ts`. Expected: FAIL (modules missing).
- [ ] **Step 3: Implement `terrain.ts`.** `heightAt` = seeded fractal value noise (hills) + ridge along the north edge + plateau blended with `smoothstep` around the HQ + river valley carved along `RIVER` (a sinuous polyline from north-east to south-west, width about 10) + trench grooves along `TRENCHES` (depth 1.6, width 2.4) + `CRATERS`. Lay the world out so the eight positions are spread over the whole map (see spec): HQ on the plateau (north-west), ridge mast (north), ruined town (north-east), trenches and supply yard (west), checkpoint on the road at the bridge (centre), repair depot (south-east), camp (south), landing zone (east). A deck over the river at the checkpoint is not water.
- [ ] **Step 4: Implement `layout.ts`** with about 120 obstacles (ruins in the town, wire and tank traps along the trench front, trees and boulders on the slopes, wrecks and bunkers, tents) placed deterministically, never within 3 of a road node; a road network joining the entrance, the eight anchors and the bridge.
- [ ] **Step 5: Update `model.ts`** (`ZONES` re-exported, `stationFor` as above) and delete `props.ts`; keep `slots`, `stepOf`, `tint`, `applyFilter`, `DONE_CAP`, `ORDER` unchanged.
- [ ] **Step 6: Run the world, model and ticket tests.** Expected: PASS (the old `path.test.ts` is rewritten in Task 2).
- [ ] **Step 7: Commit** `feat: war map world model`.

### Task 2: Routing and agents on terrain

**Files:**
- Modify: `office/web/scene/path.ts` (replace walls with the road graph), `office/web/scene/path.test.ts`, `office/web/scene/Person.tsx`, `office/web/scene/Crew.tsx`
- Create: none

**Interfaces:**
- Consumes: `ROAD_NODES`, `ROAD_EDGES`, `ANCHOR`, `OBSTACLES`, `ENTRANCE`, `BRIDGE` (layout); `heightAt`, `isWater` (terrain); `stationFor` (model).
- Produces: `shortestPath(nodes: Record<string, [number, number]>, edges: [string, string][], from: string, to: string): string[]` (Dijkstra by Euclidean edge length; empty if unreachable); `route(from: [number, number], to: [number, number]): [number, number][]` (waypoints ending at `to`: straight to the nearest anchor road node, along the graph, straight to `to`; a single `[to]` when both points hang off the same node); `ENTRANCE` re-exported.

- [ ] **Step 1: Write failing tests** in `path.test.ts`: `shortestPath` on a 4-node square picks the shorter side and returns `[]` for an unreachable node; `route` ends at its target and `route(a, a)` is `[a]`; for every pair of stations (indexes 0, 4, 8 per state) and from the entrance, sampling each segment every 0.5 units never lands inside an obstacle footprint and never lands in water except on the bridge; a route between positions on opposite river banks uses a node on the bridge.
- [ ] **Step 2: Run, expect FAIL. Step 3: Implement** `shortestPath` and `route`, and remove `WALLS`.
- [ ] **Step 4: `Person.tsx`:** set `position.y` to `heightAt(x, z)` every frame (plus the pose lift); choose the `Run` clip and speed 9 when the remaining route length exceeds 20, else `Walk` at 4.5; keep the primitive fallback working.
- [ ] **Step 5: `Crew.tsx`:** spawn at the entrance and walk out to it on removal (unchanged behaviour).
- [ ] **Step 6: Verify:** tests pass; `npm --prefix office run typecheck` clean; commit `feat: road-graph routing and terrain-following agents`.

### Task 3: Terrain, water, roads, camera and minimap

**Files:**
- Create: `office/web/world/Terrain.tsx`, `office/web/world/Roads.tsx`, `office/web/world/Water.tsx`, `office/web/ui/Minimap.tsx`, `office/web/scene/MapCamera.tsx`, `office/web/public/war/LICENSES.md`
- Modify: `office/web/scene/Scene.tsx`, `office/web/scene/CameraRig.tsx`, `office/web/App.tsx`, `office/web/styles.css`, `office/web/public/war/` (shrink textures to 512 px with `sips`; delete unused models)

**Interfaces:**
- Consumes: `heightAt`, `MAP`, `WATER_LEVEL`, `ROAD_NODES`, `ROAD_EDGES`, `ZONES`, `BRIDGE`.
- Produces: `<Terrain high />` (displaced plane, 300 by 200 at 1 unit per segment, half that in low quality, vertex colours by slope and height over the mud texture); `<Roads />` (ribbons following terrain); `<Water />`; `<Minimap pool projects onGo />` (canvas of the shaded terrain, roads and positions, agents as dots, click calls `onGo(x, z)` with a clamped dry point); `<MapCamera />` (orbit, WASD and arrow pan, wheel zoom down to 4 units from the ground; clamps to `MAP`); `goalAt(x, z)` still available for click-to-focus.

- [ ] **Step 1: Write a failing test** for the pure part: `nearestDry(x: number, z: number): [number, number]` in `terrain.ts` returns its input when dry and in bounds, and otherwise a dry point inside `MAP` within 12 units; assert on a water point, an out-of-bounds point and a dry point.
- [ ] **Step 2: Run, expect FAIL. Step 3: Implement** `nearestDry` (spiral search).
- [ ] **Step 4:** Assets: `sips -Z 512` the three textures, remove unused models, add the new CC0 models (`dead_tree_trunk`, `boulder_01`, `modular_urban_apartments_facade`, `modular_fort_01`, `modular_chainlink_fence`, `flood_lights`, `ammo_box`) at 1k; write `LICENSES.md` naming each asset and Poly Haven's CC0; confirm `du -sh office/web/public/war` is at most 20 MB.
- [ ] **Step 5:** Build `Terrain`, `Roads`, `Water`, `MapCamera`, `Minimap`; replace the old `Environment` in `Scene.tsx` with them plus dusk light (warm key, hemisphere fill, fog, HDRI environment, dark sky background); crew and old `Sets` stay for now.
- [ ] **Step 6: Verify:** tests, typecheck, build, a real-time DevTools screenshot (default overview, and zoomed near the ground) showing hills, the river, the bridge and roads with agents standing on the ground; commit `feat: terrain, water, roads, map camera and minimap`.

### Task 4: Obstacles and set pieces

**Files:**
- Create: `office/web/world/Obstacles.tsx`, `office/web/world/Sets.tsx`, `office/web/world/Prop.tsx`, `office/web/world/instancing.ts`
- Modify: `office/web/scene/Scene.tsx`
- Delete: `office/web/scene/Sets.tsx`, `office/web/scene/Environment.tsx`, `office/web/scene/Concept.tsx`

**Interfaces:**
- Consumes: `OBSTACLES`, `ZONES`, `heightAt`, `stationFor`.
- Produces: `<Obstacles />` drawing each `Obstacle.kind` with instancing, standing on `heightAt`: ruin (broken brick walls, rebar, rubble), wire (posts and strands), trap (crossed beams), tree (dead trunk), rock (boulder), wreck (burnt hull shape), bunker (mound with slit), sandbag (instanced bags), tent, building (modular facade); `<Sets />` with one set piece per state at `ZONES`: HQ (fort, map table with the radio, antenna), trench yard (generators, crates), range (berms and targets that flash while a live QA ticket exists), mast (radio mast, red blinking light while any ticket is needs-you), repair depot (wreck and tools), checkpoint (barriers and a boom arm that lifts when an agent is present), camp (tents and a fire), landing zone (helipad ring and lamp); stencil-style signs on posts; `<Prop id at rot scale />` wraps a glTF in an error boundary with a plain-box fallback; `instanceAt(mesh, i, x, z, rotY, scale)` in `instancing.ts` writes a matrix on terrain height.

- [ ] **Step 1: Write failing tests** for `instancing.ts`: `groundMatrix(x, z, rotY, scale)` returns a matrix whose translation y equals `heightAt(x, z)` and whose scale equals `scale`; and a layout test that every obstacle `kind` has a renderer name in a `KINDS` list exported from `Obstacles.tsx` (guards against a kind with no drawing).
- [ ] **Step 2: Run, expect FAIL. Step 3: Implement** `groundMatrix` and the `KINDS` list.
- [ ] **Step 4:** Build `Obstacles`, `Sets` and `Prop`; drop the old Environment, Sets and the Concept scene; remove the `?concept` route.
- [ ] **Step 5: Verify:** tests, typecheck, build; screenshots of each position from near ground level and the overview; a missing model (rename one temporarily) still renders; commit `feat: obstacles and war set pieces`.

### Task 5: Atmosphere, polish and handoff

**Files:**
- Create: `office/web/world/Atmosphere.tsx`, `office/web/world/Fire.tsx`
- Modify: `office/web/scene/Scene.tsx`, `office/web/ui/Controls.tsx`, `AGENTS.md`, `README.md`

- [ ] **Step 1:** `Fire` (flame sprites, flicker light, rising smoke) on barrels, wrecks and the camp fire; distant fires with tall smoke columns on the horizon; embers (`Sparkles`); occasional distant flashes (a point light and a brief bright sprite); a few tracer streaks (instanced, additive); bloom and vignette.
- [ ] **Step 2:** Quality switch removes all of the above plus shadows, and halves terrain resolution; the choice is remembered in `localStorage` inside try/catch.
- [ ] **Step 3:** Update `AGENTS.md` and `README.md` (the map, controls: WASD pan, drag orbit, wheel zoom, click a minimap point to fly there).
- [ ] **Step 4: Verify:** all tests, both typechecks, build, a frame-time check in headless Chrome at high and low quality, screenshots (overview, ground level, filtered, empty, Orca-down, no-WebGL, low quality); commit `feat: atmosphere, quality switch and docs`.
- [ ] **Step 5:** Whole-branch review (fresh reviewer, most capable model), fix Critical and Important in one pass, then hand off: say what was not run (live motion, real tickets) and ask before pushing or opening a PR.

## Self-review

- **Spec coverage:** terrain, positions, obstacles, road routing with bridge, run clip, camera and minimap, atmosphere, low quality, assets and licence, kept UI and data feed, replaced walls: Tasks 1 to 5. Vehicles and wrecks are shapes (Task 4).
- **Types:** `ZONES`, `stationFor`, `slots` keep today's signatures; `route`, `ENTRANCE` and `ROAD_*` flow from Task 1 to Tasks 2 to 4; `heightAt` is the single height source for agents, props and routing tests.
- **Proportion:** large plan for a large change; code blocks are signatures and test assertions only.
- **Open risks:** the terrain look depends on tuning by eye; instancing and fog cost on slow laptops (low quality is the escape); Soldier run-clip speed matching is judged by eye; the 20 MB asset budget may force dropping a model.
