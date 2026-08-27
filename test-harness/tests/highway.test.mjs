// Highway: determinism, resumability at far s, continuity, unit tangents.
import { createWorld } from '../../src/world/world.js';
import { dist, len } from '../../src/core/curve.js';

export default async function (t) {
  const a = createWorld('hwy-t');
  const b = createWorld('hwy-t');

  // Determinism + resumability: b is queried cold at far s, a walks incrementally first.
  for (let s = 0; s <= 50000; s += 500) a.highway.pos(s);
  for (const s of [0, 137, 5000, 26321, 50000]) {
    const pa = a.highway.pos(s);
    const pb = b.highway.pos(s);
    t.close(pa.x, pb.x, 1e-9, `pos.x deterministic at s=${s}`);
    t.close(pa.y, pb.y, 1e-9, `pos.y deterministic at s=${s}`);
  }

  // Continuity: distance covered per 10 m of s stays near 10 (Catmull-Rom speed wobble allowed).
  let worst = 0;
  for (let s = 0; s < 6000; s += 10) {
    const d = dist(a.highway.pos(s), a.highway.pos(s + 10));
    worst = Math.max(worst, Math.abs(d - 10));
    t.assert(d > 5 && d < 15, `step distance sane at s=${s} (got ${d.toFixed(2)})`);
  }
  t.assert(worst < 5, `worst step deviation bounded (${worst.toFixed(2)})`);

  for (const s of [3, 999, 12000]) {
    t.close(len(a.highway.tangent(s)), 1, 1e-6, `tangent unit at s=${s}`);
  }

  // Different seeds diverge.
  const c = createWorld('hwy-other');
  t.assert(dist(a.highway.pos(9000), c.highway.pos(9000)) > 50, 'seeds diverge by 9 km');
}
