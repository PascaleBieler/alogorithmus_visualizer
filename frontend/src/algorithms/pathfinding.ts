import { createRandom } from './data';
import { MinHeap } from './heap';

export const PATHFINDING_ALGORITHMS = ['breadth-first-search', 'depth-first-search', 'dijkstra', 'a-star', 'greedy-best-first'] as const;
export type PathfindingAlgorithm = (typeof PATHFINDING_ALGORITHMS)[number];

export type Cell = 'empty' | 'wall' | 'weight';
export const WEIGHT_COST = 5;

export interface Grid {
  rows: number;
  cols: number;
  cells: Cell[];
  start: number;
  end: number;
}

export interface PathResult {
  visited: number[];
  path: number[];
  cost: number;
}

/** Creates an empty grid with start on the left and end on the right. */
export function createGrid(rows: number, cols: number): Grid {
  const mid = Math.floor(rows / 2);
  return {
    rows,
    cols,
    cells: Array<Cell>(rows * cols).fill('empty'),
    start: mid * cols + Math.floor(cols / 5),
    end: mid * cols + cols - 1 - Math.floor(cols / 5),
  };
}

/** Returns the walkable orthogonal neighbours of a cell. */
export function neighbours(grid: Grid, index: number): number[] {
  const r = Math.floor(index / grid.cols);
  const c = index % grid.cols;
  const result: number[] = [];
  if (r > 0) result.push(index - grid.cols);
  if (c < grid.cols - 1) result.push(index + 1);
  if (r < grid.rows - 1) result.push(index + grid.cols);
  if (c > 0) result.push(index - 1);
  return result.filter((n) => grid.cells[n] !== 'wall');
}

const costOf = (grid: Grid, index: number) => (grid.cells[index] === 'weight' ? WEIGHT_COST : 1);

function manhattan(grid: Grid, a: number, b: number) {
  return Math.abs(Math.floor(a / grid.cols) - Math.floor(b / grid.cols)) + Math.abs((a % grid.cols) - (b % grid.cols));
}

function buildPath(grid: Grid, parents: Map<number, number>, end: number): { path: number[]; cost: number } {
  if (end !== grid.start && !parents.has(end)) return { path: [], cost: 0 };
  const path = [end];
  let cost = 0;
  let current = end;
  while (current !== grid.start) {
    cost += costOf(grid, current);
    current = parents.get(current)!;
    path.push(current);
  }
  return { path: path.reverse(), cost };
}

/** Runs a pathfinding algorithm on the grid and returns the visit order and the found path. */
export function findPath(algorithm: PathfindingAlgorithm, grid: Grid): PathResult {
  const visited: number[] = [];
  const parents = new Map<number, number>();
  const seen = new Set<number>([grid.start]);

  if (algorithm === 'breadth-first-search' || algorithm === 'depth-first-search') {
    const frontier = [grid.start];
    while (frontier.length) {
      const current = algorithm === 'breadth-first-search' ? frontier.shift()! : frontier.pop()!;
      if (algorithm === 'depth-first-search' && visited.includes(current)) continue;
      visited.push(current);
      if (current === grid.end) break;
      const next = neighbours(grid, current);
      for (const n of algorithm === 'depth-first-search' ? next.reverse() : next) {
        if (algorithm === 'breadth-first-search' && seen.has(n)) continue;
        if (algorithm === 'depth-first-search' && visited.includes(n)) continue;
        seen.add(n);
        parents.set(n, current);
        frontier.push(n);
      }
    }
  } else {
    const dist = new Map<number, number>([[grid.start, 0]]);
    const closed = new Set<number>();
    const heap = new MinHeap<number>();
    heap.push(grid.start, 0);
    while (heap.size) {
      const current = heap.pop()!;
      if (closed.has(current)) continue;
      closed.add(current);
      visited.push(current);
      if (current === grid.end) break;
      for (const n of neighbours(grid, current)) {
        if (closed.has(n)) continue;
        const g = dist.get(current)! + costOf(grid, n);
        if (algorithm === 'greedy-best-first') {
          if (seen.has(n)) continue;
          seen.add(n);
          parents.set(n, current);
          heap.push(n, manhattan(grid, n, grid.end));
        } else if (g < (dist.get(n) ?? Infinity)) {
          dist.set(n, g);
          parents.set(n, current);
          heap.push(n, algorithm === 'a-star' ? g + manhattan(grid, n, grid.end) : g);
        }
      }
    }
  }
  return { visited, ...buildPath(grid, parents, grid.end) };
}

/** Places random walls (and optionally weights) on the grid, keeping start and end free. */
export function randomObstacles(grid: Grid, wallDensity: number, weightDensity = 0, seed?: number): Grid {
  const random = createRandom(seed);
  const cells = grid.cells.map((_, i): Cell => {
    if (i === grid.start || i === grid.end) return 'empty';
    const x = random();
    if (x < wallDensity) return 'wall';
    if (x < wallDensity + weightDensity) return 'weight';
    return 'empty';
  });
  return { ...grid, cells };
}

/** Generates a perfect maze with randomized depth-first search (cells at odd coordinates are rooms). */
export function generateMaze(grid: Grid, seed?: number): Grid {
  const random = createRandom(seed);
  const cells = Array<Cell>(grid.rows * grid.cols).fill('wall');
  const at = (r: number, c: number) => r * grid.cols + c;
  const stack: [number, number][] = [[1, 1]];
  cells[at(1, 1)] = 'empty';
  while (stack.length) {
    const [r, c] = stack[stack.length - 1];
    const options = ([[0, 2], [2, 0], [0, -2], [-2, 0]] as const)
      .map(([dr, dc]) => [r + dr, c + dc, dr, dc] as const)
      .filter(([nr, nc]) => nr > 0 && nc > 0 && nr < grid.rows - 1 && nc < grid.cols - 1 && cells[at(nr, nc)] === 'wall');
    if (!options.length) {
      stack.pop();
      continue;
    }
    const [nr, nc, dr, dc] = options[Math.floor(random() * options.length)];
    cells[at(r + dr / 2, c + dc / 2)] = 'empty';
    cells[at(nr, nc)] = 'empty';
    stack.push([nr, nc]);
  }
  const free = (index: number) => {
    cells[index] = 'empty';
    for (const n of [index + 1, index - 1, index + grid.cols, index - grid.cols]) {
      if (n >= 0 && n < cells.length && Math.abs((n % grid.cols) - (index % grid.cols)) <= 1) cells[n] = 'empty';
    }
  };
  free(grid.start);
  free(grid.end);
  return { ...grid, cells };
}
