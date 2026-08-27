// Junctions: where the side roads split off the highway, run through a town, and merge back.
//
// Placement: s is divided into fixed windows (windowLength). Each window rolls at most one
// junction, and the merge is clamped inside the window (endMargin) — so junction spacing and
// non-overlap are guaranteed by construction, no global solver needed. The window index IS the
// junction id, which keeps every derived id stable across any query range.
//
// Geometry per junction:
//   exit (on highway) --cubic out-ramp--> town mainA --straight main street--> town mainB
//   --cubic return-ramp--> merge (on highway)
// The town's main street runs parallel to the highway at the apex lateral offset, so the pair
// of ramps forms a clean S out and S back.

import { hash01, hashU32 } from '../core/rng.js';
import { add, sub, scale, dist, lerp, sampleCubic } from '../core/curve.js';
import { createTown } from './towns.js';

export function createJunctions(su, cfg, highway) {
  const C = cfg.junctions;
  const cache = new Map();

  function inWindow(w) {
    if (w < 0) return null;
    if (cache.has(w)) return cache.get(w);

    let j = null;
    if (hash01(su, 'jx', w) < C.presence) {
      const W = C.windowLength;
      const exitS = w * W + lerp(C.exitFracMin, C.exitFracMax, hash01(su, 'jxE', w)) * W;
      const loopCap = (w + 1) * W - C.endMargin * W - exitS;
      const loop = Math.min(lerp(C.loopMin, C.loopMax, hash01(su, 'jxL', w)), loopCap);
      const mergeS = exitS + loop;
      const side = hash01(su, 'jxSide', w) < 0.5 ? -1 : 1;
      const apex = lerp(C.apexMin, C.apexMax, hash01(su, 'jxA', w));
      const midS = (exitS + mergeS) / 2;

      const town = createTown(hashU32(su, 'town', w), cfg, {
        center: highway.posAt(midS, side * apex),
        dir: highway.tangent(midS),
        side,
      });

      const P0 = highway.pos(exitS);
      const tExit = highway.tangent(exitS);
      const P5 = highway.pos(mergeS);
      const tMerge = highway.tangent(mergeS);
      const dOut = dist(P0, town.mainA) * 0.4;
      const dRet = dist(town.mainB, P5) * 0.4;

      // Handles along the local travel directions keep both ramp ends tangent-continuous:
      // with the road they leave, and with the main street they land on.
      const outRoad = sampleCubic(
        P0,
        add(P0, scale(tExit, dOut)),
        sub(town.mainA, scale(town.dir, dOut)),
        town.mainA,
        16,
      );
      const returnRoad = sampleCubic(
        town.mainB,
        add(town.mainB, scale(town.dir, dRet)),
        sub(P5, scale(tMerge, dRet)),
        P5,
        16,
      );

      j = { id: w, exitS, mergeS, midS, side, apex, town, outRoad, returnRoad };
    }
    cache.set(w, j);
    return j;
  }

  // All junctions whose window overlaps [s0, s1]. A junction lives entirely inside its window,
  // so this is exact, not approximate.
  function inRange(s0, s1) {
    const W = C.windowLength;
    const out = [];
    for (let w = Math.max(0, Math.floor(s0 / W)); w <= Math.floor(Math.max(0, s1) / W); w++) {
      const j = inWindow(w);
      if (j) out.push(j);
    }
    return out;
  }

  return { inWindow, inRange };
}
