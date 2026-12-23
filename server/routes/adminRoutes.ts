import { Router } from 'express';
import * as admin from '../controllers/adminController';
import { adminOnly } from '../middleware/auth';
import { uploadImage } from '../middleware/upload';

export const adminRoutes = Router()
  .use(adminOnly)
  .post('/uploads', uploadImage, admin.upload)
  .get('/:table', admin.list)
  .post('/:table', admin.create)
  .patch('/:table/:key', admin.update)
  .delete('/:table/:key', admin.remove);
