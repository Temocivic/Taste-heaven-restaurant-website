import { Plus, Star } from 'lucide-react';
import { loc, t } from '../../lib/i18n';
import { useState } from 'react';
import { Confirm, ErrorState, Img, Spinner, Status } from '../../components/ui';
import { useSite } from '../../context';
import { api } from '../../lib/api';
import { formatDate, formatPrice, WEEKDAYS } from '../../lib/format';
import { DIETARY, SEATING_LABEL, type Category, type DayHours, type MenuItem, type Offer, type RestaurantTable } from '../../lib/types';
import { Act, DataTable, Editor, EntityForm, useAction, useList, usePaged, type FieldSpec } from './common';

const slugify = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `item-${Date.now()}`;

export function MenuAdmin() {
  const items = usePaged('menu_items'), cats = useList('menu_categories');
  const run = useAction();
  const [edit, setEdit] = useState<Partial<MenuItem> | null>(null);
  const [del, setDel] = useState<MenuItem | null>(null);
  const catName = (id: string) => (() => { const c = cats.data?.find((x) => x.id === id); return c ? loc(c, 'name') : ''; })();
  const fields: FieldSpec[] = [
    { key: 'name', label: t("Dish name"), required: true }, { key: 'name_ar', label: t("Dish name (Arabic)") }, { key: 'category_id', label: t("Category"), type: 'select', required: true, options: (cats.data ?? []).map((c) => [c.id, loc(c, 'name')]) },
    { key: 'price', label: t("Price"), type: 'number', decimal: false, required: true, min: 460, max: 2600 }, { key: 'sort_order', label: t("Position in menu"), type: 'number' },
    { key: 'description', label: t("Description"), type: 'textarea', required: true }, { key: 'description_ar', label: t("Description (Arabic)"), type: 'textarea' }, { key: 'ingredients', label: t("Ingredients, separated by commas"), type: 'list' }, { key: 'ingredients_ar', label: t("Ingredients in Arabic, separated by commas"), type: 'list' },
    { key: 'dietary', label: t("Dietary information"), type: 'multi', options: DIETARY.map((d) => [d, t(d)]) }, { key: 'image_url', label: t("Photo"), type: 'image' },
    { key: 'available', label: t("Available today"), type: 'checkbox' }, { key: 'chef_recommended', label: t("Chef recommends"), type: 'checkbox' },
    { key: 'signature', label: t("Signature dish"), type: 'checkbox' }, { key: 'chef_special', label: t("Chef’s special on home page"), type: 'checkbox' },
  ];
  return (
    <>
      <DataTable paged={items} rowKey={(r) => r.id}
        filters={[{ key: 'category', label: t("Category"), options: (cats.data ?? []).map((c) => [c.id, loc(c, 'name')]) }, { key: 'available', label: t("Availability"), options: [['yes', t("Available")], ['no', t("Unavailable")]] }]}
        toolbar={<button className="btn btn-gold" onClick={() => setEdit({ available: true, sort_order: items.total + 1 })}><Plus size={16} />{t("Add dish")}</button>}
        columns={[
          { label: t("Dish"), cell: (r) => <span className="flex items-center gap-3"><Img src={r.image_url} alt="" width={120} className="hidden h-11 w-11 shrink-0 md:block" />{loc(r, 'name')}</span> },
          { label: t("Category"), cell: (r) => catName(r.category_id) }, { label: t("Price"), cell: (r) => formatPrice(r.price) },
          { label: t("Availability"), cell: (r) => <span className={r.available ? 'text-sage' : 'text-rose'}>{r.available ? t("Available") : t("Unavailable")}</span> },
        ]}
        actions={(r) => <>
          <Act onClick={() => run(async () => { await api.admin.update('menu_items', r.id, { available: !r.available }); await items.reload(); }, t("{name} updated.", { name: r.name }))}>{r.available ? t("Mark unavailable") : t("Mark available")}</Act>
          <Act onClick={() => setEdit(r)}>{t("Edit")}</Act><Act danger onClick={() => setDel(r)}>{t("Delete")}</Act>
        </>} />
      {edit && <Editor open onClose={() => setEdit(null)} title={edit.id ? t("Edit dish") : t("Add dish")} fields={fields} initial={edit as Record<string, unknown>} submitLabel={t("Save dish")}
        onSave={async (v) => {
          if (edit.id) await api.admin.update('menu_items', edit.id, v); else await api.admin.insert('menu_items', { ...v, slug: slugify(String(v.name)) });
          await items.reload(); setEdit(null); await run(async () => {}, t("Dish saved."));
        }} />}
      <Confirm open={!!del} onClose={() => setDel(null)} title={t("Delete {name}?", { name: del?.name ?? '' })} body={t("The dish will be removed from the menu. This cannot be undone.")} action={t("Delete dish")}
        onConfirm={async () => { await api.admin.remove('menu_items', del!.id); await items.reload(); }} />
    </>
  );
}

