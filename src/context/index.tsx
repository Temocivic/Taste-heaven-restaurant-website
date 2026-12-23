import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { t } from '../lib/i18n';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { api } from '../lib/api';
import { INFO, HOURS } from '../lib/seed';
import type { DayHours, RestaurantInfo, User } from '../lib/types';

/* Toasts */
type Toast = { id: number; text: string; bad?: boolean };
const ToastCtx = createContext<(text: string, bad?: boolean) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

/* Auth */
type Auth = { user: User | null; loading: boolean; refresh: () => Promise<void> };
const AuthCtx = createContext<Auth>(null!);
export const useAuth = () => useContext(AuthCtx);

/* Restaurant details shown across the site */
type Site = { info: RestaurantInfo; hours: DayHours[]; emailEnabled: boolean; reload: () => Promise<void> };
const SiteCtx = createContext<Site>(null!);
export const useSite = () => useContext(SiteCtx);

export function Providers({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = (id: number) => setToasts((all) => all.filter((x) => x.id !== id));
  const toast = useCallback((text: string, bad?: boolean) => {
    const id = Date.now() + Math.random();
    setToasts((all) => [...all.slice(-2), { id, text, bad }]);
    setTimeout(() => dismiss(id), bad ? 8000 : 4500);
  }, []);

  const [auth, setAuth] = useState<{ user: User | null; loading: boolean }>({ user: null, loading: true });
  const refresh = useCallback(async () => {
    try { const user = await api.getUser(); setAuth((a) => ({ ...a, user, loading: false })); }
    catch (e) { setAuth((a) => ({ ...a, user: null, loading: false })); toast((e as Error).message, true); }
  }, [toast]);
  useEffect(() => {
    void refresh();
    return api.onAuthChange(() => void refresh());
  }, [refresh]);

  const [site, setSite] = useState({ info: INFO, hours: HOURS, emailEnabled: false });
  const reload = useCallback(async () => {
    try { const [info, hours, { emailEnabled }] = await Promise.all([api.info(), api.hours(), api.config()]); setSite({ info, hours, emailEnabled }); }
    catch { toast(t("Opening hours and contact details could not be loaded. Please refresh."), true); }
  }, [toast]);
  useEffect(() => { void reload(); }, [reload]);

  return (
    <ToastCtx.Provider value={toast}>
      <AuthCtx.Provider value={{ ...auth, refresh }}>
        <SiteCtx.Provider value={{ ...site, reload }}>{children}</SiteCtx.Provider>
      </AuthCtx.Provider>
      <div aria-live="polite" className="fixed inset-x-4 bottom-4 z-[80] flex flex-col items-end gap-2 sm:start-auto">
        {toasts.map((toastItem) => (
          <div key={toastItem.id} role={toastItem.bad ? 'alert' : 'status'} className={`flex w-full max-w-sm items-start gap-3 border bg-ash px-4 py-3 text-sm shadow-2xl ${toastItem.bad ? 'border-rose' : 'border-gold'}`}>
            {toastItem.bad ? <AlertCircle size={18} className="mt-0.5 shrink-0 text-rose" /> : <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-gold" />}
            <span className="flex-1">{toastItem.text}</span>
            <button onClick={() => dismiss(toastItem.id)} aria-label={t("Dismiss message")}><X size={16} /></button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
