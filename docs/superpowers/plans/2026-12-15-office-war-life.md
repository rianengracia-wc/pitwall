# Pitwall office: soldiers, enemies and vehicles Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the war map feel alive: agents get roles, gear and two body models, data-driven enemies attack positions whose tickets are failing, and tanks, a helicopter, civilians and gunfire fill the map.

**Architecture:** Pure modules decide everything that can be wrong (`roles.ts` role per state, `enemies.ts` enemy placement per ticket, `vehicles.ts` patrol loop and helicopter schedule, `fire.ts` artillery schedule, `blasts.ts` impact spots and shake, `tank.ts` hit cycle) and are unit tested; React components only draw what those modules return. Extras and effects are decoration and are removed in low quality.

**Tech Stack:** unchanged (React 19.3.1, three 0.187.0, @react-three/fiber 9.8.2, drei 10.7.9, postprocessing 3.2.2, Vite 8.4.3, `node:test` via tsx). No new npm dependencies.

**Spec:** `docs/superpowers/specs/2026-12-15-board-design.md` (Revision 4 and its enemies addendum).

## Global Constraints

- Every agent still stands for one ticket; roles come from the ticket state only.
- Enemies: at most 12 in total; one raider per fix round of a `fixing` ticket (at least 1, at most 4 per ticket); one scout per `needs-you` ticket. Dark uniforms, no tag, no state colour, never in the scoreboard, panel or minimap ticket dots.
- Ambient extras (tanks, helicopter, jeep, queued civilians): at most 20, no tag, dimmed, not counted anywhere; none in low quality. Enemies show in low quality too, without effects.
- Models: Soldier for male roles; `Michelle.glb` for medics and civilians, reusing the Soldier's Idle, Walk and Run clips (same `mixamorig:` bone names). If the reuse fails, those roles use the Soldier body.
- New assets are CC0 from Poly Haven (`bolt_action_rifle_7_62`, `service_pistol`, `medical_box`, 1k) plus `Michelle.glb` from the three.js examples (licence recorded as unchecked); total `office/web/public` at most 20 MB; update `LICENSES.md`.
- A gear model that fails to load must not blank an agent (gear sits in an error boundary; the agent renders without it).
- Enemy, vehicle and artillery positions are deterministic (no `Math.random` in anything tests cover) and obey the world rules: dry, slope under 0.45, clear of obstacles by `r + 1.5`.
- Vehicles stay on the road graph; ships stay on water; the helicopter and jets never go below the ground.
- The south edge of the map becomes sea (everything with z above 84 is water); the river mouth meets it.
- No real-world insignia, flags, named conflicts or real-person likenesses.
- Explosions: at most 4 at once, debris at most 40 each; one data-triggered blast per ticket transition (never per poll); camera shake is zero beyond 80 units from the camera target and fades within 0.8 s.
- Sound is synthesized (no audio files), starts only after the first user click, has a mute button remembered in `localStorage` inside try/catch, and its volume is zero beyond 150 units.
- PRs target `develop`; commit messages start `docs:`, `feat:` or `fix:`.

## Review Focus

- Enemy total never exceeds 12; a ticket leaving `fixing` removes exactly its raiders; a ticket with no `fixRound` still gets one raider.
- Enemy positions are never in water, on an obstacle, off the map or within 15 units of any position centre.
- A vehicle never leaves the roads (patrol and convoy sampled along their whole loops); a ship is always on water; the helicopter's and jets' height is never below the terrain, and the helicopter lands on the landing-zone centre.
- Making the south edge sea changes no station, road node, obstacle or position: every earlier world test still passes.
- If `Michelle.glb` or a gear model fails to load, the agent still renders (Soldier body, no gear), and the scene does not blank.
- Extras and enemies never appear in the scoreboard, panel, card list or minimap ticket dots; extras are absent in low quality, enemies are present without effects.
- Artillery bursts happen at most one at a time, only on valid ground, and craters are capped at 6.
- A polling refresh that changes nothing triggers no blast; a ticket reaching `done` triggers exactly one; a raider appearing triggers exactly one incoming shell.
- The patrol tank hit cycle returns it to the road; sound never plays before a click and respects mute; shake never exceeds its bound.

