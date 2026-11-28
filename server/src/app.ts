import fs from 'node:fs';
import path from 'node:path';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { config } from './config';
import { errorHandler, notFoundApi } from './middlewares/errorHandler';
import { apiLimiter } from './middlewares/rateLimits';
import { adminRouter } from './routes/admin';
import { publicRouter } from './routes/public';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // Railway termina TLS no proxy

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'img-src': ["'self'", 'data:', 'blob:'],
          'script-src': ["'self'"],
          'style-src': ["'self'", "'unsafe-inline'"],
          'connect-src': ["'self'"],
          'frame-ancestors': ["'none'"],
        },
      },
      crossOriginEmbedderPolicy: false,
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.use('/api/admin', apiLimiter, adminRouter);
  app.use('/api', apiLimiter, publicRouter);
  app.use('/api', notFoundApi);

  const index = path.join(config.clientDist, 'index.html');
  if (fs.existsSync(index)) {
    app.use(express.static(config.clientDist, { index: false, maxAge: '1h', setHeaders: (res, p) => {
      if (p.includes(`${path.sep}assets${path.sep}`)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    } }));
    app.get('*', (req, res, next) => {
      if (path.extname(req.path)) return next(); // arquivo inexistente: 404 real (permite fallback de imagens no cliente)
      res.set('Cache-Control', 'no-cache');
      res.sendFile(index);
    });
  }

  app.use(errorHandler);
  return app;
}
