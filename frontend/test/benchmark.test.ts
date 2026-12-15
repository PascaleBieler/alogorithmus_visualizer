import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BENCHMARK_ALGORITHMS, isSorted, randomInt32Array, sortJs } from '@/benchmark/jsSorts';
import { createWasmSorter } from '@/benchmark/wasmSorts';
import { createRandom } from '@/algorithms/data';

const bytes = readFileSync(resolve(__dirname, '../public/wasm/sorts.wasm'));

describe('benchmark sorts', () => {
  it.each(BENCHMARK_ALGORITHMS)('%s sorts correctly in JavaScript', (algorithm) => {
    const data = randomInt32Array(3000, createRandom(9));
    const expected = [...data].sort((a, b) => a - b);
    sortJs(algorithm, data);
    expect(Array.from(data)).toEqual(expected);
  });

  it.each(BENCHMARK_ALGORITHMS)('%s sorts correctly in WebAssembly', async (algorithm) => {
    const { instance } = await WebAssembly.instantiate(bytes, { env: { abort: () => {} } });
    const sorter = createWasmSorter(instance.exports as never);
    const data = randomInt32Array(100_000, createRandom(4));
    const expected = Int32Array.from(data).sort();
    const ms = sorter.sort(algorithm === 'insertion-sort' ? 'quick-sort' : algorithm, data);
    expect(ms).toBeGreaterThanOrEqual(0);
    expect(isSorted(data)).toBe(true);
    expect(data).toEqual(expected);
    const small = randomInt32Array(500, createRandom(1));
    sorter.sort(algorithm, small);
    expect(isSorted(small)).toBe(true);
  });

  it('detects unsorted arrays', () => {
    expect(isSorted(Int32Array.from([1, 3, 2]))).toBe(false);
  });
});
