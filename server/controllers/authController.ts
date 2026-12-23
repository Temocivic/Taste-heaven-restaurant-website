import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { config } from '../config/env';
import { HttpError, isDuplicate } from '../middleware/errors';
import { parse } from '../middleware/security';
import { COOKIE, cookieOptions, endSession, endSessionsOf, signInSession } from '../middleware/session';
import { User } from '../models';
import { emailEnabled, send } from '../services/mail';
import * as S from '../validators/schemas';
import { userView } from '../views/present';

const ROUNDS = 12;
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
export const hashPassword = (p: string) => bcrypt.hash(p, ROUNDS);
const DUMMY = bcrypt.hashSync('not-a-real-password', ROUNDS);

export const me = (req: Request, res: Response) => { res.json(req.user ? userView(req.user) : null); };

export async function register(req: Request, res: Response) {
  const { password, ...input } = parse(S.register, req.body);
  try {
    const user = await User.create({ ...input, password_hash: await hashPassword(password) });
    await signInSession(req, user._id);
    res.status(201).json({});
  } catch (e) {
    if (isDuplicate(e, 'email')) throw new HttpError(409, 'An account with this email already exists. Sign in instead.');
    throw e;
  }
}

export async function login(req: Request, res: Response) {
  const { email, password } = parse(S.login, req.body);
  const user = await User.findOne({ email }).lean();
  const ok = await bcrypt.compare(password, user?.password_hash ?? DUMMY);
  if (!user || !ok) throw new HttpError(401, 'Email or password is incorrect.');
  await signInSession(req, user._id);
  res.json({});
}

export async function logout(req: Request, res: Response) {
  await endSession(req);
  res.clearCookie(COOKIE, cookieOptions).json({});
}

export async function changePassword(req: Request, res: Response) {
  const { current, next } = parse(z.object({ current: z.string().max(200), next: S.password }), req.body);
  if (!(await bcrypt.compare(current, req.user!.password_hash))) throw new HttpError(400, 'Your current password is incorrect.');
  await User.updateOne({ _id: req.user!._id }, { password_hash: await hashPassword(next) });
  await endSessionsOf(req.user!._id, req.sessionID); // sign out other devices
  res.json({});
}

export async function forgot(req: Request, res: Response) {
  const { email, lang } = parse(z.object({ email: S.email, lang: S.lang }), req.body);
  if (!emailEnabled && config.production) throw new HttpError(503, 'Password reset by email is not set up yet. Please contact the restaurant.');
  const token = randomBytes(32).toString('base64url');
  const user = await User.findOneAndUpdate({ email }, { reset_hash: sha(token), reset_expires: new Date(Date.now() + 3_600_000) }).lean();
  if (user) {
    const link = `${config.appUrl}/reset-password?token=${token}`;
    if (emailEnabled) send(user.email, lang === 'ar' ? 'إعادة تعيين كلمة المرور' : 'Reset your password', `${lang === 'ar' ? 'استخدم هذا الرابط خلال ساعة لاختيار كلمة مرور جديدة:' : 'Use this link within one hour to choose a new password:'}\n\n${link}`);
    else console.log(`[no SMTP configured] Password reset link for ${user.email}: ${link}`);
  }
  res.json({}); // same answer whether or not the account exists
}

export async function reset(req: Request, res: Response) {
  const { token, password } = parse(z.object({ token: z.string().min(20).max(200), password: S.password }), req.body);
  const user = await User.findOneAndUpdate(
    { reset_hash: sha(token), reset_expires: { $gt: new Date() } },
    { $set: { password_hash: await hashPassword(password) }, $unset: { reset_hash: 1, reset_expires: 1 } },
  ).lean();
  if (!user) throw new HttpError(400, 'This link is invalid or has expired. Request a new one.');
  await endSessionsOf(user._id);
  await signInSession(req, user._id);
  res.json({});
}
