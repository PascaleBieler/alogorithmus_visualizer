export interface Link { href: string; method?: string }
export type Links = Record<string, Link | undefined>;

export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  _links: Links;
}

export type Category = 'sorting' | 'searching' | 'pathfinding' | 'graph' | 'tree';

export interface Algorithm {
  id: string;
  name: string;
  category: Category;
  complexity: { best: string; average: string; worst: string; space: string };
  stable: boolean | null;
  inPlace: boolean | null;
  year: number | null;
  description: { en: string; de: string };
  _links: Links;
}

export interface EngineStatistics {
  engine: 'js' | 'wasm';
  runs: number;
  avgDurationMs: number;
  minDurationMs: number;
  avgInputSize: number;
  maxInputSize: number;
}

export interface AlgorithmStatistics {
  algorithmId: string;
  totalRuns: number;
  byEngine: EngineStatistics[];
  recentRuns: { engine: string; inputSize: number; durationMs: number; createdAt: string; username: string }[];
  _links: Links;
}

export type DatasetDistribution = 'random' | 'sorted' | 'reversed' | 'nearly-sorted' | 'few-unique' | 'custom';

export interface DatasetInput {
  name: string;
  description: string;
  distribution: DatasetDistribution;
  values: number[];
  isPublic: boolean;
}

export interface Dataset extends Omit<DatasetInput, 'values'> {
  id: number;
  size: number;
  owner: string;
  createdAt: string;
  updatedAt: string;
  values?: number[];
  _links: Links;
}

export interface RunInput {
  algorithmId: string;
  engine: 'js' | 'wasm';
  inputSize: number;
  durationMs: number;
  note?: string;
}

export interface Run extends Required<RunInput> {
  id: number;
  algorithmName: string;
  createdAt: string;
  _links: Links;
}

export interface User {
  id: number;
  username: string;
  createdAt: string;
  counts?: { datasets: number; runs: number };
  _links: Links;
}

export interface TokenResponse {
  token: string;
  tokenType: 'Bearer';
  expiresAt: string;
  user: { id: number; username: string };
}

export interface ApiRoot {
  name: string;
  version: string;
  _links: Links;
}
