export interface SortFrame {
  values: number[];
  compare?: [number, number];
  swap?: [number, number];
  pivot?: number;
  sorted: number[];
  comparisons: number;
  swaps: number;
}

export const SORTING_ALGORITHMS = [
  'bubble-sort', 'selection-sort', 'insertion-sort', 'shell-sort', 'merge-sort', 'quick-sort', 'heap-sort',
] as const;
export type SortingAlgorithm = (typeof SORTING_ALGORITHMS)[number];

class Recorder {
  readonly frames: SortFrame[] = [];
  comparisons = 0;
  swaps = 0;
  private readonly done = new Set<number>();

  constructor(readonly a: number[]) {
    this.snapshot({});
  }

  snapshot(extra: Partial<SortFrame>) {
    this.frames.push({
      values: [...this.a],
      sorted: [...this.done],
      comparisons: this.comparisons,
      swaps: this.swaps,
      ...extra,
    });
  }

  greater(i: number, j: number, pivot?: number): boolean {
    this.comparisons++;
    this.snapshot({ compare: [i, j], pivot });
    return this.a[i] > this.a[j];
  }

  swap(i: number, j: number, pivot?: number) {
    if (i === j) return;
    [this.a[i], this.a[j]] = [this.a[j], this.a[i]];
    this.swaps++;
    this.snapshot({ swap: [i, j], pivot });
  }

  write(i: number, value: number) {
    this.a[i] = value;
    this.swaps++;
    this.snapshot({ swap: [i, i] });
  }

  markSorted(...indices: number[]) {
    indices.forEach((i) => this.done.add(i));
  }

  finish(): SortFrame[] {
    this.a.forEach((_, i) => this.done.add(i));
    this.snapshot({});
    return this.frames;
  }
}

function bubble(r: Recorder) {
  const n = r.a.length;
  for (let i = 0; i < n - 1; i++) {
    let swapped = false;
    for (let j = 0; j < n - i - 1; j++) {
      if (r.greater(j, j + 1)) {
        r.swap(j, j + 1);
        swapped = true;
      }
    }
    r.markSorted(n - i - 1);
    if (!swapped) break;
  }
}

function selection(r: Recorder) {
  const n = r.a.length;
  for (let i = 0; i < n - 1; i++) {
    let min = i;
    for (let j = i + 1; j < n; j++) {
      if (r.greater(min, j, i)) min = j;
    }
    r.swap(i, min);
    r.markSorted(i);
  }
}

function insertion(r: Recorder, gap = 1, from = 0) {
  for (let i = from + gap; i < r.a.length; i++) {
    for (let j = i; j - gap >= from && r.greater(j - gap, j); j -= gap) r.swap(j - gap, j);
  }
}

function shell(r: Recorder) {
  for (let gap = Math.floor(r.a.length / 2); gap > 0; gap = Math.floor(gap / 2)) insertion(r, gap);
}

function merge(r: Recorder, lo: number, hi: number) {
  if (hi - lo < 1) return;
  const mid = Math.floor((lo + hi) / 2);
  merge(r, lo, mid);
  merge(r, mid + 1, hi);
  const left = r.a.slice(lo, mid + 1);
  const right = r.a.slice(mid + 1, hi + 1);
  let i = 0;
  let j = 0;
  let k = lo;
  while (i < left.length && j < right.length) {
    r.comparisons++;
    r.snapshot({ compare: [lo + i, mid + 1 + j] });
    r.write(k++, left[i] <= right[j] ? left[i++] : right[j++]);
  }
  while (i < left.length) r.write(k++, left[i++]);
  while (j < right.length) r.write(k++, right[j++]);
}

function quick(r: Recorder, lo: number, hi: number) {
  if (lo > hi) return;
  if (lo === hi) {
    r.markSorted(lo);
    return;
  }
  let store = lo;
  for (let i = lo; i < hi; i++) {
    if (!r.greater(i, hi, hi)) r.swap(i, store++, hi);
  }
  r.swap(store, hi);
  r.markSorted(store);
  quick(r, lo, store - 1);
  quick(r, store + 1, hi);
}

function heap(r: Recorder) {
  const n = r.a.length;
  const sift = (start: number, end: number) => {
    let root = start;
    while (2 * root + 1 < end) {
      let child = 2 * root + 1;
      if (child + 1 < end && r.greater(child + 1, child)) child++;
      if (!r.greater(child, root)) return;
      r.swap(root, child);
      root = child;
    }
  };
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) sift(i, n);
  for (let end = n - 1; end > 0; end--) {
    r.swap(0, end);
    r.markSorted(end);
    sift(0, end);
  }
}

/** Runs a sorting algorithm on a copy of `input` and records every comparison and swap as an animation frame. */
export function recordSort(algorithm: SortingAlgorithm, input: number[]): SortFrame[] {
  const r = new Recorder([...input]);
  switch (algorithm) {
    case 'bubble-sort': bubble(r); break;
    case 'selection-sort': selection(r); break;
    case 'insertion-sort': insertion(r); break;
    case 'shell-sort': shell(r); break;
    case 'merge-sort': merge(r, 0, r.a.length - 1); break;
    case 'quick-sort': quick(r, 0, r.a.length - 1); break;
    case 'heap-sort': heap(r); break;
  }
  return r.finish();
}