---

### Task 1: Roles and characters

**Files:**
- Create: `office/web/roles.ts`, `office/web/roles.test.ts`, `office/web/scene/Gear.tsx`, `office/web/public/models/Michelle.glb`, `office/web/public/war/models/{bolt_action_rifle_7_62,service_pistol,medical_box}/`
- Modify: `office/web/scene/Person.tsx`, `office/web/scene/Crew.tsx`, `office/web/scene/Lab.tsx`, `office/web/public/war/LICENSES.md`

**Interfaces:**
- Produces in `roles.ts`: `type Body = 'soldier' | 'woman'`; `type Gear = 'rifle' | 'pistol' | 'medbox' | 'helmet' | 'cap' | 'armband' | 'radio' | 'clipboard' | 'toolbox'`; `type Role = {kind: 'officer'|'engineer'|'medic'|'rifleman'|'guard'|'civilian'|'operator'|'celebrant'; body: Body; gear: Gear[]}`; `roleFor(state: State, index: number): Role`. Table: planned officer (soldier; cap, pistol, clipboard); building engineer (soldier; helmet, toolbox); fixing medic (woman; helmet, armband, medbox); qa rifleman (soldier; helmet, rifle); pr-open guard (soldier; helmet, rifle); waiting civilian (body alternates woman on even index, soldier on odd; no gear); needs-you operator (soldier; helmet, radio); done celebrant (soldier; helmet).
- Produces: `PersonProps` gains `role: Role`; `<Gear role bones />` attaches gear to bones (`RightHand`, `Head`, `Spine2`, `LeftHand`).

- [ ] **Step 1: Write failing tests** in `roles.test.ts`: every `State` has a role; fixing gives a woman medic with `armband` and `medbox`; qa and pr-open carry a `rifle`; planned carries `pistol`; civilians alternate body by index (0 woman, 1 soldier, 2 woman); the same inputs always give the same role (deep equal).
- [ ] **Step 2: Run, expect FAIL. Step 3: Implement** `roleFor`.
- [ ] **Step 4: Assets.** Download `Michelle.glb` (three.js r160 examples) to `public/models/`; download the three Poly Haven models at 1k with their includes into `public/war/models/`; `sips -Z 512` their textures; confirm `du -sh office/web/public` is at most 20 MB; update `LICENSES.md`.
- [ ] **Step 5: `Person.tsx`** picks `/models/Michelle.glb` or `/models/Soldier.glb` by `role.body`; animation clips always come from the Soldier's glTF (`useGLTF('/models/Soldier.glb').animations`) applied to whichever body is loaded. If Michelle fails to load, or the clips do not bind (no tracks resolve), render the Soldier body instead.
- [ ] **Step 6: `Gear.tsx`:** attach rifle (right hand), pistol (right hand), medical box (left hand), helmet and cap (head, from shapes), armband (upper arm, shape with a red cross), radio (spine, shape), clipboard (left hand, shape), toolbox (left hand, shape), each inside an error boundary. Tune offsets by render.
- [ ] **Step 7: `Crew.tsx`** passes `roleFor(state, index)`; `Lab.tsx` shows every role side by side.
- [ ] **Step 8: Verify:** tests pass; typecheck clean; a DevTools screenshot of `?lab` shows each role with its gear and Michelle animating with the Soldier's clips; commit `feat: roles, a second body and gear`.

### Task 2: Enemies

**Files:**
- Create: `office/web/world/enemies.ts`, `office/web/world/enemies.test.ts`, `office/web/world/Enemies.tsx`
- Modify: `office/web/scene/Scene.tsx`

**Interfaces:**
- Consumes: `OBSTACLES`, `ZONES` (layout); `isWater`, `slopeAt`, `MAP` (terrain); `Ticket`.
- Produces: `MAX_ENEMIES = 12`; `type Enemy = {id: string; ticketId: string; kind: 'raider' | 'scout'; x: number; z: number; aimX: number; aimZ: number}`; `enemiesFor(tickets: Ticket[]): Enemy[]`; ids are `${ticketId}:${k}` and stable across calls.

