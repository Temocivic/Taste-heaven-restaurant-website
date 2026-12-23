import { Search } from 'lucide-react';
import { t } from '../../lib/i18n';
import { useEffect, useState, type ReactNode } from 'react';
import { ErrorState, Field, Img, Modal, Pagination, Spinner, useAsync } from '../../components/ui';
import { useToast } from '../../context';
import { api } from '../../lib/api';
import type { TableName, Tables } from '../../lib/api/types';
import { isEmail, isPhone, isStrongPassword, PASSWORD_RULES } from '../../lib/validation';

export const useList = <K extends TableName>(table: K) => useAsync<Tables[K][]>(() => api.admin.list(table), [table]);

/** One page of a table, searched and filtered by the database (the server does the paging). */
export const PAGE_SIZE = 10;
export function usePaged<K extends TableName>(table: K, initial: Record<string, string> = {}) {
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState(initial);
  useEffect(() => { const id = setTimeout(() => { setSearch(q.trim()); setPage(1); }, 300); return () => clearTimeout(id); }, [q]);
  const data = useAsync(() => api.admin.page(table, { page, limit: PAGE_SIZE, q: search, ...filters }), [table, page, search, JSON.stringify(filters)]);
  const total = data.data?.total ?? 0, pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  useEffect(() => { if (!data.loading && page > pages) setPage(pages); }, [data.loading, page, pages]);
  return { rows: data.data?.rows, total, page, pages, setPage, q, setQ, filters, setFilter: (key: string, value: string) => { setFilters((f) => ({ ...f, [key]: value })); setPage(1); }, loading: data.loading, error: data.error, reload: data.reload, searching: !!search || Object.values(filters).some(Boolean) };
}

export interface Column<T> { label: string; cell: (row: T) => ReactNode; }
interface Filter { key: string; label: string; options: [string, string][]; }

