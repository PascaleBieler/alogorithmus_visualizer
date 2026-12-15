import { describe, expect, it } from 'vitest';
import { createRandom, DISTRIBUTIONS, generateValues, parseValues } from '@/algorithms/data';
import { recordSort, SORTING_ALGORITHMS } from '@/algorithms/sorting';
import { recordSearch } from '@/algorithms/searching';
import { createGrid, findPath, generateMaze, neighbours, PATHFINDING_ALGORITHMS, randomObstacles } from '@/algorithms/pathfinding';
import { generateGraph, GRAPH_ALGORITHMS, reachable, recordGraph, totalWeight } from '@/algorithms/graph';
import { buildTree, height, layoutTree, remove, searchPath, traverse } from '@/algorithms/tree';
import { MinHeap } from '@/algorithms/heap';

describe('data generation', () => {
  it('is deterministic for a seed and respects distributions', () => {
    expect(generateValues(10, 'random', createRandom(1))).toEqual(generateValues(10, 'random', createRandom(1)));
    const sorted = generateValues(20, 'sorted', createRandom(2));
    expect(sorted).toEqual([...sorted].sort((a, b) => a - b));
    const reversed = generateValues(20, 'reversed', createRandom(2));
    expect(reversed).toEqual([...reversed].sort((a, b) => b - a));
    expect(new Set(generateValues(50, 'few-unique', createRandom(3))).size).toBeLessThanOrEqual(4);
    for (const d of DISTRIBUTIONS) expect(generateValues(15, d)).toHaveLength(15);
  });

  it('parses value lists', () => {
    expect(parseValues('3, 1 2;4')).toEqual([3, 1, 2, 4]);
    expect(parseValues('3, x')).toBeNull();
    expect(parseValues('')).toBeNull();
    expect(parseValues('1000')).toBeNull();
  });
});

describe('sorting', () => {
  it.each(SORTING_ALGORITHMS)('%s sorts every distribution', (algorithm) => {
    for (const d of DISTRIBUTIONS) {
      const input = generateValues(30, d, createRandom(42));
      const frames = recordSort(algorithm, input);
      const last = frames[frames.length - 1];
      expect(last.values).toEqual([...input].sort((a, b) => a - b));
      expect(last.sorted).toHaveLength(30);
      expect(frames[0].values).toEqual(input);
    }
  });

  it('counts comparisons and swaps', () => {
    const frames = recordSort('bubble-sort', [3, 2, 1]);
    const last = frames[frames.length - 1];
    expect(last.comparisons).toBe(3);
    expect(last.swaps).toBe(3);
    expect(recordSort('bubble-sort', [1, 2, 3]).at(-1)!.swaps).toBe(0);
  });
});

describe('searching', () => {
  const values = [1, 3, 5, 7, 9, 11, 13];
  it('finds values with linear and binary search', () => {
    expect(recordSearch('linear-search', values, 9).at(-1)).toMatchObject({ current: 4, found: true, steps: 5 });
    const binary = recordSearch('binary-search', values, 13);
    expect(binary.at(-1)).toMatchObject({ current: 6, found: true });
    expect(binary.length).toBeLessThanOrEqual(3);
  });
  it('reports missing values', () => {
    expect(recordSearch('binary-search', values, 4).at(-1)).toMatchObject({ found: false, done: true });
    expect(recordSearch('linear-search', values, 4).at(-1)).toMatchObject({ found: false, done: true });
  });
});

