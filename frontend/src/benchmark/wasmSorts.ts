import type { BenchmarkAlgorithm } from './jsSorts';

interface SortExports {
  memory: WebAssembly.Memory;
  dataStart(): number;
  insertionSort(ptr: number, n: number): void;
  shellSort(ptr: number, n: number): void;
  heapSort(ptr: number, n: number): void;
  quickSort(ptr: number, n: number): void;
  mergeSort(ptr: number, n: number, tmp: number): void;
}

const EXPORT_NAMES: Record<BenchmarkAlgorithm, keyof SortExports> = {
  'insertion-sort': 'insertionSort',
  'shell-sort': 'shellSort',
  'heap-sort': 'heapSort',
  'quick-sort': 'quickSort',
  'merge-sort': 'mergeSort',
};

export interface WasmSorter {
  /** Sorts `data` in place inside WebAssembly and returns the time of the sort itself in milliseconds. */
  sort(algorithm: BenchmarkAlgorithm, data: Int32Array): number;
}

/** Wraps instantiated module exports into a sorter that manages linear memory. */
export function createWasmSorter(exports: SortExports, now: () => number = () => performance.now()): WasmSorter {
  return {
    sort(algorithm, data) {
      const start = exports.dataStart();
      const bytes = data.length * 4;
      const needed = start + bytes * 2;
      const missing = needed - exports.memory.buffer.byteLength;
      if (missing > 0) exports.memory.grow(Math.ceil(missing / 65536));
      const view = new Int32Array(exports.memory.buffer, start, data.length);
      view.set(data);
      const t0 = now();
      if (algorithm === 'merge-sort') exports.mergeSort(start, data.length, start + bytes);
      else (exports[EXPORT_NAMES[algorithm]] as (p: number, n: number) => void)(start, data.length);
      const elapsed = now() - t0;
      data.set(new Int32Array(exports.memory.buffer, start, data.length));
      return elapsed;
    },
  };
}

let cached: Promise<WasmSorter> | null = null;

/** Loads `/wasm/sorts.wasm` once and returns the sorter. */
export function loadWasmSorter(url = '/wasm/sorts.wasm'): Promise<WasmSorter> {
  cached ??= (async () => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Could not load ${url} (${response.status})`);
    const { instance } = await WebAssembly.instantiate(await response.arrayBuffer(), { env: { abort: () => { throw new Error('wasm abort'); } } });
    return createWasmSorter(instance.exports as unknown as SortExports);
  })().catch((error) => {
    cached = null;
    throw error;
  });
  return cached;
}