- [ ] **Step 1: Write failing tests** in `enemies.test.ts`: a fixing ticket with `fixRound` 3 gives 3 raiders; no `fixRound` gives 1; `fixRound` 9 gives 4; a `needs-you` ticket gives 1 scout; tickets in other states give none; 20 fixing tickets still total at most 12; the ids are identical on two calls; for 20 fixing tickets every enemy is dry, slope under 0.45, at least `r + 1.5` from every obstacle, inside `MAP`, and at least 15 from every `ZONES` centre; removing a ticket from the input removes only its enemies.
- [ ] **Step 2: Run, expect FAIL. Step 3: Implement `enemiesFor`:** candidates from a deterministic ring of angles around the attacked position at radii 26 to 36, filtered by the rules above, taken in order; raiders aim at the position centre, the scout aims at the ridge position.
- [ ] **Step 4: `Enemies.tsx`:** Soldier model in a dark material, rifle in hand, aim pose facing `aimX/aimZ`, appearing with a dust puff and going down (rotate flat over 0.8 s, then removed after 2 s) when its enemy leaves the list; no tag; rendered in low quality too (effects only in high).
- [ ] **Step 5: Verify:** tests pass; screenshot with a fixing ticket of `fixRound` 3 shows three raiders around the repair depot; commit `feat: data-driven enemies`.

### Task 3: Vehicles and ambient extras

**Files:**
- Create: `office/web/world/vehicles.ts`, `office/web/world/vehicles.test.ts`, `office/web/world/Vehicles.tsx`
- Modify: `office/web/world/shapes.ts`, `office/web/world/shapes.test.ts`, `office/web/scene/Scene.tsx`

**Interfaces:**
- Produces in `vehicles.ts`: `PATROL: [number, number][]` (closed loop: ridge, N4, check, M1, ybuild, W1, N1, N1b, hq, N2, N3, back to ridge, as road node coordinates); `LOOP_LEN: number`; `loopAt(d: number): {x: number; z: number; heading: number}` (distance along the loop, wraps); `heliAt(t: number): {x: number; y: number; z: number; phase: 'away' | 'in' | 'landed' | 'out'; rotor: boolean}` with a 40 s cycle: away 10 s, in 10 s, landed 12 s, out 8 s; it lands on `ZONES.done`.
- Produces in `shapes.ts`: `tankGeometry()` (hull and tracks merged, turret separate: `turretGeometry()`), `jeepGeometry()`, `heliBodyGeometry()`, `rotorGeometry()`.

- [ ] **Step 1: Write failing tests:** every point of `loopAt` sampled every 1 unit lies within 0.5 of a road edge, is dry, and is at least `r` from every obstacle; `loopAt(d)` equals `loopAt(d + LOOP_LEN)`; heading changes by under 0.6 rad between samples 1 unit apart, except at node corners (allow at most `PATROL.length` larger jumps); `heliAt` is on `ZONES.done` and on the ground in the landed phase, never below `heightAt` at any t from 0 to 40 sampled every 0.25 s, and `rotor` is true in every phase but `away`; the cycle repeats (`heliAt(t)` equals `heliAt(t + 40)`); each new shape builds a non-empty geometry.
- [ ] **Step 2: Run, expect FAIL. Step 3: Implement** the loop (cumulative edge lengths), `heliAt` (eased approach from a point 120 units east of the landing zone at 40 above the ground, hover, descend, rest, lift, depart), and the shapes.
- [ ] **Step 4: `Vehicles.tsx`:** one tank on the patrol (turret turns slowly, barrel recoil flash every 8 s), one parked tank at the repair depot, a jeep on the reverse loop, a helicopter that is drawn only while some ticket is `done` (its rotor spinning), civilians (Michelle, no gear, no tag) queued at the checkpoint (at most 4); all dimmed by 15 per cent; total extras at most 14; none when `high` is false.
- [ ] **Step 5: Verify:** tests pass; screenshots of the tank on the road, the helicopter landed at the landing zone, and the checkpoint queue; commit `feat: tanks, helicopter, jeep and civilians`.

