// Junctions: ramps land exactly on the highway and the town, ordering + spacing hold,
// the town apex sits at the rolled lateral offset, and everything is deterministic.
import { createWorld } from '../../src/world/world.js';
import { dist } from '../../src/core/curve.js';

export default async function (t) {
  const w = createWorld('jx-t');
  const w2 = createWorld('jx-t');
  const js = w.junctionsIn(0, 30000);
  t.assert(js.length >= 12, `junction density over 30 km (got ${js.length})`);

  let prevMerge = -1;
  for (const j of js) {
    t.assert(j.mergeS > j.exitS, `merge after exit (jx ${j.id})`);
    t.assert(j.exitS > prevMerge, `no overlap with previous junction (jx ${j.id})`);
    prevMerge = j.mergeS;

    t.close(dist(j.outRoad[0], w.highway.pos(j.exitS)), 0, 0.5, `out ramp starts on highway (jx ${j.id})`);
    t.close(
      dist(j.outRoad[j.outRoad.length - 1], j.town.mainA),
      0,
      0.5,
      `out ramp ends at mainA (jx ${j.id})`,
    );
    t.close(dist(j.returnRoad[0], j.town.mainB), 0, 0.5, `return ramp starts at mainB (jx ${j.id})`);
    t.close(
      dist(j.returnRoad[j.returnRoad.length - 1], w.highway.pos(j.mergeS)),
      0,
      0.5,
      `return ramp ends on highway (jx ${j.id})`,
    );

    const lat = dist(j.town.center, w.highway.pos(j.midS));
    t.close(lat, j.apex, 1.5, `town apex at rolled lateral offset (jx ${j.id})`);
    t.assert(
      j.apex >= w.config.junctions.apexMin && j.apex <= w.config.junctions.apexMax,
      `apex in range (jx ${j.id})`,
    );
  }

  const ids = js.map((j) => j.id).join(',');
  const ids2 = w2
    .junctionsIn(0, 30000)
    .map((j) => j.id)
    .join(',');
  t.eq(ids, ids2, 'junction set deterministic');
}
