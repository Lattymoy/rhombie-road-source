// Player: s-tracking converges onto the true highway distance, movement follows the camera
// basis, and building collision pushes the player fully out of footprints.
import { createWorld } from '../../src/world/world.js';
import { createPlayer } from '../../src/game/player.js';
import { rot90 } from '../../src/core/curve.js';

export default async function (t) {
  const world = createWorld('player-t');
  const p = createPlayer(world, 500);

  // Walk the tracker in steps (it brackets ±80 m per tick, like real movement does).
  const target = world.highway.posAt(740, 12);
  for (let s = 560; s <= 740; s += 60) {
    const wp = world.highway.posAt(Math.min(s, 740), 12);
    p.pos.x = wp.x;
    p.pos.y = wp.y;
    p.trackS();
  }
  t.close(p.s, 740, 3, 's tracking converges near true s');
  t.close(Math.hypot(p.pos.x - target.x, p.pos.y - target.y), 0, 1e-9, 'position untouched by tracking');

  // Movement basis: yaw 0 forward is generator -y; one second of walking covers walkSpeed.
  const q = createPlayer(world, 300);
  const y0 = q.pos.y;
  const x0 = q.pos.x;
  q.collide = () => {};
  q.trackS = () => {};
  q.update(1, { f: 1, r: 0 }, 0, false);
  t.close(q.pos.y - y0, -q.walkSpeed, 1e-9, 'yaw 0 forward is -y in generator coords');
  t.close(q.pos.x - x0, 0, 1e-9, 'yaw 0 forward has no x drift');

  // Collision: drop the player into the middle of a building; pushout must clear the footprint.
  const j = world.junctionsIn(0, 20000)[0];
  const town = j.town;
  const bld = town.buildings[0];
  const r = createPlayer(world, j.midS);
  r.pos.x = bld.x + 0.3;
  r.pos.y = bld.y + 0.2;
  r.s = j.midS;
  r.collide();
  const nrm = rot90(town.dir);
  const relX = r.pos.x - town.center.x;
  const relY = r.pos.y - town.center.y;
  const u = relX * town.dir.x + relY * town.dir.y;
  const v = relX * nrm.x + relY * nrm.y;
  const clearU = Math.abs(u - bld.u) - (bld.w / 2 + r.radius);
  const clearV = Math.abs(v - bld.v) - (bld.d / 2 + r.radius);
  t.assert(clearU >= -1e-6 || clearV >= -1e-6, 'pushed out of the building footprint');
}
