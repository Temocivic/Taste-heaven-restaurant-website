import { describe, expect, it } from 'vitest';
import { availableSlots, freeTables, type BookingState } from './booking';
import { HOURS, INFO, TABLES } from './seed';
import type { Reservation } from './types';

const now = { date: '2027-01-05', time: '12:00' }; // a Tuesday
const state = (reservations: Partial<Reservation>[] = []): BookingState => ({
  hours: HOURS, info: INFO, tables: TABLES,
  reservations: reservations.map((r, i) => ({ id: String(i), status: 'confirmed', date: '2027-01-06', time: '19:00', table_id: 'P1', ...r }) as Reservation),
});
const slots = (s: BookingState, date = '2027-01-06', party = 12) => availableSlots(s, date, party, 'any', undefined, now);

describe('availability', () => {
  it('offers every service time when the room is empty', () => {
    expect(slots(state())[0]).toBe('18:00');
    expect(slots(state()).at(-1)).toBe('21:30');
  });
  it('removes every overlapping start time once a table is taken', () => {
    expect(slots(state([{}]))).toEqual(['21:00', '21:30']);
  });
  it('ignores cancelled bookings and the booking being changed', () => {
    expect(slots(state([{ status: 'cancelled' }]))).toContain('19:00');
    expect(freeTables(state([{}]), '2027-01-06', '19:00', 12, 'any', '0')).toHaveLength(1);
  });
  it('closes on Mondays, in the past and beyond the booking window', () => {
    expect(slots(state(), '2027-01-11', 2)).toEqual([]);
    expect(slots(state(), '2027-01-04', 2)).toEqual([]);
    expect(slots(state(), '2027-06-01', 2)).toEqual([]);
  });
  it('requires an hour of notice on the day', () => {
    expect(availableSlots(state(), '2027-01-05', 2, 'any', undefined, { date: '2027-01-05', time: '19:10' })[0]).toBe('20:30');
  });
  it('seats a couple at the smallest table and keeps the private room free', () => {
    expect(freeTables(state(), '2027-01-06', '19:00', 2, 'any')[0].seats).toBe(2);
    expect(freeTables(state(), '2027-01-06', '19:00', 6, 'any').at(-1)!.area).toBe('private');
  });
});
