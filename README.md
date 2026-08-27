# rhombie-road-source

Rhombie Road — low-poly comedic long-drive zombie survival.

Start with [BIBLE.md](BIBLE.md). The bible is law.

## World v1

- `npm run dev` — top-down debug map (seed box, distance slider, drag to pan, wheel to zoom).
- `npm test` — pure-node test harness, no install needed (`test-harness/run.mjs`).
- Entry point for code: `createWorld(seed)` in `src/world/world.js`. Architecture in BIBLE.md §8.

## Gates

Pre-commit (husky): `npm run check` = lint → format:check → typecheck → test. Never bypass with `--no-verify`.
CI: every push to main runs the same gates, builds, and deploys to gh-pages: https://lattymoy.github.io/rhombie-road-source/

## First-person walk

`walk.html` (linked from the map page): WASD + mouse, Shift to sprint, `?seed=` for a different world. Engine notes in BIBLE.md §9.