### Task 4: Gunfire and artillery

**Files:**
- Create: `office/web/world/fire.ts`, `office/web/world/fire.test.ts`, `office/web/world/Firefight.tsx`
- Modify: `office/web/world/Atmosphere.tsx`

**Interfaces:**
- Produces in `fire.ts`: `ARTILLERY: {x: number; z: number}[]` (8 spots); `burstAt(t: number): {index: number; age: number} | null` (one burst every 7 s, lasting 1.2 s, cycling through the spots); `MAX_CRATERS = 6`.

- [ ] **Step 1: Write failing tests:** every artillery spot is dry, slope under 0.45, inside `MAP`, at least 12 from every `ZONES` centre and clear of obstacles; `burstAt` is deterministic, returns at most one burst at a time, `index` is always within the list, and returns null between bursts.
- [ ] **Step 2: Run, expect FAIL. Step 3: Implement** both.
- [ ] **Step 4: `Firefight.tsx`:** riflemen and guards fire in bursts (muzzle flash sprite at the rifle, a tracer to a range target, the target flashing in step); each raider fires a tracer at its attacked position with a small impact puff; artillery bursts flash the ground with a dust column and add a crater decal (at most `MAX_CRATERS`, oldest recycled). High quality only.
- [ ] **Step 5: Verify:** tests pass; screenshots catching a muzzle flash and tracers, and an artillery burst; commit `feat: gunfire and artillery`.

### Task 5: Sea, ships, jets, convoy and air defence

**Files:**
- Create: `office/web/world/air.ts`, `office/web/world/air.test.ts`, `office/web/world/Fleet.tsx`
- Modify: `office/web/world/terrain.ts`, `office/web/world/terrain.test.ts`, `office/web/world/shapes.ts`, `office/web/world/shapes.test.ts`, `office/web/world/Vehicles.tsx`, `office/web/world/Sets.tsx`, `office/web/world/Water.tsx`

**Interfaces:**
- Modifies in `terrain.ts`: `groundAt` carves a sea along the south edge: for z above 84 the ground blends down to 1 unit below `WATER_LEVEL` over 10 units (`SEA_Z0 = 84`, exported), so `isWater` is true there. Nothing else in the world changes.
- Produces in `air.ts`: `destroyerAt(t: number): {x: number; z: number; heading: number}` (back and forth along the sea, 120 s per leg round trip, always on water and inside `MAP`); `gunboatAt(t: number): {x: number; z: number; heading: number}` (back and forth along the river centreline, always in the river); `jetAt(t: number, k: 0 | 1): {x: number; y: number; z: number; heading: number; visible: boolean}` (a flyby over the map every 45 s, two jets 6 units apart, at least 40 above the ground, `visible` only during the 14 s crossing); `convoyAt(d: number, k: number): {x: number; z: number; heading: number}` (vehicle k of a convoy of 3 trucks and 1 APC on the road loop `PATROL` in the reverse direction from the tank, spaced 9 units).
- Produces in `shapes.ts`: `destroyerGeometry()`, `gunboatGeometry()`, `jetGeometry()`, `truckGeometry()`, `apcGeometry()`, `radarDishGeometry()`, `aaGunGeometry()`.

