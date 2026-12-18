import { useEffect, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import type { ApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthProvider';
import { useT } from '@/i18n';

/** Sets the document title for the current page. */
export function useTitle(title: string): void {
  useEffect(() => {
    document.title = `${title} · Algorithmus Visualizer`;
  }, [title]);
}

/** Page heading with optional intro text and actions. */
export function PageHeader({ title, intro, children }: { title: string; intro?: ReactNode; children?: ReactNode }) {
  useTitle(title);
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {intro && <p className="lead">{intro}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  );
}

/** Polite live region for status messages (WCAG 4.1.3). */
export function StatusMessage({ children }: { children: ReactNode }) {
  return <p role="status" className="status">{children}</p>;
}

/** Error box that is announced by screen readers. */
export function ErrorMessage({ error }: { error: ApiError | Error | string | null }) {
  const t = useT();
  if (!error) return null;
  const message = typeof error === 'string' ? error : error.message;
  const status = typeof error === 'object' && 'status' in error ? error.status : undefined;
  return (
    <div role="alert" className="alert alert-error">
      <strong>{t('common.error')}</strong> {message}
      {status === 0 && <p className="hint">{t('common.apiHint')}</p>}
    </div>
  );
}

/** Loading indicator. */
export function Loading() {
  const t = useT();
  return <div className="loading" role="status"><span className="spinner" aria-hidden="true" /> {t('common.loading')}</div>;
}

/** Redirects to the login page if nobody is logged in. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const location = useLocation();
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <>{children}</>;
}

/** Previous/next pagination controls for API pages. */
export function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (page: number) => void }) {
  const t = useT();
  if (totalPages <= 1) return null;
  return (
    <nav className="pagination" aria-label={t('common.pagination')}>
      <button type="button" className="button button-ghost" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        ← {t('common.previous')}
      </button>
      <span>{t('common.pageOf', { page, total: totalPages })}</span>
      <button type="button" className="button button-ghost" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        {t('common.next')} →
      </button>
    </nav>
  );
}

/** Small key/value statistic tile. */
export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="stat">
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}
