/** Availability rules. Used by the server; unique table-time locks in MongoDB back them up. */
import { addDays, restaurantNow, weekdayOf } from './format';
import { ACTIVE_STATUSES, type DayHours, type Reservation, type RestaurantInfo, type RestaurantTable, type Seating } from './types';

export const LEAD_MINUTES = 60;
export const toMinutes = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const fromMinutes = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;

export interface BookingState { hours: DayHours[]; info: RestaurantInfo; tables: RestaurantTable[]; reservations: Reservation[]; }

export function serviceSlots(date: string, hours: DayHours[], info: RestaurantInfo, now = restaurantNow()): string[] {
  if (date < now.date || date > addDays(now.date, info.booking_window_days)) return [];
  const day = hours.find((h) => h.weekday === weekdayOf(date));
  if (!day || day.closed) return [];
  const out: string[] = [];
  for (let m = toMinutes(day.open); m <= toMinutes(day.last_seating); m += info.slot_minutes) {
    if (date > now.date || m >= toMinutes(now.time) + LEAD_MINUTES) out.push(fromMinutes(m));
  }
  return out;
}

/** Free tables that fit the party at this time, best fit first. */
export function freeTables(s: BookingState, date: string, time: string, party: number, seating: Seating, ignoreId?: string): RestaurantTable[] {
  const start = toMinutes(time), end = start + s.info.dining_minutes;
  const busy = new Set(
    s.reservations
      .filter((r) => r.id !== ignoreId && r.date === date && ACTIVE_STATUSES.includes(r.status))
      .filter((r) => toMinutes(r.time) < end && toMinutes(r.time) + (r.duration_minutes ?? s.info.dining_minutes) > start)
      .map((r) => r.table_id),
  );
  return s.tables
    .filter((t) => t.active && !busy.has(t.id) && t.seats >= party && t.min_party <= party && (seating === 'any' || t.area === seating))
    .sort((a, b) => Number(a.area === 'private') - Number(b.area === 'private') || a.seats - b.seats || a.label.localeCompare(b.label));
}

export function availableSlots(s: BookingState, date: string, party: number, seating: Seating, ignoreId?: string, now = restaurantNow()) {
  if (party < 1 || party > s.info.max_party) return [];
  return serviceSlots(date, s.hours, s.info, now).filter((t) => freeTables(s, date, t, party, seating, ignoreId).length > 0);
}
