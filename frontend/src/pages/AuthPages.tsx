import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { ApiError } from '@/api/client';
import { api } from '@/api/endpoints';
import { useAuth } from '@/auth/AuthProvider';
import { ErrorMessage, Loading, PageHeader, Stat, StatusMessage } from '@/components/common';
import { useApi } from '@/hooks/useApi';
import { formatDate, useT } from '@/i18n';
import { useSettings } from '@/settings/SettingsProvider';

function useRedirectTarget(): string {
  const location = useLocation();
  return (location.state as { from?: string } | null)?.from ?? '/account';
}

/** Login form that exchanges username and password for a token. */
export function LoginPage() {
  const t = useT();
  const { login } = useAuth();
  const navigate = useNavigate();
  const target = useRedirectTarget();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(username, password);
      navigate(target, { replace: true });
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="narrow">
      <PageHeader title={t('auth.loginTitle')} intro={t('auth.loginIntro')} />
      <form className="panel form" onSubmit={submit}>
        <ErrorMessage error={error} />
        <div className="field">
          <label htmlFor="login-username">{t('auth.username')}</label>
          <input id="login-username" autoComplete="username" required value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="login-password">{t('auth.password')}</label>
          <input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button type="submit" className="button button-primary" disabled={busy}>{t('auth.login')}</button>
        <p className="muted">{t('auth.noAccount')} <Link to="/register" state={{ from: target }}>{t('auth.register')}</Link></p>
      </form>
    </div>
  );
}

/** Registration form. Logs the new user in automatically. */
export function RegisterPage() {
  const t = useT();
  const { register } = useAuth();
  const navigate = useNavigate();
  const target = useRedirectTarget();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState<ApiError | string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(username)) return setError(t('auth.usernameRule'));
    if (password.length < 8) return setError(t('auth.passwordRule'));
    if (password !== repeat) return setError(t('auth.passwordMismatch'));
    setBusy(true);
    setError(null);
    try {
      await register(username, password);
      navigate(target, { replace: true });
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="narrow">
      <PageHeader title={t('auth.registerTitle')} intro={t('auth.registerIntro')} />
      <form className="panel form" onSubmit={submit}>
        <ErrorMessage error={error} />
        <div className="field">
          <label htmlFor="register-username">{t('auth.username')}</label>
          <input id="register-username" autoComplete="username" required minLength={3} maxLength={32} value={username} onChange={(e) => setUsername(e.target.value)} />
          <span className="hint">{t('auth.usernameRule')}</span>
        </div>
        <div className="field">
          <label htmlFor="register-password">{t('auth.password')}</label>
          <input id="register-password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
          <span className="hint">{t('auth.passwordRule')}</span>
        </div>
        <div className="field">
          <label htmlFor="register-repeat">{t('auth.passwordRepeat')}</label>
          <input id="register-repeat" type="password" autoComplete="new-password" required value={repeat} onChange={(e) => setRepeat(e.target.value)} />
        </div>
        <button type="submit" className="button button-primary" disabled={busy}>{t('auth.register')}</button>
        <p className="muted">{t('auth.haveAccount')} <Link to="/login">{t('auth.login')}</Link></p>
      </form>
    </div>
  );
}

/** Profile page with password change and account deletion. */
export function AccountPage() {
  const t = useT();
  const { settings } = useSettings();
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const { data, error } = useApi((signal) => api.me(token, signal), [token]);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [formError, setFormError] = useState<ApiError | string | null>(null);
  const [message, setMessage] = useState('');
  const [confirm, setConfirm] = useState(false);

  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    setMessage('');
    if (next.length < 8) return setFormError(t('auth.passwordRule'));
    try {
      await api.changePassword(token, current, next);
      setFormError(null);
      setCurrent('');
      setNext('');
      setMessage(t('account.passwordChanged'));
    } catch (err) {
      setFormError(err as ApiError);
    }
  };

  const deleteAccount = async () => {
    try {
      await api.deleteAccount(token);
      logout();
      navigate('/', { replace: true });
    } catch (err) {
      setFormError(err as ApiError);
    }
  };

  if (error) return <ErrorMessage error={error} />;
  if (!data) return <Loading />;

  return (
    <>
      <PageHeader title={t('account.title', { name: data.username })} intro={t('account.intro')} />
      <section className="panel">
        <div className="stats">
          <Stat label={t('auth.username')} value={data.username} />
          <Stat label={t('account.since')} value={formatDate(settings.language, data.createdAt)} />
          <Stat label={t('nav.datasets')} value={<Link to="/datasets?owner=me">{data.counts?.datasets ?? 0}</Link>} />
          <Stat label={t('nav.runs')} value={<Link to="/runs">{data.counts?.runs ?? 0}</Link>} />
        </div>
      </section>
      <div className="grid-2">
        <form className="panel form" onSubmit={changePassword}>
          <h2>{t('account.changePassword')}</h2>
          <ErrorMessage error={formError} />
          {message && <StatusMessage>{message}</StatusMessage>}
          <div className="field">
            <label htmlFor="current-password">{t('account.currentPassword')}</label>
            <input id="current-password" type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="new-password">{t('account.newPassword')}</label>
            <input id="new-password" type="password" autoComplete="new-password" required minLength={8} value={next} onChange={(e) => setNext(e.target.value)} />
          </div>
          <button type="submit" className="button button-primary">{t('common.saveChanges')}</button>
        </form>
        <section className="panel danger-zone">
          <h2>{t('account.deleteTitle')}</h2>
          <p>{t('account.deleteText')}</p>
          {confirm ? (
            <div className="button-row">
              <button type="button" className="button button-danger" onClick={deleteAccount}>{t('account.deleteConfirm')}</button>
              <button type="button" className="button button-ghost" onClick={() => setConfirm(false)}>{t('common.cancel')}</button>
            </div>
          ) : (
            <button type="button" className="button button-danger" onClick={() => setConfirm(true)}>{t('account.delete')}</button>
          )}
        </section>
      </div>
    </>
  );
}
