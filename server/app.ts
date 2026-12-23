import { existsSync } from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import { config } from './config/env';
import { errorHandler } from './middleware/errors';
import { apiRoutes } from './routes';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);
  const https = config.appUrl.startsWith('https://');
  // Behind a host's proxy, send plain-http visitors to the secure address.
  if (config.production && https && config.trustProxy) app.use((req, res, next) => (req.secure ? next() : res.redirect(308, config.appUrl + req.originalUrl)));
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        imgSrc: ["'self'", 'data:', 'https:'], frameSrc: ['https://maps.google.com', 'https://www.google.com'],
        styleSrc: ["'self'", "'unsafe-inline'"], fontSrc: ["'self'", 'data:'],
        upgradeInsecureRequests: https ? [] : null,
      },
    },
    strictTransportSecurity: https ? { maxAge: 31_536_000 } : false,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  }));

  app.use('/api', apiRoutes());

  // In production the same server delivers the built website.
  const dist = path.resolve(import.meta.dirname, '../dist');
  if (existsSync(dist)) {
    app.use(express.static(dist, { index: false, setHeaders: (res, file) => { if (file.includes(`${path.sep}assets${path.sep}`)) res.set('Cache-Control', 'public, max-age=31536000, immutable'); } }));
    app.get('/{*page}', (_req, res) => { res.sendFile(path.join(dist, 'index.html')); });
  }
  app.use(errorHandler);
  return app;
}
