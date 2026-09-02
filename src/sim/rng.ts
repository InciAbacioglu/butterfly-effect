// Deterministic, seedable pseudo-random generator.
// Same seed -> same universe. This is what makes a simulation shareable via URL.

export function hashString(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// mulberry32 — tiny, fast, good enough for aesthetic determinism.
export function makeRng(seed: number) {
  let a = seed >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Rng = ReturnType<typeof makeRng>;

export function pick<T>(rng: Rng, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

export function pickWeighted<T>(rng: Rng, arr: readonly T[], weightOf: (t: T) => number): T {
  const total = arr.reduce((s, t) => s + Math.max(0.0001, weightOf(t)), 0);
  let r = rng() * total;
  for (const t of arr) {
    r -= Math.max(0.0001, weightOf(t));
    if (r <= 0) return t;
  }
  return arr[arr.length - 1];
}

export function range(rng: Rng, min: number, max: number): number {
  return min + rng() * (max - min);
}

export function intRange(rng: Rng, min: number, max: number): number {
  return Math.floor(range(rng, min, max + 1));
}

// Fisher-Yates using the seeded rng.
export function shuffle<T>(rng: Rng, arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
