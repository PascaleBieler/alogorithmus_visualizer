import { useCallback } from 'react';
import { useSettings, type Language } from '@/settings/SettingsProvider';
import { de } from './de';
import { en, type TranslationKey } from './en';

export type { TranslationKey };

const dictionaries: Record<Language, Record<TranslationKey, string>> = { en, de };

export type TranslateFn = (key: TranslationKey, params?: Record<string, string | number>) => string;

/** Translates a key for a language and replaces `{name}` placeholders with the given params. */
export function translate(language: Language, key: TranslationKey, params?: Record<string, string | number>): string {
  const text = dictionaries[language][key] ?? en[key] ?? key;
  return params ? text.replace(/\{(\w+)\}/g, (_, name: string) => String(params[name] ?? `{${name}}`)) : text;
}

/** Hook returning a translate function bound to the current UI language. */
export function useT(): TranslateFn {
  const { settings } = useSettings();
  return useCallback((key, params) => translate(settings.language, key, params), [settings.language]);
}

/** Translated display name of an algorithm id such as `quick-sort`. */
export function algorithmName(t: TranslateFn, id: string): string {
  const key = `algo.${id}` as TranslationKey;
  return key in en ? t(key) : id;
}

/** Formats numbers according to the UI language. */
export function formatNumber(language: Language, value: number, digits = 0): string {
  return new Intl.NumberFormat(language === 'de' ? 'de-DE' : 'en-US', { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value);
}

/** Formats an ISO date string according to the UI language. */
export function formatDate(language: Language, iso: string): string {
  return new Intl.DateTimeFormat(language === 'de' ? 'de-DE' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
}
