import type { SortFrame } from '@/algorithms/sorting';
import type { SearchFrame } from '@/algorithms/searching';
import type { Graph, GraphFrame } from '@/algorithms/graph';
import { layoutTree, type TreeNode } from '@/algorithms/tree';
import { useT } from '@/i18n';

/** Bar chart of an array, coloured by the current sorting step. */
export function BarView({ frame, showValues, label }: { frame: SortFrame; showValues?: boolean; label?: string }) {
  const max = Math.max(...frame.values, 1);
  const sorted = new Set(frame.sorted);
  const t = useT();
  return (
    <div className="bars" role="img" aria-label={label ?? t('view.bars', { values: frame.values.join(', ') })}>
      {frame.values.map((value, i) => {
        let state = '';
        if (frame.swap?.includes(i)) state = 'swap';
        else if (frame.compare?.includes(i)) state = 'compare';
        else if (frame.pivot === i) state = 'pivot';
        else if (sorted.has(i)) state = 'sorted';
        return (
          <div key={i} className={`bar ${state}`} style={{ height: `${(value / max) * 100}%` }}>
            {showValues && frame.values.length <= 40 && <span>{value}</span>}
          </div>
        );
      })}
    </div>
  );
}

/** Legend for the bar colours. */
export function BarLegend() {
  const t = useT();
  return (
    <ul className="legend" aria-label={t('view.legend')}>
      <li><span className="swatch compare" />{t('view.compare')}</li>
      <li><span className="swatch swap" />{t('view.swap')}</li>
      <li><span className="swatch pivot" />{t('view.pivot')}</li>
      <li><span className="swatch sorted" />{t('view.sorted')}</li>
    </ul>
  );
}

/** Row of boxes for search algorithms. */
export function ArrayView({ values, frame, target }: { values: number[]; frame: SearchFrame | undefined; target: number }) {
  const eliminated = new Set(frame?.eliminated ?? []);
  return (
    <ol className="cells" aria-label={`target ${target}`}>
      {values.map((value, i) => {
        let state = '';
        if (frame?.current === i) state = frame.found ? 'found' : 'current';
        else if (eliminated.has(i)) state = 'eliminated';
        else if (frame?.low !== undefined && frame.high !== undefined && i >= frame.low && i <= frame.high) state = 'range';
        return (
          <li key={i} className={`cell ${state}`}>
            <span className="cell-value">{value}</span>
            <span className="cell-index">{i}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** SVG drawing of a weighted graph with node and edge states. */
export function GraphView({ graph, frame, onNodeClick, start }: {
  graph: Graph; frame?: GraphFrame; onNodeClick?: (id: number) => void; start: number;
}) {
  const t = useT();
  const active = new Set(frame?.activeEdges ?? []);
  const tree = new Set(frame?.treeEdges ?? []);
  return (
    <svg className="graph" viewBox="0 0 600 400" role="img" aria-label={t('view.graph', { nodes: graph.nodes.length, edges: graph.edges.length })}>
      {graph.edges.map((e, i) => {
        const a = graph.nodes[e.a];
        const b = graph.nodes[e.b];
        const cls = tree.has(i) ? 'tree' : active.has(i) ? 'active' : '';
        return (
          <g key={i} className={`edge ${cls}`}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
            <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 4}>{e.weight}</text>
          </g>
        );
      })}
      {graph.nodes.map((n) => {
        const state = frame?.nodes[n.id] ?? 'idle';
        const distance = frame?.distances[n.id];
        return (
          <g
            key={n.id}
            className={`node ${state}${n.id === start ? ' start' : ''}`}
            transform={`translate(${n.x} ${n.y})`}
            onClick={() => onNodeClick?.(n.id)}
            tabIndex={onNodeClick ? 0 : undefined}
            role={onNodeClick ? 'button' : undefined}
            aria-label={onNodeClick ? t('view.node', { id: n.id }) : undefined}
            onKeyDown={(e) => {
              if (onNodeClick && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onNodeClick(n.id);
              }
            }}
          >
            <circle r={17} />
            <text dy="5">{n.id}</text>
            {distance !== null && distance !== undefined && <text className="distance" dy="-24">{distance}</text>}
          </g>
        );
      })}
    </svg>
  );
}

/** SVG drawing of a binary search tree with highlighted keys. */
export function TreeView({ root, highlight, visited, found }: {
  root: TreeNode | null; highlight?: number; visited: number[]; found?: number;
}) {
  const t = useT();
  const nodes = layoutTree(root);
  const byKey = new Map(nodes.map((n) => [n.key, n]));
  const depth = Math.max(1, ...nodes.map((n) => n.y + 1));
  const width = Math.max(1, nodes.length) * 48 + 24;
  const height = depth * 70 + 20;
  const x = (rank: number) => rank * 48 + 36;
  const y = (level: number) => level * 70 + 34;
  const seen = new Set(visited);
  if (!root) return <p className="muted">{t('trees.empty')}</p>;
  return (
    <div className="tree-scroll">
      <svg className="tree" viewBox={`0 0 ${width} ${height}`} style={{ width, height }} role="img"
        aria-label={t('view.tree', { count: nodes.length })}>
        {nodes.filter((n) => n.parent !== null).map((n) => {
          const p = byKey.get(n.parent!)!;
          return <line key={`e${n.key}`} className="tree-edge" x1={x(p.x)} y1={y(p.y)} x2={x(n.x)} y2={y(n.y)} />;
        })}
        {nodes.map((n) => {
          const cls = n.key === found ? 'found' : n.key === highlight ? 'current' : seen.has(n.key) ? 'done' : '';
          return (
            <g key={n.key} className={`node ${cls}`} transform={`translate(${x(n.x)} ${y(n.y)})`}>
              <circle r={18} />
              <text dy="5">{n.key}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
