import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { createRandom, generateValues, randomInt } from '@/algorithms/data';
import { recordSearch, SEARCH_ALGORITHMS, type SearchAlgorithm } from '@/algorithms/searching';
import { PageHeader, Stat, StatusMessage } from '@/components/common';
import { PlayerControls } from '@/components/PlayerControls';
import { ArrayView } from '@/components/views';
import { usePlayer } from '@/hooks/usePlayer';
import { algorithmName, useT } from '@/i18n';
import { useSettings } from '@/settings/SettingsProvider';

const isSearch = (v: string | null): v is SearchAlgorithm => SEARCH_ALGORITHMS.includes(v as SearchAlgorithm);

/** Linear vs. binary search on a sorted array. */
export function SearchingPage() {
  const t = useT();
  const { settings } = useSettings();
  const [params] = useSearchParams();
  const [algorithm, setAlgorithm] = useState<SearchAlgorithm>(isSearch(params.get('algorithm')) ? (params.get('algorithm') as SearchAlgorithm) : 'binary-search');
  const [size, setSize] = useState(24);
  const [values, setValues] = useState(() => [...new Set(generateValues(24, 'sorted', createRandom(), 99))]);
  const [target, setTarget] = useState(() => values[Math.floor(values.length * 0.7)]);
  const [speed, setSpeed] = useState(Math.min(settings.speed, 4));

  const frames = useMemo(
    () => [{ current: -1, eliminated: [], found: false, done: false, steps: 0 }, ...recordSearch(algorithm, values, target)],
    [algorithm, values, target],
  );
  const player = usePlayer(frames.length, speed, frames);
  const frame = frames[player.index];

  const regenerate = (nextSize = size) => {
    const next = [...new Set(generateValues(nextSize, 'sorted', createRandom(), 99))];
    setValues(next);
    setTarget(next[randomInt(createRandom(), 0, next.length - 1)]);
  };

  let result = t('searching.ready');
  if (frame?.done) result = frame.found ? t('searching.found', { index: frame.current, steps: frame.steps }) : t('searching.notFound', { steps: frame.steps });

  return (
    <>
      <PageHeader title={t('searching.title')} intro={t('searching.intro')} />
      <section className="panel controls">
        <label>
          {t('common.algorithm')}
          <select value={algorithm} onChange={(e) => setAlgorithm(e.target.value as SearchAlgorithm)}>
            {SEARCH_ALGORITHMS.map((a) => <option key={a} value={a}>{algorithmName(t, a)}</option>)}
          </select>
        </label>
        <label>
          {t('common.size')}: {size}
          <input type="range" min={8} max={48} value={size} onChange={(e) => {
            setSize(Number(e.target.value));
            regenerate(Number(e.target.value));
          }} />
        </label>
        <label>
          {t('searching.target')}
          <input type="number" min={1} max={99} value={target} onChange={(e) => setTarget(Number(e.target.value))} />
        </label>
        <button type="button" className="button" onClick={() => regenerate()}>↻ {t('common.shuffle')}</button>
      </section>
      <section className="panel stage">
        <ArrayView values={values} frame={frame} target={target} />
        <StatusMessage>{result}</StatusMessage>
        <PlayerControls player={player} length={frames.length} speed={speed} onSpeedChange={setSpeed} />
        <div className="stats">
          <Stat label={t('stats.steps')} value={frame.steps} />
          <Stat label={t('stats.elements')} value={values.length} />
          <Stat label={t('searching.maxSteps')} value={algorithm === 'binary-search' ? Math.ceil(Math.log2(values.length + 1)) : values.length} />
        </div>
      </section>
      <section className="panel">
        <h2>{t('searching.howTitle')}</h2>
        <p>{t(algorithm === 'binary-search' ? 'searching.howBinary' : 'searching.howLinear')}</p>
      </section>
    </>
  );
}
