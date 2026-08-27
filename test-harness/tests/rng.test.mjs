// Hashing: determinism, key sensitivity, rough uniformity.
import { hashU32, hash01, seedU32 } from '../../src/core/rng.js';

export default async function (t) {
  const su = seedU32('rhombie');
  t.eq(hashU32(su, 'a', 1), hashU32(su, 'a', 1), 'same keys same hash');
  t.assert(hashU32(su, 'a', 1) !== hashU32(su, 'a', 2), 'int key changes hash');
  t.assert(hashU32(su, 'a', 1) !== hashU32(su, 'b', 1), 'string key changes hash');
  t.assert(hashU32(su, 'a', 1) !== hashU32(su, 1, 'a'), 'key order changes hash');
  t.assert(seedU32('rhombie') !== seedU32('rhombie2'), 'string seeds differ');
  t.eq(seedU32(42), seedU32(42), 'numeric seed stable');

  let sum = 0;
  const N = 20000;
  for (let i = 0; i < N; i++) sum += hash01(su, 'u', i);
  const mean = sum / N;
  t.assert(mean > 0.47 && mean < 0.53, `hash01 mean near 0.5 (got ${mean.toFixed(4)})`);
}
