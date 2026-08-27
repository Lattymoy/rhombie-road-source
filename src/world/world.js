// The world facade — the single entry point. Nothing outside src/world should ever import the
// generators directly; gameplay and rendering talk to a world instance.
//
//   const world = createWorld('rhombie');
//   world.highway.pos(s) / .tangent(s) / .posAt(s, lateral)
//   world.biomeAt(s)
//   world.junctionsIn(s0, s1)   -> junction descriptors, towns included
//   world.networkIn(s0, s1)     -> road graph window
//   world.sample(s0, s1)        -> plain-JSON snapshot (determinism tests + tooling)

import { CONFIG, mergeConfig } from './config.js';
import { seedU32 } from '../core/rng.js';
import { createHighway } from './highway.js';
import { createBiomes } from './biomes.js';
import { createJunctions } from './junctions.js';
import { buildNetwork } from './roadNetwork.js';

export function createWorld(seed, overrides) {
  const config = mergeConfig(CONFIG, overrides);
  const su = seedU32(seed);

  const highway = createHighway(su, config);
  const biomes = createBiomes(su, config);
  const junctions = createJunctions(su, config, highway);

  const world = {
    seed,
    config,
    highway,
    biomeAt: biomes.at,
    junctionsIn: junctions.inRange,
    networkIn: (s0, s1) => buildNetwork(world, s0, s1),

    // Deterministic snapshot of a window, safe to JSON.stringify and diff byte-for-byte.
    sample(s0, s1) {
      const biomeSamples = [];
      for (let s = s0; s <= s1; s += 100) {
        const b = biomes.at(s);
        biomeSamples.push({ s, id: b.id });
      }
      const js = junctions.inRange(s0, s1).map((j) => ({
        id: j.id,
        exitS: j.exitS,
        mergeS: j.mergeS,
        side: j.side,
        apex: j.apex,
        buildings: j.town.buildings.map((b) => ({ x: b.x, y: b.y, w: b.w, d: b.d, type: b.type })),
      }));
      const net = buildNetwork(world, s0, s1);
      return {
        seed: String(seed),
        s0,
        s1,
        biomeSamples,
        junctions: js,
        nodes: net.nodes.map((n) => n.id),
        edges: net.edges.map((e) => ({ id: e.id, kind: e.kind })),
      };
    },
  };
  return world;
}
