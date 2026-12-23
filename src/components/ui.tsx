import { AnimatePresence, animate, motion, useInView, useReducedMotion } from 'framer-motion';
import { t } from '../lib/i18n';
import { ChevronLeft, ChevronRight, ImageOff, Loader2, X } from 'lucide-react';
import { cloneElement, useCallback, useEffect, useId, useRef, useState, type FormEvent, type ReactElement, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useToast } from '../context';
import { BRAND, SITE_URL } from '../lib/config';
import { sized } from '../lib/images';
import type { Errors } from '../lib/validation';

export function useSEO(title: string, description: string, noindex = false) {
  useEffect(() => {
    const full = title ? `${title} | ${BRAND.name}` : `${BRAND.name} | ${t("Fine dining restaurant")}`;
    document.title = full;
    const meta = (attr: 'name' | 'property', key: string, content: string) => {
      let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
      if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
      el.content = content;
    };
    meta('name', 'description', description); meta('property', 'og:title', full); meta('property', 'og:description', description);
    meta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link); }
    link.href = (SITE_URL || location.origin) + location.pathname;
  }, [title, description, noindex]);
}

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [state, set] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: true });
  const run = useRef(0);
  const reload = useCallback(async () => {
    const id = ++run.current;
    set((s) => ({ ...s, loading: true, error: undefined }));
    try { const data = await fn(); if (id === run.current) set({ data, loading: false }); }
    catch (e) { if (id === run.current) set({ loading: false, error: (e as Error).message }); }
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void reload(); }, [reload]);
  return { ...state, reload };
}

export const Spinner = ({ label = t("Loading") }: { label?: string }) => (
  <div role="status" className="flex justify-center py-20 text-gold"><Loader2 className="animate-spin" /><span className="sr-only">{label}</span></div>
);
export const ErrorState = ({ message, retry }: { message: string; retry: () => void }) => (
  <div role="alert" className="py-16 text-center">
    <p className="mb-5">{message}</p><button className="btn btn-line" onClick={retry}>{t("Try again")}</button>
  </div>
);

export function Img({ src, alt, className = '', width = 900, priority = false }: { src: string; alt: string; className?: string; width?: number; priority?: boolean }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { setFailed(false); }, [src]);
  if (!src || failed) {
    return (
      <div role="img" aria-label={alt} className={`grid place-items-center bg-[radial-gradient(120%_90%_at_30%_20%,#2b2620,#151311_70%)] text-gold/50 ${className}`}>
        <ImageOff size={22} aria-hidden />
      </div>
    );
  }
  const remote = src.includes('images.unsplash.com');
  return (
    <img src={sized(src, width)} srcSet={remote ? `${sized(src, width / 2)} ${width / 2}w, ${sized(src, width)} ${width}w, ${sized(src, width * 1.6)} ${width * 1.6}w` : undefined}
      sizes={remote ? `(max-width: 640px) 100vw, ${width}px` : undefined} alt={alt} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} decoding="async"
      onError={() => setFailed(true)} onLoad={() => setLoaded(true)} ref={(el) => { if (el?.complete && el.naturalWidth) setLoaded(true); }}
      className={`bg-ash object-cover transition-opacity duration-700 ${loaded ? 'opacity-100' : 'opacity-0'} ${className}`} />
  );
}

export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.8, delay, ease: [0.2, 0.7, 0.2, 1] }}>
      {children}
    </motion.div>
  );
}

export function Counter({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!seen) return;
    if (reduce) { setN(to); return; }
    const c = animate(0, to, { duration: 1.4, ease: 'easeOut', onUpdate: (v) => setN(Math.round(v)) });
    return () => c.stop();
  }, [seen, to, reduce]);
  return <span ref={ref} aria-label={String(to)}>{n}</span>;
}

export function PageHeader({ title, intro, image, children }: { title: string; intro: string; image: string; children?: ReactNode }) {
  return (
    <header className="relative flex min-h-[62svh] items-end overflow-hidden">
      <Img src={image} alt="" width={1600} priority className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-ink/40" />
      <div className="wrap relative pb-14 pt-40">
        <h1 className="h-hero max-w-4xl">{title}</h1>
        <p className="lede mt-5 !text-ivory/85">{intro}</p>
        {children}
      </div>
    </header>
  );
}

export function Field({ label, error, hint, children, className = '' }: { label: string; error?: string; hint?: string; children: ReactElement<Record<string, unknown>>; className?: string }) {
  const id = useId();
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, { id, className: `input ${(children.props.className as string) ?? ''}`, 'aria-invalid': !!error, 'aria-describedby': error || hint ? `${id}-d` : undefined })}
      {(error || hint) && <p id={`${id}-d`} className={error ? 'error-text' : 'text-sm text-stone'}>{error || hint}</p>}
    </div>
  );
}

/** Form state with validation, pending state and server errors. */
export function useForm<V extends Record<string, unknown>>(initial: V, validate: (v: V) => Partial<Errors>, submit: (v: V) => Promise<void>) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const set = <K extends keyof V>(k: K, v: V[K]) => { setValues((s) => ({ ...s, [k]: v })); setErrors((e) => { const { [k as string]: _, ...rest } = e; return rest; }); };
  const bind = (k: keyof V & string) => ({ name: k, value: values[k] as string, onChange: (e: { target: { value: string } }) => set(k, e.target.value as V[typeof k]) });
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const found = validate(values);
    setErrors(found as Errors);
    if (Object.keys(found).length) { requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()); return; }
    setBusy(true);
    try { await submit(values); } catch (err) { toast((err as Error).message, true); } finally { setBusy(false); }
  };
  return { values, setValues, errors, busy, set, bind, onSubmit, reset: () => { setValues(initial); setErrors({}); } };
}

