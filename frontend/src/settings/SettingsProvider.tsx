import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type Theme = 'system' | 'light' | 'dark';
export type Language = 'en' | 'de';

export interface Settings {
  theme: Theme;
  language: Language;
  speed: number;
  reducedMotion: boolean;
  showValues: boolean;
}

export const SETTINGS_KEY = 'algorithmus_visualizer.settings';

const browserLanguage = (): Language =>
  typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('de') ? 'de' : 'en';

export const defaultSettings = (): Settings => ({
  theme: 'system',
  language: browserLanguage(),
  speed: 5,
  reducedMotion: false,
  showValues: false,
});

/** Reads the stored settings from localStorage, falling back to defaults for missing or invalid values. */
export function loadSettings(): Settings {
  const defaults = defaultSettings();
  try {
    const stored = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as Partial<Settings>;
    return {
      theme: ['system', 'light', 'dark'].includes(stored.theme as string) ? stored.theme! : defaults.theme,
      language: stored.language === 'de' || stored.language === 'en' ? stored.language : defaults.language,
      speed: Number.isInteger(stored.speed) && stored.speed! >= 1 && stored.speed! <= 10 ? stored.speed! : defaults.speed,
      reducedMotion: typeof stored.reducedMotion === 'boolean' ? stored.reducedMotion : defaults.reducedMotion,
      showValues: typeof stored.showValues === 'boolean' ? stored.showValues : defaults.showValues,
    };
  } catch {
    return defaults;
  }
}

interface SettingsContextValue {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  reset: () => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

/** Provides user settings, persists them in localStorage and applies theme and language to the document. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(loadSettings);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = settings.language;
    root.dataset.theme = settings.theme;
    root.classList.toggle('reduce-motion', settings.reducedMotion);
  }, [settings]);

  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((current) => {
      const next = { ...current, ...patch };
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // Storage may be unavailable (private mode); settings still work for this session.
      }
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    try {
      localStorage.removeItem(SETTINGS_KEY);
    } catch {
      // ignore
    }
    setSettings(defaultSettings());
  }, []);

  const value = useMemo(() => ({ settings, update, reset }), [settings, update, reset]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

/** Returns the current settings and functions to change them. */
export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
