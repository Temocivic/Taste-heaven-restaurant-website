import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { HttpError } from '../middleware/errors';
import { parse } from '../middleware/security';
import { COOKIE, cookieOptions, endSession } from '../middleware/session';
import { imageId, saveImage } from '../middleware/upload';
import { Image, User } from '../models';
import { removeUser } from '../services/users';
import * as S from '../validators/schemas';

export async function updateProfile(req: Request, res: Response) {
  await User.updateOne({ _id: req.user!._id }, parse(S.profilePatch, req.body));
  res.json({});
}

export async function uploadPhoto(req: Request, res: Response) {
  const url = await saveImage(req.file, req.user!._id);
  await User.updateOne({ _id: req.user!._id }, { avatar_url: url });
  const old = imageId(req.user!.avatar_url);
  if (old) await Image.deleteOne({ _id: old });
  res.status(201).json({ url });
}

export async function deleteAccount(req: Request, res: Response) {
  const { password } = parse(z.object({ password: z.string().max(200) }), req.body);
  if (req.user!.role === 'admin') throw new HttpError(409, 'Administrator accounts cannot be deleted here.');
  if (!(await bcrypt.compare(password, req.user!.password_hash))) throw new HttpError(400, 'Your current password is incorrect.');
  await removeUser(req.user!._id);
  await endSession(req);
  res.clearCookie(COOKIE, cookieOptions).json({});
}
