import fs from 'node:fs';
import path from 'node:path';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { randomBytes } from 'node:crypto';
import { config } from './config';
import { getTrackingForHtml } from './services/tracking';
import { buildHeadSnippet } from './utils/pixelSnippet';
import { errorHandler, notFoundApi } from './middlewares/errorHandler';
import { apiLimiter } from './middlewares/rateLimits';
import { adminRouter } from './routes/admin';
import { publicRouter } from './routes/public';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // Railway termina TLS no proxy

  // Selo (nonce) único por requisição: autoriza apenas o script de pixel gerado pelo servidor, sem liberar scripts inline em geral.
  app.use((_req, res, next) => { res.locals.nonce = randomBytes(16).toString('base64'); next(); });

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          // Domínios dos pixels de anúncios (Meta e TikTok). Os scripts só são carregados se o administrador ativar o pixel e o visitante consentir.
          'img-src': ["'self'", 'data:', 'blob:', 'https://www.facebook.com', 'https://*.facebook.com', 'https://analytics.tiktok.com', 'https://*.tiktok.com'],
          'script-src': ["'self'", 'https://connect.facebook.net', 'https://analytics.tiktok.com', (_req, res) => `'nonce-${(res as unknown as { locals: { nonce: string } }).locals.nonce}'`],
          'style-src': ["'self'", "'unsafe-inline'"],
          'connect-src': ["'self'", 'https://www.facebook.com', 'https://*.facebook.com', 'https://connect.facebook.net', 'https://analytics.tiktok.com', 'https://*.tiktok.com', 'https://*.tiktokw.us'],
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
    const indexHtml = fs.readFileSync(index, 'utf8');
    app.use(express.static(config.clientDist, { index: false, maxAge: '1h', setHeaders: (res, p) => {
      if (p.includes(`${path.sep}assets${path.sep}`)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    } }));
    app.get('*', (req, res, next) => {
      if (path.extname(req.path)) return next(); // arquivo inexistente: 404 real (permite fallback de imagens no cliente)
      res.set('Cache-Control', 'no-cache');
      getTrackingForHtml()
        .then((t) => {
          const snippet = buildHeadSnippet(t, res.locals.nonce);
          res.type('html').send(snippet ? indexHtml.replace('</head>', `${snippet}\n</head>`) : indexHtml);
        })
        .catch(() => res.type('html').send(indexHtml)); // falha ao ler a configuração nunca derruba a página
    });
  }

  app.use(errorHandler);
  return app;
}
