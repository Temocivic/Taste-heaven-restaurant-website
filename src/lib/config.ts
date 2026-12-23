export const BRAND = {
  name: 'TASTE HEAVEN',
  tagline: 'Where Every Bite Becomes an Experience.',
};
const server = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env;
export const TIMEZONE: string = import.meta.env?.VITE_RESTAURANT_TZ || server?.VITE_RESTAURANT_TZ || 'Africa/Cairo';
export const SITE_URL: string = import.meta.env?.VITE_SITE_URL || '';
export const CURRENCY = 'EGP';
