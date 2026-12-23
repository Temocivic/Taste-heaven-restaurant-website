import type { Request, Response } from 'express';
import { z } from 'zod';
import type { Reservation as R } from '../../src/lib/types';
import { parse } from '../middleware/security';
import { Reservation } from '../models';
import * as booking from '../services/booking';
import { sendReservation } from '../services/mail';
import * as S from '../validators/schemas';
import { out } from '../views/present';

export async function slots(req: Request, res: Response) {
  const q = parse(z.object({ date: S.date, party_size: z.number().int().min(1).max(100), seating: z.enum(['any', 'main', 'window', 'terrace', 'private']), own: S.own.optional() }), req.body);
  res.json(await booking.slots(q.date, q.party_size, q.seating, q.own));
}
export async function create(req: Request, res: Response) {
  const r = await booking.book(parse(S.booking, req.body), req.user?._id ?? null);
  sendReservation(r);
  res.status(201).json(out<R>(r));
}
export async function find(req: Request, res: Response) {
  const r = await Reservation.findOne(parse(S.own, req.body)).lean();
  res.json(r ? out(r) : null);
}
export async function change(req: Request, res: Response) {
  const { code, email, ...next } = parse(S.change, req.body);
  const r = await booking.change(code, email, next);
  sendReservation(r);
  res.json(out(r));
}
export async function cancel(req: Request, res: Response) {
  const { code, email } = parse(S.own, req.body);
  const r = await booking.cancel(code, email);
  sendReservation(r);
  res.json(out(r));
}
export async function mine(req: Request, res: Response) {
  res.json((await Reservation.find({ user_id: req.user!._id }).sort({ date: -1, time: -1 }).lean()).map((d) => out(d)));
}
