import { MongoStore } from 'connect-mongo';
import type { Request } from 'express';
import session from 'express-session';
import mongoose from 'mongoose';
import { config } from '../config/env';

declare module 'express-session' { interface SessionData { userId: string } }

const DAYS = 14, COLLECTION = 'sessions';
export const COOKIE = 'th.sid';
export const cookieOptions = { httpOnly: true, sameSite: 'lax' as const, secure: config.appUrl.startsWith('https://'), path: '/' };

/** Sessions are stored in MongoDB; the browser only holds a signed, HttpOnly session id. Call after connecting. */
export const sessions = () => session({
  name: COOKIE, secret: config.sessionSecret, resave: false, saveUninitialized: false,
  store: MongoStore.create({ client: mongoose.connection.getClient() as never, collectionName: COLLECTION, stringify: false, ttl: DAYS * 86_400 }),
  cookie: { ...cookieOptions, maxAge: DAYS * 86_400_000 },
});

/** A fresh session id on every sign-in prevents session fixation. */
export const signInSession = (req: Request, userId: string) => new Promise<void>((resolve, reject) => {
  req.session.regenerate((err) => {
    if (err) return reject(err);
    req.session.userId = userId;
    req.session.save((e) => (e ? reject(e) : resolve()));
  });
});
export const endSession = (req: Request) => new Promise<void>((resolve, reject) => { req.session.destroy((e) => (e ? reject(e) : resolve())); });
export const endSessionsOf = (userId: string, except?: string) =>
  mongoose.connection.collection<{ _id: string }>(COLLECTION).deleteMany({ 'session.userId': userId, ...(except && { _id: { $ne: except } }) });
