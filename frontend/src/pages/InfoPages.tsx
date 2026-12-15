import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '@/api/endpoints';
import { ErrorMessage, PageHeader, StatusMessage } from '@/components/common';
import { useApi } from '@/hooks/useApi';
import { useT, type TranslationKey } from '@/i18n';
import { useSettings, type Language, type Theme } from '@/settings/SettingsProvider';
import { clearPresets } from '@/storage/presets';

const FEATURES: { to: string; title: TranslationKey; text: TranslationKey; icon: string }[] = [
  { to: '/sorting', title: 'nav.sorting', text: 'home.sorting', icon: '▥' },
  { to: '/searching', title: 'nav.searching', text: 'home.searching', icon: '⌕' },
  { to: '/pathfinding', title: 'nav.pathfinding', text: 'home.pathfinding', icon: '⌗' },
  { to: '/graphs', title: 'nav.graphs', text: 'home.graphs', icon: '◬' },
  { to: '/trees', title: 'nav.trees', text: 'home.trees', icon: '⋔' },
  { to: '/compare', title: 'nav.compare', text: 'home.compare', icon: '⇆' },
  { to: '/benchmark', title: 'nav.benchmark', text: 'home.benchmark', icon: '⏱' },
  { to: '/algorithms', title: 'nav.algorithms', text: 'home.algorithms', icon: '☰' },
];

/** Landing page. */
export function HomePage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('home.title')} intro={t('home.intro')}>
        <Link className="button button-primary" to="/sorting">▶ {t('home.start')}</Link>
      </PageHeader>
      <div className="hero-bars" aria-hidden="true">
        {[35, 70, 50, 90, 20, 60, 80, 40, 65, 30, 85, 55].map((h, i) => (
          <span key={i} style={{ height: `${h}%`, animationDelay: `${i * 90}ms` }} />
        ))}
      </div>
      <div className="cards">
        {FEATURES.map((f) => (
          <Link key={f.to} to={f.to} className="card card-link">
            <span className="card-icon" aria-hidden="true">{f.icon}</span>
            <h2>{t(f.title)}</h2>
            <p>{t(f.text)}</p>
          </Link>
        ))}
      </div>
    </>
  );
}

/** User settings stored in localStorage. */
export function SettingsPage() {
  const t = useT();
  const { settings, update, reset } = useSettings();
  const [message, setMessage] = useState('');

  return (
    <>
      <PageHeader title={t('settings.title')} intro={t('settings.intro')} />
      <form className="panel form" onSubmit={(e) => e.preventDefault()}>
        <div className="field">
          <label htmlFor="setting-language">{t('settings.language')}</label>
          <select id="setting-language" value={settings.language} onChange={(e) => update({ language: e.target.value as Language })}>
            <option value="en">English</option>
            <option value="de">Deutsch</option>
          </select>
        </div>
        <fieldset className="segmented">
          <legend>{t('settings.theme')}</legend>
          {(['system', 'light', 'dark'] as Theme[]).map((theme) => (
            <label key={theme} className={settings.theme === theme ? 'active' : ''}>
              <input type="radio" name="theme" value={theme} checked={settings.theme === theme} onChange={() => update({ theme })} />
              {t(`settings.theme.${theme}` as TranslationKey)}
            </label>
          ))}
        </fieldset>
        <div className="field">
          <label htmlFor="setting-speed">{t('settings.speed')}: {settings.speed}</label>
          <input id="setting-speed" type="range" min={1} max={10} value={settings.speed} onChange={(e) => update({ speed: Number(e.target.value) })} />
        </div>
        <label className="checkbox">
          <input type="checkbox" checked={settings.reducedMotion} onChange={(e) => update({ reducedMotion: e.target.checked })} />
          {t('settings.reducedMotion')}
        </label>
        <label className="checkbox">
          <input type="checkbox" checked={settings.showValues} onChange={(e) => update({ showValues: e.target.checked })} />
          {t('settings.showValues')}
        </label>
        <p className="hint">{t('settings.storedLocally')}</p>
        <div className="button-row">
          <button type="button" className="button button-ghost" onClick={() => { reset(); setMessage(t('settings.resetDone')); }}>
            {t('settings.reset')}
          </button>
          <button type="button" className="button button-danger" onClick={async () => { await clearPresets(); setMessage(t('settings.presetsCleared')); }}>
            {t('settings.clearPresets')}
          </button>
        </div>
        {message && <StatusMessage>{message}</StatusMessage>}
      </form>
    </>
  );
}

/** Project information including a live look at the API root (HATEOAS entry point). */
export function AboutPage() {
  const t = useT();
  const { data, error } = useApi((signal) => api.root(signal), []);
  return (
    <>
      <PageHeader title={t('about.title')} intro={t('about.intro')} />
      <section className="panel prose">
        <h2>{t('about.stackTitle')}</h2>
        <ul>
          <li>{t('about.stack.frontend')}</li>
          <li>{t('about.stack.backend')}</li>
          <li>{t('about.stack.wasm')}</li>
          <li>{t('about.stack.storage')}</li>
        </ul>
      </section>
      <section className="panel">
        <h2>{t('about.apiTitle')}</h2>
        <p className="muted">{t('about.apiText')}</p>
        <ErrorMessage error={error} />
        {data && (
          <>
            <StatusMessage>{t('about.apiOnline', { name: data.name, version: data.version })}</StatusMessage>
            <ul className="link-list">
              {Object.entries(data._links).map(([rel, l]) => (
                <li key={rel}><code>{l?.method ?? 'GET'}</code> <code>{l?.href}</code> <span className="muted">{rel}</span></li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}

/** Fallback for unknown routes. */
export function NotFoundPage() {
  const t = useT();
  return (
    <div className="narrow center">
      <PageHeader title={t('notFound.title')} intro={t('notFound.text')} />
      <Link className="button button-primary" to="/">{t('notFound.home')}</Link>
    </div>
  );
}
