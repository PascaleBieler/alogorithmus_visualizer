import { apiFetch, query } from './client';
import type {
  Algorithm, AlgorithmStatistics, ApiRoot, Dataset, DatasetInput, Page, Run, RunInput, TokenResponse, User,
} from './types';

type Token = string | null | undefined;
type Signal = AbortSignal | undefined;

export interface AlgorithmFilter {
  category?: string; stable?: string; inPlace?: string; complexity?: string; q?: string; sort?: string; page?: number; pageSize?: number;
}
export interface DatasetFilter {
  distribution?: string; minSize?: string; maxSize?: string; owner?: string; q?: string; sort?: string; page?: number; pageSize?: number;
}
export interface RunFilter {
  algorithm?: string; engine?: string; minSize?: string; maxSize?: string; sort?: string; page?: number; pageSize?: number;
}

/** Typed wrappers for every endpoint of the Algorithmus Visualizer REST API. */
export const api = {
  root: (signal?: Signal) => apiFetch<ApiRoot>('/api', { signal }),

  register: (username: string, password: string) =>
    apiFetch<User>('/api/users', { method: 'POST', body: { username, password } }),
  login: (username: string, password: string) =>
    apiFetch<TokenResponse>('/api/tokens', { method: 'POST', body: { username, password } }),
  me: (token: Token, signal?: Signal) => apiFetch<User>('/api/users/me', { token, signal }),
  changePassword: (token: Token, currentPassword: string, newPassword: string) =>
    apiFetch<void>('/api/users/me', { method: 'PATCH', token, body: { currentPassword, newPassword } }),
  deleteAccount: (token: Token) => apiFetch<void>('/api/users/me', { method: 'DELETE', token }),

  algorithms: (filter: AlgorithmFilter, signal?: Signal) =>
    apiFetch<Page<Algorithm>>(`/api/algorithms${query({ ...filter })}`, { signal }),
  algorithm: (id: string, signal?: Signal) => apiFetch<Algorithm>(`/api/algorithms/${encodeURIComponent(id)}`, { signal }),
  statistics: (id: string, signal?: Signal) =>
    apiFetch<AlgorithmStatistics>(`/api/algorithms/${encodeURIComponent(id)}/statistics`, { signal }),

  datasets: (filter: DatasetFilter, token: Token, signal?: Signal) =>
    apiFetch<Page<Dataset>>(`/api/datasets${query({ ...filter })}`, { token, signal }),
  dataset: (id: number | string, token: Token, signal?: Signal) =>
    apiFetch<Dataset>(`/api/datasets/${encodeURIComponent(id)}`, { token, signal }),
  createDataset: (input: DatasetInput, token: Token) =>
    apiFetch<Dataset>('/api/datasets', { method: 'POST', body: input, token }),
  updateDataset: (id: number, input: DatasetInput, token: Token) =>
    apiFetch<Dataset>(`/api/datasets/${id}`, { method: 'PUT', body: input, token }),
  deleteDataset: (id: number, token: Token) => apiFetch<void>(`/api/datasets/${id}`, { method: 'DELETE', token }),

  runs: (filter: RunFilter, token: Token, signal?: Signal) =>
    apiFetch<Page<Run>>(`/api/runs${query({ ...filter })}`, { token, signal }),
  run: (id: number, token: Token, signal?: Signal) => apiFetch<Run>(`/api/runs/${id}`, { token, signal }),
  createRun: (input: RunInput, token: Token) => apiFetch<Run>('/api/runs', { method: 'POST', body: input, token }),
  deleteRun: (id: number, token: Token) => apiFetch<void>(`/api/runs/${id}`, { method: 'DELETE', token }),
};
