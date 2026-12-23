import { CalendarPlus } from 'lucide-react';
import { t } from '../lib/i18n';
import { useState, type ReactNode } from 'react';
import { useSite, useToast } from '../context';
import { api } from '../lib/api';
import { BRAND } from '../lib/config';
import { formatDate, formatTime, restaurantNow } from '../lib/format';
import { SEATING_LABEL, type Reservation } from '../lib/types';
import { WhenPicker, type When } from './Booking';
import { Confirm, Field, Modal, Status } from './ui';

export const isUpcoming = (r: Reservation) => { const n = restaurantNow(); return ['pending', 'confirmed'].includes(r.status) && `${r.date} ${r.time}` > `${n.date} ${n.time}`; };

function downloadIcs(r: Reservation, location: string, minutes: number) {
  // Floating local time: the event lands at the restaurant's wall-clock time.
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').slice(0, 15);
  const start = new Date(`${r.date}T${r.time}:00Z`);
  const esc = (s: string) => s.replace(/[\;,]/g, '\\$&');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${BRAND.name}//Reservations//EN`, 'BEGIN:VEVENT', `UID:${r.code}@tasteheaven`, `DTSTAMP:${stamp(new Date())}Z`,
    `DTSTART:${stamp(start)}`, `DTEND:${stamp(new Date(start.getTime() + minutes * 60_000))}`, `SUMMARY:${esc(t("Dinner at {name}", { name: BRAND.name }))}`, `LOCATION:${esc(location)}`,
    `DESCRIPTION:${esc(t("Reference {code}, {n} guests", { code: r.code, n: r.party_size }))}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = `taste-heaven-${r.code}.ics`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function Details({ r }: { r: Reservation }) {
  const rows: [string, ReactNode][] = [
    [t("Reference"), <span className="tracking-widest">{r.code}</span>], [t("Status"), <Status value={r.status} />], [t("Date"), formatDate(r.date)], [t("Time"), formatTime(r.time)],
    [t("Guests"), r.party_size], [t("Seating"), t(SEATING_LABEL[r.seating])], [t("Name"), r.name], [t("Email"), r.email], [t("Phone"), r.phone],
    ...(r.occasion ? [[t("Occasion"), r.occasion] as [string, ReactNode]] : []), ...(r.requests ? [[t("Requests"), r.requests] as [string, ReactNode]] : []),
  ];
  return <dl className="border-t border-line">{rows.map(([k, v]) => <div key={k} className="flex justify-between gap-6 border-b border-line py-2.5"><dt className="muted">{k}</dt><dd className="min-w-0 break-words text-right">{v}</dd></div>)}</dl>;
}

export function ReservationActions({ r, onChanged }: { r: Reservation; onChanged: (r: Reservation) => void }) {
  const toast = useToast();
  const { info } = useSite();
  const [editing, setEditing] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [busy, setBusy] = useState(false);
  const [when, setWhen] = useState<When>({ date: r.date, time: r.time, party_size: r.party_size, seating: r.seating });
  const [requests, setRequests] = useState(r.requests);
  if (!isUpcoming(r)) return null;

  const save = async () => {
    setBusy(true);
    try {
      const next = await api.changeReservation(r.code, r.email, { ...when, requests });
      onChanged(next); setEditing(false);
      toast(next.status === 'pending' ? t("Reservation changed. Our team will confirm it.") : t("Reservation changed."));
    } catch (e) { toast((e as Error).message, true); } finally { setBusy(false); }
  };

  return (
    <div className="flex flex-wrap gap-3 print:hidden">
      <button className="btn btn-line btn-sm" onClick={() => { setWhen({ date: r.date, time: r.time, party_size: r.party_size, seating: r.seating }); setRequests(r.requests); setEditing(true); }}>{t("Change reservation")}</button>
      <button className="btn btn-quiet btn-sm" onClick={() => setCancelling(true)}>{t("Cancel reservation")}</button>
      <button className="btn btn-quiet btn-sm" onClick={() => downloadIcs(r, `${info.address}, ${info.city}`, info.dining_minutes)}><CalendarPlus size={15} aria-hidden />{t("Add to calendar")}</button>
      <Modal open={editing} onClose={() => setEditing(false)} title={t("Change reservation")} wide>
        <WhenPicker value={when} onChange={setWhen} own={{ code: r.code, email: r.email }} />
        <Field label={t("Special requests")} className="mt-5"><textarea maxLength={1000} value={requests} onChange={(e) => setRequests(e.target.value)} /></Field>
        <div className="mt-6 flex justify-end"><button className="btn btn-gold" disabled={!when.time || busy} onClick={save}>{t("Save changes")}</button></div>
      </Modal>
      <Confirm open={cancelling} onClose={() => setCancelling(false)} title={t("Cancel this reservation?")} action={t("Cancel reservation")}
        body={t("{date} at {time} for {n} guests. The table will be released to other guests.", { date: formatDate(r.date), time: formatTime(r.time), n: r.party_size })}
        onConfirm={async () => { onChanged(await api.cancelReservation(r.code, r.email)); toast(t("Reservation cancelled.")); }} />
    </div>
  );
}