export function DataTable<T>({ paged, columns, filters = [], actions, rowKey, toolbar, empty = t("Nothing here yet.") }: {
  paged: { rows: T[] | undefined; total: number; page: number; pages: number; setPage: (p: number) => void; q: string; setQ: (q: string) => void; filters: Record<string, string>; setFilter: (k: string, v: string) => void; loading: boolean; error?: string; reload: () => void; searching: boolean };
  columns: Column<T>[]; filters?: Filter[]; actions?: (r: T) => ReactNode; rowKey: (r: T) => string | number; toolbar?: ReactNode; empty?: string;
}) {
  const { rows, total, page, pages, setPage, q, setQ, error, loading } = paged;
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <Field label={t("Search")} className="min-w-48 flex-1"><input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></Field>
        {filters.map((f) => (
          <Field key={f.key} label={f.label} className="min-w-36">
            <select value={paged.filters[f.key] ?? ''} onChange={(e) => paged.setFilter(f.key, e.target.value)}>
              <option value="">{t("All")}</option>{f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
        ))}
        {toolbar}
      </div>
      {error ? <ErrorState message={error} retry={paged.reload} /> : loading && !rows ? <Spinner /> : !rows?.length ? (
        <p className="muted border border-line py-14 text-center"><Search className="mx-auto mb-3" aria-hidden />{paged.searching ? t("No entries match your search or filters.") : empty}</p>
      ) : (
        <>
          <div className={`overflow-x-auto transition-opacity ${loading ? 'opacity-60' : ''}`}>
            <table className="admin-table">
              <thead><tr>{columns.map((c) => <th key={c.label} scope="col">{c.label}</th>)}{actions && <th scope="col"><span className="sr-only">{t("Actions")}</span></th>}</tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={rowKey(r)}>
                    {columns.map((c) => <td key={c.label} data-label={c.label}>{c.cell(r)}</td>)}
                    {actions && <td data-label=""><div className="flex flex-wrap justify-end gap-2">{actions(r)}</div></td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted mt-3 text-sm">{total === 1 ? t("1 entry") : t("{n} entries", { n: total })}</p>
          <Pagination page={page} pages={pages} onPage={setPage} />
        </>
      )}
    </>
  );
}

export const Act = ({ onClick, children, danger }: { onClick: () => void; children: ReactNode; danger?: boolean }) => (
  <button className={`btn btn-quiet btn-sm ${danger ? '!text-rose' : ''}`} onClick={onClick}>{children}</button>
);

/** Runs an admin change and reports the outcome. */
export function useAction() {
  const toast = useToast();
  return async (work: () => Promise<unknown>, done: string) => {
    try { await work(); toast(done); return true; } catch (e) { toast((e as Error).message, true); return false; }
  };
}

export interface FieldSpec {
  key: string; label: string; type?: 'text' | 'number' | 'textarea' | 'select' | 'checkbox' | 'date' | 'time' | 'list' | 'multi' | 'image' | 'email' | 'url' | 'password';
  options?: [string, string][]; required?: boolean; min?: number; max?: number; decimal?: boolean; maxLength?: number; hint?: string; wide?: boolean;
}
type Values = Record<string, unknown>;

export function EntityForm({ fields, initial, onSave, submitLabel }: { fields: FieldSpec[]; initial: Values; onSave: (v: Values) => Promise<unknown>; submitLabel: string }) {
  const [v, setV] = useState<Values>(() => Object.fromEntries(fields.map((f) => [f.key, f.type === 'list' ? ((initial[f.key] as string[]) ?? []).join(', ') : initial[f.key] ?? (f.type === 'checkbox' ? false : f.type === 'multi' ? [] : '')])));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const set = (k: string, value: unknown) => setV((s) => ({ ...s, [k]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const bad: Record<string, string> = {};
    const out: Values = {};
    for (const f of fields) {
      const raw = v[f.key], text = String(raw ?? '').trim();
      if (f.required && !text) bad[f.key] = t("{field} is required.", { field: f.label });
      if (text.length > (f.maxLength ?? (f.type === 'textarea' ? 2000 : 200)) && !['number', 'image', 'list', 'multi', 'checkbox'].includes(f.type ?? '')) bad[f.key] ??= t("Use at most {n} characters.", { n: f.maxLength ?? (f.type === 'textarea' ? 2000 : 200) });
      if (f.type === 'email' && text && !isEmail(text)) bad[f.key] ??= t("Enter an email address like name@example.com.");
      if (f.key === 'phone' && text && !isPhone(text)) bad[f.key] ??= t("Enter a phone number with at least 7 digits.");
      if (f.type === 'password' && text && !isStrongPassword(text)) bad[f.key] ??= PASSWORD_RULES.filter(([, ok]) => !ok(text)).map(([label]) => label).join(', ');
      if (f.type === 'image' && text && !/^https:\/\//.test(text) && !/^\/api\/images\/[\w-]+$/.test(text)) bad[f.key] ??= t("Use an https:// address or upload a photo.");
      if (f.type === 'number') {
        const n = Number(text), lo = f.min ?? 0, hi = f.max ?? 1_000_000;
        if (text && (!Number.isFinite(n) || n < lo || n > hi || (!f.decimal && !Number.isInteger(n)))) bad[f.key] ??= f.decimal ? t("Enter a number between {min} and {max}.", { min: lo, max: hi }) : t("Enter a whole number between {min} and {max}.", { min: lo, max: hi });
        out[f.key] = n;
      } else if (f.type === 'url') {
        if (text && !text.startsWith('https://')) bad[f.key] = t("Start the address with https://");
        out[f.key] = text;
      } else if (f.type === 'list') out[f.key] = text.split(',').map((s) => s.trim()).filter(Boolean);
      else out[f.key] = typeof raw === 'string' ? raw.trim() : raw;
    }
    if (fields.some((f) => f.key === 'seats') && Number(v.min_party) > Number(v.seats)) bad.min_party ??= t("The smallest party cannot be larger than the number of seats.");
    setErrors(bad);
    if (Object.keys(bad).length) return;
    setBusy(true);
    try { await onSave(out); } catch (err) { toast((err as Error).message, true); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
      {fields.map((f) => {
        const span = f.wide || ['textarea', 'multi', 'image', 'list'].includes(f.type ?? '') ? 'sm:col-span-2' : '';
        if (f.type === 'checkbox') return <label key={f.key} className="flex items-center gap-3 py-2"><input type="checkbox" className="h-4 w-4 accent-[#c9b180]" checked={!!v[f.key]} onChange={(e) => set(f.key, e.target.checked)} />{f.label}</label>;
        if (f.type === 'multi') return (
          <fieldset key={f.key} className={span}><legend className="label mb-2">{f.label}</legend>
            <div className="flex flex-wrap gap-x-5 gap-y-2">{f.options!.map(([val, l]) => <label key={val} className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-[#c9b180]" checked={(v[f.key] as string[]).includes(val)} onChange={(e) => set(f.key, e.target.checked ? [...(v[f.key] as string[]), val] : (v[f.key] as string[]).filter((x) => x !== val))} />{l}</label>)}</div>
          </fieldset>
        );
        if (f.type === 'image') return (
          <div key={f.key} className={`${span} flex flex-wrap items-start gap-4`}>
            <Img src={v[f.key] as string} alt={t("Current dish photo")} width={200} className="h-24 w-24 shrink-0" />
            <div className="min-w-52 flex-1 space-y-3">
              <Field label={t("Upload a photo (JPG, PNG or WebP, up to 5 MB)")}>
                <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={async (e) => {
                  const file = e.target.files?.[0]; if (!file) return;
                  if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) { toast(t("Choose an image smaller than 5 MB."), true); return; }
                  setBusy(true);
                  try { set(f.key, await api.admin.uploadImage(file)); toast(t("Photo ready. Save to keep it.")); } catch (err) { toast((err as Error).message, true); } finally { setBusy(false); }
                }} />
              </Field>
              <Field label={t("Or paste an image address")}><input value={(v[f.key] as string).startsWith('data:') ? '' : (v[f.key] as string)} placeholder={(v[f.key] as string).startsWith('data:') ? t("Uploaded photo") : 'https://'} onChange={(e) => set(f.key, e.target.value)} /></Field>
            </div>
          </div>
        );
        const common = { value: v[f.key] as string, onChange: (e: { target: { value: string } }) => set(f.key, e.target.value) };
        return (
          <Field key={f.key} label={f.label} error={errors[f.key]} hint={f.hint} className={span}>
            {f.type === 'textarea' ? <textarea {...common} /> : f.type === 'select' ? <select {...common}><option value="" disabled>{t("Choose")}</option>{f.options!.map(([val, l]) => <option key={val} value={val}>{l}</option>)}</select>
              : <input type={f.type === 'list' ? 'text' : f.type ?? 'text'} step={f.type === 'number' ? 'any' : undefined} {...common} />}
          </Field>
        );
      })}
      <div className="mt-2 sm:col-span-2"><button type="submit" className="btn btn-gold" disabled={busy}>{submitLabel}</button></div>
    </form>
  );
}

export const Editor = ({ open, onClose, title, ...rest }: { open: boolean; onClose: () => void; title: string } & Parameters<typeof EntityForm>[0]) => (
  <Modal open={open} onClose={onClose} title={title} wide><EntityForm {...rest} /></Modal>
);
