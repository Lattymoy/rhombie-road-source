// World geometry: turns a window of the generated world into one flat-shaded static mesh.
// Coordinate mapping is fixed here and nowhere else: generator (x, y) -> 3D (x, 0, y); the
// generator's y IS the 3D z. Up is +Y. Elevation is still flat (v1) — the mesh builders below
// are where terrain height will plug in later.
//
// buildWorldGeometry is pure (no GL) so the test harness can pin it headless. The chunk
// manager wraps it with GPU upload + a rebuild-when-the-player-strays policy.

import { createMeshBuilder, hexToRgb } from '../engine/meshBuilder.js';
import { hash01 } from '../core/rng.js';
import { seedU32 } from '../core/rng.js';

export const BUILDING_STYLE = {
  GAS: { side: '#e0b84f', height: () => 4 },
  STORE: { side: '#7fa8d9', height: () => 4.5 },
  DINER: { side: '#d98f7f', height: () => 3.8 },
  HOUSE: { side: '#b9b2a6', height: (h01) => 3.5 + h01 * 3 },
};

const ASPHALT = {
  HIGHWAY: hexToRgb('#3c3f3b'),
  RAMP: hexToRgb('#46493f'),
  STREET: hexToRgb('#4a4c44'),
  CROSS: hexToRgb('#4a4c44'),
};
const DASH = hexToRgb('#c8c25a');

export function buildWorldGeometry(world, center, playerS, opts = {}) {
  const groundRadius = opts.groundRadius ?? 384;
  const tile = opts.tile ?? 8;
  const roadSpan = opts.roadSpan ?? 1600;
  const b = createMeshBuilder();
  const stats = { tiles: 0, roadSegs: 0, dashes: 0, buildings: 0 };

  // Highway sample table for nearest-s lookups: one pos() walk, then pure float math per tile.
  const sMin = Math.max(0, playerS - roadSpan);
  const sMax = playerS + roadSpan;
  const samples = [];
  for (let s = sMin; s <= sMax; s += 20) samples.push({ s, p: world.highway.pos(s) });

  const nearestS = (x, y) => {
    let best = samples[0].s;
    let bd = Infinity;
    for (const sm of samples) {
      const d = (sm.p.x - x) ** 2 + (sm.p.y - y) ** 2;
      if (d < bd) {
        bd = d;
        best = sm.s;
      }
    }
    return best;
  };

  // Ground tiles, biome-colored with a per-tile brightness jitter so plains aren't a flat wash.
  const su = seedU32(String(world.seed));
  const gx0 = Math.floor((center.x - groundRadius) / tile) * tile;
  const gy0 = Math.floor((center.y - groundRadius) / tile) * tile;
  const n = Math.ceil((groundRadius * 2) / tile);
  for (let iy = 0; iy < n; iy++) {
    for (let ix = 0; ix < n; ix++) {
      const x = gx0 + ix * tile;
      const y = gy0 + iy * tile;
      const biome = world.biomeAt(nearestS(x + tile / 2, y + tile / 2));
      const base = hexToRgb(biome.ground);
      const j = 0.92 + hash01(su, 'gtile', Math.round(x / tile), Math.round(y / tile)) * 0.16;
      const col = [base[0] * j, base[1] * j, base[2] * j];
      b.quad([x, 0, y], [x, 0, y + tile], [x + tile, 0, y + tile], [x + tile, 0, y], col);
      stats.tiles++;
    }
  }

  // Roads: ribbons slightly above ground; highway gets center dashes slightly above the ribbon.
  const net = world.networkIn(sMin, sMax);
  for (const e of net.edges) {
    const col = ASPHALT[e.kind];
    const hw = e.width / 2;
    for (let i = 0; i + 1 < e.polyline.length; i++) {
      const p0 = e.polyline[i];
      const p1 = e.polyline[i + 1];
      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const l = Math.hypot(dx, dy) || 1;
      const ex = (-dy / l) * hw;
      const ey = (dx / l) * hw;
      b.quad(
        [p0.x + ex, 0.05, p0.y + ey],
        [p1.x + ex, 0.05, p1.y + ey],
        [p1.x - ex, 0.05, p1.y - ey],
        [p0.x - ex, 0.05, p0.y - ey],
        col,
      );
      stats.roadSegs++;
    }
    if (e.kind === 'HIGHWAY') {
      for (let i = 0; i + 1 < e.polyline.length; i++) {
        const p0 = e.polyline[i];
        const p1 = e.polyline[i + 1];
        const dx = p1.x - p0.x;
        const dy = p1.y - p0.y;
        const l = Math.hypot(dx, dy) || 1;
        const ux = dx / l;
        const uy = dy / l;
        for (let t = 0; t + 3 < l; t += 8) {
          const ax = p0.x + ux * t;
          const ay = p0.y + uy * t;
          const bx = p0.x + ux * (t + 3);
          const by = p0.y + uy * (t + 3);
          const ex2 = -uy * 0.18;
          const ey2 = ux * 0.18;
          b.quad(
            [ax + ex2, 0.09, ay + ey2],
            [bx + ex2, 0.09, by + ey2],
            [bx - ex2, 0.09, by - ey2],
            [ax - ex2, 0.09, ay - ey2],
            DASH,
          );
          stats.dashes++;
        }
      }
    }
  }

  // Buildings: extruded footprints, roof a darkened side color.
  for (const j of world.junctionsIn(sMin, sMax)) {
    const town = j.town;
    town.buildings.forEach((bd, i) => {
      const style = BUILDING_STYLE[bd.type];
      const side = hexToRgb(style.side);
      const roof = [side[0] * 0.6, side[1] * 0.6, side[2] * 0.6];
      const h = style.height(hash01(town.seed, 'bh', i));
      b.box(bd.x, 0, bd.y, bd.w, h, bd.d, town.angle, side, roof);
      stats.buildings++;
    });
  }

  return { data: b.build(), stats };
}

export function createWorldChunks(world, renderer, opts = {}) {
  const rebuildDist = opts.rebuildDist ?? 120;
  let current = null;

  function update(playerPos, playerS) {
    if (current) {
      const d = Math.hypot(playerPos.x - current.center.x, playerPos.y - current.center.y);
      if (d < rebuildDist) return current;
    }
    const { data, stats } = buildWorldGeometry(world, playerPos, playerS, opts);
    const mesh = renderer.uploadMesh(data);
    if (current) renderer.deleteMesh(current.mesh);
    current = { mesh, center: { x: playerPos.x, y: playerPos.y }, stats };
    return current;
  }

  return {
    update,
    get current() {
      return current;
    },
  };
}
