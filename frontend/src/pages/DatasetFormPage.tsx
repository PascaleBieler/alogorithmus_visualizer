import { useEffect, useState, type FormEvent } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { DISTRIBUTIONS, generateValues, parseValues, type Distribution } from '@/algorithms/data';
import { ApiError } from '@/api/client';
import { api } from '@/api/endpoints';
import type { DatasetDistribution } from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import { ErrorMessage, Loading, PageHeader } from '@/components/common';
import { useT, type TranslationKey } from '@/i18n';
import { DATASET_DISTRIBUTIONS } from './DatasetsPage';

interface FormState {
  name: string;
  description: string;
  distribution: DatasetDistribution;
  size: number;
  values: string;
  isPublic: boolean;
}

type Errors = Partial<Record<keyof FormState, string>>;

/** Client-side validation that mirrors the API rules. */
export function validateDatasetForm(form: FormState, t: (key: TranslationKey) => string): Errors {
  const errors: Errors = {};
  if (!form.name.trim()) errors.name = t('validation.required');
  else if (form.name.trim().length > 60) errors.name = t('validation.max60');
  if (form.description.length > 500) errors.description = t('validation.max500');
  const values = parseValues(form.values);
  if (!values) errors.values = t('validation.values');
  else if (values.length < 2 || values.length > 200) errors.values = t('validation.valuesCount');
  return errors;
}

/** Form to create a new dataset or edit an existing one (POST / PUT). */
export function DatasetFormPage() {
  const { id } = useParams();
  const editing = id !== undefined;
  const t = useT();
  const { token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const prefill = location.state as { values?: number[]; distribution?: DatasetDistribution } | null;

  const [form, setForm] = useState<FormState>({
    name: '',
    description: '',
    distribution: prefill?.distribution ?? 'random',
    size: prefill?.values?.length ?? 20,
    values: (prefill?.values ?? generateValues(20, 'random')).join(', '),
    isPublic: true,
  });
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(editing);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!editing) return;
    api.dataset(id, token)
      .then((d) => {
        setForm({
          name: d.name, description: d.description, distribution: d.distribution,
          size: d.size, values: (d.values ?? []).join(', '), isPublic: d.isPublic,
        });
      })
      .catch((e: ApiError) => setServerError(e))
      .finally(() => setLoading(false));
  }, [editing, id, token]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const generate = () => {
    if (form.distribution === 'custom') return;
    set('values', generateValues(form.size, form.distribution as Distribution).join(', '));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found = validateDatasetForm(form, t);
    setErrors(found);
    setServerError(null);
    if (Object.keys(found).length) return;
    setSubmitting(true);
    const input = {
      name: form.name.trim(),
      description: form.description.trim(),
      distribution: form.distribution,
      values: parseValues(form.values)!,
      isPublic: form.isPublic,
    };
    try {
      const saved = editing ? await api.updateDataset(Number(id), input, token) : await api.createDataset(input, token);
      navigate(`/datasets/${saved.id}`);
    } catch (err) {
      const apiError = err as ApiError;
      setServerError(apiError);
      if (apiError.details) setErrors(apiError.details as Errors);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loading />;

  const field = (key: keyof FormState) => ({
    id: `dataset-${key}`,
    'aria-invalid': errors[key] ? true : undefined,
    'aria-describedby': errors[key] ? `dataset-${key}-error` : undefined,
  });
  const fieldError = (key: keyof FormState) =>
    errors[key] && <span id={`dataset-${key}-error`} className="field-error">{errors[key]}</span>;

  return (
    <>
      <PageHeader title={t(editing ? 'datasets.editTitle' : 'datasets.newTitle')} intro={t('datasets.formIntro')} />
      <ErrorMessage error={serverError} />
      <form className="panel form" onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="dataset-name">{t('common.name')} *</label>
          <input {...field('name')} required maxLength={60} value={form.name} onChange={(e) => set('name', e.target.value)} />
          {fieldError('name')}
        </div>
        <div className="field">
          <label htmlFor="dataset-description">{t('common.description')}</label>
          <textarea {...field('description')} rows={3} maxLength={500} value={form.description} onChange={(e) => set('description', e.target.value)} />
          {fieldError('description')}
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="dataset-distribution">{t('common.distribution')}</label>
            <select {...field('distribution')} value={form.distribution} onChange={(e) => set('distribution', e.target.value as DatasetDistribution)}>
              {DATASET_DISTRIBUTIONS.map((d) => <option key={d} value={d}>{t(`distribution.${d}` as TranslationKey)}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="dataset-size">{t('common.size')}</label>
            <input {...field('size')} type="number" min={2} max={200} value={form.size}
              onChange={(e) => set('size', Math.min(200, Math.max(2, Number(e.target.value) || 2)))} />
          </div>
          <button type="button" className="button align-end" onClick={generate} disabled={form.distribution === 'custom' || !DISTRIBUTIONS.includes(form.distribution as Distribution)}>
            ↻ {t('datasets.generate')}
          </button>
        </div>
        <div className="field">
          <label htmlFor="dataset-values">{t('datasets.values')} *</label>
          <textarea {...field('values')} rows={4} value={form.values} onChange={(e) => {
            set('values', e.target.value);
            set('distribution', 'custom');
          }} />
          <span className="hint">{t('datasets.valuesHint')}</span>
          {fieldError('values')}
        </div>
        <label className="checkbox">
          <input type="checkbox" checked={form.isPublic} onChange={(e) => set('isPublic', e.target.checked)} />
          {t('datasets.makePublic')}
        </label>
        <div className="button-row">
          <button type="submit" className="button button-primary" disabled={submitting}>
            {submitting ? t('common.saving') : t(editing ? 'common.saveChanges' : 'datasets.create')}
          </button>
          <button type="button" className="button button-ghost" onClick={() => navigate(-1)}>{t('common.cancel')}</button>
        </div>
      </form>
    </>
  );
}
