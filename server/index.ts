import { readFileSync } from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import { createApp } from './app';
import { connect } from './config/db';
import { config } from './config/env';
import { Info } from './models';
import { emailEnabled } from './services/mail';

process.on('unhandledRejection', (e) => console.error('Unhandled error:', e));

try {
  await connect(config.mongoUri);
} catch (e) {
  console.error(`\nCould not connect to MongoDB: ${(e as Error).message}\nCheck MONGODB_URI, the database user's password and (on Atlas) the IP access list.\n`);
  process.exit(1);
}
console.log('Connected to MongoDB.');
if (!(await Info.exists({ _id: '1' }))) console.warn('The database is empty. Run "npm run seed" to load the menu, tables and opening hours.');
if (!emailEnabled) console.warn('SMTP_URL is not set: no emails will be sent.');

const app = createApp();
if (config.sslKey && config.sslCert) {
  let credentials;
  try { credentials = { key: readFileSync(config.sslKey), cert: readFileSync(config.sslCert) }; }
  catch (e) { console.error(`Cannot read the certificate files: ${(e as Error).message}`); process.exit(1); }
  https.createServer(credentials, app).listen(config.port, () => console.log(`HTTPS server on https://localhost:${config.port}`));
  if (config.httpRedirectPort) http.createServer((req, res) => { res.writeHead(308, { location: config.appUrl + (req.url ?? '/') }).end(); }).listen(config.httpRedirectPort);
} else {
  app.listen(config.port, () => console.log(`API listening on http://localhost:${config.port}`));
}
