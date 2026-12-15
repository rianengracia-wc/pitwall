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

## Revision: React, Vite and react-three-fiber, set pieces instead of plates
The first version (one plain HTML file, three.js from a CDN, flat zone plates) reads as a board with figures on it. The owner asked to go all out.

- Stack (owner's choice): React, Vite, TypeScript, three.js through react-three-fiber and drei, bundled locally (no CDN). `office/` becomes its own package with its own `package.json`, so the plugin's root package stays clean. `npm run board` builds the page and `office/server.ts` serves `/data` and the built files.
- Unchanged: the data feed (`tickets.ts`, `collect`, `/data`), the zone-to-state map, local-only on 127.0.0.1, project filter, side panel, card, empty state, flat-list fallback.
- Set pieces (each state is a place where the agent does something, not a plate it stands on): planned = briefing room with a holo table; building = open-plan desks with monitors showing the ticket title; fixing = workshop with a tool wall; qa = shooting range with lanes and targets that get hit; pr-open = a gate with a scanning beam; waiting = lounge with benches; needs-you = spike site with a rotating red hologram; done = trophy plaza with a podium and spotlights.
- Agents walk along paths and through doorways, not across empty floor.
- Characters: a rigged human glTF with real walk and idle clips, crossfaded; seated and typing poses are approximated (no clips for them).
- Look: environment lighting, bloom on neon, soft shadows, real walls and a skyline. A "low quality" switch turns bloom and shadows off.
- Stages: 1 foundation and port, 2 characters, 3 set pieces and environment, 4 polish.
- Honest limit: built from shapes and a few free models, not a shipped-game art pipeline. The owner reviews each stage by eye.

## Revision 3: a real war map instead of rooms
The walled-rooms version (flat plane, 8 boxy rooms) reads as a board, not a map. The owner wants a large 3D war setting with terrain and obstacles.

- Map: about 300 by 200 units. A real heightmap terrain (hills, a ridge, a plateau, a river valley, craters, carved trench lines). Agents stand on the ground height.
- Positions, one per state: planned = fort HQ on a plateau with a map table; building = trench network and supply yard (generators, crates); qa = ruined town with a sandbag firing range and targets; needs-you = ridge radio mast and overwatch bunker with a red alarm light; fixing = repair depot with a wrecked vehicle; pr-open = checkpoint on the road with a boom arm and a bridge; waiting = rest camp with tents and a fire; done = landing zone with a helipad.
- Obstacles: ruins, barbed wire, tank traps, sandbag lines, wrecked vehicles, dead trees, boulders, bunkers. Each has a footprint used for routing.
- Movement: a road and trench graph joins the positions. Agents walk along it, on the terrain height, and use the Soldier's Run clip for long legs. A test proves no route crosses an obstacle footprint.
- Camera: orbit, pan and zoom down to near ground level; click-to-focus and reset stay; a minimap shows the whole map.
- Atmosphere: fire with smoke, embers, distant fires and smoke columns, dusk light, a smoky sky. The low-quality switch turns effects and shadows off.
- Assets: CC0 from Poly Haven (terrain textures, trees, rocks, modular buildings and fort, fences, barriers, barrels, crates, lamps, an HDRI), shrunk before committing. Vehicles and wrecks are built from shapes (no free military vehicles there).
- Kept unchanged: the data feed, state mapping, project filter, side panel, card, scoreboard, empty and error banners, flat-list fallback, and the Soldier model with its pose overlays.
- Replaced: the walled-room layout (`WALLS`, `PROPS`, `ZONES`, `route`) and the Environment and Sets components.
- Honest limits: procedural plus free assets, not a shipped-game look; a large map needs the low-quality mode on a slow laptop; the owner judges layout and feel from renders after each stage.

## Revision 4: soldiers, medics, civilians, vehicles and gunfire
The war map has terrain and props but one unarmed soldier model for every agent, boxy "tank" wrecks and no helicopter. The owner asked for a realistic war: tanks, helicopters, soldiers with guns, civilians, medics.

- Roles by ticket state (the state is the only reliable signal). Each agent still stands for one ticket and keeps its name tag and state colour:
  planned = officer (peaked cap, clipboard) at the map table; building = engineer (hard hat, wrench or toolbox); fixing = medic (red-cross armband and bag, female model); qa = rifleman at the range, firing; pr-open = checkpoint guard with a rifle; waiting = civilian (female or male model, no gear) resting at the camp; needs-you = radio operator waving the owner over; done = soldiers celebrating at the landing zone.
- Models: the Soldier for male roles; `Michelle.glb` for the medic and civilian roles, reusing the Soldier's Idle, Walk and Run clips (same Mixamo bone names). Verified by render before relying on it; if the retarget fails, the medic and civilian use the Soldier with different gear.
- Gear is attached to bones from CC0 models and shapes: rifle (`bolt_action_rifle_7_62`) in the right hand for rifleman and guard, pistol for the officer, `medical_box` for the medic, helmet or cap and armband as small shapes, radio on the back.
- Ambient extras (no name tag, not counted, dimmed slightly so they are never mistaken for a ticket): a tank patrolling the roads with a turning turret, a second tank parked at the repair depot, a helicopter that lands at the landing zone while any ticket is done and lifts off after, a few civilians queued at the checkpoint, a jeep on the road. At most 14 extras in all; none in low quality.
- Action: the rifleman fires at the range (muzzle flash, tracer to a target that flashes), occasional artillery bursts on the horizon with dust and a crater appearing, smoke from hits. Low quality removes all of it.
- Vehicles are built from shapes (hull, tracks and wheels, turret, barrel; helicopter body, tail, spinning rotors); no free military vehicle models exist in the sources checked.
- Kept unchanged: the data feed, state mapping, filter, panel, card, minimap, routing, terrain and the quality switch.
- Honest limits: stylized, not photoreal; vehicles are shapes; the Michelle retarget is unverified; a war theme stays generic (no real insignia, flags or named conflicts).

### Revision 4 addendum: enemies mean something
- Enemies are raiders tied to the data: a ticket in `fixing` brings one raider per fix round (at least 1, at most 4) who open fire on that ticket's position; when the ticket leaves `fixing` they go down and disappear. A ticket in `needs-you` brings one scout on the ridge. At most 12 enemies in total.
- Enemies have dark uniforms, no name tag and no state colour, and are never counted in the scoreboard, panel or minimap's ticket dots. They appear in place (dust puff) and go down in place; they do not walk across the map.
- Enemy positions are deterministic, dry, gentle, clear of obstacles and at least 15 units from the position they attack. Enemies show in low quality too (they are data), without the effects.
- Everything else in Revision 4 (roles, models, gear, ambient extras, gunfire) stands.

### Revision 4 addendum: explosions, shake and sound
- Real explosions, not just artillery flashes: an expanding fireball, a shockwave ring, ballistic debris, a black smoke plume that lingers about 8 seconds, a scorch decal and a brief light flash. At most 4 explosions at once; debris at most 40 per explosion.
- Triggers: ambient artillery on the horizon; an incoming mortar shell near a position each time a raider appears (once per appearance, never per poll); a big celebratory explosion each time a ticket reaches `done` (once per transition); the patrol tank is hit now and then, burns for 20 seconds, and returns to patrol.
- Camera shake when a blast lands near the view: small, brief, and zero beyond 80 units from the camera target.
- Sound, synthesized in the page (no audio files): gunfire, blasts, a low rumble. Browsers only allow audio after a user click, so it starts on the first click; a mute button, remembered in `localStorage` inside try/catch. Volume falls with distance and is zero beyond 150 units.
- Low quality removes explosion visuals, debris, shake and ambient effects; sound still works unless muted.

## Revision 5: legibility (what is happening, at a glance)
The war map has a lot going on and nothing on it says which place is which state. Add a light legibility layer, built on the current map before the war-life work.

- One colour per state, used everywhere (scoreboard, panel badges, card timeline, minimap, zone labels, ground rings, agent tags). Planned blue, building teal, fixing orange, qa red, pr-open purple, waiting grey-blue, needs-you gold, done green.
- A zone label over every position, readable from the overview: place name, a plain word (planning, building, fixing, testing, in review, waiting, needs you, shipped) and a ticket count; dimmed when empty; clicking it flies the camera there.
- A coloured ground ring around each position (bright when it has tickets, dim when empty) and a thin light beam over active positions so activity shows from far away.
- Detail by distance: far = zone labels, rings and beams only; closer = agent tags fade in (nearest 12 only); close = full ticket title.
- A "What's happening" feed of plain sentences, newest first, at most 8 lines, built from real changes only (empty on first load; a poll with no change adds nothing); a line click flies to that place.
- A legend (button and `L` key) explaining the colours and places, and a Labels switch that hides labels, tags and the feed (rings stay), remembered in `localStorage` inside try/catch.
- Not overwhelming: fades and caps, not more permanent text on screen.
