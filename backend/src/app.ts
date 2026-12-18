import express, { type Express } from 'express';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Db } from './db.js';
import { errorHandler, HttpError, link } from './http.js';
import { algorithmRoutes } from './routes/algorithms.js';
import { datasetRoutes } from './routes/datasets.js';
import { runRoutes } from './routes/runs.js';
import { userRoutes } from './routes/users.js';

export interface AppContext {
  db: Db;
  secret: string;
}

export interface AppOptions extends AppContext {
  /** Directory of the built frontend. If it exists it is served with an SPA fallback. */
  staticDir?: string;
}

/** Creates the Express application with all API routes and middlewares. */
export function createApp({ db, secret, staticDir }: AppOptions): Express {
  const app = express();
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy':
        "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'",
    });
    next();
  });
  app.use(express.json({ limit: '100kb' }));

  app.get('/api', (_req, res) => {
    res.json({
      name: 'Algorithmus Visualizer API',
      version: '1.0.0',
      _links: {
        self: link('/api'),
        algorithms: link('/api/algorithms'),
        datasets: link('/api/datasets'),
        createDataset: link('/api/datasets', 'POST'),
        runs: link('/api/runs'),
        createRun: link('/api/runs', 'POST'),
        register: link('/api/users', 'POST'),
        login: link('/api/tokens', 'POST'),
        me: link('/api/users/me'),
      },
    });
  });

  const ctx = { db, secret };
  app.use('/api', userRoutes(ctx));
  app.use('/api', algorithmRoutes(ctx));
  app.use('/api', datasetRoutes(ctx));
  app.use('/api', runRoutes(ctx));
  app.all('/api/{*rest}', (req) => {
    throw new HttpError(404, `No route for ${req.method} ${req.path}`);
  });

  if (staticDir && existsSync(staticDir)) {
    app.use(express.static(staticDir));
    app.get('/{*spa}', (_req, res) => res.sendFile(join(staticDir, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
