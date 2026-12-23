/** Creates an administrator, or promotes an existing account: npm run create-admin */
import { createInterface } from 'node:readline/promises';
import mongoose from 'mongoose';
import { isEmail, isStrongPassword, PASSWORD_RULES } from '../src/lib/validation';
import { hashPassword } from '../server/controllers/authController';
import { connect } from '../server/config/db';
import { endSessionsOf } from '../server/middleware/session';
import { config } from '../server/config/env';
import { User } from '../server/models';

const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
const lines = rl[Symbol.asyncIterator]();
const ask = async (q: string) => { process.stdout.write(q); return String((await lines.next()).value ?? '').trim(); };

const email = (process.env.ADMIN_EMAIL || (await ask('Admin email: '))).toLowerCase();
const password = process.env.ADMIN_PASSWORD || (await ask(`Password (${PASSWORD_RULES.map(([l]) => l.toLowerCase()).join(', ')}): `));
rl.close();
if (!isEmail(email) || !isStrongPassword(password) || password.length > 72) {
  console.error('Enter a valid email and a password that meets the rules.');
  process.exit(1);
}
await connect(config.mongoUri);
const user = await User.findOneAndUpdate(
  { email },
  { $set: { role: 'admin', password_hash: await hashPassword(password) }, $setOnInsert: { full_name: 'Restaurant Manager' } },
  { upsert: true, returnDocument: 'after' },
);
await endSessionsOf(user!._id);
console.log(`${email} is now an administrator.`);
await mongoose.disconnect();
