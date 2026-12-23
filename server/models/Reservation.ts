import { created, model, text, type Doc, type T } from './base';

export type ReservationDoc = Doc<T.Reservation> & { locks?: string[] };

export const Reservation = model<ReservationDoc>('Reservation', 'reservations', {
  code: { type: String, required: true, unique: true }, user_id: { type: String, default: null }, table_id: { type: String, required: true },
  date: { type: String, required: true }, time: { type: String, required: true }, duration_minutes: { type: Number, required: true },
  party_size: { type: Number, required: true, min: 1 }, seating: { type: String, enum: ['any', 'main', 'window', 'terrace', 'private'], default: 'any' },
  name: { type: String, required: true }, email: { type: String, required: true, lowercase: true }, phone: { type: String, required: true },
  occasion: text(), requests: text(), lang: text('en'),
  status: { type: String, enum: ['pending', 'confirmed', 'seated', 'completed', 'cancelled', 'rejected', 'no_show'], required: true },
  bill_total: { type: Number, default: null }, created_at: created,
  // One entry per table per 5 minutes occupied. Present only while the booking is active.
  locks: { type: [String], default: undefined },
}, [
  // The double-booking guarantee: MongoDB refuses a second document holding the same table-time entry.
  [{ locks: 1 }, { unique: true, sparse: true }],
  [{ date: 1, status: 1 }], [{ user_id: 1, date: -1 }], [{ email: 1, date: 1 }],
]);
