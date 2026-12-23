import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import type { z } from 'zod';
import { config } from '../config/env';
import { HttpError } from './errors';

export function parse<S extends z.ZodType>(schema: S, value: unknown): z.infer<S> {
  const result = schema.safeParse(value);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new HttpError(400, `Check ${issue.path.join('.') || 'the form'}: ${issue.message}`);
  }
  return result.data;
}
export const limit = (max: number): RequestHandler => config.rateLimits
  ? rateLimit({ windowMs: 15 * 60_000, limit: max, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many requests. Please wait a few minutes and try again.' } })
  : (_req, _res, next) => next();

/** Cross-site forms cannot set custom headers, so this blocks request forgery. */
export const sameSiteOnly: RequestHandler = (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.method !== 'HEAD' && req.get('x-requested-with') !== 'taste-heaven') throw new HttpError(403, 'Request refused.');
  next();
};
