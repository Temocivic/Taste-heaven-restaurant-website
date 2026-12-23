import { Plus } from 'lucide-react';
import { useState } from 'react';
import { t } from '../../lib/i18n';
import { Details, isUpcoming } from '../../components/ReservationCard';
import { Confirm, Field, Img, Modal, Status } from '../../components/ui';
import { useSite } from '../../context';
import { api } from '../../lib/api';
import { formatDate, formatTime } from '../../lib/format';
import type { Profile, Reservation, ReservationStatus } from '../../lib/types';
import { Act, DataTable, Editor, useAction, useList, usePaged } from './common';

const STATUSES: [string, string][] = ['pending', 'confirmed', 'seated', 'completed', 'cancelled', 'rejected', 'no_show'].map((s) => [s, t(s.replace('_', ' '))]);

export function ReservationsAdmin() {
  const { emailEnabled } = useSite();
  const list = usePaged('reservations', { when: 'future' }), tables = useList('restaurant_tables');
  const run = useAction();
  const [view, setView] = useState<Reservation | null>(null);
  const [billing, setBilling] = useState<Reservation | null>(null);
  const [bill, setBill] = useState('');
  const [closing, setClosing] = useState<{ r: Reservation; status: 'rejected' | 'cancelled' } | null>(null);
  const set = (r: Reservation, status: ReservationStatus, extra: Partial<Reservation> = {}) =>
    run(async () => { await api.admin.update('reservations', r.id, { status, ...extra }); await list.reload(); }, t("Reservation {code}: {status}.", { code: r.code, status: t(status.replace('_', ' ')) }));

  return (
    <>
      <DataTable paged={list} rowKey={(r) => r.id} empty={t("No reservations yet.")}
        filters={[
          { key: 'when', label: t("When"), options: [['today', t("Today")], ['future', t("Today and later")], ['past', t("Past")]] },
          { key: 'status', label: t("Status"), options: STATUSES },
        ]}
        columns={[
          { label: t("Guest"), cell: (r) => <button className="link text-start" onClick={() => setView(r)}>{r.name}</button> },
          { label: t("When"), cell: (r) => <span className="whitespace-nowrap">{formatDate(r.date, 'short')}, {formatTime(r.time)}</span> },
          { label: t("Party"), cell: (r) => r.party_size },
          { label: t("Table"), cell: (r) => tables.data?.find((t) => t.id === r.table_id)?.label ?? r.table_id },
          { label: t("Status"), cell: (r) => <Status value={r.status} /> },
        ]}
        actions={(r) => <>
          {r.status === 'pending' && <><Act onClick={() => set(r, 'confirmed')}>{t("Confirm")}</Act><Act danger onClick={() => setClosing({ r, status: 'rejected' })}>{t("Reject")}</Act></>}
          {r.status === 'confirmed' && <><Act onClick={() => set(r, 'seated')}>{t("Seat")}</Act><Act onClick={() => set(r, 'no_show')}>{t("No-show")}</Act><Act danger onClick={() => setClosing({ r, status: 'cancelled' })}>{t("Cancel")}</Act></>}
          {(r.status === 'seated' || r.status === 'completed') && <Act onClick={() => { setBill(r.bill_total?.toString() ?? ''); setBilling(r); }}>{r.status === 'seated' ? t("Complete") : t("Edit bill")}</Act>}
        </>} />
      <Modal open={!!view} onClose={() => setView(null)} title={t("Reservation")}>{view && <Details r={view} />}</Modal>
      <Modal open={!!billing} onClose={() => setBilling(null)} title={t("Record the bill")}>
        <form onSubmit={async (e) => { e.preventDefault(); const n = Number(bill); if (bill === '' || !(n >= 0)) return; if (await set(billing!, 'completed', { bill_total: n })) setBilling(null); }}>
          <Field label={t("Bill total")} hint={t("For your revenue report only. No payment is taken.")}><input type="number" min={0} step="0.01" required value={bill} onChange={(e) => setBill(e.target.value)} /></Field>
          <button className="btn btn-gold mt-5">{t("Save and complete")}</button>
        </form>
      </Modal>
      <Confirm open={!!closing} onClose={() => setClosing(null)} title={closing?.status === 'rejected' ? t("Reject this request?") : t("Cancel this booking?")}
        body={`${closing?.r.name}, ${t("{n} guests", { n: closing?.r.party_size ?? 0 })}. ${emailEnabled ? t("The guest will be emailed.") : t("Email is not set up, so contact the guest directly.")}`} action={closing?.status === 'rejected' ? t("Reject booking") : t("Cancel booking")}
        onConfirm={() => set(closing!.r, closing!.status)} />
    </>
  );
}

