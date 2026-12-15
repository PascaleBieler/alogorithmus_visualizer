import { useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  createGrid, findPath, generateMaze, PATHFINDING_ALGORITHMS, randomObstacles, WEIGHT_COST, type Cell, type Grid, type PathfindingAlgorithm,
} from '@/algorithms/pathfinding';
import { PageHeader, Stat, StatusMessage } from '@/components/common';
import { PlayerControls } from '@/components/PlayerControls';
import { usePlayer } from '@/hooks/usePlayer';
import { algorithmName, useT, type TranslationKey } from '@/i18n';
import { useSettings } from '@/settings/SettingsProvider';

const ROWS = 21;
const COLS = 41;
type Tool = 'wall' | 'weight' | 'erase' | 'start' | 'end';
const TOOLS: Tool[] = ['wall', 'weight', 'erase', 'start', 'end'];
const isAlgorithm = (v: string | null): v is PathfindingAlgorithm => PATHFINDING_ALGORITHMS.includes(v as PathfindingAlgorithm);

/** Grid pathfinding with drawable walls and weights. */
export function PathfindingPage() {
  const t = useT();
  const { settings } = useSettings();
  const [params] = useSearchParams();
  const [algorithm, setAlgorithm] = useState<PathfindingAlgorithm>(isAlgorithm(params.get('algorithm')) ? (params.get('algorithm') as PathfindingAlgorithm) : 'a-star');
  const [grid, setGrid] = useState<Grid>(() => randomObstacles(createGrid(ROWS, COLS), 0.22, 0.08));
  const [tool, setTool] = useState<Tool>('wall');
  const [speed, setSpeed] = useState(Math.max(settings.speed, 7));
  const drawing = useRef(false);

  const result = useMemo(() => findPath(algorithm, grid), [algorithm, grid]);
  const frames = result.visited.length + result.path.length + 1;
  const player = usePlayer(frames, speed, result);

  const visitedCount = Math.min(player.index, result.visited.length);
  const pathCount = Math.max(0, player.index - result.visited.length);
  const visited = useMemo(() => new Set(result.visited.slice(0, visitedCount)), [result, visitedCount]);
  const path = useMemo(() => new Set(result.path.slice(0, pathCount)), [result, pathCount]);
  const finished = player.index >= frames - 1;

  const paint = (index: number) => {
    setGrid((g) => {
      if (tool === 'start' || tool === 'end') {
        if (index === g.start || index === g.end) return g;
        const cells = [...g.cells];
        cells[index] = 'empty';
        return { ...g, cells, [tool]: index };
      }
      if (index === g.start || index === g.end) return g;
      const value: Cell = tool === 'erase' ? 'empty' : tool;
      if (g.cells[index] === value) return g;
      const cells = [...g.cells];
      cells[index] = value;
      return { ...g, cells };
    });
  };

  const cellClass = (index: number) => {
    if (index === grid.start) return 'start';
    if (index === grid.end) return 'end';
    if (path.has(index)) return 'path';
    const base = grid.cells[index] === 'empty' ? '' : grid.cells[index];
    return visited.has(index) ? `${base} visited` : base;
  };

  let status = t('pathfinding.ready', { visited: result.visited.length });
  if (finished) {
    status = result.path.length
      ? t('pathfinding.found', { length: result.path.length - 1, cost: result.cost, visited: result.visited.length })
      : t('pathfinding.noPath', { visited: result.visited.length });
  }

  return (
    <>
      <PageHeader title={t('pathfinding.title')} intro={t('pathfinding.intro', { cost: WEIGHT_COST })} />
      <section className="panel controls">
        <label>
          {t('common.algorithm')}
          <select value={algorithm} onChange={(e) => setAlgorithm(e.target.value as PathfindingAlgorithm)}>
            {PATHFINDING_ALGORITHMS.map((a) => <option key={a} value={a}>{algorithmName(t, a)}</option>)}
          </select>
        </label>
        <fieldset className="segmented">
          <legend>{t('pathfinding.tool')}</legend>
          {TOOLS.map((tl) => (
            <label key={tl} className={tool === tl ? 'active' : ''}>
              <input type="radio" name="tool" value={tl} checked={tool === tl} onChange={() => setTool(tl)} />
              {t(`pathfinding.tool.${tl}` as TranslationKey)}
            </label>
          ))}
        </fieldset>
        <div className="button-row">
          <button type="button" className="button" onClick={() => setGrid((g) => randomObstacles(g, 0.25, 0.1))}>{t('pathfinding.random')}</button>
          <button type="button" className="button" onClick={() => setGrid((g) => generateMaze(g))}>{t('pathfinding.maze')}</button>
          <button type="button" className="button button-ghost" onClick={() => setGrid((g) => ({ ...g, cells: g.cells.map(() => 'empty') }))}>{t('common.clear')}</button>
        </div>
      </section>

      <section className="panel stage">
        <div
          className="grid"
          style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}
          role="img"
          aria-label={t('pathfinding.gridLabel', { rows: ROWS, cols: COLS })}
          onPointerLeave={() => (drawing.current = false)}
          onPointerUp={() => (drawing.current = false)}
        >
          {grid.cells.map((_, i) => (
            <div
              key={i}
              className={`grid-cell ${cellClass(i)}`}
              onPointerDown={(e) => {
                e.preventDefault();
                drawing.current = true;
                player.reset();
                paint(i);
              }}
              onPointerEnter={() => drawing.current && tool !== 'start' && tool !== 'end' && paint(i)}
            />
          ))}
        </div>
        <ul className="legend">
          <li><span className="swatch start" />{t('pathfinding.legend.start')}</li>
          <li><span className="swatch end" />{t('pathfinding.legend.end')}</li>
          <li><span className="swatch wall" />{t('pathfinding.tool.wall')}</li>
          <li><span className="swatch weight" />{t('pathfinding.tool.weight')}</li>
          <li><span className="swatch visited" />{t('pathfinding.legend.visited')}</li>
          <li><span className="swatch path" />{t('pathfinding.legend.path')}</li>
        </ul>
        <StatusMessage>{status}</StatusMessage>
        <PlayerControls player={player} length={frames} speed={speed} onSpeedChange={setSpeed} />
        <div className="stats">
          <Stat label={t('stats.visited')} value={visitedCount} />
          <Stat label={t('stats.pathLength')} value={finished && result.path.length ? result.path.length - 1 : '–'} />
          <Stat label={t('stats.cost')} value={finished && result.path.length ? result.cost : '–'} />
        </div>
      </section>
    </>
  );
}
