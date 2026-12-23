import type { RequestHandler } from 'express';
import { User, type UserDoc } from '../models';
import { HttpError } from './errors';

declare global { namespace Express { interface Request { user?: UserDoc } } }

export const identify: RequestHandler = async (req, _res, next) => {
  if (req.session.userId) req.user = (await User.findById(req.session.userId).lean()) ?? undefined;
  next();
};
export const signedIn: RequestHandler = (req, _res, next) => { if (!req.user) throw new HttpError(401, 'Sign in to continue.'); next(); };
export const adminOnly: RequestHandler = (req, _res, next) => {
  if (!req.user) throw new HttpError(401, 'Sign in to continue.');
  if (req.user.role !== 'admin') throw new HttpError(403, 'Administrator access required.');
  next();
};
