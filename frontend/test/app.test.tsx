import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiFetch, query } from '@/api/client';
import { AuthProvider } from '@/auth/AuthProvider';
import { algorithmName, formatNumber, translate } from '@/i18n';
import { de } from '@/i18n/de';
import { en } from '@/i18n/en';
import { routes } from '@/router';
import { loadSettings, SETTINGS_KEY, SettingsProvider } from '@/settings/SettingsProvider';
import { clearPresets, createPreset, deletePreset, getPreset, listPresets, updatePreset } from '@/storage/presets';
import { frameDelay } from '@/hooks/usePlayer';
import { validateDatasetForm } from '@/pages/DatasetFormPage';
import { visualizerPath } from '@/pages/AlgorithmsPage';

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  return render(
    <SettingsProvider>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </SettingsProvider>,
  );
}

const json = (body: unknown, status = 200) =>
  Promise.resolve(new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem(SETTINGS_KEY, JSON.stringify({ language: 'en', reducedMotion: true }));
});
afterEach(() => vi.restoreAllMocks());

describe('i18n', () => {
  it('has the same keys in English and German', () => {
    expect(Object.keys(de).sort()).toEqual(Object.keys(en).sort());
  });
  it('replaces placeholders and formats numbers', () => {
    expect(translate('en', 'common.pageOf', { page: 2, total: 5 })).toBe('Page 2 of 5');
    expect(translate('de', 'common.pageOf', { page: 2, total: 5 })).toBe('Seite 2 von 5');
    expect(algorithmName((k) => translate('de', k), 'binary-search')).toBe('Binäre Suche');
    expect(algorithmName((k) => translate('en', k), 'unknown')).toBe('unknown');
    expect(formatNumber('de', 1234.5, 1)).toBe('1.234,5');
  });
});

describe('settings', () => {
  it('falls back to defaults for invalid values', () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ theme: 'neon', speed: 99, language: 'de' }));
    expect(loadSettings()).toMatchObject({ theme: 'system', speed: 5, language: 'de' });
    localStorage.setItem(SETTINGS_KEY, '{broken');
    expect(loadSettings().theme).toBe('system');
  });
  it('maps speed to a shorter delay', () => {
    expect(frameDelay(10)).toBeLessThan(frameDelay(1));
  });
});

describe('presets in IndexedDB', () => {
  it('supports create, read, update and delete', async () => {
    await clearPresets();
    const created = await createPreset({ name: 'A', algorithm: 'heap-sort', size: 20, distribution: 'sorted', speed: 3 });
    expect((await getPreset(created.id))?.name).toBe('A');
    await updatePreset(created.id, { name: 'B' });
    expect((await listPresets()).map((p) => p.name)).toEqual(['B']);
    await deletePreset(created.id);
    expect(await listPresets()).toEqual([]);
    await expect(updatePreset(999, { name: 'x' })).rejects.toThrow();
  });
});

describe('api client', () => {
  it('sends JSON with the bearer token and parses errors', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(() => json({ error: { message: 'Validation failed', details: { name: 'required' } } }, 422));
    const error = await apiFetch<never>('/api/datasets', { method: 'POST', body: { a: 1 }, token: 'abc' }).catch((e: ApiError) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(422);
    expect(error.details).toEqual({ name: 'required' });
    const init = fetchMock.mock.calls[0][1]!;
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer abc');
  });
  it('handles 204 and network errors', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementationOnce(() => json(null, 204)).mockImplementationOnce(() => Promise.reject(new TypeError('offline')));
    expect(await apiFetch('/api/runs/1', { method: 'DELETE' })).toBeUndefined();
    await expect(apiFetch('/api')).rejects.toMatchObject({ status: 0 });
  });
  it('builds query strings without empty values', () => {
    expect(query({ a: 1, b: '', c: undefined, d: 'x y' })).toBe('?a=1&d=x+y');
    expect(query({})).toBe('');
  });
});

describe('helpers', () => {
  it('validates the dataset form', () => {
    const t = (k: keyof typeof en) => k;
    const base = { name: 'x', description: '', distribution: 'custom' as const, size: 3, values: '1,2,3', isPublic: true };
    expect(validateDatasetForm(base, t)).toEqual({});
    expect(validateDatasetForm({ ...base, name: ' ', values: '1' }, t)).toEqual({ name: 'validation.required', values: 'validation.valuesCount' });
    expect(validateDatasetForm({ ...base, values: 'a' }, t).values).toBe('validation.values');
  });
  it('links algorithms to their visualizer', () => {
    expect(visualizerPath({ id: 'quick-sort', category: 'sorting' })).toBe('/sorting?algorithm=quick-sort');
    expect(visualizerPath({ id: 'prim', category: 'graph' })).toBe('/graphs?algorithm=prim');
    expect(visualizerPath({ id: 'inorder-traversal', category: 'tree' })).toBe('/trees');
  });
});

describe('pages', () => {
  it('renders every visualizer page without crashing', async () => {
    for (const [path, heading] of [
      ['/', 'See algorithms think'], ['/sorting', 'Sorting'], ['/searching', 'Searching'], ['/pathfinding', 'Pathfinding'],
      ['/graphs', 'Graphs'], ['/trees', 'Binary search trees'], ['/compare', 'Compare'], ['/benchmark', 'Benchmark'],
      ['/presets', 'Presets'], ['/settings', 'Settings'], ['/login', 'Log in'], ['/register', 'Create an account'], ['/nope', 'Page not found'],
    ]) {
      const { unmount } = renderAt(path);
      expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
      unmount();
    }
  });

  it('steps through a sorting animation', async () => {
    renderAt('/sorting');
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Jump to end' }));
    expect(screen.getByText(/Step (\d+) \/ \1/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Back to start' }));
    expect(screen.getByText(/^Step 1 \//)).toBeInTheDocument();
  });

  it('switches the language from the top bar', async () => {
    renderAt('/settings');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Deutsch anzeigen' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Einstellungen' })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('de');
  });

  it('loads the algorithm catalog from the API', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => json({
      items: [{ id: 'quick-sort', name: 'Quick Sort', category: 'sorting', complexity: { best: 'a', average: 'O(n log n)', worst: 'c', space: 'd' },
        stable: false, inPlace: true, year: 1961, description: { en: 'Pivot based', de: 'Pivot' }, _links: {} }],
      page: 1, pageSize: 6, totalItems: 1, totalPages: 1, _links: {},
    }));
    renderAt('/algorithms?category=sorting');
    expect(await screen.findByText('Pivot based')).toBeInTheDocument();
    expect(screen.getByText('1 results')).toBeInTheDocument();
  });

  it('logs in and redirects protected pages', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = String(input);
      if (url === '/api/tokens') return json({ token: 't', tokenType: 'Bearer', expiresAt: new Date(Date.now() + 3600e3).toISOString(), user: { id: 1, username: 'ann' } }, 201);
      return json({ id: 1, username: 'ann', createdAt: new Date().toISOString(), counts: { datasets: 2, runs: 3 }, _links: {} });
    });
    renderAt('/account');
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Username'), 'ann');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await act(() => user.click(screen.getByRole('button', { name: 'Log in' })));
    expect(await screen.findByRole('heading', { name: 'Hello, ann' })).toBeInTheDocument();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/users/me', expect.anything()));
  });
});
