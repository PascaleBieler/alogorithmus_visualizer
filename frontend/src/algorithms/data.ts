export const DISTRIBUTIONS = ['random', 'sorted', 'reversed', 'nearly-sorted', 'few-unique'] as const;
export type Distribution = (typeof DISTRIBUTIONS)[number];

/** Small deterministic PRNG (mulberry32), so that tests and comparisons are reproducible. */
export function createRandom(seed = Date.now()): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Returns an integer in [min, max]. */
export function randomInt(random: () => number, min: number, max: number): number {
  return min + Math.floor(random() * (max - min + 1));
}

/** Generates `size` integers between 1 and `max` following the given distribution. */
export function generateValues(size: number, distribution: Distribution, random = createRandom(), max = 100): number[] {
  const values = Array.from({ length: size }, () => randomInt(random, 1, max));
  switch (distribution) {
    case 'sorted':
      return values.sort((a, b) => a - b);
    case 'reversed':
      return values.sort((a, b) => b - a);
    case 'nearly-sorted': {
      values.sort((a, b) => a - b);
      const swaps = Math.max(1, Math.floor(size / 10));
      for (let i = 0; i < swaps; i++) {
        const x = randomInt(random, 0, size - 1);
        const y = Math.min(size - 1, x + randomInt(random, 1, 3));
        [values[x], values[y]] = [values[y], values[x]];
      }
      return values;
    }
    case 'few-unique': {
      const pool = Array.from({ length: 4 }, () => randomInt(random, 1, max));
      return values.map(() => pool[randomInt(random, 0, pool.length - 1)]);
    }
    default:
      return values;
  }
}

/** Parses a comma or whitespace separated list of positive integers. Returns null if invalid. */
export function parseValues(text: string, maxValue = 999): number[] | null {
  const parts = text.split(/[\s,;]+/).filter(Boolean);
  if (parts.length === 0) return null;
  const values = parts.map(Number);
  return values.every((v) => Number.isInteger(v) && v >= 1 && v <= maxValue) ? values : null;
}
