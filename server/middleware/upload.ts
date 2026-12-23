import multer from 'multer';
import { Image } from '../models';
import { HttpError } from './errors';

/** multipart/form-data with one file in the "image" field, at most 5 MB. */
export const uploadImage = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0 } }).single('image');

const TYPES: [string, (b: Buffer) => boolean][] = [
  ['image/jpeg', (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ['image/png', (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))],
  ['image/webp', (b) => b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP'],
  ['image/avif', (b) => b.toString('ascii', 4, 12) === 'ftypavif'],
];

/** Trusts the file's own bytes, not its name or declared type, then stores it in MongoDB. */
export async function saveImage(file: Express.Multer.File | undefined, owner: string | null = null) {
  const mime = file && TYPES.find(([, is]) => is(file.buffer))?.[0];
  if (!file || !mime) throw new HttpError(400, 'Upload a JPG, PNG, WebP or AVIF image.');
  const image = await Image.create({ mime, data: file.buffer, owner });
  return `/api/images/${image._id}`;
}
export const imageId = (url: unknown) => (typeof url === 'string' ? url.match(/^\/api\/images\/([\w-]+)$/)?.[1] : undefined);
