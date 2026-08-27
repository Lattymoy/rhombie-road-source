# RHOMBIE ROAD — BIBLE

The single source of truth for design. Code follows the bible; the bible only changes by explicit decision, never by drift.

Philosophy: **simple on the surface, deep underneath.** And it does not take itself seriously.

---

## 1. Pitch

A low-poly long-drive zombie survival comedy. You nurse a ridiculous vehicle down an endless road through the apocalypse. Stopping is mandatory (fuel, parts, water). Stopping is dangerous (Rhombies). Every stop is a risk budget: how much can you grab before you have to run back and drive off with the hood still up?

## 2. Tone

- Comedy first. Jank reads as intentional because the tone is dumb on purpose.
- Low-poly, chunky, readable. A car held together with duct tape and a lawnmower engine.
- Never precious about realism. Realism is a punchline, not a goal.

## 3. The Rhombie

- Zombies with **rhombus heads** — polygon sprites. The name explains the sprite; the sprite explains the name.
- Art direction owned by Mac + friend. Head shape is LOCKED: rhombus.

## 4. The Car — Slot System (LOCKED)

Slots, not parts. No bolt-by-bolt assembly, no wrench minigames.

- The car has **6 visible slots**:
  1. Engine
  2. Tires
  3. Armor
  4. Fuel tank
  5. Roof rack
  6. Wildcard
- Every item is one object with stats. A lawnmower engine and a V8 are the same _shape_ of thing with different numbers.
- One drag to install, one drag to swap. That is the entire interaction.
- Depth comes from combos, not complexity: heavy armor kills speed, a big tank is more weight to haul, etc.

### Slot-level damage (LOCKED)

- Damage lands on the **slot**, not on internals. Slot goes red → you need a replacement item. No diagnosis.
- Readability rule: player state must be understandable at a glance from the car silhouette + slot colors.

## 5. Core Loop

Drive → forced stop (fuel/parts/water) → scavenge under pressure → escape → drive.

- Driving is the safe-ish default state.
- Stops convert time into loot and loot into risk.
- Leaving early with less is always a valid play.

## 6. OPEN QUESTIONS (not yet decided — do not implement either way without a decision)

- **Persistent vs disposable car.** One nursed-forever vehicle (loss hurts) vs steal-a-new-one-every-few-miles. This decides the whole loop.
- **Time split.** Driving-majority with brief stops, vs roughly even drive/scavenge split.
- Stack specifics — **LOCKED 2026-08-27** (superseded by §9: custom in-repo engine; the daggerfall renderer served as the architectural pattern, not a dependency):
  - Renderer/engine base: `daggerfall-js-source` `src/render/renderer.js` (WebGL2, antialias off, sun + ambient + point lights + emission; sky/precipitation modules; procedural character geometry in `src/characters/rewrite/`).
  - Zombie pathing: `project-final` `src/game/navmesh.js` (Recast-style bake → `findPath(chf, start, goal, opts)`; `bakeNavData`/`hydrateBakedNav` allow per-stop pre-bake). Sole import is `surfaceY` from `terrain.js`.
  - Scope of use: navmesh drives Rhombies on foot at scavenge stops only; the car on open road never touches it.

## 7. Process Rules

- One feature at a time. No scope creep.
- Push to main. No feature branches.
- Root-cause fixes only. No band-aids, no silent placeholders.
- "Known limitation" / "deferred" / "accepted tradeoff" require Mac's explicit approval.
- Grep first. Review code, don't assume.
- Gates on every commit and every deploy: lint → format:check → typecheck → test. Never `--no-verify`.

## 8. World & road — v1 architecture (shipped 2026-08-27)

- Everything derives from `(seed, position)` through pure hashing — no stored world, no chunks. Query any window, get the same answer forever (`src/core/rng.js`). No `Math.random` anywhere in `src/`.
- `s` = distance along the highway. It is the loop metric and the world's primary coordinate.
- Highway: deterministic heading walk (fast jitter + slow drift), Catmull-Rom smoothed, incremental point cache (`src/world/highway.js`). Flat in v1 — elevation joins with the renderer.
- Biomes: bands along `s`, hashed lengths, no-repeat picks, blended borders (`src/world/biomes.js`). Palette + ground colors in config.
- Junctions: at most one per 1.4 km window, merge clamped inside the window — spacing guaranteed by construction, window index = junction id (`src/world/junctions.js`). Exit → cubic out-ramp → town main street parallel to the highway → cubic return-ramp → merge.
- Towns: drive-throughs, not cul-de-sacs. Main street + up to 2 cross streets, slot-pitched buildings on both sides (no overlap by construction); every town guarantees ≥1 GAS and ≥1 STORE — fuel is why you stop (`src/world/towns.js`).
- Road network graph over any `s`-window: nodes + typed edges (HIGHWAY / RAMP / STREET / CROSS) with window-independent ids; feeds gameplay and the future navmesh bake (`src/world/roadNetwork.js`).
- Facade: `createWorld(seed)` (`src/world/world.js`) — nothing outside `src/world` imports generators directly. Debug top-down map: `npm run dev`.
- All tunables in `src/world/config.js`. Seven suites in `test-harness/`, runnable with zero dependencies.

## 9. Engine v1 — custom flat-shade WebGL2 (shipped 2026-08-27)

- Stack decision resolved: a purpose-built engine in this repo. Patterned on `daggerfall-js-source`'s renderer architecture (single program, uniform layout, static mesh upload discipline) with its texture-archive pipeline deliberately dropped — Rhombie Road is vertex-colored flat shading. `project-final`'s navmesh remains the plan for Rhombie pathing at stops.
- `src/engine/`: `renderer.js` (WebGL2, one flat-shade program, directional sun + ambient, exponential fog whose color is also the clear color), `meshBuilder.js` (quad/box emitters with flat per-face normals), `camera.js` (FPS yaw/pitch), `input.js` (WASD + pointer lock).
- `src/render/worldMesh.js`: a world window becomes one static mesh — biome-colored ground tiles (nearest-`s` lookup via a highway sample table), road ribbons with highway center dashes, extruded buildings. The builder is pure (headless-tested); the chunk manager rebuilds when the player strays 120 m. **Coordinate mapping is fixed here and nowhere else**: generator `(x, y)` → 3D `(x, 0, y)`, +Y up. Terrain elevation plugs in here later.
- `src/game/`: `player.js` (ground-plane movement on the camera basis, town-frame building collision, `s`-tracking by bracketed local search), `walk.js` + `walk.html` (first-person entry; `window.__walk` is the standing probe hook).
- Layer offsets: roads at y 0.05, dashes 0.09 — 0.02 z-fought the ground at distance under 24-bit depth.
- Verified headless: Playwright + SwiftShader probe rendered 93 frames, walked forward (`s` 200 → 205), zero console errors, screenshot reviewed.
