import { Router } from 'express';
import * as auth from '../controllers/authController';
import { signedIn } from '../middleware/auth';
import { limit } from '../middleware/security';

export const authRoutes = Router()
  .get('/me', auth.me)
  .post('/register', limit(20), auth.register)
  .post('/login', limit(20), auth.login)
  .post('/logout', auth.logout)
  .post('/password', limit(20), signedIn, auth.changePassword)
  .post('/forgot', limit(8), auth.forgot)
  .post('/reset', limit(20), auth.reset);