/** Table + add/edit/delete for simple entities. */
function Crud<T extends object>({ table, noun, fields, columns, search, blank, prepare, sort, id }: {
  table: 'menu_categories' | 'restaurant_tables' | 'offers'; noun: string; fields: FieldSpec[]; columns: { label: string; cell: (r: T) => React.ReactNode }[];
  search: (r: T) => string; blank: Partial<T>; prepare?: (v: Record<string, unknown>, isNew: boolean) => Record<string, unknown>; sort: (a: T, b: T) => number; id: (r: T) => string;
}) {
  const list = usePaged(table);
  const run = useAction();
  const [edit, setEdit] = useState<{ row: Partial<T>; key?: string } | null>(null);
  const [del, setDel] = useState<T | null>(null);
  return (
    <>
      <DataTable<T> paged={list as never} rowKey={id} columns={columns}
        toolbar={<button className="btn btn-gold" onClick={() => setEdit({ row: blank })}><Plus size={16} />{t("Add {noun}", { noun: t(noun) })}</button>}
        actions={(r) => <><Act onClick={() => setEdit({ row: r, key: id(r) })}>{t("Edit")}</Act><Act danger onClick={() => setDel(r)}>{t("Delete")}</Act></>} />
      {edit && <Editor open onClose={() => setEdit(null)} title={edit.key ? t("Edit {noun}", { noun: t(noun) }) : t("Add {noun}", { noun: t(noun) })} fields={fields} initial={edit.row as Record<string, unknown>} submitLabel={t("Save {noun}", { noun: t(noun) })}
        onSave={async (v) => {
          const data = (prepare?.(v, !edit.key) ?? v) as never;
          if (edit.key) await api.admin.update(table, edit.key, data); else await api.admin.insert(table, data);
          await list.reload(); setEdit(null); await run(async () => {}, t("Saved."));
        }} />}
      <Confirm open={!!del} onClose={() => setDel(null)} title={t("Delete this {noun}?", { noun: t(noun) })} body={t("This cannot be undone. Entries that are still in use cannot be deleted.")} action={t("Delete {noun}", { noun: t(noun) })}
        onConfirm={async () => { await api.admin.remove(table, id(del!)); await list.reload(); }} />
    </>
  );
}

export const CategoriesAdmin = () => (
  <Crud<Category> key="c" table="menu_categories" noun="category" id={(r) => r.id} sort={(a, b) => a.sort_order - b.sort_order} search={(r) => r.name} blank={{ sort_order: 9 }}
    fields={[{ key: 'name', label: t("Name"), required: true }, { key: 'name_ar', label: t("Name (Arabic)") }, { key: 'sort_order', label: t("Position"), type: 'number' }]}
    prepare={(v, isNew) => (isNew ? { ...v, slug: slugify(String(v.name)) } : v)}
    columns={[{ label: t("Name"), cell: (r) => loc(r, 'name') }, { label: t("Position"), cell: (r) => r.sort_order }]} />
);