- [ ] **Step 1: Write failing tests.** `terrain.test.ts`: `isWater(0, 95)` is true and `isWater(0, 70)` is false (the sea is only the south strip), and every earlier world test still passes. `air.test.ts`: `destroyerAt(t)` for t from 0 to 240 every 1 s is water, inside `MAP`, and moves continuously (under 3 units per second); `gunboatAt(t)` over a full cycle is within 3 of a `RIVER` segment and `isWater`; `jetAt(t,k)` is at least `heightAt + 40` for every t, `visible` is false outside the 14 s crossing, and `jetAt(t,k)` equals `jetAt(t + 45,k)`; `convoyAt(d,k)` for 3 trucks and an APC is within 0.5 of a road edge, dry, clear of obstacles by `r`, for d across a full loop every 2 units. `shapes.test.ts` builds each new geometry.
- [ ] **Step 2: Run, expect FAIL. Step 3: Implement** the sea carve, `air.ts` (destroyer path along `z = 95` from `x = -60` to `x = 120`; gunboat along the river polyline between its second and fifth vertices), and the shapes.
- [ ] **Step 4: `Fleet.tsx`:** a destroyer (hull, superstructure, two turrets, funnel, mast, a wake of white sprites, a turret that turns, muzzle flash and a shell event every 15 s) and a gunboat; two jets (fuselage, wings, tail, afterburner glow sprite, a contrail of fading sprites) on their flyby; a convoy of three trucks and an APC; an anti-aircraft gun and a rotating radar dish at the command post; extras now total at most 20; none when `high` is false.
- [ ] **Step 5: Verify:** tests pass; typecheck clean; screenshots of the sea and destroyer, a jet over the map, and the convoy; commit `feat: sea, warships, jets, convoy and air defence`.

### Task 6: Explosions, shake, tank hit and sound

**Files:**
- Create: `office/web/world/blasts.ts`, `office/web/world/blasts.test.ts`, `office/web/world/tank.ts`, `office/web/world/tank.test.ts`, `office/web/world/Explosion.tsx`, `office/web/world/events.ts`, `office/web/audio.ts`, `office/web/audio.test.ts`
- Modify: `office/web/world/Firefight.tsx`, `office/web/world/Vehicles.tsx`, `office/web/scene/CameraRig.tsx`, `office/web/scene/Scene.tsx`, `office/web/ui/Controls.tsx`, `office/web/App.tsx`

**Interfaces:**
- Produces in `blasts.ts`: `impactSpot(enemyId: string, site: [number, number]): [number, number]` (deterministic, 14 to 20 from the site centre, dry, slope under 0.45, clear of obstacles by `r + 1.5`, inside `MAP`); `shakeAmount(distance: number, age: number): number` (in [0, 1], decreasing in both arguments, 0 at distance 80 or more or age 0.8 or more); `type Kind = 'shell' | 'artillery' | 'victory' | 'tank'`.
- Produces in `tank.ts`: `tankState(t: number): 'patrol' | 'hit' | 'burning'` on a 90 s cycle (patrol 60 s, hit 2 s, burning 20 s, then 8 s back on patrol before the cycle repeats), `tankHitSpot(): [number, number]` (the road point where it is hit, on a road edge).
- Produces in `events.ts`: `emit(e: {kind: Kind; x: number; z: number}): void` and `on(fn: (e) => void): () => void` (unsubscribe).
- Produces in `audio.ts`: `gainFor(distance: number): number` (in [0, 1], decreasing, 0 at 150 or more); `Audio = {unlock(): void; blast(distance: number): void; shot(distance: number): void; rumble(on: boolean): void; mute(on: boolean): void; muted(): boolean}`; `createAudio(): Audio` (Web Audio synthesis; every call is a no-op before `unlock()`).
- Produces: `<Explosion at kind high />` (fireball sprites, shockwave ring, up to 40 debris pieces with gravity, lingering smoke plume, scorch decal, light flash); explosions listen on `events` and are capped at 4 live.

