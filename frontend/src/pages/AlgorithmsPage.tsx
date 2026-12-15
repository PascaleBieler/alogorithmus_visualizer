import { Link, useSearchParams } from 'react-router';
import { api } from '@/api/endpoints';
import type { Algorithm, Category } from '@/api/types';
import { ErrorMessage, Loading, PageHeader, Pagination, StatusMessage } from '@/components/common';
import { useApi } from '@/hooks/useApi';
import { algorithmName, useT, type TranslationKey } from '@/i18n';
import { useSettings } from '@/settings/SettingsProvider';

export const CATEGORIES: Category[] = ['sorting', 'searching', 'pathfinding', 'graph', 'tree'];
const COMPLEXITIES = ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)', 'O(n^1.25)', 'O(n²)', 'O(V + E)', 'O(E log V)'];
const FILTER_KEYS = ['category', 'stable', 'inPlace', 'complexity', 'q', 'sort'] as const;

/** Route of the visualizer page for an algorithm. */
export function visualizerPath(algorithm: Pick<Algorithm, 'id' | 'category'>): string {
  const page = { sorting: 'sorting', searching: 'searching', pathfinding: 'pathfinding', graph: 'graphs', tree: 'trees' }[algorithm.category];
  if (algorithm.category === 'tree') return '/trees';
  return `/${page}?algorithm=${algorithm.id}`;
}

/** Catalog of all algorithms with server-side filtering and pagination. */
export function AlgorithmsPage() {
  const t = useT();
  const { settings } = useSettings();
  const [params, setParams] = useSearchParams();
  const filter = Object.fromEntries(FILTER_KEYS.map((k) => [k, params.get(k) ?? ''])) as Record<(typeof FILTER_KEYS)[number], string>;
  const page = Number(params.get('page') ?? 1);

  const { data, error, loading } = useApi(
    (signal) => api.algorithms({ ...filter, page, pageSize: 6 }, signal),
    [params.toString()],
  );

  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    setParams(next);
  };

  const yesNo = (key: 'stable' | 'inPlace', label: TranslationKey) => (
    <label>
      {t(label)}
      <select value={filter[key]} onChange={(e) => setFilter(key, e.target.value)}>
        <option value="">{t('common.any')}</option>
        <option value="true">{t('common.yes')}</option>
        <option value="false">{t('common.no')}</option>
      </select>
    </label>
  );

  return (
    <>
      <PageHeader title={t('algorithms.title')} intro={t('algorithms.intro')} />
      <form className="panel controls" role="search" onSubmit={(e) => e.preventDefault()}>
        <label className="grow">
          {t('common.search')}
          <input type="search" value={filter.q} placeholder={t('algorithms.searchPlaceholder')} onChange={(e) => setFilter('q', e.target.value)} />
        </label>
        <label>
          {t('common.category')}
          <select value={filter.category} onChange={(e) => setFilter('category', e.target.value)}>
            <option value="">{t('common.any')}</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{t(`category.${c}` as TranslationKey)}</option>)}
          </select>
        </label>
        {yesNo('stable', 'algorithms.stable')}
        {yesNo('inPlace', 'algorithms.inPlace')}
        <label>
          {t('algorithms.complexity')}
          <select value={filter.complexity} onChange={(e) => setFilter('complexity', e.target.value)}>
            <option value="">{t('common.any')}</option>
            {COMPLEXITIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label>
          {t('common.sort')}
          <select value={filter.sort} onChange={(e) => setFilter('sort', e.target.value)}>
            <option value="">{t('common.category')}</option>
            <option value="name">{t('common.name')}</option>
            <option value="year">{t('algorithms.year')}</option>
          </select>
        </label>
      </form>

      <ErrorMessage error={error} />
      {loading && !data && <Loading />}
      {data && (
        <>
          <StatusMessage>{t('common.results', { count: data.totalItems })}</StatusMessage>
          <div className="cards">
            {data.items.map((a) => (
              <article key={a.id} className="card">
                <span className={`badge badge-${a.category}`}>{t(`category.${a.category}` as TranslationKey)}</span>
                <h2><Link to={`/algorithms/${a.id}`}>{algorithmName(t, a.id)}</Link></h2>
                <p>{a.description[settings.language]}</p>
                <dl className="complexity">
                  <div><dt>{t('algorithms.average')}</dt><dd>{a.complexity.average}</dd></div>
                  <div><dt>{t('algorithms.worst')}</dt><dd>{a.complexity.worst}</dd></div>
                  <div><dt>{t('algorithms.space')}</dt><dd>{a.complexity.space}</dd></div>
                </dl>
                <Link className="button button-small" to={visualizerPath(a)}>▶ {t('algorithms.visualize')}</Link>
              </article>
            ))}
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => {
            const next = new URLSearchParams(params);
            next.set('page', String(p));
            setParams(next);
          }} />
        </>
      )}
    </>
  );
}
