export const SEARCH_ALGORITHMS = ['linear-search', 'binary-search'] as const;
export type SearchAlgorithm = (typeof SEARCH_ALGORITHMS)[number];

export interface SearchFrame {
  current: number;
  low?: number;
  high?: number;
  eliminated: number[];
  found: boolean;
  done: boolean;
  steps: number;
}

/** Records the steps of a linear or binary search. Binary search expects `values` to be sorted. */
export function recordSearch(algorithm: SearchAlgorithm, values: number[], target: number): SearchFrame[] {
  const frames: SearchFrame[] = [];
  const eliminated: number[] = [];
  if (algorithm === 'linear-search') {
    for (let i = 0; i < values.length; i++) {
      const found = values[i] === target;
      frames.push({ current: i, eliminated: [...eliminated], found, done: found, steps: i + 1 });
      if (found) return frames;
      eliminated.push(i);
    }
  } else {
    let low = 0;
    let high = values.length - 1;
    let steps = 0;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      steps++;
      const found = values[mid] === target;
      frames.push({ current: mid, low, high, eliminated: [...eliminated], found, done: found, steps });
      if (found) return frames;
      if (values[mid] < target) {
        for (let i = low; i <= mid; i++) eliminated.push(i);
        low = mid + 1;
      } else {
        for (let i = mid; i <= high; i++) eliminated.push(i);
        high = mid - 1;
      }
    }
  }
  frames.push({ current: -1, eliminated: values.map((_, i) => i), found: false, done: true, steps: frames.length });
  return frames;
}
