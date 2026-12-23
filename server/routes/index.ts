import cookieParser from 'cookie-parser';
import express, { Router } from 'express';
import { identify } from '../middleware/auth';
import { notFound } from '../middleware/errors';
import { sameSiteOnly } from '../middleware/security';
import { sessions } from '../middleware/session';
import { adminRoutes } from './adminRoutes';
import { authRoutes } from './authRoutes';
import { siteRoutes } from './siteRoutes';

export const apiRoutes = () => Router()
  .use(cookieParser(), express.json({ limit: '100kb' }), sameSiteOnly, sessions(), identify)
  .use('/auth', authRoutes)
  .use('/admin', adminRoutes)
  .use(siteRoutes)
  .use(notFound);
