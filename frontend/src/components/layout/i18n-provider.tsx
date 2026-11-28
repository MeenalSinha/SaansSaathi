"use client";

import * as React from "react";
import { ACTIVE_LOCALE, type Locale, listeners, setLocale, t, tList } from "@/lib/i18n";

export interface I18nContextValue {
  locale: Locale;
  setLocale: (loc: Locale) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  tList: <T = string>(key: string) => T[];
}

const I18nContext = React.createContext<I18nContextValue>({
  locale: "en",
  setLocale,
  t: (key, vars) => t(key, vars, "en"),
  tList: (key) => tList(key, "en"),
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = React.useState<Locale>(() => {
    if (typeof window !== "undefined") {
      try {
        const match = document.cookie.match(/(?:^|;\s*)saansaathi_locale=(en|hi)(?:;|$)/);
        if (match && (match[1] === "en" || match[1] === "hi")) {
          const stored = match[1] as Locale;
          setLocale(stored);
          return stored;
        }
      } catch {
        // Fallback
      }
    }
    return ACTIVE_LOCALE;
  });

  React.useEffect(() => {
    function onLocaleChange(newLocale: Locale) {
      setLocaleState(newLocale);
    }
    listeners.add(onLocaleChange);
    return () => {
      listeners.delete(onLocaleChange);
    };
  }, []);

  const changeLocale = React.useCallback((newLocale: Locale) => {
    setLocale(newLocale);
  }, []);

  const translate = React.useCallback(
    (key: string, vars?: Record<string, string | number>) => t(key, vars, locale),
    [locale],
  );

  const translateList = React.useCallback(
    <T = string,>(key: string) => tList<T>(key, locale),
    [locale],
  );

  const value = React.useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale: changeLocale,
      t: translate,
      tList: translateList,
    }),
    [locale, changeLocale, translate, translateList],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return React.useContext(I18nContext);
}
