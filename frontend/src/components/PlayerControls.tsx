import type { Player } from '@/hooks/usePlayer';
import { useT } from '@/i18n';

interface Props {
  player: Player;
  length: number;
  speed: number;
  onSpeedChange: (speed: number) => void;
}

/** Play/pause, step and speed controls for an animation. */
export function PlayerControls({ player, length, speed, onSpeedChange }: Props) {
  const t = useT();
  return (
    <div className="player">
      <div className="player-buttons">
        <button type="button" className="icon-button" onClick={player.reset} aria-label={t('player.reset')} title={t('player.reset')}>⏮</button>
        <button type="button" className="icon-button" onClick={() => player.step(-1)} aria-label={t('player.back')} title={t('player.back')}>◀</button>
        <button type="button" className="button button-primary play" onClick={player.toggle}>
          {player.playing ? `❚❚ ${t('player.pause')}` : `▶ ${t(player.atEnd && player.index > 0 ? 'player.replay' : 'player.play')}`}
        </button>
        <button type="button" className="icon-button" onClick={() => player.step(1)} aria-label={t('player.forward')} title={t('player.forward')}>▶</button>
        <button type="button" className="icon-button" onClick={() => player.seek(length - 1)} aria-label={t('player.end')} title={t('player.end')}>⏭</button>
      </div>
      <label className="player-progress">
        <span className="sr-only">{t('player.progress')}</span>
        <input
          type="range"
          min={0}
          max={Math.max(0, length - 1)}
          value={player.index}
          onChange={(e) => {
            player.pause();
            player.seek(Number(e.target.value));
          }}
        />
        <span className="muted">{t('player.step', { current: player.index + 1, total: length })}</span>
      </label>
      <label className="player-speed">
        <span>{t('player.speed')}</span>
        <input type="range" min={1} max={10} value={speed} onChange={(e) => onSpeedChange(Number(e.target.value))} />
        <span className="muted">{speed}</span>
      </label>
    </div>
  );
}
