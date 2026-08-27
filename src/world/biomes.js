// Biomes are bands along s — the world changes as you drive, which is the point of driving.
// Band k has a hashed length in [minLen, maxLen] and a palette pick guaranteed different from
// band k-1. Band boundaries are cached as a growing prefix array; biomeAt(s) is a binary search.

import { hash01, hashU32 } from '../core/rng.js';
import { lerp } from '../core/curve.js';

export function createBiomes(su, cfg) {
  const C = cfg.biomes;
  const n = C.palette.length;
  const bounds = [0]; // bounds[k] .. bounds[k+1] is band k
  const types = []; // palette index per band

  function extend() {
    const k = types.length;
    const length = lerp(C.minLen, C.maxLen, hash01(su, 'bioL', k));
    // No-repeat pick: offset 1..n-1 from the previous type can never land on it.
    const pick =
      k === 0 ? hashU32(su, 'bioT', k) % n : (types[k - 1] + 1 + (hashU32(su, 'bioT', k) % (n - 1))) % n;
    types.push(pick);
    bounds.push(bounds[k] + length);
  }

  function bandIndex(s) {
    while (bounds[bounds.length - 1] <= s) extend();
    let lo = 0,
      hi = types.length - 1;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (bounds[m + 1] <= s) lo = m + 1;
      else hi = m;
    }
    return lo;
  }

  // -> { id, ground, start, end, edgeT, neighbor }
  // edgeT: 1 deep inside the band, falling to 0 exactly at a border (drives visual blending).
  // neighbor: the adjacent band's palette entry on the nearer border (null at the world start).
  function at(s) {
    s = Math.max(0, s);
    const k = bandIndex(s);
    const start = bounds[k],
      end = bounds[k + 1];
    const b = C.palette[types[k]];
    const dLeft = s - start,
      dRight = end - s;
    const edgeT = Math.min(1, Math.min(dLeft, dRight) / C.blendHalf);
    let neighbor = null;
    if (dLeft <= dRight) {
      if (k > 0) neighbor = C.palette[types[k - 1]];
    } else {
      if (k + 1 >= types.length) extend();
      neighbor = C.palette[types[k + 1]];
    }
    return { id: b.id, ground: b.ground, start, end, edgeT, neighbor };
  }

  return { at };
}
