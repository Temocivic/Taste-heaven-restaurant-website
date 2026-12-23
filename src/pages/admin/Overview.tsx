import { Link } from 'react-router-dom';
import { t } from '../../lib/i18n';
import { ErrorState, Spinner, useAsync } from '../../components/ui';
import { useSite } from '../../context';
import { api } from '../../lib/api';
import { addDays, formatDate, formatPrice, formatTime, restaurantNow } from '../../lib/format';
import { ACTIVE_STATUSES } from '../../lib/types';

export default function Overview() {
  const { info } = useSite();
  const data = useAsync(async () => {
    const [reservations, profiles, inquiries, messages, reviews] = await Promise.all([api.admin.list('reservations'), api.admin.list('profiles'), api.admin.list('event_inquiries'), api.admin.list('contact_messages'), api.admin.list('reviews')]);
    return { reservations, profiles, inquiries, messages, reviews };
  });
  if (data.error) return <ErrorState message={data.error} retry={data.reload} />;
  if (!data.data) return <Spinner />;
  const { reservations, profiles, inquiries, messages, reviews } = data.data;
  const today = restaurantNow().date;
  const live = reservations.filter((r) => ACTIVE_STATUSES.includes(r.status));
  const todays = live.filter((r) => r.date === today), upcoming = live.filter((r) => r.date >= today);
  const revenue = reservations.reduce((s, r) => s + (r.bill_total ?? 0), 0);
  const month = reservations.filter((r) => r.date.slice(0, 7) === today.slice(0, 7)).reduce((s, r) => s + (r.bill_total ?? 0), 0);
  const forecast = upcoming.reduce((s, r) => s + r.party_size * info.avg_spend, 0);
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i)).map((d) => ({ d, covers: live.filter((r) => r.date === d).reduce((s, r) => s + r.party_size, 0) }));
  const max = Math.max(1, ...days.map((d) => d.covers));
  const counts = ['pending', 'confirmed', 'seated', 'completed', 'cancelled', 'rejected', 'no_show'].map((s) => ({ s, n: reservations.filter((r) => r.status === s).length }));
  const activity = [
    ...reservations.map((r) => ({ at: r.created_at, text: t("{name} booked {n} for {date} at {time}", { name: r.name, n: r.party_size, date: formatDate(r.date, 'short'), time: formatTime(r.time) }) })),
    ...inquiries.map((r) => ({ at: r.created_at, text: t("{name} enquired about {type}", { name: r.name, type: t(r.event_type.toLowerCase()) }) })),
    ...messages.map((r) => ({ at: r.created_at, text: t("{name} sent a message: {subject}", { name: r.name, subject: r.subject }) })),
    ...reviews.map((r) => ({ at: r.created_at, text: t("{name} left a {n}-star review", { name: r.author, n: r.rating }) })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
  const pending = reservations.filter((r) => r.status === 'pending' && r.date >= today).length;

  const stats: [string, string | number, string][] = [
    [t("Total reservations"), reservations.length, t("all time")], [t("Today"), todays.length, t("{n} guests", { n: todays.reduce((s, r) => s + r.party_size, 0) })],
    [t("Upcoming"), upcoming.length, pending ? t("{n} waiting for approval", { n: pending }) : t("none waiting")], [t("Customers"), profiles.length, t("registered accounts")],
    [t("Recorded revenue"), formatPrice(revenue), t("{amount} this month", { amount: formatPrice(month) })], [t("Forecast"), formatPrice(forecast), t("upcoming guests at {amount} each", { amount: formatPrice(info.avg_spend) })],
  ];
  return (
    <div className="space-y-10">
      {pending > 0 && <p className="border border-gold/50 px-4 py-3">{pending} {pending === 1 ? 'request needs' : 'requests need'}{' '}{t("a decision.")}{' '}<Link to="/admin/reservations" className="link">{t("Review reservations")}</Link></p>}
      <div className="grid gap-px border border-line bg-line sm:grid-cols-2 xl:grid-cols-3">
        {stats.map(([label, value, note]) => <div key={label} className="bg-coal p-5"><p className="muted">{label}</p><p className="my-1 font-display text-4xl text-gold-soft">{value}</p><p className="muted text-sm">{note}</p></div>)}
      </div>
      <div className="grid gap-8 xl:grid-cols-[2fr_1fr]">
        <figure className="border border-line p-5">
          <figcaption className="mb-4"><h2 className="text-2xl">{t("Guests booked, next 14 days")}</h2></figcaption>
          <div className="flex h-52 items-end gap-1 border-b border-line">
            {days.map(({ d, covers }) => (
              <div key={d} className="group relative flex h-full flex-1 flex-col justify-end" tabIndex={0} aria-label={t("{date}: {n} guests", { date: formatDate(d, 'short'), n: covers })}>
                <span className="muted mb-1 text-center text-xs">{covers || ''}</span>
                <div className="mx-auto w-full max-w-6 rounded-t-[4px] bg-gold transition-colors group-hover:bg-ivory" style={{ height: `${(covers / max) * 82}%`, minHeight: covers ? 3 : 0 }} />
                <span role="tooltip" className="pointer-events-none absolute -top-2 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap border border-line bg-ash px-2 py-1 text-xs group-hover:block group-focus:block">{formatDate(d, 'short')}: {covers}</span>
              </div>
            ))}
          </div>
          <div className="muted mt-1 flex gap-1 text-xs" aria-hidden>{days.map(({ d }) => <span key={d} className="flex-1 text-center">{Number(d.slice(8))}</span>)}</div>
        </figure>
        <section className="border border-line p-5">
          <h2 className="mb-4 text-2xl">{t("Reservations by status")}</h2>
          <ul className="space-y-3">
            {counts.map(({ s, n }) => <li key={s} className="grid grid-cols-[6rem_1fr_2rem] items-center gap-3 text-sm"><span className="capitalize">{t(s.replace('_', ' '))}</span><span className="h-2"><span className="block h-full rounded-r-[4px] bg-gold" style={{ width: `${(n / Math.max(1, reservations.length)) * 100}%` }} /></span><span className="text-right">{n}</span></li>)}
          </ul>
        </section>
      </div>
      <section>
        <h2 className="mb-3 text-2xl">{t("Recent activity")}</h2>
        {!activity.length ? <p className="muted">{t("Bookings, enquiries and messages will appear here.")}</p> : (
          <ul className="border-t border-line">{activity.map((a, i) => <li key={i} className="flex flex-wrap justify-between gap-3 border-b border-line py-3"><span>{a.text}</span><time className="muted text-sm">{formatDate(a.at, 'short')}</time></li>)}</ul>
        )}
      </section>
    </div>
  );
}
