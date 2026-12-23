/**
 * Localization. Every visible string in the app is written in English and passed through t();
 * the Arabic dictionary lives in ./ar.ts. The language is chosen once per page load
 * (changing it reloads the page), so even module-level constants are translated correctly.
 */
import type { Lang } from './types';
import { AR } from './ar';

const STORAGE_KEY = 'th.lang';
export const LANGS: { code: Lang; name: string }[] = [{ code: 'en', name: 'English' }, { code: 'ar', name: 'العربية' }];

function detect(): Lang {
  try {
    const saved = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'ar') return saved;
    if (globalThis.navigator?.language?.toLowerCase().startsWith('ar')) return 'ar';
  } catch { /* storage can be blocked */ }
  return 'en';
}
let current: Lang = detect();
export const getLang = () => current;
export const isRtl = () => current === 'ar';
export const localeOf = (lang: Lang = current) => (lang === 'ar' ? 'ar-EG' : 'en-GB');

export function setLang(lang: Lang) {
  try { localStorage.setItem(STORAGE_KEY, lang); } catch { /* ignore */ }
  location.reload();
}
/** Applies language and direction to the document. */
export function applyLang() {
  document.documentElement.lang = current;
  document.documentElement.dir = current === 'ar' ? 'rtl' : 'ltr';
}

export function translate(lang: Lang, key: string, vars?: Record<string, string | number>) {
  let text = lang === 'ar' ? AR[key] ?? key : key;
  if (vars) for (const [name, value] of Object.entries(vars)) text = text.replaceAll(`{${name}}`, String(value));
  return text;
}
export const t = (key: string, vars?: Record<string, string | number>) => translate(current, key, vars);

/** Picks the Arabic text of a database record when the site is in Arabic and one was entered. */
export function loc<T extends object>(item: T, field: keyof T & string): string {
  const base = String(item[field] ?? '');
  if (current !== 'ar') return base;
  const arabic = (item as Record<string, unknown>)[`${field}_ar`];
  return typeof arabic === 'string' && arabic.trim() ? arabic : base;
}
export function locList<T extends object>(item: T, field: keyof T & string): string[] {
  const base = (item[field] as unknown as string[]) ?? [];
  if (current !== 'ar') return base;
  const arabic = (item as Record<string, unknown>)[`${field}_ar`];
  return Array.isArray(arabic) && arabic.length ? (arabic as string[]) : base;
}
