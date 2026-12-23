import { Router } from 'express';
import * as account from '../controllers/accountController';
import * as reservations from '../controllers/reservationController';
import * as site from '../controllers/siteController';
import { signedIn } from '../middleware/auth';
import { limit } from '../middleware/security';
import { uploadImage } from '../middleware/upload';

export const siteRoutes = Router()
  .get('/config', site.settings)
  .get('/categories', site.categories)
  .get('/menu', site.menu)
  .get('/info', site.info)
  .get('/hours', site.hours)
  .get('/offers', site.offers)
  .get('/reviews', site.reviews)
  .get('/weather', limit(120), site.weather)
  .get('/images/:id', site.image)
  .post('/reviews', limit(10), signedIn, site.createReview)
  .post('/subscribers', limit(10), site.subscribe)
  .post('/inquiries', limit(10), site.createInquiry)
  .post('/messages', limit(10), site.createMessage)
  // reservations
  .post('/slots', limit(300), reservations.slots)
  .post('/reservations', limit(20), reservations.create)
  .post('/reservations/find', limit(40), reservations.find)
  .post('/reservations/change', limit(30), reservations.change)
  .post('/reservations/cancel', limit(30), reservations.cancel)
  .get('/reservations/mine', signedIn, reservations.mine)
  // the signed-in customer's own account
  .patch('/profile', signedIn, account.updateProfile)
  .post('/profile/photo', limit(20), signedIn, uploadImage, account.uploadPhoto)
  .delete('/profile', limit(10), signedIn, account.deleteAccount);
