import type { Request, Response } from 'express';
import { z } from 'zod';
import { restaurantNow } from '../../src/lib/format';
import type { ContactMessage } from '../../src/lib/types';
import { config } from '../config/env';
import { HttpError, isDuplicate } from '../middleware/errors';
import { parse } from '../middleware/security';
import { Category, Hours, Image, Info, Inquiry, MenuItem, Message, Offer, Review, Subscriber } from '../models';
import { loadInfo } from '../services/booking';
import { emailEnabled, send } from '../services/mail';
import { forecast } from '../services/weather';
import * as S from '../validators/schemas';
import { out } from '../views/present';

export const settings = (_req: Request, res: Response) => { res.json({ emailEnabled }); };
export const categories = async (_req: Request, res: Response) => { res.json((await Category.find({ _id: { $ne: 'wine' } }).sort({ sort_order: 1 }).lean()).map((d) => out(d))); };
export const menu = async (_req: Request, res: Response) => { res.json((await MenuItem.find({ category_id: { $ne: 'wine' }, $nor: [{ name: /wine|alcohol|champagne|bourbon|whisky|whiskey|vodka|gin|rum|tequila|brandy|cognac|liqueur|beer|sake/i }, { description: /wine|alcohol|champagne|bourbon|whisky|whiskey|vodka|gin|rum|tequila|brandy|cognac|liqueur|beer|sake/i }, { ingredients: /wine|alcohol|champagne|bourbon|whisky|whiskey|vodka|gin|rum|tequila|brandy|cognac|liqueur|beer|sake/i }] }).sort({ sort_order: 1 }).lean()).map((d) => out(d))); };
export const info = async (_req: Request, res: Response) => { res.json(await loadInfo()); };
export const hours = async (_req: Request, res: Response) => { res.json((await Hours.find().sort({ weekday: 1 }).lean()).map((d) => out(d))); };
export const offers = async (_req: Request, res: Response) => { res.json((await Offer.find({ active: true, valid_until: { $gte: restaurantNow().date }, $nor: [{ title: /wine|alcohol|champagne/i }, { description: /wine|alcohol|champagne/i }] }).lean()).map((d) => out(d))); };
export const reviews = async (_req: Request, res: Response) => { res.json((await Review.find({ status: 'approved' }, '-user_id').sort({ created_at: -1 }).limit(12).lean()).map((d) => out(d))); };

export async function weather(req: Request, res: Response) {
  const { date } = parse(z.object({ date: S.date }), req.query);
  const i = await loadInfo();
  res.json(await forecast(date, i.latitude, i.longitude));
}

export async function image(req: Request, res: Response) {
  const found = await Image.findById(String(req.params.id));
  // Profile photos are private: only their owner and staff may see them.
  if (!found || (found.owner && found.owner !== req.user?._id && req.user?.role !== 'admin')) throw new HttpError(404, 'Image not found.');
  res.set({ 'Content-Type': found.mime, 'Cache-Control': found.owner ? 'private, max-age=3600' : 'public, max-age=31536000, immutable' }).send(found.data);
}

export async function createReview(req: Request, res: Response) {
  const input = parse(S.review, req.body);
  await Review.create({ ...input, user_id: req.user!._id, author: req.user!.full_name.split(' ')[0] || 'Guest', status: 'pending' });
  res.status(201).json({});
}
export async function subscribe(req: Request, res: Response) {
  const { email } = parse(z.object({ email: S.email }), req.body);
  try { await Subscriber.create({ email }); } catch (e) { if (!isDuplicate(e)) throw e; }
  res.status(201).json({});
}
const notify = async () => config.notifyEmail || (await Info.findById('1', 'email').lean())?.email || '';
export async function createInquiry(req: Request, res: Response) {
  const input = parse(S.inquiry, req.body);
  if (input.date <= restaurantNow().date) throw new HttpError(400, 'Choose a date from tomorrow onwards.');
  await Inquiry.create(input);
  send(await notify(), `Event enquiry: ${input.event_type}`, `${input.name}\n${input.email}\n${input.phone}\n${input.date}, ${input.guests} guests\nBudget: ${input.budget || 'not given'}\n\n${input.message}`, input.email);
  res.status(201).json({});
}
export async function createMessage(req: Request, res: Response) {
  const input = parse(S.message, req.body) as Omit<ContactMessage, 'id' | 'status' | 'created_at'>;
  await Message.create(input);
  send(await notify(), `Website message: ${input.subject}`, `${input.name} <${input.email}>\n\n${input.message}`, input.email);
  res.status(201).json({});
}
