import { ChevronLeft, ChevronRight, CloudSun } from 'lucide-react';
import { localeOf, t } from '../lib/i18n';
import { useState } from 'react';
import { useSite } from '../context';
import { api } from '../lib/api';
import { addDays, formatDate, formatNumber, formatTime, restaurantNow, weekdayOf } from '../lib/format';
import { SEATING_LABEL, type Seating } from '../lib/types';
import { ErrorState, Field, useAsync } from './ui';

const month = (d: string, step: number) => { const x = new Date(`${d.slice(0, 7)}-01T00:00:00Z`); x.setUTCMonth(x.getUTCMonth() + step); return x.toISOString().slice(0, 10); };

export function Calendar({ value, onChange }: { value: string; onChange: (d: string) => void }) {
  const { info, hours } = useSite();
  const today = restaurantNow().date, last = addDays(today, info.booking_window_days);
  const [view, setView] = useState(month(value || today, 0));
  const lead = (weekdayOf(view) + 6) % 7;
  const days = Array.from({ length: 31 }, (_, i) => addDays(view, i)).filter((d) => d.slice(0, 7) === view.slice(0, 7));
  const title = new Intl.DateTimeFormat(localeOf(), { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${view}T00:00:00Z`));
  return (
    <div className="border border-line bg-coal p-3 sm:p-4">
      <div className="mb-3 flex items-center justify-between">
        <button type="button" className="p-2 disabled:opacity-25" aria-label={t("Previous month")} disabled={view <= today.slice(0, 8) + '01'} onClick={() => setView(month(view, -1))}><ChevronLeft size={18} className="flip" /></button>
        <span className="font-display text-xl" aria-live="polite">{title}</span>
        <button type="button" className="p-2 disabled:opacity-25" aria-label={t("Next month")} disabled={month(view, 1) > last} onClick={() => setView(month(view, 1))}><ChevronRight size={18} className="flip" /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {[1, 2, 3, 4, 5, 6, 0].map((d) => <span key={d} className="muted py-1 text-xs" aria-hidden>{new Intl.DateTimeFormat(localeOf(), { weekday: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 7 + d)))}</span>)}
        {Array.from({ length: lead }, (_, i) => <span key={i} />)}
        {days.map((d) => {
          const off = d < today || d > last || !!hours.find((h) => h.weekday === weekdayOf(d))?.closed;
          return (
            <button type="button" key={d} disabled={off} aria-pressed={value === d} aria-label={formatDate(d) + (off ? `, ${t("unavailable")}` : '')} onClick={() => onChange(d)}
              className={`aspect-square text-sm transition-colors ${value === d ? 'bg-gold text-ink' : off ? 'cursor-not-allowed text-stone/35 line-through' : 'hover:bg-ash'} ${d === today && value !== d ? 'border border-gold/50' : ''}`}>
              {formatNumber(Number(d.slice(8)))}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** External API: the forecast for the chosen evening, with advice on the terrace. */
function Weather({ date, seating }: { date: string; seating: Seating }) {
  const forecast = useAsync(() => api.weather(date), [date]);
  const f = forecast.data;
  if (forecast.loading || !f || !f.available) return null; // a forecast is a bonus, so stay quiet when it is not available
  const advice = f.terrace ? t("A good evening for the terrace.") : seating === 'terrace' ? t("The forecast is unsettled. Our terrace is covered, but the main room may be more comfortable.") : t("Mild or unsettled weather: the dining room will be comfortable.");
  return (
    <p role="status" className="mt-4 flex items-start gap-3 border border-line bg-coal p-4 text-sm">
      <CloudSun size={20} className="mt-0.5 shrink-0 text-gold" aria-hidden />
      <span><strong className="font-normal text-gold-soft">{t("Forecast: {max}° / {min}°, {rain}% chance of rain.", { max: formatNumber(f.max), min: formatNumber(f.min), rain: formatNumber(f.rain) })}</strong>{' '}<span className="muted">{advice}</span></span>
    </p>
  );
}

export interface When { date: string; time: string; party_size: number; seating: Seating; }

export function WhenPicker({ value, onChange, own, version = 0, error }: { value: When; onChange: (v: When) => void; own?: { code: string; email: string }; version?: number; error?: string }) {
  const { info } = useSite();
  const slots = useAsync(async () => (value.date ? api.slots(value.date, value.party_size, value.seating, own) : []), [value.date, value.party_size, value.seating, version]);
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <p className="label mb-2">{t("Date")}</p>
        <Calendar value={value.date} onChange={(date) => onChange({ ...value, date, time: '' })} />
        {value.date && <Weather date={value.date} seating={value.seating} />}
      </div>
      <div className="flex flex-col gap-5">
        <Field label={t("Guests")}>
          <select value={value.party_size} onChange={(e) => onChange({ ...value, party_size: Number(e.target.value), time: '' })}>
            {Array.from({ length: info.max_party }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n === 1 ? t("1 guest") : t("{n} guests", { n })}</option>)}
          </select>
        </Field>
        <Field label={t("Seating preference")}>
          <select value={value.seating} onChange={(e) => onChange({ ...value, seating: e.target.value as Seating, time: '' })}>
            {Object.entries(SEATING_LABEL).filter(([key]) => key !== 'private').map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}
          </select>
        </Field>
        <div>
          <p className="label mb-2" id="time-label">{t("Time")}{value.date && `, ${formatDate(value.date, 'short')}`}</p>
          {!value.date ? <p className="muted">{t("Choose a date to see free times.")}</p>
            : slots.loading ? <p className="muted" role="status">{t("Checking tables")}</p>
            : slots.error ? <ErrorState message={slots.error} retry={slots.reload} />
            : !slots.data?.length ? <p role="status">{t("No tables are free for that combination. Try another date, party size or seating.")}</p>
            : (
              <div role="group" aria-labelledby="time-label" className="grid grid-cols-3 gap-2">
                {slots.data.map((t) => (
                  <button type="button" key={t} aria-pressed={value.time === t} onClick={() => onChange({ ...value, time: t })}
                    className={`border py-2.5 text-sm transition-colors ${value.time === t ? 'border-gold bg-gold text-ink' : 'border-line hover:border-gold'}`}>{formatTime(t)}</button>
                ))}
              </div>
            )}
          {error && <p className="error-text mt-2" role="alert">{error}</p>}
        </div>
      </div>
    </div>
  );
}
