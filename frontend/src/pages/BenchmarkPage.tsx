import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { api } from '@/api/endpoints';
import { useAuth } from '@/auth/AuthProvider';
import { BENCHMARK_ALGORITHMS, isSorted, MAX_SIZE, randomInt32Array, sortJs, type BenchmarkAlgorithm } from '@/benchmark/jsSorts';
import { loadWasmSorter } from '@/benchmark/wasmSorts';
import { ErrorMessage, PageHeader, StatusMessage } from '@/components/common';
import { algorithmName, formatNumber, useT } from '@/i18n';
import { useSettings } from '@/settings/SettingsProvider';

const SIZES = [1_000, 10_000, 50_000, 100_000, 500_000, 1_000_000, 2_000_000];

interface Result {
  algorithm: BenchmarkAlgorithm;
  size: number;
  js: number;
  wasm: number;
  saved: boolean;
}

const pause = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Measures the median time of `repeat` runs. */
async function measure(repeat: number, run: () => number): Promise<number> {
  const times: number[] = [];
  for (let i = 0; i < repeat; i++) {
    times.push(run());
    await pause();
  }
  return times.sort((a, b) => a - b)[Math.floor(times.length / 2)];
}

/** Benchmarks the JavaScript implementation against the WebAssembly module. */
export function BenchmarkPage() {
  const t = useT();
  const { settings } = useSettings();
  const { token } = useAuth();
  const [algorithm, setAlgorithm] = useState<BenchmarkAlgorithm>('quick-sort');
  const [size, setSize] = useState(100_000);
  const [repeat, setRepeat] = useState(3);
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const tooLarge = size > MAX_SIZE[algorithm];
  const fmt = (ms: number) => `${formatNumber(settings.language, ms, 2)} ms`;

  const run = async (e: FormEvent) => {
    e.preventDefault();
    setRunning(true);
    setError(null);
    setMessage(t('benchmark.running'));
    await pause();
    try {
      const sorter = await loadWasmSorter();
      const input = randomInt32Array(size);
      const js = await measure(repeat, () => {
        const data = input.slice();
        const t0 = performance.now();
        sortJs(algorithm, data);
        const elapsed = performance.now() - t0;
        if (!isSorted(data)) throw new Error('JavaScript result is not sorted');
        return elapsed;
      });
      const wasm = await measure(repeat, () => {
        const data = input.slice();
        const elapsed = sorter.sort(algorithm, data);
        if (!isSorted(data)) throw new Error('WebAssembly result is not sorted');
        return elapsed;
      });
      setResults((r) => [{ algorithm, size, js, wasm, saved: false }, ...r].slice(0, 12));
      setMessage(t('benchmark.done', { js: fmt(js), wasm: fmt(wasm) }));
    } catch (err) {
      setError((err as Error).message);
      setMessage('');
    } finally {
      setRunning(false);
    }
  };

  const save = async (index: number) => {
    const r = results[index];
    try {
      const note = `median of ${repeat}`;
      await api.createRun({ algorithmId: r.algorithm, engine: 'js', inputSize: r.size, durationMs: r.js, note }, token);
      await api.createRun({ algorithmId: r.algorithm, engine: 'wasm', inputSize: r.size, durationMs: r.wasm, note }, token);
      setResults((all) => all.map((x, i) => (i === index ? { ...x, saved: true } : x)));
      setMessage(t('benchmark.saved'));
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const max = Math.max(1e-9, ...results.flatMap((r) => [r.js, r.wasm]));

  return (
    <>
      <PageHeader title={t('benchmark.title')} intro={t('benchmark.intro')} />
      <form className="panel controls" onSubmit={run}>
        <label>
          {t('common.algorithm')}
          <select value={algorithm} onChange={(e) => setAlgorithm(e.target.value as BenchmarkAlgorithm)}>
            {BENCHMARK_ALGORITHMS.map((a) => <option key={a} value={a}>{algorithmName(t, a)}</option>)}
          </select>
        </label>
        <label>
          {t('common.size')}
          <select value={size} onChange={(e) => setSize(Number(e.target.value))}>
            {SIZES.map((s) => <option key={s} value={s}>{formatNumber(settings.language, s)}</option>)}
          </select>
        </label>
        <label>
          {t('benchmark.repeat')}
          <select value={repeat} onChange={(e) => setRepeat(Number(e.target.value))}>
            {[1, 3, 5].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <button type="submit" className="button button-primary" disabled={running || tooLarge}>
          {running ? t('benchmark.runningShort') : `⏱ ${t('benchmark.run')}`}
        </button>
        {tooLarge && <p className="hint">{t('benchmark.tooLarge', { max: formatNumber(settings.language, MAX_SIZE[algorithm]) })}</p>}
      </form>

      <ErrorMessage error={error} />
      {message && <StatusMessage>{message}</StatusMessage>}

      <section className="panel">
        <h2>{t('benchmark.results')}</h2>
        {results.length === 0 ? (
          <p className="muted">{t('benchmark.empty')}</p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">{t('common.algorithm')}</th>
                  <th scope="col">{t('common.size')}</th>
                  <th scope="col">JavaScript</th>
                  <th scope="col">WebAssembly</th>
                  <th scope="col">{t('benchmark.speedup')}</th>
                  <th scope="col"><span className="sr-only">{t('common.actions')}</span></th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, i) => (
                  <tr key={i}>
                    <td>{algorithmName(t, r.algorithm)}</td>
                    <td>{formatNumber(settings.language, r.size)}</td>
                    <td><div className="meter js" style={{ width: `${(r.js / max) * 100}%` }} />{fmt(r.js)}</td>
                    <td><div className="meter wasm" style={{ width: `${(r.wasm / max) * 100}%` }} />{fmt(r.wasm)}</td>
                    <td>{formatNumber(settings.language, r.js / Math.max(r.wasm, 1e-6), 2)}×</td>
                    <td>
                      {token ? (
                        <button type="button" className="button button-small" disabled={r.saved} onClick={() => save(i)}>
                          {r.saved ? `✓ ${t('benchmark.savedShort')}` : t('benchmark.save')}
                        </button>
                      ) : (
                        <Link to="/login">{t('benchmark.loginToSave')}</Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="muted">{t('benchmark.note')}</p>
      </section>
    </>
  );
}
