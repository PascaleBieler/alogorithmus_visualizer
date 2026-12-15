import { useMemo, useState } from 'react';
import { DISTRIBUTIONS, generateValues, type Distribution } from '@/algorithms/data';
import { recordSort, SORTING_ALGORITHMS, type SortingAlgorithm } from '@/algorithms/sorting';
import { PageHeader, Stat, StatusMessage } from '@/components/common';
import { PlayerControls } from '@/components/PlayerControls';
import { BarView } from '@/components/views';
import { usePlayer } from '@/hooks/usePlayer';
import { algorithmName, formatNumber, useT, type TranslationKey } from '@/i18n';
import { useSettings } from '@/settings/SettingsProvider';

/** Two sorting algorithms race on the same input. */
export function ComparePage() {
  const t = useT();
  const { settings } = useSettings();
  const [left, setLeft] = useState<SortingAlgorithm>('bubble-sort');
  const [right, setRight] = useState<SortingAlgorithm>('merge-sort');
  const [size, setSize] = useState(40);
  const [distribution, setDistribution] = useState<Distribution>('random');
  const [values, setValues] = useState(() => generateValues(40, 'random'));
  const [speed, setSpeed] = useState(settings.speed);

  const leftFrames = useMemo(() => recordSort(left, values), [left, values]);
  const rightFrames = useMemo(() => recordSort(right, values), [right, values]);
  const length = Math.max(leftFrames.length, rightFrames.length);
  const player = usePlayer(length, speed, `${left}|${right}|${values.join(',')}`);

  const sides = [
    { algorithm: left, set: setLeft, frames: leftFrames },
    { algorithm: right, set: setRight, frames: rightFrames },
  ];
  const winner = leftFrames.length === rightFrames.length ? null : leftFrames.length < rightFrames.length ? left : right;

  const regenerate = (nextSize = size, nextDistribution = distribution) => setValues(generateValues(nextSize, nextDistribution));

  return (
    <>
      <PageHeader title={t('compare.title')} intro={t('compare.intro')} />
      <section className="panel controls">
        <label>
          {t('common.size')}: {size}
          <input type="range" min={10} max={80} value={size} onChange={(e) => {
            setSize(Number(e.target.value));
            regenerate(Number(e.target.value));
          }} />
        </label>
        <label>
          {t('common.distribution')}
          <select value={distribution} onChange={(e) => {
            setDistribution(e.target.value as Distribution);
            regenerate(size, e.target.value as Distribution);
          }}>
            {DISTRIBUTIONS.map((d) => <option key={d} value={d}>{t(`distribution.${d}` as TranslationKey)}</option>)}
          </select>
        </label>
        <button type="button" className="button" onClick={() => regenerate()}>↻ {t('common.shuffle')}</button>
      </section>

      <div className="grid-2">
        {sides.map((side, i) => {
          const frame = side.frames[Math.min(player.index, side.frames.length - 1)];
          const finished = player.index >= side.frames.length - 1;
          return (
            <section key={i} className={`panel stage${finished && player.index > 0 ? ' finished' : ''}`}>
              <label>
                <span className="sr-only">{t('common.algorithm')} {i + 1}</span>
                <select value={side.algorithm} onChange={(e) => side.set(e.target.value as SortingAlgorithm)}>
                  {SORTING_ALGORITHMS.map((a) => <option key={a} value={a}>{algorithmName(t, a)}</option>)}
                </select>
              </label>
              <BarView frame={frame} />
              <div className="stats">
                <Stat label={t('stats.comparisons')} value={formatNumber(settings.language, frame.comparisons)} />
                <Stat label={t('stats.swaps')} value={formatNumber(settings.language, frame.swaps)} />
                <Stat label={t('stats.frames')} value={formatNumber(settings.language, side.frames.length)} />
              </div>
            </section>
          );
        })}
      </div>
      <section className="panel">
        <PlayerControls player={player} length={length} speed={speed} onSpeedChange={setSpeed} />
        {player.atEnd && player.index > 0 && (
          <StatusMessage>{winner ? t('compare.winner', { name: algorithmName(t, winner) }) : t('compare.tie')}</StatusMessage>
        )}
      </section>
    </>
  );
}