export const TablesAdmin = () => (
  <Crud<RestaurantTable> key="t" table="restaurant_tables" noun="table" id={(r) => r.id} sort={(a, b) => a.label.localeCompare(b.label)} search={(r) => `${r.label} ${r.area}`} blank={{ seats: 2, min_party: 1, area: 'main', active: true }}
    fields={[{ key: 'label', label: t("Table name"), required: true }, { key: 'area', label: t("Area"), type: 'select', required: true, options: [['main', t("Main room")], ['window', t("Window")], ['terrace', t("Terrace")], ['private', t("Private salon")]] },
      { key: 'seats', label: t("Seats"), type: 'number', required: true, min: 1, max: 100 }, { key: 'min_party', label: t("Smallest party"), type: 'number', required: true, min: 1, max: 100 }, { key: 'active', label: t("Open for booking"), type: 'checkbox' }]}
    columns={[{ label: t("Table"), cell: (r) => r.label }, { label: t("Area"), cell: (r) => <span className="capitalize">{t(SEATING_LABEL[r.area])}</span> }, { label: t("Seats"), cell: (r) => r.seats }, { label: t("Smallest party"), cell: (r) => r.min_party }, { label: t("Booking"), cell: (r) => (r.active ? t("Open") : t("Closed")) }]} />
);

export const OffersAdmin = () => (
  <Crud<Offer> key="o" table="offers" noun="offer" id={(r) => r.id} sort={(a, b) => b.valid_until.localeCompare(a.valid_until)} search={(r) => `${r.title} ${r.description}`} blank={{ active: true }}
    fields={[{ key: 'title', label: t("Title"), required: true, wide: true }, { key: 'title_ar', label: t("Title (Arabic)"), wide: true }, { key: 'description', label: t("Description"), type: 'textarea', required: true }, { key: 'description_ar', label: t("Description (Arabic)"), type: 'textarea' }, { key: 'valid_until', label: t("Valid until"), type: 'date', required: true }, { key: 'active', label: t("Show on the website"), type: 'checkbox' }]}
    columns={[{ label: t("Offer"), cell: (r) => loc(r, 'title') }, { label: t("Valid until"), cell: (r) => formatDate(r.valid_until, 'short') }, { label: t("Visible"), cell: (r) => (r.active ? t("Yes") : t("No")) }]} />
);

export function ReviewsAdmin() {
  const list = usePaged('reviews');
  const run = useAction();
  const [del, setDel] = useState<string | null>(null);
  const setStatus = (id: string, status: 'approved' | 'hidden') => run(async () => { await api.admin.update('reviews', id, { status }); await list.reload(); }, status === 'approved' ? t("Review published.") : t("Review hidden."));
  return (
    <>
      <DataTable paged={list} rowKey={(r) => r.id}
        filters={[{ key: 'status', label: t("Status"), options: [['pending', t("Pending")], ['approved', t("Approved")], ['hidden', t("Hidden")]] }]}
        columns={[
          { label: t("Guest"), cell: (r) => r.author },
          { label: t("Rating"), cell: (r) => <span className="inline-flex items-center gap-1">{r.rating}<Star size={13} className="text-gold" fill="currentColor" aria-label={t("stars")} /></span> },
          { label: t("Review"), cell: (r) => <span className="block max-w-md">{r.body}</span> },
          { label: t("Status"), cell: (r) => <Status value={r.status} /> },
        ]}
        actions={(r) => <>{r.status !== 'approved' && <Act onClick={() => setStatus(r.id, 'approved')}>{t("Approve")}</Act>}{r.status !== 'hidden' && <Act onClick={() => setStatus(r.id, 'hidden')}>{t("Hide")}</Act>}<Act danger onClick={() => setDel(r.id)}>{t("Delete")}</Act></>} />
      <Confirm open={!!del} onClose={() => setDel(null)} title={t("Delete this review?")} body={t("This cannot be undone.")} action={t("Delete review")} onConfirm={async () => { await api.admin.remove('reviews', del!); await list.reload(); }} />
    </>
  );
}

