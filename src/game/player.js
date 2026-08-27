// The player on foot: ground-plane movement in generator coordinates, building collision, and
// continuous tracking of s (the highway distance under the player) — s drives biome lookups,
// chunk windows, and the HUD, and later it IS the score.

import { forward2, right2 } from '../core/mat4.js';
import { rot90 } from '../core/curve.js';

export function createPlayer(world, startS = 200) {
  const start = world.highway.pos(startS);
  const player = {
    pos: { x: start.x, y: start.y },
    s: startS,
    radius: 0.4,
    walkSpeed: 5,
    sprintSpeed: 9,

    update(dt, move, yaw, sprint) {
      const f = forward2(yaw);
      const r = right2(yaw);
      const lx = f.x * move.f + r.x * move.r;
      const ly = f.y * move.f + r.y * move.r;
      const l = Math.hypot(lx, ly);
      if (l > 0) {
        const speed = sprint ? player.sprintSpeed : player.walkSpeed;
        player.pos.x += (lx / l) * speed * dt;
        player.pos.y += (ly / l) * speed * dt;
      }
      player.collide();
      player.trackS();
    },

    // Nearest highway s by local search around the last known s — coarse pass then refine.
    // The player can't teleport, so a ±80 m bracket per tick always contains the answer.
    trackS() {
      let bestS = player.s;
      let bd = Infinity;
      for (let s = Math.max(0, player.s - 80); s <= player.s + 80; s += 5) {
        const p = world.highway.pos(s);
        const d = (p.x - player.pos.x) ** 2 + (p.y - player.pos.y) ** 2;
        if (d < bd) {
          bd = d;
          bestS = s;
        }
      }
      let fineS = bestS;
      for (let s = Math.max(0, bestS - 5); s <= bestS + 5; s += 0.5) {
        const p = world.highway.pos(s);
        const d = (p.x - player.pos.x) ** 2 + (p.y - player.pos.y) ** 2;
        if (d < bd) {
          bd = d;
          fineS = s;
        }
      }
      player.s = fineS;
    },

    // Circle-vs-building pushout in each nearby town's street frame. Buildings in one town all
    // share the town's angle, so the test is an axis-aligned overlap in (u, v) — cheap and exact.
    collide() {
      for (const j of world.junctionsIn(Math.max(0, player.s - 1500), player.s + 1500)) {
        const t = j.town;
        const bnd = t.bounds;
        if (
          player.pos.x < bnd.minX - 2 ||
          player.pos.x > bnd.maxX + 2 ||
          player.pos.y < bnd.minY - 2 ||
          player.pos.y > bnd.maxY + 2
        )
          continue;
        const nrm = rot90(t.dir);
        const relX = player.pos.x - t.center.x;
        const relY = player.pos.y - t.center.y;
        let u = relX * t.dir.x + relY * t.dir.y;
        let v = relX * nrm.x + relY * nrm.y;
        for (const bd of t.buildings) {
          const hu = bd.w / 2 + player.radius;
          const hv = bd.d / 2 + player.radius;
          const du = u - bd.u;
          const dv = v - bd.v;
          if (Math.abs(du) >= hu || Math.abs(dv) >= hv) continue;
          const penU = hu - Math.abs(du);
          const penV = hv - Math.abs(dv);
          if (penU < penV) u = bd.u + Math.sign(du || 1) * hu;
          else v = bd.v + Math.sign(dv || 1) * hv;
        }
        player.pos.x = t.center.x + t.dir.x * u + nrm.x * v;
        player.pos.y = t.center.y + t.dir.y * u + nrm.y * v;
      }
    },
  };
  return player;
}