- [ ] **Step 1: Write failing tests.** `blasts.test.ts`: `impactSpot` is deterministic and valid for 30 ids at each site (the rules above); `shakeAmount(0, 0)` is at most 1, decreases with distance and age, and is 0 at distance 80 and at age 0.8. `tank.test.ts`: `tankState` sequence over one 90 s cycle is patrol, hit, burning, patrol; it repeats (`tankState(t)` equals `tankState(t + 90)`); `tankHitSpot` is within 0.5 of a road edge and clear of obstacles. `audio.test.ts`: `gainFor` is 1 or less, decreasing, and 0 at 150; with no `AudioContext` available (node), `createAudio().blast(10)` does not throw and `muted()` reflects `mute(true)`.
- [ ] **Step 2: Run, expect FAIL. Step 3: Implement** the three modules and `events.ts`.
- [ ] **Step 4: `Explosion.tsx`:** the effect above; a `shell` is small, `artillery` medium, `victory` and `tank` big; low quality renders nothing but still emits sound.
- [ ] **Step 5: Wire the triggers.** In `Firefight.tsx` emit an `artillery` event from `burstAt`; in the app, when an enemy id first appears emit one `shell` at its `impactSpot`; when a ticket's state changes to `done` emit one `victory` at the landing zone; in `Vehicles.tsx` follow `tankState` (the tank stops at `tankHitSpot` on `hit`, emits `tank`, burns with fire and smoke while `burning`, then resumes the patrol); detect transitions against the previous pool so a poll with no change emits nothing.
- [ ] **Step 6: Camera shake.** `CameraRig` adds a decaying random offset from `shakeAmount` for the nearest recent blast.
- [ ] **Step 7: Sound and mute.** `audio.ts` synthesizes a shot (noise burst with a fast decay), a blast (low-passed noise with a falling pitch and long decay) and a rumble (low oscillator); `unlock()` runs on the first pointer or key event; a mute button in `Controls` (state in `App`, remembered in `localStorage` inside try/catch).
- [ ] **Step 8: Verify:** tests pass; typecheck clean; screenshots of a big blast mid-expansion, a burning tank and a lingering plume; confirm by reading the code and a DevTools script that sound makes no call before the first click; commit `feat: explosions, shake, tank hit and sound`.

### Task 7: Integration, polish and handoff

**Files:**
- Modify: `office/web/scene/Scene.tsx`, `office/web/App.tsx` (only if wiring needs it), `office/web/world/Sets.tsx`, `README.md`, `AGENTS.md`, `office/web/public/war/LICENSES.md`

- [ ] **Step 1:** Confirm extras and enemies never enter `Hud`, `Panel`, `Card` or the minimap ticket dots (they are not `Ticket`s); the minimap may show enemy dots in a distinct red only if cheap, otherwise leave them out.
- [ ] **Step 2:** Quality: low removes extras, Firefight, artillery, tracers and flashes but keeps enemies (without effects); a missing `Michelle.glb` falls back to the Soldier body; a missing gear model leaves the agent ungeared.
- [ ] **Step 3:** Update README (roles table, enemies meaning, what extras are) and `AGENTS.md` (the `roles.ts`, `enemies.ts`, `vehicles.ts`, `fire.ts` modules).
- [ ] **Step 4: Verify:** all tests, both typechecks, build, screenshots (overview, a fixing ticket with raiders and gunfire, helicopter landed, low quality, no-WebGL, a missing `Michelle.glb`); commit `docs: war life docs and polish`.
- [ ] **Step 5:** Whole-branch review (fresh reviewer, most capable model), fix Critical and Important in one pass, hand off with what was not run, and ask before pushing or opening a PR.

## Self-review

- **Spec coverage:** sea, ships, jets, convoy and air defence (Task 5); explosions, shake, tank hit, data-triggered blasts, sound and mute (Task 6); roles, two bodies with clip reuse and fallback, gear, enemies tied to fixing and needs-you with caps and rules, tanks, helicopter, jeep and queued civilians, gunfire, artillery and craters, low-quality rules, licences, no real insignia: Tasks 1 to 7.
- **Types:** `Role`, `roleFor` flow from Task 1 to Crew and the Lab; `Enemy` and `enemiesFor` are used only by `Enemies.tsx` and `Firefight.tsx`; `loopAt`, `heliAt` only by `Vehicles.tsx`; `burstAt`, `MAX_CRATERS` only by `Firefight.tsx`.
- **Proportion:** a plan about the length of the spec's revision; code blocks are signatures and assertions only.
- **Open risks:** the Michelle clip reuse is unverified until Task 1 Step 8; gear offsets and the look of procedural vehicles are tuned by eye; headless rendering is slow, so motion (fire cadence, explosions, helicopter, tank) is seen as stills only; audio cannot be heard here, so sound is verified by code and the click-gating check only; the Michelle licence is unchecked.
