// Plain JavaScript versions of the WebAssembly sorts. Same algorithms, so the benchmark compares the engines.

export const BENCHMARK_ALGORITHMS = ['insertion-sort', 'shell-sort', 'heap-sort', 'quick-sort', 'merge-sort'] as const;
export type BenchmarkAlgorithm = (typeof BENCHMARK_ALGORITHMS)[number];

/** Largest input size per algorithm that keeps the page responsive. */
export const MAX_SIZE: Record<BenchmarkAlgorithm, number> = {
  'insertion-sort': 50_000,
  'shell-sort': 2_000_000,
  'heap-sort': 2_000_000,
  'quick-sort': 2_000_000,
  'merge-sort': 2_000_000,
};

function insertionSort(a: Int32Array) {
  for (let i = 1; i < a.length; i++) {
    const v = a[i];
    let j = i - 1;
    while (j >= 0 && a[j] > v) {
      a[j + 1] = a[j];
      j--;
    }
    a[j + 1] = v;
  }
}

function shellSort(a: Int32Array) {
  for (let gap = a.length >> 1; gap > 0; gap >>= 1) {
    for (let i = gap; i < a.length; i++) {
      const v = a[i];
      let j = i;
      while (j >= gap && a[j - gap] > v) {
        a[j] = a[j - gap];
        j -= gap;
      }
      a[j] = v;
    }
  }
}

function heapSort(a: Int32Array) {
  const sift = (start: number, end: number) => {
    let root = start;
    while (2 * root + 1 < end) {
      let child = 2 * root + 1;
      if (child + 1 < end && a[child + 1] > a[child]) child++;
      if (a[child] <= a[root]) return;
      [a[root], a[child]] = [a[child], a[root]];
      root = child;
    }
  };
  for (let i = (a.length >> 1) - 1; i >= 0; i--) sift(i, a.length);
  for (let end = a.length - 1; end > 0; end--) {
    [a[0], a[end]] = [a[end], a[0]];
    sift(0, end);
  }
}

function quick(a: Int32Array, lo: number, hi: number) {
  while (lo < hi) {
    const pivot = a[lo + ((hi - lo) >> 1)];
    let i = lo;
    let j = hi;
    while (i <= j) {
      while (a[i] < pivot) i++;
      while (a[j] > pivot) j--;
      if (i <= j) {
        const t = a[i];
        a[i++] = a[j];
        a[j--] = t;
      }
    }
    if (j - lo < hi - i) {
      quick(a, lo, j);
      lo = i;
    } else {
      quick(a, i, hi);
      hi = j;
    }
  }
}

function mergeSort(a: Int32Array) {
  const n = a.length;
  let src: Int32Array = a;
  let dst: Int32Array = new Int32Array(n);
  for (let width = 1; width < n; width <<= 1) {
    for (let lo = 0; lo < n; lo += width << 1) {
      const mid = Math.min(lo + width, n);
      const hi = Math.min(lo + (width << 1), n);
      let i = lo;
      let j = mid;
      for (let k = lo; k < hi; k++) dst[k] = i < mid && (j >= hi || src[i] <= src[j]) ? src[i++] : src[j++];
    }
    [src, dst] = [dst, src];
  }
  if (src !== a) a.set(src);
}

/** Sorts the typed array in place with the JavaScript implementation of the algorithm. */
export function sortJs(algorithm: BenchmarkAlgorithm, data: Int32Array): void {
  switch (algorithm) {
    case 'insertion-sort': return insertionSort(data);
    case 'shell-sort': return shellSort(data);
    case 'heap-sort': return heapSort(data);
    case 'quick-sort': return quick(data, 0, data.length - 1);
    case 'merge-sort': return mergeSort(data);
  }
}

/** Creates `size` random integers for a benchmark run. */
export function randomInt32Array(size: number, random = Math.random): Int32Array {
  const data = new Int32Array(size);
  for (let i = 0; i < size; i++) data[i] = Math.floor(random() * 1_000_000);
  return data;
}

/** True if the array is sorted ascending. */
export function isSorted(data: Int32Array): boolean {
  for (let i = 1; i < data.length; i++) if (data[i - 1] > data[i]) return false;
  return true;
}