export function CustomersAdmin() {
  const list = usePaged('profiles'), bookings = useList('reservations');
  const run = useAction();
  const [edit, setEdit] = useState<Partial<Profile> | null>(null);
  const [view, setView] = useState<Profile | null>(null);
  const [del, setDel] = useState<Profile | null>(null);
  const of = (p: Profile) => (bookings.data ?? []).filter((r) => r.user_id === p.id);
  return (
    <>
      <DataTable paged={list} rowKey={(r) => r.id} toolbar={<button className="btn btn-gold" onClick={() => setEdit({ role: 'customer' })}><Plus size={16} />{t("Add user")}</button>}
        filters={[{ key: 'role', label: t("Role"), options: [['customer', t("Customer")], ['admin', t("Administrator")]] }, { key: 'newsletter', label: t("Newsletter"), options: [['yes', t("Opted in")], ['no', t("Not opted in")]] }]}
        columns={[{ label: t("Name"), cell: (r) => <span className="flex items-center gap-3">{r.avatar_url ? <Img src={r.avatar_url} alt="" width={80} className="h-8 w-8 shrink-0 rounded-full" /> : null}{r.full_name || t("No name")}</span> }, { label: t("Role"), cell: (r) => (r.role === 'admin' ? t("Administrator") : t("Customer")) }, { label: t("Email"), cell: (r) => r.email }, { label: t("Phone"), cell: (r) => r.phone || t("None") }, { label: t("Bookings"), cell: (r) => of(r).length }]}
        actions={(r) => <><Act onClick={() => setView(r)}>{t("History")}</Act><Act onClick={() => setEdit(r)}>{t("Edit")}</Act><Act danger onClick={() => setDel(r)}>{t("Delete")}</Act></>} />
      {edit && <Editor open onClose={() => setEdit(null)} title={edit.id ? t("Edit user") : t("Add user")} initial={edit as unknown as Record<string, unknown>} submitLabel={t("Save user")}
        fields={[
          ...(edit.id ? [] : [{ key: 'email', label: t("Email"), type: 'email' as const, required: true }]),
          { key: 'full_name', label: t("Full name"), required: true }, { key: 'phone', label: t("Phone") },
          { key: 'role', label: t("Role"), type: 'select', required: true, options: [['customer', t("Customer")], ['admin', t("Administrator")]] },
          { key: 'password', label: edit.id ? t("New password (leave empty to keep the current one)") : t("Password"), type: 'password', required: !edit.id, hint: t("At least 8 characters, with upper and lower case letters and a number.") },
          { key: 'dietary_notes', label: t("Dietary notes"), type: 'textarea' },
        ]}
        onSave={async (v) => {
          const ok = edit.id ? await run(() => api.admin.update('profiles', edit.id!, v as never), t("User saved.")) : await run(() => api.admin.insert('profiles', v as never), t("User created."));
          if (ok) { await list.reload(); setEdit(null); }
        }} />}
      <Modal open={!!view} onClose={() => setView(null)} title={view?.full_name || t("Customer")}>
        {view && <>
          {view.dietary_notes && <p className="mb-4">{t("Dietary notes:")}{' '}{view.dietary_notes}</p>}
          <p className="muted mb-3">{of(view).filter(isUpcoming).length}{' '}{t("upcoming")}</p>
          <ul>{of(view).map((r) => <li key={r.id} className="flex justify-between gap-3 border-b border-line py-2"><span>{formatDate(r.date, 'short')}, {formatTime(r.time)}, {r.party_size}{' '}{t("guests")}</span><Status value={r.status} /></li>)}</ul>
          {!of(view).length && <p>{t("No reservations linked to this account.")}</p>}
        </>}
      </Modal>
      <Confirm open={!!del} onClose={() => setDel(null)} title={t("Delete {name}?", { name: del?.full_name || del?.email || '' })} body={t("Their account and profile are removed. Past reservations stay in your records.")} action={t("Delete customer")}
        onConfirm={async () => { await api.admin.remove('profiles', del!.id); await list.reload(); }} />
    </>
  );
}

