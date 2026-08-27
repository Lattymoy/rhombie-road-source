// Biomes: full coverage, band lengths in range, no adjacent repeats, edgeT sane, determinism.
import { createWorld } from '../../src/world/world.js';

export default async function (t) {
  const w = createWorld('bio-t');
  const w2 = createWorld('bio-t');
  const C = w.config.biomes;

  const bands = [];
  for (let s = 0; s <= 60000; s += 50) {
    const b = w.biomeAt(s);
    t.assert(!!b.id, `biome defined at s=${s}`);
    t.assert(b.edgeT >= 0 && b.edgeT <= 1, `edgeT in [0,1] at s=${s}`);
    t.eq(b.id, w2.biomeAt(s).id, `deterministic at s=${s}`);
    if (!bands.length || bands[bands.length - 1].start !== b.start) bands.push(b);
  }
  t.assert(bands.length > 8, `enough bands over 60 km (got ${bands.length})`);
  for (let i = 0; i < bands.length; i++) {
    const L = bands[i].end - bands[i].start;
    t.assert(L >= C.minLen - 1 && L <= C.maxLen + 1, `band ${i} length in range (got ${L.toFixed(0)})`);
    if (i > 0) t.assert(bands[i].id !== bands[i - 1].id, `band ${i} differs from predecessor`);
  }
}
