import { createRandom, randomInt } from './data';
import { MinHeap } from './heap';

export const GRAPH_ALGORITHMS = ['breadth-first-search', 'depth-first-search', 'dijkstra', 'prim'] as const;
export type GraphAlgorithm = (typeof GRAPH_ALGORITHMS)[number];

export interface GraphNode { id: number; x: number; y: number }
export interface GraphEdge { a: number; b: number; weight: number }
export interface Graph { nodes: GraphNode[]; edges: GraphEdge[] }

export type NodeState = 'idle' | 'frontier' | 'current' | 'done';

export interface GraphFrame {
  nodes: NodeState[];
  activeEdges: number[];
  treeEdges: number[];
  distances: (number | null)[];
  order: number[];
}

/** Generates a connected, planar-looking random graph by linking every node to its nearest neighbours. */
export function generateGraph(count: number, seed?: number, width = 600, height = 400): Graph {
  const random = createRandom(seed);
  const nodes: GraphNode[] = [];
  const margin = 40;
  for (let tries = 0; nodes.length < count && tries < count * 200; tries++) {
    const x = randomInt(random, margin, width - margin);
    const y = randomInt(random, margin, height - margin);
    if (nodes.every((n) => Math.hypot(n.x - x, n.y - y) > 70)) nodes.push({ id: nodes.length, x, y });
  }
  const dist = (a: GraphNode, b: GraphNode) => Math.hypot(a.x - b.x, a.y - b.y);
  const key = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const edges = new Map<string, GraphEdge>();
  const addEdge = (a: GraphNode, b: GraphNode) => {
    if (!edges.has(key(a.id, b.id))) edges.set(key(a.id, b.id), { a: a.id, b: b.id, weight: Math.max(1, Math.round(dist(a, b) / 20)) });
  };
  for (const node of nodes) {
    [...nodes].filter((n) => n !== node).sort((p, q) => dist(node, p) - dist(node, q)).slice(0, 2).forEach((n) => addEdge(node, n));
  }
  // Join disconnected components through their closest node pair.
  for (;;) {
    const component = reachable({ nodes, edges: [...edges.values()] }, 0);
    if (component.size === nodes.length) break;
    let best: [GraphNode, GraphNode] | null = null;
    for (const a of nodes.filter((n) => component.has(n.id))) {
      for (const b of nodes.filter((n) => !component.has(n.id))) {
        if (!best || dist(a, b) < dist(best[0], best[1])) best = [a, b];
      }
    }
    addEdge(best![0], best![1]);
  }
  return { nodes, edges: [...edges.values()] };
}

/** Returns the ids of all nodes reachable from `start`. */
export function reachable(graph: Graph, start: number): Set<number> {
  const adj = adjacency(graph);
  const seen = new Set([start]);
  const queue = [start];
  while (queue.length) {
    const current = queue.shift()!;
    for (const { node } of adj[current] ?? []) {
      if (!seen.has(node)) {
        seen.add(node);
        queue.push(node);
      }
    }
  }
  return seen;
}

/** Builds an adjacency list with the edge index of every connection, sorted by neighbour id. */
export function adjacency(graph: Graph): { node: number; edge: number; weight: number }[][] {
  const list: { node: number; edge: number; weight: number }[][] = graph.nodes.map(() => []);
  graph.edges.forEach((e, edge) => {
    list[e.a].push({ node: e.b, edge, weight: e.weight });
    list[e.b].push({ node: e.a, edge, weight: e.weight });
  });
  list.forEach((l) => l.sort((p, q) => p.node - q.node));
  return list;
}

/** Records the steps of a graph algorithm starting at `start` as animation frames. */
export function recordGraph(algorithm: GraphAlgorithm, graph: Graph, start = 0): GraphFrame[] {
  const adj = adjacency(graph);
  const nodes: NodeState[] = graph.nodes.map(() => 'idle');
  const distances: (number | null)[] = graph.nodes.map(() => null);
  const treeEdges: number[] = [];
  const order: number[] = [];
  const frames: GraphFrame[] = [];
  const snap = (activeEdges: number[] = []) =>
    frames.push({ nodes: [...nodes], activeEdges, treeEdges: [...treeEdges], distances: [...distances], order: [...order] });

  const visit = (node: number) => {
    nodes[node] = 'current';
    order.push(node);
  };

  distances[start] = 0;
  nodes[start] = 'frontier';
  snap();

  if (algorithm === 'breadth-first-search' || algorithm === 'depth-first-search') {
    const parentEdge = new Map<number, number>();
    const frontier = [start];
    const seen = new Set([start]);
    while (frontier.length) {
      const current = algorithm === 'breadth-first-search' ? frontier.shift()! : frontier.pop()!;
      if (nodes[current] === 'done') continue;
      visit(current);
      if (parentEdge.has(current)) treeEdges.push(parentEdge.get(current)!);
      snap();
      const edges: number[] = [];
      const next = algorithm === 'depth-first-search' ? [...adj[current]].reverse() : adj[current];
      for (const { node, edge } of next) {
        if (nodes[node] === 'done' || node === current) continue;
        if (algorithm === 'breadth-first-search' && seen.has(node)) continue;
        seen.add(node);
        parentEdge.set(node, edge);
        nodes[node] = 'frontier';
        distances[node] = distances[current]! + 1;
        frontier.push(node);
        edges.push(edge);
      }
      if (edges.length) snap(edges);
      nodes[current] = 'done';
    }
  } else {
    const parentEdge = new Map<number, number>();
    const best = graph.nodes.map(() => Infinity);
    best[start] = 0;
    const heap = new MinHeap<number>();
    heap.push(start, 0);
    while (heap.size) {
      const current = heap.pop()!;
      if (nodes[current] === 'done') continue;
      visit(current);
      if (parentEdge.has(current)) treeEdges.push(parentEdge.get(current)!);
      snap();
      const edges: number[] = [];
      for (const { node, edge, weight } of adj[current]) {
        if (nodes[node] === 'done') continue;
        const candidate = algorithm === 'dijkstra' ? best[current] + weight : weight;
        if (candidate < best[node]) {
          best[node] = candidate;
          parentEdge.set(node, edge);
          nodes[node] = 'frontier';
          if (algorithm === 'dijkstra') distances[node] = candidate;
          heap.push(node, candidate);
          edges.push(edge);
        }
      }
      if (edges.length) snap(edges);
      nodes[current] = 'done';
    }
    if (algorithm === 'prim') distances.fill(null);
  }
  snap();
  return frames;
}

/** Sum of the weights of the given edges, e.g. the cost of a spanning tree. */
export function totalWeight(graph: Graph, edgeIndices: number[]): number {
  return edgeIndices.reduce((sum, i) => sum + graph.edges[i].weight, 0);
}
