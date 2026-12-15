import { Link, useParams } from 'react-router';
import { api } from '@/api/endpoints';
import { ErrorMessage, Loading, PageHeader, Stat } from '@/components/common';
import { useApi } from '@/hooks/useApi';
import { algorithmName, formatDate, formatNumber, useT, type TranslationKey } from '@/i18n';
import { useSettings } from '@/settings/SettingsProvider';
import { visualizerPath } from './AlgorithmsPage';

/** Details and community benchmark statistics of one algorithm. */
export function AlgorithmDetailPage() {
  const { id = '' } = useParams();
  const t = useT();
  const { settings } = useSettings();
  const algorithm = useApi((signal) => api.algorithm(id, signal), [id]);
  const stats = useApi((signal) => api.statistics(id, signal), [id]);
  const a = algorithm.data;
  const yesNo = (v: boolean | null) => (v === null ? '–' : t(v ? 'common.yes' : 'common.no'));
  const fmt = (n: number, d = 0) => formatNumber(settings.language, n, d);

  if (algorithm.error) return <><PageHeader title={t('algorithms.title')} /><ErrorMessage error={algorithm.error} /></>;
  if (!a) return <Loading />;

  return (
    <>
      <PageHeader title={algorithmName(t, a.id)} intro={a.description[settings.language]}>
        <Link className="button button-primary" to={visualizerPath(a)}>▶ {t('algorithms.visualize')}</Link>
        <Link className="button button-ghost" to="/algorithms">← {t('algorithms.back')}</Link>
      </PageHeader>

      <section className="panel">
        <h2>{t('algorithms.properties')}</h2>
        <div className="stats">
          <Stat label={t('common.category')} value={t(`category.${a.category}` as TranslationKey)} />
          <Stat label={t('algorithms.best')} value={a.complexity.best} />
          <Stat label={t('algorithms.average')} value={a.complexity.average} />
          <Stat label={t('algorithms.worst')} value={a.complexity.worst} />
          <Stat label={t('algorithms.space')} value={a.complexity.space} />
          <Stat label={t('algorithms.stable')} value={yesNo(a.stable)} />
          <Stat label={t('algorithms.inPlace')} value={yesNo(a.inPlace)} />
          <Stat label={t('algorithms.year')} value={a.year ?? '–'} />
        </div>
      </section>

      <section className="panel">
        <h2>{t('algorithms.statistics')}</h2>
        <ErrorMessage error={stats.error} />
        {stats.loading && <Loading />}
        {stats.data && stats.data.totalRuns === 0 && (
          <p className="muted">
            {t('algorithms.noRuns')} {a.category === 'sorting' && <Link to="/benchmark">{t('algorithms.runBenchmark')}</Link>}
          </p>
        )}
        {stats.data && stats.data.totalRuns > 0 && (
          <>
            <div className="table-scroll">
              <table>
                <caption>{t('algorithms.byEngine', { count: stats.data.totalRuns })}</caption>
                <thead>
                  <tr>
                    <th scope="col">Engine</th>
                    <th scope="col">{t('algorithms.runs')}</th>
                    <th scope="col">{t('algorithms.avgTime')}</th>
                    <th scope="col">{t('algorithms.bestTime')}</th>
                    <th scope="col">{t('algorithms.avgSize')}</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.data.byEngine.map((e) => (
                    <tr key={e.engine}>
                      <th scope="row">{e.engine === 'wasm' ? 'WebAssembly' : 'JavaScript'}</th>
                      <td>{e.runs}</td>
                      <td>{fmt(e.avgDurationMs, 2)} ms</td>
                      <td>{fmt(e.minDurationMs, 2)} ms</td>
                      <td>{fmt(e.avgInputSize)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <h3>{t('algorithms.recent')}</h3>
            <ul className="plain-list">
              {stats.data.recentRuns.map((r, i) => (
                <li key={i}>
                  <strong>{r.username}</strong> · {r.engine} · n = {fmt(r.inputSize)} · {fmt(r.durationMs, 2)} ms ·{' '}
                  <span className="muted">{formatDate(settings.language, r.createdAt)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}
