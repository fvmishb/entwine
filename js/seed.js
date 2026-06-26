// Deterministic seeding: turn arbitrary strings into stable numbers and a PRNG.
// Same inputs -> same drawing, forever. This is what makes each result
// "one of a kind but reproducible" — the heart of the keepsake.

// FNV-1a 32-bit hash. Stable across browsers, no dependencies.
export function hashString(str) {
  let h = 0x811c9dc5;
  const s = String(str);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

// mulberry32 — tiny, fast, well-distributed seeded PRNG.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Convenience: a RNG that yields floats in [min, max).
export function ranged(rng, min, max) {
  return min + (max - min) * rng();
}

// Normalize a name so "Ada Lovelace" and "  ada   lovelace " seed identically.
export function normalizeName(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}
