import type { Request, Response } from 'express';
import type { Model } from 'mongoose';
import type { z } from 'zod';
import { restaurantNow } from '../../src/lib/format';
import { HttpError, isDuplicate } from '../middleware/errors';
import { parse } from '../middleware/security';
import { endSessionsOf } from '../middleware/session';
import { imageId, saveImage } from '../middleware/upload';
import { Category, Hours, Image, Info, Inquiry, MenuItem, Message, Offer, Reservation, Review, Subscriber, Table, User } from '../models';
import { adminUpdate } from '../services/booking';
import { sendReservation } from '../services/mail';
import { removeUser } from '../services/users';
import * as S from '../validators/schemas';
import { out } from '../views/present';
import { hashPassword } from './authController';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Query = Record<string, string>;
type Resource = {
  model: Model<any>; create?: z.ZodObject; update?: z.ZodType; remove?: boolean;
  search: string[]; sort: Record<string, 1 | -1>; filter?: (q: Query) => Record<string, unknown>;
};
const by = (field: string, value: unknown) => (value ? { [field]: value } : {});
const status = (q: Query) => by('status', q.status);
const RESOURCES: Record<string, Resource> = {
  menu_items: { model: MenuItem, create: S.menuItem, update: S.menuItem.partial(), remove: true, search: ['name', 'name_ar', 'description'], sort: { sort_order: 1 },
    filter: (q) => ({ ...by('category_id', q.category), ...(q.available ? { available: q.available === 'yes' } : {}) }) },
  menu_categories: { model: Category, create: S.category, update: S.category.partial(), remove: true, search: ['name', 'name_ar'], sort: { sort_order: 1 } },
  restaurant_tables: { model: Table, create: S.table, update: S.tablePatch, remove: true, search: ['label', 'area'], sort: { label: 1 } },
  offers: { model: Offer, create: S.offer, update: S.offer.partial(), remove: true, search: ['title', 'title_ar'], sort: { valid_until: -1 } },
  opening_hours: { model: Hours, update: S.hours, search: [], sort: { weekday: 1 } },
  restaurant_info: { model: Info, update: S.info.partial(), search: [], sort: { _id: 1 } },
  reservations: { model: Reservation, update: S.reservationPatch, search: ['name', 'email', 'phone', 'code'], sort: { date: 1, time: 1 },
    filter: (q) => {
      const today = restaurantNow().date;
      const when = q.when === 'today' ? { date: today } : q.when === 'future' ? { date: { $gte: today } } : q.when === 'past' ? { date: { $lt: today } } : {};
      return { ...status(q), ...when };
    } },
  profiles: { model: User, create: S.userCreate, update: S.userPatch, remove: true, search: ['full_name', 'email', 'phone'], sort: { created_at: -1 },
    filter: (q) => ({ ...by('role', q.role), ...(q.newsletter ? { marketing: q.newsletter === 'yes' } : {}) }) },
  reviews: { model: Review, update: S.reviewPatch, remove: true, search: ['author', 'body'], sort: { created_at: -1 }, filter: status },
  event_inquiries: { model: Inquiry, update: S.inboxPatch, search: ['name', 'email', 'event_type'], sort: { created_at: -1 }, filter: status },
  contact_messages: { model: Message, update: S.inboxPatch, search: ['name', 'email', 'subject'], sort: { created_at: -1 }, filter: status },
  newsletter_subscribers: { model: Subscriber, remove: true, search: ['email'], sort: { created_at: -1 } },
};
const resource = (name: unknown) => {
  const r = Object.hasOwn(RESOURCES, String(name)) ? RESOURCES[String(name)] : undefined;
  if (!r) throw new HttpError(404, 'Unknown collection.');
  return r;
};
const slugify = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `item-${Date.now()}`;
const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const duplicate = (e: unknown) => (isDuplicate(e) ? new HttpError(409, 'An entry with that name already exists.') : e);

/** Deletes an uploaded photo once no dish uses it. */
async function dropImage(url: unknown) {
  const id = imageId(url);
  if (id && !(await MenuItem.exists({ image_url: url as string }))) await Image.deleteOne({ _id: id, owner: null });
}
async function checkCategory(data: Record<string, unknown>) {
  if (data.category_id && !(await Category.exists({ _id: String(data.category_id) }))) throw new HttpError(400, 'That category no longer exists.');
}

export async function upload(req: Request, res: Response) {
  res.status(201).json({ url: await saveImage(req.file) });
}

