import type { ErrorRequestHandler, RequestHandler } from 'express';
import multer from 'multer';

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export const notFound: RequestHandler = () => { throw new HttpError(404, 'Not found.'); };

/** One place turns every failure into a safe, readable JSON answer. */
export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) return next(err);
  const tooBig = err instanceof multer.MulterError || err.status === 413;
  const status = tooBig ? 413 : err.status ?? err.statusCode ?? 500;
  if (status >= 500) console.error(err);
  const message = err instanceof HttpError ? err.message : tooBig ? 'That file is too large.' : status < 500 ? 'The request could not be read.' : 'Something went wrong on our side. Please try again.';
  res.status(status).json({ error: message });
};

export const isDuplicate = (e: unknown, field?: string) => {
  const err = e as { code?: number; keyPattern?: Record<string, unknown>; message?: string };
  return err?.code === 11000 && (!field || !!err.keyPattern?.[field] || !!err.message?.includes(`${field}_1`));
};
