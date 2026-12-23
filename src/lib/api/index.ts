/** Browser client for the TASTE HEAVEN server. */
import { getLang, t } from '../i18n';
import type { Api, TableName, Tables } from './types';

/** Server messages are written in English; show them in the visitor's language. */
const say = (message: string) => { const known = t(message); return known !== message || !message.startsWith('Check ') ? known : t('Some details are not valid. Please check the form.'); };

const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const form = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method, credentials: 'same-origin',
      headers: { 'x-requested-with': 'taste-heaven', ...(body !== undefined && !form && { 'content-type': 'application/json' }) },
      body: body === undefined ? undefined : form ? body : JSON.stringify(body),
    });
  } catch {
    throw new Error(t('We cannot reach the server. Check your connection and try again.'));
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ? say(data.error) : t('The server is unavailable. Please try again shortly.'));
  return data as T;
}
const get = <T>(path: string) => call<T>('GET', path);
const post = <T>(path: string, body: unknown = {}) => call<T>('POST', path, body);
const then = async (work: Promise<unknown>) => { await work; changed(); };

export const api: Api = {
  config: () => get('/config'),
  getUser: () => get('/auth/me'),
  onAuthChange(cb) { listeners.add(cb); return () => { listeners.delete(cb); }; },
  signUp: (input) => then(post('/auth/register', input)),
  signIn: (email, password) => then(post('/auth/login', { email, password })),
  signOut: () => then(post('/auth/logout')),
  requestPasswordReset: async (email) => { await post('/auth/forgot', { email }); },
  changePassword: async (current, next) => { await post('/auth/password', { current, next }); },
  resetPassword: (token, password) => then(post('/auth/reset', { token, password })),
  updateProfile: (patch) => then(call('PATCH', '/profile', patch)),
  uploadPhoto: async (file) => { const form = new FormData(); form.append('image', file); const { url } = await call<{ url: string }>('POST', '/profile/photo', form); changed(); return url; },
  deleteAccount: (password) => then(call('DELETE', '/profile', { password })),

  categories: () => get('/categories'),
  menu: () => get('/menu'),
  info: () => get('/info'),
  hours: () => get('/hours'),
  offers: () => get('/offers'),
  reviews: () => get('/reviews'),
  weather: (date) => get(`/weather?date=${encodeURIComponent(date)}`),

  slots: (date, party_size, seating, own) => post('/slots', { date, party_size, seating, own }),
  book: (input) => post('/reservations', { ...input, lang: getLang() }),
  findReservation: (code, email) => post('/reservations/find', { code, email }),
  myReservations: () => get('/reservations/mine'),
  changeReservation: (code, email, change) => post('/reservations/change', { ...change, code, email, lang: getLang() }),
  cancelReservation: (code, email) => post('/reservations/cancel', { code, email }),

  subscribe: async (email) => { await post('/subscribers', { email }); },
  sendInquiry: async (input) => { await post('/inquiries', input); },
  sendMessage: async (input) => { await post('/messages', input); },
  submitReview: async (rating, body) => { await post('/reviews', { rating, body }); },

  admin: {
    list: <K extends TableName>(table: K) => get<Tables[K][]>(`/admin/${table}`),
    page: <K extends TableName>(table: K, query: Record<string, string | number>) => get<{ rows: Tables[K][]; total: number }>(`/admin/${table}?${new URLSearchParams(Object.entries(query).filter(([, v]) => v !== '').map(([k, v]) => [k, String(v)]))}`),
    insert: async (table, row) => { await post(`/admin/${table}`, row); },
    update: async (table, key, patch) => { await call('PATCH', `/admin/${table}/${encodeURIComponent(key)}`, patch); },
    remove: async (table, key) => { await call('DELETE', `/admin/${table}/${encodeURIComponent(key)}`); },
    uploadImage: async (file) => { const form = new FormData(); form.append('image', file); return (await call<{ url: string }>('POST', '/admin/uploads', form)).url; },
  },
};