describe('pathfinding', () => {
  it('finds shortest paths on an open grid', () => {
    const grid = createGrid(9, 15);
    const expected = Math.abs((grid.end % 15) - (grid.start % 15));
    for (const algorithm of ['breadth-first-search', 'dijkstra', 'a-star'] as const) {
      const result = findPath(algorithm, grid);
      expect(result.path[0]).toBe(grid.start);
      expect(result.path.at(-1)).toBe(grid.end);
      expect(result.cost).toBe(expected);
    }
  });

  it('every algorithm returns a connected path through walls', () => {
    const grid = randomObstacles(createGrid(15, 25), 0.2, 0.1, 7);
    for (const algorithm of PATHFINDING_ALGORITHMS) {
      const { path } = findPath(algorithm, grid);
      for (let i = 1; i < path.length; i++) expect(neighbours(grid, path[i - 1])).toContain(path[i]);
    }
  });

  it('prefers cheaper paths around weights with Dijkstra', () => {
    const grid = randomObstacles(createGrid(11, 21), 0, 0.35, 3);
    expect(findPath('dijkstra', grid).cost).toBeLessThanOrEqual(findPath('breadth-first-search', grid).cost);
    expect(findPath('a-star', grid).cost).toBe(findPath('dijkstra', grid).cost);
  });

  it('returns no path when the goal is unreachable', () => {
    const grid = createGrid(5, 10);
    const cells = grid.cells.map((c, i) => (i % 10 === 5 ? 'wall' : c));
    expect(findPath('a-star', { ...grid, cells }).path).toEqual([]);
  });

  it('generates solvable mazes', () => {
    const maze = generateMaze(createGrid(21, 41), 11);
    expect(maze.cells.filter((c) => c === 'wall').length).toBeGreaterThan(100);
    expect(findPath('breadth-first-search', maze).path.length).toBeGreaterThan(0);
  });
});

describe('graphs', () => {
  const graph = generateGraph(10, 5);
  it('generates connected graphs', () => {
    expect(graph.nodes).toHaveLength(10);
    expect(reachable(graph, 0).size).toBe(10);
  });

  it.each(GRAPH_ALGORITHMS)('%s visits every node', (algorithm) => {
    const frames = recordGraph(algorithm, graph, 0);
    const last = frames.at(-1)!;
    expect(new Set(last.order).size).toBe(10);
    expect(last.treeEdges).toHaveLength(9);
  });

  it('Prim builds a spanning tree not heavier than BFS', () => {
    const prim = recordGraph('prim', graph).at(-1)!;
    const bfs = recordGraph('breadth-first-search', graph).at(-1)!;
    expect(totalWeight(graph, prim.treeEdges)).toBeLessThanOrEqual(totalWeight(graph, bfs.treeEdges));
  });

  it('Dijkstra distances are not larger than any direct edge', () => {
    const last = recordGraph('dijkstra', graph, 0).at(-1)!;
    for (const e of graph.edges) {
      expect(Math.abs(last.distances[e.a]! - last.distances[e.b]!)).toBeLessThanOrEqual(e.weight);
    }
  });
});

describe('trees', () => {
  const root = buildTree([50, 30, 70, 20, 40, 60, 80]);
  it('traverses in all orders', () => {
    expect(traverse(root, 'inorder-traversal')).toEqual([20, 30, 40, 50, 60, 70, 80]);
    expect(traverse(root, 'preorder-traversal')).toEqual([50, 30, 20, 40, 70, 60, 80]);
    expect(traverse(root, 'postorder-traversal')).toEqual([20, 40, 30, 60, 80, 70, 50]);
    expect(traverse(root, 'level-order-traversal')).toEqual([50, 30, 70, 20, 40, 60, 80]);
  });
  it('searches, removes and lays out', () => {
    expect(searchPath(root, 60)).toEqual({ path: [50, 70, 60], found: true });
    expect(searchPath(root, 65).found).toBe(false);
    expect(traverse(remove(root, 50), 'inorder-traversal')).toEqual([20, 30, 40, 60, 70, 80]);
    expect(traverse(remove(remove(root, 20), 30), 'inorder-traversal')).toEqual([40, 50, 60, 70, 80]);
    expect(height(root)).toBe(3);
    expect(layoutTree(root).find((n) => n.key === 50)).toMatchObject({ x: 3, y: 0, parent: null });
  });
});

describe('min heap', () => {
  it('pops in priority order', () => {
    const heap = new MinHeap<string>();
    [['c', 3], ['a', 1], ['b', 2], ['a2', 1]].forEach(([v, p]) => heap.push(v as string, p as number));
    expect([heap.pop(), heap.pop(), heap.pop(), heap.pop(), heap.pop()]).toEqual(['a', 'a2', 'b', 'c', undefined]);
  });
});
