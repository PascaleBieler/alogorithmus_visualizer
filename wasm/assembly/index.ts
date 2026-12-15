// Sorting algorithms operating on an Int32 array in linear memory.
// The host writes the data at `ptr` and calls one of the exported functions.

@inline function get(ptr: usize, i: i32): i32 {
  return load<i32>(ptr + (<usize>i << 2));
}

@inline function set(ptr: usize, i: i32, v: i32): void {
  store<i32>(ptr + (<usize>i << 2), v);
}

@inline function swap(ptr: usize, i: i32, j: i32): void {
  const t = get(ptr, i);
  set(ptr, i, get(ptr, j));
  set(ptr, j, t);
}

/** First free byte after the static data. Host data must start here. */
export function dataStart(): usize {
  return (__heap_base + 15) & ~15;
}

export function insertionSort(ptr: usize, n: i32): void {
  for (let i = 1; i < n; i++) {
    const v = get(ptr, i);
    let j = i - 1;
    while (j >= 0 && get(ptr, j) > v) {
      set(ptr, j + 1, get(ptr, j));
      j--;
    }
    set(ptr, j + 1, v);
  }
}

export function shellSort(ptr: usize, n: i32): void {
  for (let gap = n >> 1; gap > 0; gap >>= 1) {
    for (let i = gap; i < n; i++) {
      const v = get(ptr, i);
      let j = i;
      while (j >= gap && get(ptr, j - gap) > v) {
        set(ptr, j, get(ptr, j - gap));
        j -= gap;
      }
      set(ptr, j, v);
    }
  }
}

function siftDown(ptr: usize, start: i32, end: i32): void {
  let root = start;
  while (2 * root + 1 < end) {
    let child = 2 * root + 1;
    if (child + 1 < end && get(ptr, child + 1) > get(ptr, child)) child++;
    if (get(ptr, child) <= get(ptr, root)) return;
    swap(ptr, root, child);
    root = child;
  }
}

export function heapSort(ptr: usize, n: i32): void {
  for (let i = (n >> 1) - 1; i >= 0; i--) siftDown(ptr, i, n);
  for (let end = n - 1; end > 0; end--) {
    swap(ptr, 0, end);
    siftDown(ptr, 0, end);
  }
}

function quick(ptr: usize, lo: i32, hi: i32): void {
  while (lo < hi) {
    const pivot = get(ptr, lo + ((hi - lo) >> 1));
    let i = lo;
    let j = hi;
    while (i <= j) {
      while (get(ptr, i) < pivot) i++;
      while (get(ptr, j) > pivot) j--;
      if (i <= j) {
        swap(ptr, i, j);
        i++;
        j--;
      }
    }
    if (j - lo < hi - i) {
      quick(ptr, lo, j);
      lo = i;
    } else {
      quick(ptr, i, hi);
      hi = j;
    }
  }
}

export function quickSort(ptr: usize, n: i32): void {
  quick(ptr, 0, n - 1);
}

/** Bottom-up merge sort. `tmp` must point to a buffer of n integers. */
export function mergeSort(ptr: usize, n: i32, tmp: usize): void {
  let src = ptr;
  let dst = tmp;
  for (let width = 1; width < n; width <<= 1) {
    for (let lo = 0; lo < n; lo += width << 1) {
      const mid = min(lo + width, n);
      const hi = min(lo + (width << 1), n);
      let i = lo;
      let j = mid;
      for (let k = lo; k < hi; k++) {
        if (i < mid && (j >= hi || get(src, i) <= get(src, j))) set(dst, k, get(src, i++));
        else set(dst, k, get(src, j++));
      }
    }
    const t = src;
    src = dst;
    dst = t;
  }
  if (src != ptr) memory.copy(ptr, src, <usize>n << 2);
}
