import mongoose from 'mongoose';
import '../models';

/** Connects and builds every index before the server accepts requests. */
export async function connect(uri: string) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
}
