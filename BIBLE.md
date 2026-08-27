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
- Every item is one object with stats. A lawnmower engine and a V8 are the same *shape* of thing with different numbers.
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
- Stack specifics — **candidate approved 2026-08-27, pending final lock:**
  - Renderer/engine base: `daggerfall-js-source` `src/render/renderer.js` (WebGL2, antialias off, sun + ambient + point lights + emission; sky/precipitation modules; procedural character geometry in `src/characters/rewrite/`).
  - Zombie pathing: `project-final` `src/game/navmesh.js` (Recast-style bake → `findPath(chf, start, goal, opts)`; `bakeNavData`/`hydrateBakedNav` allow per-stop pre-bake). Sole import is `surfaceY` from `terrain.js`.
  - Scope of use: navmesh drives Rhombies on foot at scavenge stops only; the car on open road never touches it.

## 7. Process Rules

- One feature at a time. No scope creep.
- Push to main. No feature branches.
- Root-cause fixes only. No band-aids, no silent placeholders.
- "Known limitation" / "deferred" / "accepted tradeoff" require Mac's explicit approval.
- Grep first. Review code, don't assume.
