import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { DISTRIBUTIONS, type Distribution } from '@/algorithms/data';
import { SORTING_ALGORITHMS, type SortingAlgorithm } from '@/algorithms/sorting';
import { ErrorMessage, PageHeader, StatusMessage } from '@/components/common';
import { algorithmName, formatDate, useT, type TranslationKey } from '@/i18n';
import { useSettings } from '@/settings/SettingsProvider';
import { createPreset, deletePreset, listPresets, updatePreset, type Preset, type PresetInput } from '@/storage/presets';

const emptyPreset = (): PresetInput => ({ name: '', algorithm: 'quick-sort', size: 30, distribution: 'random', speed: 5 });

/** CRUD management of visualizer presets stored locally in IndexedDB. */
export function PresetsPage() {
  const t = useT();
  const { settings } = useSettings();
  const [presets, setPresets] = useState<Preset[]>([]);
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState<PresetInput>(emptyPreset);
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(() => {
    listPresets().then(setPresets).catch((e: Error) => setError(e.message));
  }, []);
  useEffect(refresh, [refresh]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError(t('validation.required'));
      return;
    }
    setError(null);
    const input = { ...form, name: form.name.trim() };
    if (editing === null) await createPreset(input);
    else await updatePreset(editing, input);
    setMessage(t(editing === null ? 'presets.saved' : 'presets.updated', { name: input.name }));
    setEditing(null);
    setForm(emptyPreset());
    refresh();
  };

  const edit = (p: Preset) => {
    setEditing(p.id);
    setForm({ name: p.name, algorithm: p.algorithm, size: p.size, distribution: p.distribution, speed: p.speed });
  };

  const remove = async (p: Preset) => {
    await deletePreset(p.id);
    setMessage(t('presets.deleted', { name: p.name }));
    if (editing === p.id) {
      setEditing(null);
      setForm(emptyPreset());
    }
    refresh();
  };

  return (
    <>
      <PageHeader title={t('presets.title')} intro={t('presets.intro')} />
      <div className="grid-2 grid-wide-left">
        <section className="panel">
          <h2>{t('presets.list')}</h2>
          {message && <StatusMessage>{message}</StatusMessage>}
          {presets.length === 0 ? (
            <p className="muted">{t('presets.empty')}</p>
          ) : (
            <ul className="preset-list">
              {presets.map((p) => (
                <li key={p.id} className={editing === p.id ? 'editing' : ''}>
                  <div>
                    <strong>{p.name}</strong>
                    <span className="muted">
                      {algorithmName(t, p.algorithm)} · n = {p.size} · {t(`distribution.${p.distribution}` as TranslationKey)} · {formatDate(settings.language, p.updatedAt)}
                    </span>
                  </div>
                  <div className="button-row">
                    <Link className="button button-small button-primary" to={`/sorting?preset=${p.id}`}>▶ {t('presets.open')}</Link>
                    <button type="button" className="button button-small" onClick={() => edit(p)}>{t('common.edit')}</button>
                    <button type="button" className="button button-small button-danger" onClick={() => remove(p)}>{t('common.delete')}</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <form className="panel form" onSubmit={submit}>
          <h2>{t(editing === null ? 'presets.createTitle' : 'presets.editTitle')}</h2>
          <ErrorMessage error={error} />
          <div className="field">
            <label htmlFor="preset-name">{t('common.name')} *</label>
            <input id="preset-name" value={form.name} maxLength={60} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="preset-algorithm">{t('common.algorithm')}</label>
            <select id="preset-algorithm" value={form.algorithm} onChange={(e) => setForm({ ...form, algorithm: e.target.value as SortingAlgorithm })}>
              {SORTING_ALGORITHMS.map((a) => <option key={a} value={a}>{algorithmName(t, a)}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="preset-size">{t('common.size')}: {form.size}</label>
            <input id="preset-size" type="range" min={5} max={100} value={form.size} onChange={(e) => setForm({ ...form, size: Number(e.target.value) })} />
          </div>
          <div className="field">
            <label htmlFor="preset-distribution">{t('common.distribution')}</label>
            <select id="preset-distribution" value={form.distribution} onChange={(e) => setForm({ ...form, distribution: e.target.value as Distribution })}>
              {DISTRIBUTIONS.map((d) => <option key={d} value={d}>{t(`distribution.${d}` as TranslationKey)}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="preset-speed">{t('player.speed')}: {form.speed}</label>
            <input id="preset-speed" type="range" min={1} max={10} value={form.speed} onChange={(e) => setForm({ ...form, speed: Number(e.target.value) })} />
          </div>
          <div className="button-row">
            <button type="submit" className="button button-primary">{t(editing === null ? 'common.save' : 'common.saveChanges')}</button>
            {editing !== null && (
              <button type="button" className="button button-ghost" onClick={() => { setEditing(null); setForm(emptyPreset()); }}>
                {t('common.cancel')}
              </button>
            )}
          </div>
        </form>
      </div>
    </>
  );
}
