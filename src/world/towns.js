// A town is laid out in a local street frame: u runs along the main street (0 at town center),
// v runs perpendicular (positive = main-street left). The main street is the side road itself
// passing through — towns are drive-throughs, not cul-de-sacs.
//
// Buildings sit on slots pitched plotStep apart on both sides of the main street. plotStep is
// wider than the max building width, so buildings cannot overlap by construction; slots near a
// cross street are skipped so nothing stands in an intersection. Every town guarantees at least
// one GAS and one STORE — fuel and supplies are the reason the player stops at all.

import { hash01, hashU32 } from '../core/rng.js';
import { add, scale, rot90, lerp } from '../core/curve.js';

export const BUILDING_TYPES = ['GAS', 'STORE', 'HOUSE', 'DINER'];

export function createTown(townSeed, cfg, frame) {
  const C = cfg.towns;
  const { center, dir, side } = frame; // dir: main street direction (parallel to highway travel)
  const nrm = rot90(dir);
  const world = (u, vv) => add(add(center, scale(dir, u)), scale(nrm, vv));

  const half = lerp(C.mainMin, C.mainMax, hash01(townSeed, 'len')) / 2;
  const mainA = world(-half, 0); // entrance (nearer the highway exit)
  const mainB = world(+half, 0); // far end (toward the merge ramp)

  // Cross streets: hashed u positions, kept apart from each other by 1.5 slots.
  const crossStreets = [];
  const crossCount = hashU32(townSeed, 'cxN') % (C.crossMax + 1);
  for (let k = 0; k < crossCount; k++) {
    const u = lerp(-half * 0.5, half * 0.5, hash01(townSeed, 'cxU', k));
    if (crossStreets.some((c) => Math.abs(c.u - u) < C.plotStep * 1.5)) continue;
    const halfLen = lerp(C.crossLenMin, C.crossLenMax, hash01(townSeed, 'cxL', k)) / 2;
    crossStreets.push({
      u,
      halfLen,
      mid: world(u, 0),
      aEnd: world(u, +halfLen),
      bEnd: world(u, -halfLen),
    });
  }
  crossStreets.sort((a, b) => a.u - b.u);

  // Candidate slots on both rows, skipping intersections.
  const slots = [];
  for (const row of [+1, -1]) {
    for (let u = -half + C.plotStep / 2; u <= half - C.plotStep / 2; u += C.plotStep) {
      if (crossStreets.some((c) => Math.abs(c.u - u) < C.plotStep * 0.9)) continue;
      slots.push({ row, u });
    }
  }

  // Probability fill, then force the first two slots if the roll left fewer than two buildings
  // (the GAS + STORE guarantee needs at least two).
  const placed = slots.filter((sl, i) => hash01(townSeed, 'b', i) < C.buildProb);
  for (let i = 0; placed.length < 2 && i < slots.length; i++) {
    if (!placed.includes(slots[i])) placed.push(slots[i]);
  }

  const buildings = placed.map((sl, i) => {
    const w = lerp(C.widthMin, C.widthMax, hash01(townSeed, 'bw', i));
    const d = lerp(C.depthMin, C.depthMax, hash01(townSeed, 'bd', i));
    const vv = sl.row * (C.streetWidth / 2 + C.setback + d / 2);
    const p = world(sl.u, vv);
    return { x: p.x, y: p.y, w, d, u: sl.u, v: vv, row: sl.row, type: 'HOUSE' };
  });

  // Type assignment: one guaranteed GAS, one guaranteed STORE at distinct hashed indices,
  // a sprinkle of DINERs, houses everywhere else.
  const gasIdx = hashU32(townSeed, 'gas') % buildings.length;
  const storeIdx = (gasIdx + 1 + (hashU32(townSeed, 'store') % (buildings.length - 1))) % buildings.length;
  buildings[gasIdx].type = 'GAS';
  buildings[storeIdx].type = 'STORE';
  for (let i = 0; i < buildings.length; i++) {
    if (i === gasIdx || i === storeIdx) continue;
    if (hash01(townSeed, 'diner', i) < C.dinerProb) buildings[i].type = 'DINER';
  }

  const angle = Math.atan2(dir.y, dir.x);

  // AABB over streets + building corners, padded — the renderer's cull volume later.
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  const grow = (p) => {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  };
  grow(mainA);
  grow(mainB);
  for (const c of crossStreets) {
    grow(c.aEnd);
    grow(c.bEnd);
  }
  for (const b of buildings) {
    const r = (Math.abs(b.w) + Math.abs(b.d)) / 2; // cheap conservative corner radius
    grow({ x: b.x - r, y: b.y - r });
    grow({ x: b.x + r, y: b.y + r });
  }
  const pad = 12;
  const bounds = { minX: minX - pad, minY: minY - pad, maxX: maxX + pad, maxY: maxY + pad };

  return {
    seed: townSeed,
    center,
    dir,
    side,
    angle,
    halfLen: half,
    mainA,
    mainB,
    crossStreets,
    buildings,
    bounds,
  };
}
