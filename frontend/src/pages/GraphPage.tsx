import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { generateGraph, GRAPH_ALGORITHMS, recordGraph, totalWeight, type GraphAlgorithm } from '@/algorithms/graph';
import { PageHeader, Stat } from '@/components/common';
import { PlayerControls } from '@/components/PlayerControls';
import { GraphView } from '@/components/views';
import { usePlayer } from '@/hooks/usePlayer';
import { algorithmName, useT } from '@/i18n';
import { useSettings } from '@/settings/SettingsProvider';

const isAlgorithm = (v: string | null): v is GraphAlgorithm => GRAPH_ALGORITHMS.includes(v as GraphAlgorithm);

/** Traversals, shortest paths and minimum spanning trees on a random weighted graph. */
export function GraphPage() {
  const t = useT();
  const { settings } = useSettings();
  const [params] = useSearchParams();
  const [algorithm, setAlgorithm] = useState<GraphAlgorithm>(isAlgorithm(params.get('algorithm')) ? (params.get('algorithm') as GraphAlgorithm) : 'dijkstra');
  const [nodeCount, setNodeCount] = useState(12);
  const [graph, setGraph] = useState(() => generateGraph(12));
  const [start, setStart] = useState(0);
  const [speed, setSpeed] = useState(Math.min(settings.speed, 4));

  const frames = useMemo(() => recordGraph(algorithm, graph, start), [algorithm, graph, start]);
  const player = usePlayer(frames.length, speed, frames);
  const frame = frames[player.index];

  return (
    <>
      <PageHeader title={t('graphs.title')} intro={t('graphs.intro')} />
      <section className="panel controls">
        <label>
          {t('common.algorithm')}
          <select value={algorithm} onChange={(e) => setAlgorithm(e.target.value as GraphAlgorithm)}>
            {GRAPH_ALGORITHMS.map((a) => <option key={a} value={a}>{algorithmName(t, a)}</option>)}
          </select>
        </label>
        <label>
          {t('graphs.nodes')}: {nodeCount}
          <input type="range" min={5} max={20} value={nodeCount} onChange={(e) => {
            const n = Number(e.target.value);
            setNodeCount(n);
            setGraph(generateGraph(n));
            setStart(0);
          }} />
        </label>
        <label>
          {t('graphs.start')}
          <select value={start} onChange={(e) => setStart(Number(e.target.value))}>
            {graph.nodes.map((n) => <option key={n.id} value={n.id}>{n.id}</option>)}
          </select>
        </label>
        <button type="button" className="button" onClick={() => { setGraph(generateGraph(nodeCount)); setStart(0); }}>↻ {t('graphs.newGraph')}</button>
      </section>

      <section className="panel stage">
        <GraphView graph={graph} frame={frame} start={start} onNodeClick={setStart} />
        <ul className="legend">
          <li><span className="swatch frontier" />{t('graphs.legend.frontier')}</li>
          <li><span className="swatch current" />{t('graphs.legend.current')}</li>
          <li><span className="swatch done" />{t('graphs.legend.done')}</li>
          <li><span className="swatch tree-swatch" />{t(algorithm === 'prim' ? 'graphs.legend.mst' : 'graphs.legend.tree')}</li>
        </ul>
        <PlayerControls player={player} length={frames.length} speed={speed} onSpeedChange={setSpeed} />
        <div className="stats">
          <Stat label={t('graphs.order')} value={frame.order.join(' → ') || '–'} />
          <Stat label={t('graphs.treeWeight')} value={totalWeight(graph, frame.treeEdges)} />
        </div>
        <p className="muted">{t('graphs.hint')}</p>
      </section>
    </>
  );
}