/** Without ?page: every entry. With ?page: one page, searched and filtered by the database. */
export async function list(req: Request, res: Response) {
  const r = resource(req.params.table);
  const q = Object.fromEntries(Object.entries(req.query).filter((e): e is [string, string] => typeof e[1] === 'string'));
  if (!q.page) { res.json((await r.model.find().sort(r.sort).lean()).map((d) => out(d))); return; }
  const page = Math.max(1, Math.floor(Number(q.page)) || 1), size = Math.min(100, Math.max(1, Math.floor(Number(q.limit)) || 10));
  const needle = (q.q ?? '').trim().slice(0, 100);
  const filter = { ...r.filter?.(q), ...(needle && r.search.length ? { $or: r.search.map((f) => ({ [f]: { $regex: escapeRegex(needle), $options: 'i' } })) } : {}) };
  const [rows, total] = await Promise.all([r.model.find(filter).sort({ ...r.sort, _id: 1 }).skip((page - 1) * size).limit(size).lean(), r.model.countDocuments(filter)]);
  res.json({ rows: rows.map((d) => out(d)), total });
}

export async function create(req: Request, res: Response) {
  const name = String(req.params.table), r = resource(name);
  if (!r.create) throw new HttpError(405, 'Entries cannot be added here.');
  const data = parse(r.create, req.body) as Record<string, unknown>;
  await checkCategory(data);
  if (name === 'menu_items' || name === 'menu_categories') data.slug = slugify(String(data.name));
  if (name === 'profiles') { data.password_hash = await hashPassword(String(data.password)); delete data.password; }
  try { await r.model.create(data); } catch (e) { throw duplicate(e); }
  res.status(201).json({});
}

export async function update(req: Request, res: Response) {
  const name = String(req.params.table), key = String(req.params.key), r = resource(name);
  if (!r.update) throw new HttpError(405, 'This entry cannot be edited.');
  // Only the fields that were actually sent are changed, so schema defaults never wipe stored values.
  const parsed = parse(r.update, req.body) as Record<string, unknown>;
  const data = Object.fromEntries(Object.entries(parsed).filter(([k, v]) => v !== undefined && Object.hasOwn(req.body ?? {}, k)));

  if (name === 'reservations') {
    const { updated, notify } = await adminUpdate(key, data);
    if (notify) sendReservation(updated);
    res.json({});
    return;
  }
  await checkCategory(data);
  if (name === 'restaurant_tables' && ('seats' in data || 'min_party' in data)) {
    const now = await Table.findById(key).lean();
    if (now && Number(data.min_party ?? now.min_party) > Number(data.seats ?? now.seats)) throw new HttpError(400, 'Check min_party: smallest party cannot exceed the seats');
  }
  let signOut = false;
  if (name === 'profiles') {
    const target = await User.findById(key).lean();
    if (target && data.role && data.role !== target.role) {
      if (key === req.user!._id) throw new HttpError(409, 'You cannot change your own role.');
      signOut = true;
    }
    if (data.password) { data.password_hash = await hashPassword(String(data.password)); signOut = key !== req.user!._id; }
    delete data.password;
  }
  const filter = name === 'opening_hours' ? { weekday: Number(key) } : { _id: name === 'restaurant_info' ? '1' : key };
  try {
    const before = await r.model.findOneAndUpdate(filter, { $set: data }).lean<Record<string, unknown>>();
    if (!before) throw new HttpError(404, 'That entry no longer exists.');
    if (name === 'menu_items' && 'image_url' in data && before.image_url !== data.image_url) await dropImage(before.image_url);
  } catch (e) { throw duplicate(e); }
  if (signOut) await endSessionsOf(key);
  res.json({});
}

export async function remove(req: Request, res: Response) {
  const name = String(req.params.table), key = String(req.params.key), r = resource(name);
  if (!r.remove) throw new HttpError(405, 'This entry cannot be deleted.');
  if (name === 'menu_categories' && (await MenuItem.exists({ category_id: key }))) throw new HttpError(409, 'Move or delete the dishes in this category first.');
  if (name === 'restaurant_tables' && (await Reservation.exists({ table_id: key }))) throw new HttpError(409, 'This table has reservations. Close it for booking instead.');
  if (name === 'profiles') {
    if (key === req.user!._id) throw new HttpError(409, 'You cannot delete your own account here.');
    if (!(await removeUser(key))) throw new HttpError(404, 'That entry no longer exists.');
  } else {
    const gone = await r.model.findOneAndDelete({ _id: key }).lean<Record<string, unknown>>();
    if (!gone) throw new HttpError(404, 'That entry no longer exists.');
    if (name === 'menu_items') await dropImage(gone.image_url);
  }
  res.json({});
}
