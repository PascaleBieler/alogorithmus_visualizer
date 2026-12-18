import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '@/auth/AuthProvider';
import { useT, type TranslationKey } from '@/i18n';
import { useSettings } from '@/settings/SettingsProvider';

const GROUPS: { title: TranslationKey; links: { to: string; label: TranslationKey; icon: string }[] }[] = [
  {
    title: 'nav.group.visualize',
    links: [
      { to: '/sorting', label: 'nav.sorting', icon: '▥' },
      { to: '/searching', label: 'nav.searching', icon: '⌕' },
      { to: '/pathfinding', label: 'nav.pathfinding', icon: '⌗' },
      { to: '/graphs', label: 'nav.graphs', icon: '◬' },
      { to: '/trees', label: 'nav.trees', icon: '⋔' },
      { to: '/compare', label: 'nav.compare', icon: '⇆' },
      { to: '/benchmark', label: 'nav.benchmark', icon: '⏱' },
    ],
  },
  {
    title: 'nav.group.library',
    links: [
      { to: '/algorithms', label: 'nav.algorithms', icon: '☰' },
      { to: '/datasets', label: 'nav.datasets', icon: '▦' },
      { to: '/runs', label: 'nav.runs', icon: '◷' },
      { to: '/presets', label: 'nav.presets', icon: '★' },
    ],
  },
];

/** Application shell with sidebar navigation, header and footer. */
export function Layout() {
  const t = useT();
  const { settings, update } = useSettings();
  const { session, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => setMenuOpen(false), [location.pathname]);

  const nextTheme = settings.theme === 'dark' ? 'light' : 'dark';

  return (
    <div className="app">
      <a className="skip-link" href="#main">{t('nav.skip')}</a>
      <header className="topbar">
        <button
          type="button"
          className="icon-button menu-button"
          aria-expanded={menuOpen}
          aria-controls="sidebar"
          onClick={() => setMenuOpen((o) => !o)}
        >
          <span aria-hidden="true">☰</span>
          <span className="sr-only">{t('nav.menu')}</span>
        </button>
        <NavLink to="/" className="brand" end>
          <img src="/favicon.svg" alt="" width="28" height="28" />
          <span>Algorithmus Visualizer</span>
        </NavLink>
        <div className="topbar-actions">
          <button
            type="button"
            className="chip"
            onClick={() => update({ language: settings.language === 'en' ? 'de' : 'en' })}
            aria-label={t('nav.switchLanguage')}
            lang={settings.language === 'en' ? 'de' : 'en'}
          >
            {settings.language === 'en' ? 'DE' : 'EN'}
          </button>
          <button
            type="button"
            className="chip"
            onClick={() => update({ theme: nextTheme })}
            aria-label={t(nextTheme === 'dark' ? 'settings.theme.dark' : 'settings.theme.light')}
          >
            <span aria-hidden="true">{nextTheme === 'dark' ? '☾' : '☀'}</span>
          </button>
          {session ? (
            <>
              <NavLink to="/account" className="chip">{session.username}</NavLink>
              <button type="button" className="chip" onClick={logout}>{t('auth.logout')}</button>
            </>
          ) : (
            <NavLink to="/login" className="chip chip-primary">{t('auth.login')}</NavLink>
          )}
        </div>
      </header>

      <div className="shell">
        <nav id="sidebar" className={`sidebar${menuOpen ? ' open' : ''}`} aria-label={t('nav.main')}>
          <NavLink to="/" end className="side-link">
            <span aria-hidden="true">⌂</span> {t('nav.home')}
          </NavLink>
          {GROUPS.map((group) => (
            <div key={group.title} className="side-group">
              <h2>{t(group.title)}</h2>
              {group.links.map((l) => (
                <NavLink key={l.to} to={l.to} className="side-link">
                  <span aria-hidden="true">{l.icon}</span> {t(l.label)}
                </NavLink>
              ))}
            </div>
          ))}
          <div className="side-group">
            <h2>{t('nav.group.app')}</h2>
            <NavLink to="/settings" className="side-link"><span aria-hidden="true">⚙</span> {t('nav.settings')}</NavLink>
            <NavLink to="/about" className="side-link"><span aria-hidden="true">ℹ</span> {t('nav.about')}</NavLink>
          </div>
        </nav>

        <main id="main" className="main" tabIndex={-1}>
          <div key={location.pathname} className="page-enter">
            <Outlet />
          </div>
        </main>
      </div>

      <footer className="footer">
        <span>© {new Date().getFullYear()} Algorithmus Visualizer</span>
        <span>{t('footer.text')}</span>
      </footer>
    </div>
  );
}
