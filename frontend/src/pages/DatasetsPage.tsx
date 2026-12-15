import { Link, useLocation, useSearchParams } from 'react-router';
import { api } from '@/api/endpoints';
import { useAuth } from '@/auth/AuthProvider';
import { ErrorMessage, Loading, PageHeader, Pagination, StatusMessage } from '@/components/common';
import { useApi } from '@/hooks/useApi';
import { formatDate, useT, type TranslationKey } from '@/i18n';
import { useSettings } from '@/settings/SettingsProvider';

export const DATASET_DISTRIBUTIONS = ['random', 'sorted', 'reversed', 'nearly-sorted', 'few-unique', 'custom'] as const;
const FILTER_KEYS = ['distribution', 'minSize', 'maxSize', 'owner', 'q', 'sort'] as const;

/** Shared input datasets with filters (distribution, size range, owner, text) and pagination. */
export function DatasetsPage() {
  const t = useT();
  const { settings } = useSettings();
  const { token } = useAuth();
  const [params, setParams] = useSearchParams();
  const flash = (useLocation().state as { message?: string } | null)?.message;
  const filter = Object.fromEntries(FILTER_KEYS.map((k) => [k, params.get(k) ?? ''])) as Record<(typeof FILTER_KEYS)[number], string>;
  const page = Number(params.get('page') ?? 1);

  const { data, error, loading } = useApi(
    (signal) => api.datasets({ ...filter, owner: token ? filter.owner : '', page, pageSize: 8 }, token, signal),
    [params.toString(), token],
  );

  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    setParams(next);
  };

  return (
    <>
      <PageHeader title={t('datasets.title')} intro={t('datasets.intro')}>
        {token ? (
          <Link className="button button-primary" to="/datasets/new">＋ {t('datasets.new')}</Link>
        ) : (
          <Link className="button button-ghost" to="/login">{t('datasets.loginToCreate')}</Link>
        )}
      </PageHeader>

      <form className="panel controls" role="search" onSubmit={(e) => e.preventDefault()}>
        <label className="grow">
          {t('common.search')}
          <input type="search" value={filter.q} onChange={(e) => setFilter('q', e.target.value)} />
        </label>
        <label>
          {t('common.distribution')}
          <select value={filter.distribution} onChange={(e) => setFilter('distribution', e.target.value)}>
            <option value="">{t('common.any')}</option>
            {DATASET_DISTRIBUTIONS.map((d) => <option key={d} value={d}>{t(`distribution.${d}` as TranslationKey)}</option>)}
          </select>
        </label>
        <label>
          {t('datasets.minSize')}
          <input type="number" min={2} max={200} value={filter.minSize} onChange={(e) => setFilter('minSize', e.target.value)} />
        </label>
        <label>
          {t('datasets.maxSize')}
          <input type="number" min={2} max={200} value={filter.maxSize} onChange={(e) => setFilter('maxSize', e.target.value)} />
        </label>
        <label>
          {t('common.sort')}
          <select value={filter.sort} onChange={(e) => setFilter('sort', e.target.value)}>
            <option value="">{t('datasets.sort.newest')}</option>
            <option value="name">{t('common.name')}</option>
            <option value="size">{t('common.size')}</option>
          </select>
        </label>
        {token && (
          <label className="checkbox">
            <input type="checkbox" checked={filter.owner === 'me'} onChange={(e) => setFilter('owner', e.target.checked ? 'me' : '')} />
            {t('datasets.onlyMine')}
          </label>
        )}
      </form>

      {flash && <StatusMessage>{flash}</StatusMessage>}
      <ErrorMessage error={error} />
      {loading && !data && <Loading />}
      {data && (
        <>
          <StatusMessage>{t('common.results', { count: data.totalItems })}</StatusMessage>
          {data.items.length === 0 ? (
            <p className="panel muted">{t('datasets.empty')}</p>
          ) : (
            <div className="cards">
              {data.items.map((d) => (
                <article key={d.id} className="card">
                  <span className="badge">{t(`distribution.${d.distribution}` as TranslationKey)}</span>
                  {!d.isPublic && <span className="badge badge-private">{t('datasets.private')}</span>}
                  <h2><Link to={`/datasets/${d.id}`}>{d.name}</Link></h2>
                  <p>{d.description || <span className="muted">{t('datasets.noDescription')}</span>}</p>
                  <p className="muted">
                    {t('datasets.meta', { size: d.size, owner: d.owner })} · {formatDate(settings.language, d.updatedAt)}
                  </p>
                </article>
              ))}
            </div>
          )}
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