export const SubmitButton = ({ busy, children, className = '' }: { busy: boolean; children: ReactNode; className?: string }) => (
  <button type="submit" disabled={busy} className={`btn btn-gold ${className}`}>{busy && <Loader2 size={16} className="animate-spin" />}{children}</button>
);

/** Locks scroll, traps focus, closes on Escape and returns focus afterwards. */
export function useDialog(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    const focusables = () => Array.from(ref.current?.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input,select,textarea,[tabindex="0"]') ?? []);
    const t = setTimeout(() => (focusables()[0] ?? ref.current)?.focus(), 30);
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
      if (e.key !== 'Tab') return;
      const f = focusables(); if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', key);
    document.body.style.overflow = 'hidden';
    return () => { clearTimeout(t); document.removeEventListener('keydown', key); document.body.style.overflow = ''; before?.focus?.(); };
  }, [open]);
  return ref;
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useDialog(open, onClose);
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/80 sm:items-center sm:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <div ref={ref} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} className={`max-h-[92svh] w-full overflow-y-auto border border-line bg-coal p-5 sm:p-8 ${wide ? 'max-w-3xl' : 'max-w-lg'}`}>
            <div className="mb-6 flex items-start justify-between gap-4">
              <h2 className="h-card">{title}</h2>
              <button onClick={onClose} aria-label={t("Close")} className="p-1 text-stone hover:text-ivory"><X /></button>
            </div>
            {children}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function Confirm({ open, title, body, action, onConfirm, onClose }: { open: boolean; title: string; body: string; action: string; onConfirm: () => Promise<unknown>; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="muted mb-7">{body}</p>
      <div className="flex flex-wrap justify-end gap-3">
        <button className="btn btn-quiet" onClick={onClose}>{t("Keep it")}</button>
        <button className="btn btn-gold" disabled={busy} onClick={async () => {
          setBusy(true);
          try { await onConfirm(); onClose(); } catch (e) { toast((e as Error).message, true); } finally { setBusy(false); }
        }}>{action}</button>
      </div>
    </Modal>
  );
}

export function Pagination({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label={t("Pagination")} className="mt-5 flex items-center justify-end gap-3 text-sm">
      <button className="btn btn-quiet btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label={t("Previous page")}><ChevronLeft size={16} className="flip" /></button>
      <span className="muted">{t("Page")}{' '}{page}{' '}{t("of")}{' '}{pages}</span>
      <button className="btn btn-quiet btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label={t("Next page")}><ChevronRight size={16} className="flip" /></button>
    </nav>
  );
}

const TONES: Record<string, string> = { confirmed: 'text-sage', seated: 'text-sage', approved: 'text-sage', completed: 'text-gold', closed: 'text-stone', pending: 'text-gold-soft', new: 'text-gold-soft', contacted: 'text-sage', cancelled: 'text-rose', rejected: 'text-rose', no_show: 'text-rose', hidden: 'text-stone' };
export const Status = ({ value }: { value: string }) => (
  <span className={`inline-flex items-center gap-2 whitespace-nowrap capitalize ${TONES[value] ?? 'text-stone'}`}><span className="h-2 w-2 rounded-full bg-current" aria-hidden />{t(value.replace('_', ' '))}</span>
);

export interface Shot { src: string; alt: string; }
export function Lightbox({ shots, index, onIndex }: { shots: Shot[]; index: number | null; onIndex: (i: number | null) => void }) {
  const open = index !== null && !!shots[index];
  const ref = useDialog(open, () => onIndex(null));
  const step = useCallback((d: number) => onIndex(((index ?? 0) + d + shots.length) % shots.length), [index, shots.length, onIndex]);
  const startX = useRef(0);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open, step]);
  if (!open) return null;
  const shot = shots[index!];
  return createPortal(
    <motion.div ref={ref} role="dialog" aria-modal="true" aria-label={t("Image viewer")} tabIndex={-1} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-[70] flex flex-col bg-black/95 p-3 sm:p-8"
      onTouchStart={(e) => (startX.current = e.touches[0].clientX)} onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - startX.current; if (Math.abs(d) > 50) step(d < 0 ? 1 : -1); }}>
      <button onClick={() => onIndex(null)} aria-label={t("Close image viewer")} className="self-end p-2"><X /></button>
      <figure className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4">
        <Img key={shot.src} src={shot.src} alt={t(shot.alt)} width={1400} priority className="min-h-40 max-h-full min-w-40 max-w-full !object-contain" />
        <figcaption className="muted text-center text-sm">{t(shot.alt)} ({index! + 1}{' '}{t("of")}{' '}{shots.length})</figcaption>
      </figure>
      <div className="flex justify-center gap-3 pt-3">
        <button className="btn btn-quiet btn-sm" onClick={() => step(-1)} aria-label={t("Previous image")}><ChevronLeft className="flip" /></button>
        <button className="btn btn-quiet btn-sm" onClick={() => step(1)} aria-label={t("Next image")}><ChevronRight className="flip" /></button>
      </div>
    </motion.div>,
    document.body,
  );
}
