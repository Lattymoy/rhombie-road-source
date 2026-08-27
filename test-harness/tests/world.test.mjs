// Facade: byte-identical snapshots for equal seeds, different snapshots for different seeds.
import { createWorld } from '../../src/world/world.js';

export default async function (t) {
  const a = JSON.stringify(createWorld('w-t').sample(0, 10000));
  const b = JSON.stringify(createWorld('w-t').sample(0, 10000));
  const c = JSON.stringify(createWorld('w-other').sample(0, 10000));
  t.eq(a, b, 'same seed -> byte-identical sample');
  t.assert(a !== c, 'different seed -> different sample');
  t.assert(a.length > 2000, 'sample carries real content');
}
