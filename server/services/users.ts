import { endSessionsOf } from '../middleware/session';
import { Image, Reservation, Review, User } from '../models';

/** Removes an account and its personal files. Past bookings stay in the restaurant's records, unlinked. */
export async function removeUser(id: string) {
  const user = await User.findOneAndDelete({ _id: id }).lean();
  if (user) await Promise.all([endSessionsOf(id), Image.deleteMany({ owner: id }), Reservation.updateMany({ user_id: id }, { user_id: null }), Review.updateMany({ user_id: id }, { user_id: null })]);
  return !!user;
}
