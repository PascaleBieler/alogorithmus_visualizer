import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '@/api/endpoints';
import { useAuth } from '@/auth/AuthProvider';
import { ErrorMessage, Loading, PageHeader, Stat } from '@/components/common';
import { BarView } from '@/components/views';
import { useApi } from '@/hooks/useApi';
import { formatDate, useT, type TranslationKey } from '@/i18n';
import { useSettings } from '@/settings/SettingsProvider';

/** Shows a dataset. Edit and delete actions appear only if the API sends the matching HATEOAS links. */
export function DatasetDetailPage() {
  const { id = '' } = useParams();
  const t = useT();
  const { settings } = useSettings();
  const { token } = useAuth();
  const navigate = useNavigate();
  const { data, error } = useApi((signal) => api.dataset(id, token, signal), [id, token]);
  const [confirming, setConfirming] = useState(false);
  const [deleteError, setDeleteError] = useState<Error | null>(null);

  if (error) return <><PageHeader title={t('datasets.title')} /><ErrorMessage error={error} /></>;
  if (!data) return <Loading />;

  const onDelete = async () => {
    try {
      await api.deleteDataset(data.id, token);
      navigate('/datasets', { replace: true, state: { message: t('datasets.deleted', { name: data.name }) } });
    } catch (err) {
      setDeleteError(err as Error);
    }
  };

  const values = data.values ?? [];
  return (
    <>
      <PageHeader title={data.name} intro={data.description}>
        <Link className="button button-primary" to={`/sorting?dataset=${data.id}`}>▶ {t('datasets.visualize')}</Link>
        {data._links.update && <Link className="button" to={`/datasets/${data.id}/edit`}>✎ {t('common.edit')}</Link>}
        {data._links.delete && !confirming && (
          <button type="button" className="button button-danger" onClick={() => setConfirming(true)}>{t('common.delete')}</button>
        )}
      </PageHeader>
      {confirming && (
        <div className="alert alert-warning" role="alert">
          <p>{t('datasets.confirmDelete', { name: data.name })}</p>
          <div className="button-row">
            <button type="button" className="button button-danger" onClick={onDelete}>{t('common.delete')}</button>
            <button type="button" className="button button-ghost" onClick={() => setConfirming(false)}>{t('common.cancel')}</button>
          </div>
        </div>
      )}
      <ErrorMessage error={deleteError} />
      <section className="panel stage">
        <BarView frame={{ values, sorted: [], comparisons: 0, swaps: 0 }} showValues={settings.showValues} />
        <p className="values">{values.join(', ')}</p>
      </section>
      <section className="panel">
        <div className="stats">
          <Stat label={t('common.size')} value={data.size} />
          <Stat label={t('common.distribution')} value={t(`distribution.${data.distribution}` as TranslationKey)} />
          <Stat label={t('datasets.owner')} value={data.owner} />
          <Stat label={t('datasets.visibility')} value={t(data.isPublic ? 'datasets.public' : 'datasets.private')} />
          <Stat label={t('datasets.updated')} value={formatDate(settings.language, data.updatedAt)} />
        </div>
        <Link to="/datasets">← {t('datasets.back')}</Link>
      </section>
    </>
  );
}
