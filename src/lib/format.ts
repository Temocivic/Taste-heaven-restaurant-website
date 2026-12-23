import { CURRENCY, TIMEZONE } from './config';
import { getLang, localeOf, translate } from './i18n';
import type { Lang } from './types';

export const formatPrice = (n: number, lang: Lang = getLang()) =>
  new Intl.NumberFormat(localeOf(lang), { style: 'currency', currency: CURRENCY, maximumFractionDigits: 0 }).format(n);
export const formatNumber = (n: number, lang: Lang = getLang()) => new Intl.NumberFormat(localeOf(lang)).format(n);

/** Current wall-clock date and time at the restaurant, whatever the visitor's own time zone. */
export function restaurantNow(now = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(now).map((x) => [x.type, x.value]),
  );
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

const utc = (date: string) => new Date(`${date}T00:00:00Z`);
export const weekdayOf = (date: string) => utc(date).getUTCDay();
export const addDays = (date: string, n: number) => new Date(utc(date).getTime() + n * 86_400_000).toISOString().slice(0, 10);
export const formatDate = (date: string, style: 'long' | 'short' = 'long', lang: Lang = getLang()) =>
  new Intl.DateTimeFormat(localeOf(lang), style === 'long'
    ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }
    : { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(utc(date.slice(0, 10)));
export function formatTime(t: string, lang: Lang = getLang()) {
  const [h, m] = t.split(':').map(Number);
  const clock = `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')}`;
  return lang === 'ar'
    ? new Intl.DateTimeFormat('ar-EG', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC' }).format(new Date(Date.UTC(2000, 0, 1, h, m)))
    : `${clock} ${h < 12 ? 'am' : 'pm'}`;
}
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const weekdayName = (i: number, lang: Lang = getLang()) => translate(lang, WEEKDAYS[i]);