export function HoursAdmin() {
  const list = useList('opening_hours');
  const { reload } = useSite();
  const run = useAction();
  if (list.error) return <ErrorState message={list.error} retry={list.reload} />;
  if (!list.data) return <Spinner />;
  const rows = [1, 2, 3, 4, 5, 6, 0].map((d) => list.data!.find((h) => h.weekday === d)!).filter(Boolean);
  return (
    <div className="space-y-3">
      <p className="muted">{t("Changes apply to new bookings. Existing reservations are not cancelled.")}</p>
      {rows.map((h) => <HoursRow key={h.weekday} initial={h} onSave={(patch) => run(async () => {
        if (!patch.closed && patch.last_seating < patch.open) throw new Error(t("Last seating must be after opening time."));
        await api.admin.update('opening_hours', h.weekday, patch); await list.reload(); await reload();
      }, t("{day} saved.", { day: t(WEEKDAYS[h.weekday]) }))} />)}
    </div>
  );
}

function HoursRow({ initial, onSave }: { initial: DayHours; onSave: (h: DayHours) => void }) {
  const [h, setH] = useState(initial);
  const name = t(WEEKDAYS[h.weekday]);
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave(h); }} className="grid grid-cols-2 items-center gap-3 border border-line p-3 md:grid-cols-[9rem_8rem_1fr_1fr_auto]">
      <span>{name}</span>
      <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-[#c9b180]" checked={h.closed} onChange={(e) => setH({ ...h, closed: e.target.checked })} />{t("Closed")}</label>
      <label className="field">{t("Opens")}<input type="time" className="input" aria-label={t("{name} opens", { name })} required disabled={h.closed} value={h.open} onChange={(e) => setH({ ...h, open: e.target.value })} /></label>
      <label className="field">{t("Last seating")}<input type="time" className="input" aria-label={t("{name} last seating", { name })} required disabled={h.closed} value={h.last_seating} onChange={(e) => setH({ ...h, last_seating: e.target.value })} /></label>
      <button className="btn btn-quiet btn-sm col-span-2 md:col-span-1" aria-label={t("Save {noun}", { noun: name })}>{t("Save")}</button>
    </form>
  );
}

export function InfoAdmin() {
  const { info, reload } = useSite();
  const run = useAction();
  const fields: FieldSpec[] = [
    { key: 'address', label: t("Street address"), required: true }, { key: 'city', label: t("City"), required: true },
    { key: 'phone', label: t("Phone"), required: true }, { key: 'email', label: t("Email"), type: 'email', required: true },
    { key: 'instagram', label: t("Instagram link"), type: 'url' }, { key: 'facebook', label: t("Facebook link"), type: 'url' }, { key: 'x', label: t("X link"), type: 'url' },
    { key: 'dining_minutes', label: t("Minutes a table is held"), type: 'number', min: 30, max: 360, required: true },
    { key: 'slot_minutes', label: t("Minutes between booking times"), type: 'number', min: 15, max: 120, required: true },
    { key: 'auto_confirm_max_party', label: t("Confirm automatically up to (guests)"), type: 'number', min: 0, max: 100, required: true },
    { key: 'max_party', label: t("Largest online party"), type: 'number', min: 1, max: 100, required: true },
    { key: 'booking_window_days', label: t("Days bookable in advance"), type: 'number', min: 1, max: 365, required: true },
    { key: 'latitude', label: t("Latitude (for the weather forecast)"), type: 'number', decimal: true, min: -90, max: 90, required: true },
    { key: 'longitude', label: t("Longitude (for the weather forecast)"), type: 'number', decimal: true, min: -180, max: 180, required: true },
    { key: 'avg_spend', label: t("Average spend per guest (for forecasts)"), type: 'number', decimal: true, min: 0, max: 100000, required: true },
  ];
  return <div className="max-w-3xl"><EntityForm key={JSON.stringify(info)} fields={fields} initial={info as unknown as Record<string, unknown>} submitLabel={t("Save restaurant info")}
    onSave={(v) => run(async () => { await api.admin.update('restaurant_info', 1, v); await reload(); }, t("Restaurant info saved."))} /></div>;
}
