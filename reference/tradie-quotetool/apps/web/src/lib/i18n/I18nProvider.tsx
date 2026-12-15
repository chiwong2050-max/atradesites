'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  DEFAULT_LOCALE,
  getDictionary,
  localeDir,
  type Dictionary,
  type Locale,
} from './dictionaries';

type I18nContextValue = {
  locale: Locale;
  dir: 'ltr' | 'rtl';
  t: Dictionary;
  setLocale: (locale: Locale) => void;
};

const I18nContext = createContext<I18nContextValue | null>(null);

const COOKIE_NAME = 'tqt_locale';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // one year

function readCookieLocale(): Locale | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${COOKIE_NAME}=([^;]*)`));
  const value = match ? decodeURIComponent(match[1]) : null;
  return value || null;
}

function readBrowserLocale(): Locale | null {
  if (typeof navigator === 'undefined') return null;
  for (const lang of navigator.languages ?? [navigator.language]) {
    const code = String(lang).slice(0, 2).toLowerCase();
    if (['en', 'es', 'fr', 'de', 'pt', 'it', 'zh', 'ja', 'ko', 'ar', 'hi'].includes(code)) {
      return code as Locale;
    }
  }
  return null;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  // Start with the default; the cookie/browser preference is applied after mount
  // so server and client HTML match (no hydration mismatch).
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    const stored = readCookieLocale();
    if (stored) {
      setLocaleState(stored);
      return;
    }
    const browser = readBrowserLocale();
    if (browser) setLocaleState(browser);
  }, []);

  // Keep <html lang> and <html dir> in sync with the chosen language.
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = localeDir(locale);
  }, [locale]);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    document.cookie = `${COOKIE_NAME}=${next}; path=/; max-age=${COOKIE_MAX_AGE}; samesite=lax`;
  };

  const value: I18nContextValue = {
    locale,
    dir: localeDir(locale),
    t: getDictionary(locale),
    setLocale,
  };

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    // Safe fallback so components can render outside the provider (tests, etc.).
    return {
      locale: DEFAULT_LOCALE,
      dir: 'ltr',
      t: getDictionary(DEFAULT_LOCALE),
      setLocale: () => {},
    };
  }
  return ctx;
}
