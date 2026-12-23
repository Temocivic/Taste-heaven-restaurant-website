import { created, model, text } from './base';

export interface UserDoc { _id: string; email: string; password_hash: string; role: 'customer' | 'admin'; full_name: string; phone: string; dietary_notes: string; marketing: boolean; avatar_url: string; reset_hash?: string; reset_expires?: Date; created_at: Date; }

export const User = model<UserDoc>('User', 'users', {
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password_hash: { type: String, required: true },
  role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
  full_name: text(), phone: text(), dietary_notes: text(), marketing: { type: Boolean, default: false }, avatar_url: text(),
  reset_hash: String, reset_expires: Date, created_at: created,
});
