import { randomBytes } from 'node:crypto';
import { BOOKING_ERRORS } from '../../src/lib/api/types';
import { availableSlots, freeTables, serviceSlots, toMinutes, type BookingState } from '../../src/lib/booking';
import { restaurantNow } from '../../src/lib/format';
import { ACTIVE_STATUSES, type BookingInput, type ChangeInput, type DayHours, type Reservation as R, type RestaurantInfo, type RestaurantTable, type Seating } from '../../src/lib/types';
import { HttpError, isDuplicate } from '../middleware/errors';
import { Hours, Info, Reservation, Table, type ReservationDoc } from '../models';
import { out } from '../views/present';

/** Every 5-minute slice of the table that a booking occupies. */
export function locksFor(tableId: string, date: string, time: string, minutes: number) {
  const start = toMinutes(time);
  return Array.from({ length: Math.ceil(minutes / 5) }, (_, i) => `${tableId}|${date}|${start + i * 5}`);
}

export async function loadInfo(): Promise<RestaurantInfo> {
  const info = await Info.findById('1').lean();
  if (!info) throw new HttpError(503, 'The restaurant is not set up yet. Run: npm run seed');
  const { _id, ...rest } = info;
  return rest as unknown as RestaurantInfo;
}
async function state(date: string): Promise<BookingState> {
  const [hours, info, tables, reservations] = await Promise.all([
    Hours.find().lean(), loadInfo(), Table.find().lean(), Reservation.find({ date, status: { $in: ACTIVE_STATUSES } }).lean(),
  ]);
  return { hours: hours as unknown as DayHours[], info, tables: tables.map((t) => out<RestaurantTable>(t)), reservations: reservations.map((r) => out<R>(r)) };
}
const bad = (code: keyof typeof BOOKING_ERRORS, status = 409) => new HttpError(status, BOOKING_ERRORS[code]);
const statusFor = (party: number, info: RestaurantInfo) => (party <= info.auto_confirm_max_party ? 'confirmed' : 'pending') as R['status'];
const newCode = () => Array.from(randomBytes(8), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');

export async function slots(date: string, party: number, seating: Seating, own?: { code: string; email: string }) {
  const mine = own && (await Reservation.findOne(own, '_id').lean());
  return availableSlots(await state(date), date, party, seating, mine?._id);
}

/** Runs tasks for the same key one at a time, so the per-email limit cannot be raced. */
const queue = new Map<string, Promise<unknown>>();
function oneAtATime<T>(key: string, task: () => Promise<T>): Promise<T> {
  const next = (queue.get(key) ?? Promise.resolve()).catch(() => {}).then(task);
  queue.set(key, next);
  return next.finally(() => { if (queue.get(key) === next) queue.delete(key); });
}

export const book = (input: BookingInput, userId: string | null) => oneAtATime(input.email, async () => {
  const s = await state(input.date);
  if (!serviceSlots(input.date, s.hours, s.info).includes(input.time) || input.party_size > s.info.max_party) throw bad('SLOT_INVALID', 400);
  const now = restaurantNow();
  const held = await Reservation.countDocuments({ email: input.email, status: { $in: ACTIVE_STATUSES }, $or: [{ date: { $gt: now.date } }, { date: now.date, time: { $gt: now.time } }] });
  if (held >= 3) throw bad('TOO_MANY');
  // Best-fitting table first. If another guest takes it in the same instant, the unique index rejects us and we try the next.
  for (const table of freeTables(s, input.date, input.time, input.party_size, input.seating)) {
    try {
      const doc = await Reservation.create({
        ...input, code: newCode(), user_id: userId, table_id: table.id, duration_minutes: s.info.dining_minutes,
        status: statusFor(input.party_size, s.info), locks: locksFor(table.id, input.date, input.time, s.info.dining_minutes),
      });
      return doc.toObject() as ReservationDoc;
    } catch (e) {
      if (!isDuplicate(e, 'locks')) throw e;
    }
  }
  throw bad('SLOT_TAKEN');
});

async function changeable(code: string, email: string) {
  const r = await Reservation.findOne({ code, email }).lean();
  if (!r) throw bad('NOT_FOUND', 404);
  const now = restaurantNow();
  if (!['pending', 'confirmed'].includes(r.status) || `${r.date} ${r.time}` <= `${now.date} ${now.time}`) throw bad('NOT_CHANGEABLE');
  return r;
}

export async function change(code: string, email: string, next: ChangeInput) {
  const r = await changeable(code, email);
  const s = await state(next.date);
  if (!serviceSlots(next.date, s.hours, s.info).includes(next.time) || next.party_size > s.info.max_party) throw bad('SLOT_INVALID', 400);
  for (const table of freeTables(s, next.date, next.time, next.party_size, next.seating, r._id)) {
    try {
      // A single-document update: the old table-time is released and the new one claimed together.
      const updated = await Reservation.findOneAndUpdate(
        { _id: r._id, status: { $in: ['pending', 'confirmed'] } },
        { ...next, table_id: table.id, duration_minutes: s.info.dining_minutes, status: statusFor(next.party_size, s.info), locks: locksFor(table.id, next.date, next.time, s.info.dining_minutes) },
        { returnDocument: 'after' },
      ).lean();
      if (!updated) throw bad('NOT_CHANGEABLE');
      return updated as ReservationDoc;
    } catch (e) {
      if (!isDuplicate(e, 'locks')) throw e;
    }
  }
  throw bad('SLOT_TAKEN');
}

export async function cancel(code: string, email: string) {
  const r = await changeable(code, email);
  const updated = await Reservation.findOneAndUpdate({ _id: r._id }, { $set: { status: 'cancelled' }, $unset: { locks: 1 } }, { returnDocument: 'after' }).lean();
  return updated as ReservationDoc;
}

/** Staff status changes keep the table locks in step with the status. */
export async function adminUpdate(id: string, patch: { status?: R['status']; bill_total?: number | null }) {
  const r = await Reservation.findById(id).lean();
  if (!r) throw new HttpError(404, 'That reservation no longer exists.');
  const status = patch.status ?? r.status;
  const active = ACTIVE_STATUSES.includes(status);
  const update: Record<string, unknown> = { $set: { ...patch } };
  if (!active) update.$unset = { locks: 1 };
  else if (!ACTIVE_STATUSES.includes(r.status)) (update.$set as Record<string, unknown>).locks = locksFor(r.table_id, r.date, r.time, r.duration_minutes!);
  try {
    const updated = await Reservation.findOneAndUpdate({ _id: id }, update, { returnDocument: 'after' }).lean();
    if (patch.status && patch.status !== r.status) return { updated: updated as ReservationDoc, notify: true };
    return { updated: updated as ReservationDoc, notify: false };
  } catch (e) {
    if (isDuplicate(e, 'locks')) throw new HttpError(409, 'That table is now booked for this time.');
    throw e;
  }
}
