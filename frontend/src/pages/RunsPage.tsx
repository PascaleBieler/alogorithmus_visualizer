import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api } from '@/api/endpoints';
import type { Run } from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import { BENCHMARK_ALGORITHMS } from '@/benchmark/jsSorts';
import { ErrorMessage, Loading, PageHeader, Pagination, Stat, StatusMessage } from '@/components/common';
import { useApi } from '@/hooks/useApi';
import { algorithmName, formatDate, formatNumber, useT } from '@/i18n';
import { useSettings } from '@/settings/SettingsProvider';

const FILTER_KEYS = ['algorithm', 'engine', 'minSize', 'maxSize', 'sort'] as const;

/** The logged-in user's saved benchmark runs. */
export function RunsPage() {
  const t = useT();
  const { settings } = useSettings();
  const { token } = useAuth();
  const [params, setParams] = useSearchParams();
  const filter = Object.fromEntries(FILTER_KEYS.map((k) => [k, params.get(k) ?? ''])) as Record<(typeof FILTER_KEYS)[number], string>;
  const page = Number(params.get('page') ?? 1);
  const { data, error, loading, reload } = useApi((signal) => api.runs({ ...filter, page, pageSize: 10 }, token, signal), [params.toString(), token]);
  const [selected, setSelected] = useState<Run | null>(null);
  const [actionError, setActionError] = useState<Error | null>(null);
  const [message, setMessage] = useState('');
  const fmt = (n: number, d = 0) => formatNumber(settings.language, n, d);

  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    setParams(next);
  };

  const open = async (id: number) => {
    try {
      setSelected(await api.run(id, token));
    } catch (err) {
      setActionError(err as Error);
    }
  };

  const remove = async (run: Run) => {
    try {
      await api.deleteRun(run.id, token);
      if (selected?.id === run.id) setSelected(null);
      setMessage(t('runs.deleted'));
      reload();
    } catch (err) {
      setActionError(err as Error);
    }
  };

  return (
    <>
      <PageHeader title={t('runs.title')} intro={t('runs.intro')}>
        <Link className="button button-primary" to="/benchmark">⏱ {t('runs.newRun')}</Link>
      </PageHeader>
      <form className="panel controls" onSubmit={(e) => e.preventDefault()}>
        <label>
          {t('common.algorithm')}
          <select value={filter.algorithm} onChange={(e) => setFilter('algorithm', e.target.value)}>
            <option value="">{t('common.any')}</option>
            {BENCHMARK_ALGORITHMS.map((a) => <option key={a} value={a}>{algorithmName(t, a)}</option>)}
          </select>
        </label>
        <label>
          Engine
          <select value={filter.engine} onChange={(e) => setFilter('engine', e.target.value)}>
            <option value="">{t('common.any')}</option>
            <option value="js">JavaScript</option>
            <option value="wasm">WebAssembly</option>
          </select>
        </label>
        <label>
          {t('datasets.minSize')}
          <input type="number" min={1} value={filter.minSize} onChange={(e) => setFilter('minSize', e.target.value)} />
        </label>
        <label>
          {t('datasets.maxSize')}
          <input type="number" min={1} value={filter.maxSize} onChange={(e) => setFilter('maxSize', e.target.value)} />
        </label>
        <label>
          {t('common.sort')}
          <select value={filter.sort} onChange={(e) => setFilter('sort', e.target.value)}>
            <option value="">{t('datasets.sort.newest')}</option>
            <option value="fastest">{t('runs.sort.fastest')}</option>
            <option value="size">{t('runs.sort.size')}</option>
          </select>
        </label>
      </form>

      <ErrorMessage error={error ?? actionError} />
      {message && <StatusMessage>{message}</StatusMessage>}
      {loading && !data && <Loading />}

      {selected && (
        <section className="panel" aria-labelledby="run-detail">
          <h2 id="run-detail">{t('runs.detail', { id: selected.id })}</h2>
          <div className="stats">
            <Stat label={t('common.algorithm')} value={<Link to={`/algorithms/${selected.algorithmId}`}>{algorithmName(t, selected.algorithmId)}</Link>} />
            <Stat label="Engine" value={selected.engine === 'wasm' ? 'WebAssembly' : 'JavaScript'} />
            <Stat label={t('common.size')} value={fmt(selected.inputSize)} />
            <Stat label={t('runs.duration')} value={`${fmt(selected.durationMs, 2)} ms`} />
            <Stat label={t('runs.note')} value={selected.note || '–'} />
          </div>
          <button type="button" className="button button-ghost" onClick={() => setSelected(null)}>{t('common.close')}</button>
        </section>
      )}

      {data && (
        <section className="panel">
          {data.items.length === 0 ? (
            <p className="muted">{t('runs.empty')}</p>
          ) : (
            <div className="table-scroll">
              <table>
                <caption className="sr-only">{t('runs.title')}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t('common.algorithm')}</th>
                    <th scope="col">Engine</th>
                    <th scope="col">{t('common.size')}</th>
                    <th scope="col">{t('runs.duration')}</th>
                    <th scope="col">{t('runs.date')}</th>
                    <th scope="col"><span className="sr-only">{t('common.actions')}</span></th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((r) => (
                    <tr key={r.id}>
                      <td>{algorithmName(t, r.algorithmId)}</td>
                      <td><span className={`badge badge-${r.engine}`}>{r.engine}</span></td>
                      <td>{fmt(r.inputSize)}</td>
                      <td>{fmt(r.durationMs, 2)} ms</td>
                      <td>{formatDate(settings.language, r.createdAt)}</td>
                      <td className="actions">
                        <button type="button" className="button button-small" onClick={() => open(r.id)}>{t('common.details')}</button>
                        <button type="button" className="button button-small button-danger" onClick={() => remove(r)}>{t('common.delete')}</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => {
            const next = new URLSearchParams(params);
            next.set('page', String(p));
            setParams(next);
          }} />
        </section>
      )}
    </>
  );
}
