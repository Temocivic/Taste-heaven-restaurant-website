/** Integration tests against a real MongoDB. Set MONGODB_TEST_URI to run them. The database it names is wiped. */
import type { AddressInfo } from 'node:net';
import { execFileSync } from 'node:child_process';
import http from 'node:http';
import { addDays, restaurantNow } from '../src/lib/format';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const uri = process.env.MONGODB_TEST_URI;

describe.skipIf(!uri)('API on a real database', () => {
  let base = '', close: () => Promise<void>;
  let db: typeof import('./models');
  let weatherServer: http.Server;

  beforeAll(async () => {
    if (!/test/i.test(new URL(uri!).pathname)) throw new Error('The test database name must contain "test".');
    // A stand-in for the Open-Meteo service so the test never needs the internet.
    weatherServer = http.createServer((_req, res) => {
      const time = Array.from({ length: 16 }, (_, i) => addDays(restaurantNow().date, i));
      res.setHeader('content-type', 'application/json').end(JSON.stringify({ daily: { time, weather_code: time.map(() => 1), temperature_2m_max: time.map(() => 27), temperature_2m_min: time.map(() => 17), precipitation_probability_max: time.map(() => 5) } }));
    }).listen(0);
    Object.assign(process.env, { MONGODB_URI: uri, DISABLE_RATE_LIMIT: '1', NODE_ENV: 'test', SMTP_URL: '', WEATHER_API_URL: `http://127.0.0.1:${(weatherServer.address() as AddressInfo).port}/forecast` });
    const mongoose = (await import('mongoose')).default;
    const { connect } = await import('./config/db');
    db = await import('./models');
    await connect(uri!);
    await mongoose.connection.dropDatabase();
    await connect(uri!);
    execFileSync('npx', ['tsx', 'scripts/seed.ts'], { env: process.env });
    execFileSync('npx', ['tsx', 'scripts/create-admin.ts'], { env: { ...process.env, ADMIN_EMAIL: 'boss@example.com', ADMIN_PASSWORD: 'Sup3rSecret' } });
    const server = (await import('./app')).createApp().listen(0);
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
    close = async () => { server.close(); weatherServer.close(); await mongoose.disconnect(); };
  }, 60_000);
  afterAll(() => close?.());

  const client = () => {
    let cookie = '';
    return async (method: string, path: string, body?: unknown, headers: Record<string, string> = { 'x-requested-with': 'taste-heaven' }) => {
      const form = body instanceof FormData;
      const res = await fetch(base + path, { method, headers: { ...headers, cookie, ...(!form && { 'content-type': 'application/json' }) }, body: body === undefined ? undefined : form ? body : JSON.stringify(body) });
      const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
      const type = res.headers.get('content-type') ?? '';
      return { status: res.status, cookie: set, body: type.includes('json') ? await res.json() : null };
    };
  };
  const file = (bytes: Buffer, name = 'photo.png', type = 'image/png') => { const f = new FormData(); f.append('image', new Blob([new Uint8Array(bytes)], { type }), name); return f; };
  const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
  const anon = client();
  const dayAhead = (n: number) => { const d = new Date(Date.now() + n * 86_400_000); while (d.getUTCDay() === 1) d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
  const booking = (over: object = {}) => ({ date: dayAhead(7), time: '19:00', party_size: 2, seating: 'any', name: 'Test Guest', email: `g${Math.random().toString(36).slice(2)}@example.com`, phone: '+1 555 010 0100', ...over });

  it('never double-books under simultaneous requests', async () => {
    const results = await Promise.all(Array.from({ length: 25 }, () => anon('POST', '/reservations', booking({ seating: 'terrace' }))));
    expect(results.filter((r) => r.status === 201)).toHaveLength(2); // two terrace tables can seat a couple
    expect(results.filter((r) => r.status === 409)).toHaveLength(23);
    const rows = await db.Reservation.find({ status: 'confirmed' }).lean();
    expect(new Set(rows.map((r) => r.table_id)).size).toBe(rows.length);
  });

  it('blocks overlapping times, then frees them on change and cancel', async () => {
    const date = dayAhead(9);
    const first = await anon('POST', '/reservations', booking({ date, party_size: 12, seating: 'private', email: 'a@example.com' }));
    expect(first.body.status).toBe('pending');
    expect(first.body.locks).toBeUndefined();
    expect((await anon('POST', '/reservations', booking({ date, time: '20:00', party_size: 12, seating: 'private' }))).status).toBe(409);
    const moved = await anon('POST', '/reservations/change', { code: first.body.code, email: 'a@example.com', date, time: '21:00', party_size: 12, seating: 'private' });
    expect(moved.body.time).toBe('21:00');
    expect((await anon('POST', '/slots', { date, party_size: 12, seating: 'private' })).body).toContain('18:00');
    expect((await anon('POST', '/reservations/cancel', { code: first.body.code, email: 'a@example.com' })).body.status).toBe('cancelled');
    expect((await anon('POST', '/reservations', booking({ date, time: '21:00', party_size: 12, seating: 'private' }))).status).toBe(201);
  });

  it('limits one email to three upcoming bookings, even when sent together', async () => {
    const results = await Promise.all([1, 2, 3, 4, 5].map((n) => anon('POST', '/reservations', booking({ date: dayAhead(11), time: `${17 + n}:00`, email: 'many@example.com' }))));
    expect(results.filter((r) => r.status === 201)).toHaveLength(3);
  });

  it('keeps private data private', async () => {
    const made = (await anon('POST', '/reservations', booking({ date: dayAhead(13), email: 'p@example.com' }))).body;
    expect((await anon('POST', '/reservations/find', { code: made.code, email: 'x@example.com' })).body).toBeNull();
    expect((await anon('GET', '/reservations/mine')).status).toBe(401);
    expect((await anon('GET', '/admin/reservations')).status).toBe(401);
    const user = client();
    const reg = await user('POST', '/auth/register', { email: 'u@example.com', password: 'Passw0rdOk', full_name: 'Una Guest', role: 'admin' });
    expect(reg.status).toBe(201);
    expect(reg.cookie).toMatch(/HttpOnly/i);
    expect((await user('GET', '/auth/me')).body).toMatchObject({ isAdmin: false });
    expect(JSON.stringify((await user('GET', '/auth/me')).body)).not.toContain('password');
    expect((await user('GET', '/admin/profiles')).status).toBe(403);
    expect((await user('GET', '/reservations/mine')).body).toEqual([]);
  });

  it('rejects injection and cross-site requests', async () => {
    expect((await anon('POST', '/auth/login', { email: { $ne: null }, password: { $ne: null } })).status).toBe(400);
    expect((await anon('POST', '/reservations/find', { code: { $ne: '' }, email: { $ne: '' } })).status).toBe(400);
    expect((await anon('POST', '/subscribers', { email: 'csrf@example.com' }, {})).status).toBe(403);
    expect((await anon('GET', '/admin/__proto__')).status).toBe(401);
  });

  it('resets a password once, and signs out old sessions', async () => {
    const user = client();
    await user('POST', '/auth/register', { email: 'r@example.com', password: 'Passw0rdOk', full_name: 'Rami Guest' });
    const log: string[] = [], real = console.log;
    console.log = (m: string) => log.push(m);
    await anon('POST', '/auth/forgot', { email: 'r@example.com' });
    console.log = real;
    const token = log.join().split('token=')[1];
    expect((await client()('POST', '/auth/reset', { token, password: 'Brandnew1x' })).status).toBe(200);
    expect((await client()('POST', '/auth/reset', { token, password: 'Another1xx' })).status).toBe(400);
    expect((await user('GET', '/auth/me')).body).toBeNull();
    expect((await client()('POST', '/auth/login', { email: 'r@example.com', password: 'Brandnew1x' })).status).toBe(200);
  });

  it('lets an admin manage bookings and photos safely', async () => {
    const boss = client();
    expect((await boss('POST', '/auth/login', { email: 'boss@example.com', password: 'Sup3rSecret' })).status).toBe(200);
    const date = dayAhead(15);
    const a = (await anon('POST', '/reservations', booking({ date, party_size: 12, seating: 'private' }))).body;
    expect((await boss('PATCH', `/admin/reservations/${a.id}`, { status: 'rejected' })).status).toBe(200);
    expect((await anon('POST', '/reservations', booking({ date, party_size: 12, seating: 'private' }))).status).toBe(201);
    expect((await boss('PATCH', `/admin/reservations/${a.id}`, { status: 'confirmed' })).status).toBe(409);
    expect((await boss('POST', '/admin/uploads', file(Buffer.from('<svg onload=alert(1)>'), 'x.png'))).status).toBe(400);
    expect((await boss('POST', '/admin/uploads', file(Buffer.alloc(6 * 1024 * 1024, 1), 'big.png'))).status).toBe(413);
    const up = await boss('POST', '/admin/uploads', file(PNG));
    expect(up.body.url).toMatch(/^\/api\/images\//);
    expect((await fetch(base.replace('/api', '') + up.body.url)).headers.get('content-type')).toBe('image/png');
    expect((await boss('PATCH', '/admin/menu_items/rack-of-lamb', { image_url: 'javascript:alert(1)' })).status).toBe(400);
    expect((await boss('DELETE', '/admin/menu_categories/pasta')).status).toBe(409);
    expect((await boss('DELETE', '/admin/restaurant_tables/P1')).status).toBe(409);
  });

  it('keeps sessions in MongoDB, rotates them on sign-in and ends them on sign-out', async () => {
    const user = client();
    const first = await user('POST', '/auth/register', { email: 's@example.com', password: 'Passw0rdOk', full_name: 'Sam Guest' });
    expect(first.cookie).toMatch(/^th\.sid=/);
    expect(first.cookie).toMatch(/HttpOnly/i);
    expect(await db.User.countDocuments({ email: 's@example.com' })).toBe(1);
    const stored = await (await import('mongoose')).default.connection.collection('sessions').countDocuments({ 'session.userId': { $exists: true } });
    expect(stored).toBeGreaterThan(0);
    const again = await user('POST', '/auth/login', { email: 's@example.com', password: 'Passw0rdOk' });
    expect(again.cookie).not.toBe(first.cookie); // a new session id on every sign-in
    expect((await user('POST', '/auth/logout')).status).toBe(200);
    expect((await user('GET', '/auth/me')).body).toBeNull();
  });

  it('signs out other devices when the password changes', async () => {
    const phone = client(), laptop = client();
    await phone('POST', '/auth/register', { email: 'two@example.com', password: 'Passw0rdOk', full_name: 'Two Devices' });
    await laptop('POST', '/auth/login', { email: 'two@example.com', password: 'Passw0rdOk' });
    expect((await laptop('POST', '/auth/password', { current: 'wrong', next: 'Another1xx' })).status).toBe(400);
    expect((await laptop('POST', '/auth/password', { current: 'Passw0rdOk', next: 'Another1xx' })).status).toBe(200);
    expect((await laptop('GET', '/auth/me')).body).not.toBeNull();
    expect((await phone('GET', '/auth/me')).body).toBeNull();
  });

  it('pages, searches and filters on the server', async () => {
    const boss = client();
    await boss('POST', '/auth/login', { email: 'boss@example.com', password: 'Sup3rSecret' });
    const first = await boss('GET', '/admin/menu_items?page=1&limit=5');
    expect(first.body.rows).toHaveLength(5);
    expect(first.body.total).toBe(27);
    const last = await boss('GET', '/admin/menu_items?page=6&limit=5');
    expect(last.body.rows).toHaveLength(2);
    expect((await boss('GET', '/admin/menu_items?page=1&q=lobster')).body.total).toBe(2);
    expect((await boss('GET', '/admin/menu_items?page=1&category=pasta')).body.total).toBe(3);
    expect((await boss('GET', '/admin/menu_items?page=1&q=.*')).body.total).toBe(0); // searches are literal, not patterns
    expect((await boss('GET', '/admin/menu_items?page=-4&limit=100000')).body.rows.length).toBeLessThanOrEqual(100);
  });

  it('lets an admin create users, change roles, and protects the last admin', async () => {
    const boss = client();
    await boss('POST', '/auth/login', { email: 'boss@example.com', password: 'Sup3rSecret' });
    expect((await boss('POST', '/admin/profiles', { email: 'new@example.com', password: 'weak', full_name: 'New Person', role: 'customer' })).status).toBe(400);
    expect((await boss('POST', '/admin/profiles', { email: 'new@example.com', password: 'Passw0rdOk', full_name: 'New Person', role: 'customer' })).status).toBe(201);
    expect((await boss('POST', '/admin/profiles', { email: 'new@example.com', password: 'Passw0rdOk', full_name: 'Again', role: 'customer' })).status).toBe(409);
    const created = (await boss('GET', '/admin/profiles?page=1&q=new@example.com')).body.rows[0];
    expect(created.password_hash).toBeUndefined();
    const them = client();
    await them('POST', '/auth/login', { email: 'new@example.com', password: 'Passw0rdOk' });
    expect((await them('GET', '/admin/profiles')).status).toBe(403);
    expect((await boss('PATCH', `/admin/profiles/${created.id}`, { role: 'admin', full_name: 'New Admin' })).status).toBe(200);
    expect((await them('GET', '/auth/me')).body).toBeNull(); // role change ends their sessions
    expect((await them('POST', '/auth/login', { email: 'new@example.com', password: 'Passw0rdOk' })).status).toBe(200);
    expect((await them('GET', '/admin/profiles?page=1')).status).toBe(200);
    const me = (await boss('GET', '/auth/me')).body;
    expect((await boss('PATCH', `/admin/profiles/${me.id}`, { role: 'customer' })).status).toBe(409);
    expect((await boss('DELETE', `/admin/profiles/${me.id}`)).status).toBe(409);
    expect((await boss('DELETE', `/admin/profiles/${created.id}`)).status).toBe(200);
    expect((await them('GET', '/auth/me')).body).toBeNull();
  });

  it('stores private profile photos and deletes accounts with their files', async () => {
    const owner = client(), other = client(), boss = client();
    await owner('POST', '/auth/register', { email: 'pic@example.com', password: 'Passw0rdOk', full_name: 'Pic Owner' });
    await other('POST', '/auth/register', { email: 'peek@example.com', password: 'Passw0rdOk', full_name: 'Peeker' });
    await boss('POST', '/auth/login', { email: 'boss@example.com', password: 'Sup3rSecret' });
    expect((await owner('POST', '/profile/photo', file(Buffer.from('not an image')))).status).toBe(400);
    const up = await owner('POST', '/profile/photo', file(PNG));
    expect(up.status).toBe(201);
    expect((await owner('GET', up.body.url.replace('/api', ''))).status).toBe(200);
    expect((await other('GET', up.body.url.replace('/api', ''))).status).toBe(404);
    expect((await anon('GET', up.body.url.replace('/api', ''))).status).toBe(404);
    expect((await boss('GET', up.body.url.replace('/api', ''))).status).toBe(200);
    expect((await owner('DELETE', '/profile', { password: 'wrong' })).status).toBe(400);
    expect((await owner('DELETE', '/profile', { password: 'Passw0rdOk' })).status).toBe(200);
    expect(await db.User.countDocuments({ email: 'pic@example.com' })).toBe(0);
    expect(await db.Image.countDocuments({ _id: up.body.url.split('/').pop() })).toBe(0);
  });

  it('rejects invalid private-dining dates and impossible table sizes', async () => {
    const inquiry = (date: string) => ({ name: 'Una Guest', email: 'una@example.com', phone: '+20 100 000 0000', event_type: 'Wedding', date, guests: 20 });
    expect((await anon('POST', '/inquiries', inquiry(restaurantNow().date))).status).toBe(400);
    const boss = client();
    await boss('POST', '/auth/login', { email: 'boss@example.com', password: 'Sup3rSecret' });
    expect((await boss('POST', '/admin/restaurant_tables', { label: 'X1', seats: 2, min_party: 4, area: 'main', active: true })).status).toBe(400);
  });

  it('answers with a weather forecast from the external service', async () => {
    const day = addDays(restaurantNow().date, 3);
    const ok = await anon('GET', `/weather?date=${day}`);
    expect(ok.body).toMatchObject({ available: true, max: 27, min: 17, rain: 5, terrace: true });
    expect((await anon('GET', `/weather?date=${addDays(restaurantNow().date, 40)}`)).body).toEqual({ available: false });
    expect((await anon('GET', '/weather?date=nonsense')).status).toBe(400);
  });
});
