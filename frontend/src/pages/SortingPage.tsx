import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { createRandom, DISTRIBUTIONS, generateValues, type Distribution } from '@/algorithms/data';
import { recordSort, SORTING_ALGORITHMS, type SortingAlgorithm } from '@/algorithms/sorting';
import { api } from '@/api/endpoints';
import { useAuth } from '@/auth/AuthProvider';
import { ErrorMessage, PageHeader, Stat, StatusMessage } from '@/components/common';
import { PlayerControls } from '@/components/PlayerControls';
import { BarLegend, BarView } from '@/components/views';
import { usePlayer } from '@/hooks/usePlayer';
import { algorithmName, formatNumber, useT, type TranslationKey } from '@/i18n';
import { useSettings } from '@/settings/SettingsProvider';
import { createPreset, getPreset } from '@/storage/presets';

const isSorting = (v: string | null): v is SortingAlgorithm => SORTING_ALGORITHMS.includes(v as SortingAlgorithm);

/** Interactive visualisation of the sorting algorithms. */
export function SortingPage() {
  const t = useT();
  const { settings } = useSettings();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const [algorithm, setAlgorithm] = useState<SortingAlgorithm>(isSorting(params.get('algorithm')) ? (params.get('algorithm') as SortingAlgorithm) : 'quick-sort');
  const [size, setSize] = useState(30);
  const [distribution, setDistribution] = useState<Distribution>('random');
  const [speed, setSpeed] = useState(settings.speed);
  const [values, setValues] = useState(() => generateValues(30, 'random', createRandom()));
  const [source, setSource] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [presetName, setPresetName] = useState('');
  const [message, setMessage] = useState('');

  const datasetId = params.get('dataset');
  const presetId = params.get('preset');

  useEffect(() => {
    if (!datasetId) return;
    const controller = new AbortController();
    api.dataset(datasetId, token, controller.signal)
      .then((d) => {
        setValues(d.values ?? []);
        setSize(d.size);
        setSource(d.name);
        setError(null);
      })
      .catch((e: Error) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [datasetId, token]);

  useEffect(() => {
    if (!presetId) return;
    getPreset(Number(presetId)).then((p) => {
      if (!p) return setError(t('presets.notFound'));
      setAlgorithm(p.algorithm);
      setSize(p.size);
      setDistribution(p.distribution);
      setSpeed(p.speed);
      setValues(generateValues(p.size, p.distribution));
      setSource(p.name);
    });
  }, [presetId, t]);

  const frames = useMemo(() => recordSort(algorithm, values), [algorithm, values]);
  const player = usePlayer(frames.length, speed, frames);
  const frame = frames[player.index];

  const shuffle = (nextSize = size, nextDistribution = distribution) => {
    setValues(generateValues(nextSize, nextDistribution));
    setSource(null);
    if (datasetId || presetId) setParams({ algorithm });
  };

  const savePreset = async (e: FormEvent) => {
    e.preventDefault();
    const name = presetName.trim() || `${algorithmName(t, algorithm)} · ${size}`;
    await createPreset({ name, algorithm, size, distribution, speed });
    setPresetName('');
    setMessage(t('presets.saved', { name }));
  };

  return (
    <>
      <PageHeader title={t('sorting.title')} intro={t('sorting.intro')}>
        <Link className="button button-ghost" to={`/algorithms/${algorithm}`}>{t('common.details')}</Link>
      </PageHeader>

      <section className="panel controls" aria-label={t('common.settings')}>
        <label>
          {t('common.algorithm')}
          <select value={algorithm} onChange={(e) => setAlgorithm(e.target.value as SortingAlgorithm)}>
            {SORTING_ALGORITHMS.map((a) => <option key={a} value={a}>{algorithmName(t, a)}</option>)}
          </select>
        </label>
        <label>
          {t('common.size')}: {size}
          <input type="range" min={5} max={100} value={size} onChange={(e) => {
            const next = Number(e.target.value);
            setSize(next);
            shuffle(next);
          }} />
        </label>
        <label>
          {t('common.distribution')}
          <select value={distribution} onChange={(e) => {
            const next = e.target.value as Distribution;
            setDistribution(next);
            shuffle(size, next);
          }}>
            {DISTRIBUTIONS.map((d) => <option key={d} value={d}>{t(`distribution.${d}` as TranslationKey)}</option>)}
          </select>
        </label>
        <button type="button" className="button" onClick={() => shuffle()}>↻ {t('common.shuffle')}</button>
      </section>

      <ErrorMessage error={error} />
      {source && <StatusMessage>{t('sorting.source', { name: source })}</StatusMessage>}

      <section className="panel stage">
        <BarView frame={frame} showValues={settings.showValues} />
        <BarLegend />
        <PlayerControls player={player} length={frames.length} speed={speed} onSpeedChange={setSpeed} />
        <div className="stats">
          <Stat label={t('stats.comparisons')} value={formatNumber(settings.language, frame.comparisons)} />
          <Stat label={t('stats.swaps')} value={formatNumber(settings.language, frame.swaps)} />
          <Stat label={t('stats.elements')} value={values.length} />
          <Stat label={t('stats.frames')} value={formatNumber(settings.language, frames.length)} />
        </div>
      </section>

      <div className="grid-2">
        <form className="panel" onSubmit={savePreset}>
          <h2>{t('presets.saveTitle')}</h2>
          <p className="muted">{t('presets.saveHint')}</p>
          <div className="inline-form">
            <label className="grow">
              <span className="sr-only">{t('common.name')}</span>
              <input value={presetName} maxLength={60} placeholder={t('presets.namePlaceholder')} onChange={(e) => setPresetName(e.target.value)} />
            </label>
            <button type="submit" className="button">★ {t('common.save')}</button>
          </div>
          {message && <StatusMessage>{message}</StatusMessage>}
        </form>
        <div className="panel">
          <h2>{t('sorting.shareTitle')}</h2>
          <p className="muted">{t('sorting.shareHint')}</p>
          <button
            type="button"
            className="button"
            onClick={() => navigate('/datasets/new', { state: { values, distribution: source ? 'custom' : distribution } })}
          >
            ⇪ {t('sorting.saveDataset')}
          </button>
        </div>
      </div>
    </>
  );
}
