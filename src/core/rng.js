// Deterministic hashing. Everything in the world derives from (seed, keys...) through these
// functions — there is no Math.random anywhere in src/. Same seed -> same world, forever.
// This is what makes the world "practically infinite": nothing is stored, everything is re-derived.

const GOLD = 0x9e3779b9;

// murmur3-style finalizer — good avalanche, cheap.
function mix(h) {
  h ^= h >>> 16;
  h = Math.imul(h, 0x21f0aaad);
  h ^= h >>> 15;
  h = Math.imul(h, 0x735a2d97);
  h ^= h >>> 15;
  return h >>> 0;
}

// FNV-1a for strings — used for string seeds and string keys.
export function hashStr(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

// Normalize any user seed (number or string) into a well-mixed u32.
export function seedU32(seed) {
  return typeof seed === 'number' ? mix(seed >>> 0) : mix(hashStr(String(seed)));
}

// Order-sensitive combine of a base seed with any number of int/string keys.
// hashU32(su, 'jx', 12) !== hashU32(su, 12, 'jx') — key order is part of the identity.
export function hashU32(base, ...keys) {
  let h = base >>> 0;
  for (const k of keys) {
    const v = typeof k === 'string' ? hashStr(k) : (k | 0) >>> 0;
    h = mix((h + Math.imul(v, GOLD)) >>> 0);
  }
  return h;
}

// Uniform [0, 1) from the same key space.
export function hash01(base, ...keys) {
  return hashU32(base, ...keys) / 4294967296;
}
