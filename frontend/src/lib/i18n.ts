import en from "@messages/en/common.json";
import hi from "@messages/hi/common.json";

export type Locale = "en" | "hi";
export let ACTIVE_LOCALE: Locale = "en";

type Dict = Record<string, unknown>;
const catalogs: Record<Locale, Dict> = { en: en as unknown as Dict, hi: hi as unknown as Dict };

function lookup(dict: Dict, key: string): string | undefined {
  let node: unknown = dict;
  for (const part of key.split(".")) {
    if (typeof node !== "object" || node === null) return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === "string" ? node : undefined;
}

/** Translate a key. A missing key in the active locale falls back to English (never to a machine
 * translation). A key missing everywhere returns the key itself so the gap is visible. */
export function t(
  key: string,
  vars?: Record<string, string | number>,
  locale: Locale = ACTIVE_LOCALE,
): string {
  const raw = lookup(catalogs[locale], key) ?? lookup(catalogs.en, key) ?? key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? `{${name}}`));
}

/** Returns a structured catalog node (for lists of items). Falls back to English if missing in chosen locale. */
export function tList<T = string>(key: string, locale: Locale = ACTIVE_LOCALE): T[] {
  let node: unknown = catalogs[locale];
  for (const part of key.split(".")) {
    if (typeof node !== "object" || node === null) {
      node = undefined;
      break;
    }
    node = (node as Record<string, unknown>)[part];
  }
  if (!Array.isArray(node)) {
    node = catalogs.en;
    for (const part of key.split(".")) {
      if (typeof node !== "object" || node === null) return [];
      node = (node as Record<string, unknown>)[part];
    }
  }
  return Array.isArray(node) ? (node as T[]) : [];
}

export const listeners = new Set<(loc: Locale) => void>();

export function setLocale(locale: Locale) {
  ACTIVE_LOCALE = locale;
  if (typeof window !== "undefined") {
    try {
      document.cookie = `saansaathi_locale=${locale}; path=/; max-age=31536000; SameSite=Lax`;
      document.documentElement.lang = locale;
    } catch {
      // Storage unavailable in private browsing
    }
  }
  listeners.forEach((fn) => fn(locale));
}
