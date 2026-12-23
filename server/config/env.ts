const env = process.env;
if (!env.MONGODB_URI) {
  console.error('\nMONGODB_URI is not set. Copy .env.example to .env and paste your MongoDB connection string.\n');
  process.exit(1);
}
const production = env.NODE_ENV === 'production';
if (production && (env.SESSION_SECRET?.length ?? 0) < 24) {
  console.error('\nSet SESSION_SECRET to a random string of at least 24 characters.\n');
  process.exit(1);
}
export const config = {
  mongoUri: env.MONGODB_URI,
  port: Number(env.PORT) || 4000,
  production,
  appUrl: (env.APP_URL || 'http://localhost:5173').replace(/\/$/, ''),
  trustProxy: Number(env.TRUST_PROXY) || 0,
  sessionSecret: env.SESSION_SECRET || 'development-only-secret-change-me',
  sslKey: env.SSL_KEY_FILE || '',
  sslCert: env.SSL_CERT_FILE || '',
  httpRedirectPort: Number(env.HTTP_REDIRECT_PORT) || 0,
  weatherUrl: env.WEATHER_API_URL || 'https://api.open-meteo.com/v1/forecast',
  smtpUrl: env.SMTP_URL || '',
  mailFrom: env.MAIL_FROM || 'TASTE HEAVEN <no-reply@localhost>',
  notifyEmail: env.NOTIFY_EMAIL || '',
  rateLimits: production || env.DISABLE_RATE_LIMIT !== '1',
};
