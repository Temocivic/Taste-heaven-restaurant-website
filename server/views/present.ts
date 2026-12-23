/** Views: turn database documents into the JSON the React front end renders. Secrets never leave here. */
import type { User as ApiUser } from '../../src/lib/types';
import type { UserDoc } from '../models';

export function out<R = Record<string, unknown>>(doc: object): R {
  const { _id, locks, password_hash, reset_hash, reset_expires, ...rest } = doc as Record<string, unknown>;
  return { id: _id, ...rest } as R;
}
export const userView = (u: UserDoc): ApiUser => ({
  id: u._id, email: u.email, isAdmin: u.role === 'admin',
  profile: { id: u._id, email: u.email, role: u.role, avatar_url: u.avatar_url ?? '', full_name: u.full_name, phone: u.phone, dietary_notes: u.dietary_notes, marketing: u.marketing, created_at: u.created_at.toISOString() },
});