export function InboxAdmin({ table }: { table: 'event_inquiries' | 'contact_messages' }) {
  const list = usePaged(table);
  const run = useAction();
  const [view, setView] = useState<Record<string, unknown> | null>(null);
  type Row = { id: string; name: string; email: string; status: 'new' | 'contacted' | 'closed'; created_at: string; event_type?: string; subject?: string };
  return (
    <>
      <DataTable<Row> paged={list as never} rowKey={(r) => r.id}
        filters={[{ key: 'status', label: t("Status"), options: [['new', t("New")], ['contacted', t("Contacted")], ['closed', t("Closed")]] }]}
        columns={[{ label: t("From"), cell: (r) => r.name }, { label: t("About"), cell: (r) => r.subject ?? r.event_type }, { label: t("Received"), cell: (r) => formatDate(r.created_at, 'short') }, { label: t("Status"), cell: (r) => <Status value={r.status} /> }]}
        actions={(r) => <>
          <Act onClick={() => setView(r as unknown as Record<string, unknown>)}>{t("Read")}</Act>
          {(['contacted', 'closed'] as const).filter((s) => s !== r.status).map((s) => <Act key={s} onClick={() => run(async () => { await api.admin.update(table, r.id, { status: s }); await list.reload(); }, t("Marked {status}.", { status: t(s) }))}>{t("Mark {status}", { status: t(s) })}</Act>)}
        </>} />
      <Modal open={!!view} onClose={() => setView(null)} title={String(view?.name ?? '')}>
        <dl>{view && Object.entries(view).filter(([k, v]) => v !== '' && !['id', 'name', 'status', 'created_at'].includes(k)).map(([k, v]) => <div key={k} className="border-b border-line py-2"><dt className="muted text-sm capitalize">{k.replace('_', ' ')}</dt><dd className="whitespace-pre-wrap break-words">{String(v)}</dd></div>)}</dl>
        {view && <a className="btn btn-line mt-5" href={`mailto:${view.email}`}>{t("Reply by email")}</a>}
      </Modal>
    </>
  );
}

export function SubscribersAdmin() {
  const list = usePaged('newsletter_subscribers');
  const [del, setDel] = useState<string | null>(null);
  const exportCsv = async () => {
    const all = await api.admin.list('newsletter_subscribers');
    // Prefix formula characters so spreadsheet apps treat values as text.
    const safe = (s: string) => `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([['email,joined', ...all.map((s) => `${safe(s.email)},${s.created_at.slice(0, 10)}`)].join('\n')], { type: 'text/csv' }));
    a.download = 'subscribers.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return (
    <>
      <DataTable paged={list} rowKey={(r) => r.id} empty={t("No subscribers yet.")}
        toolbar={<button className="btn btn-line" onClick={() => void exportCsv()} disabled={!list.total}>{t("Export CSV")}</button>}
        columns={[{ label: t("Email"), cell: (r) => r.email }, { label: t("Joined"), cell: (r) => formatDate(r.created_at, 'short') }]}
        actions={(r) => <Act danger onClick={() => setDel(r.id)}>{t("Remove")}</Act>} />
      <Confirm open={!!del} onClose={() => setDel(null)} title={t("Remove this subscriber?")} body={t("They will no longer be on the list.")} action={t("Remove")} onConfirm={async () => { await api.admin.remove('newsletter_subscribers', del!); await list.reload(); }} />
    </>
  );
}
