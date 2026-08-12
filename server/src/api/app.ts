import express, { type Express } from 'express';
import type { LabOrderService } from '../services/labOrderService.js';
import { errorHandler } from './errorHandler.js';
import { createOrdersRouter } from './routes/orders.js';

export interface ApiDependencies {
  labOrderService: LabOrderService;
}

/**
 * Builds the Express app without starting it — kept separate from
 * `index.ts` so tests can exercise routes (e.g. via supertest) against an
 * app wired to a temp data store, with no port bound.
 *
 * JWT auth middleware would sit here, before the routers below: verify the
 * bearer token, attach the authenticated identity to `req`, and reject
 * unauthenticated requests. Omitted per CLAUDE.md's disclosed auth
 * stubbing — this project stands in the auth boundary, not a real
 * implementation.
 */
export function createApp(deps: ApiDependencies): Express {
  const app = express();
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/orders', createOrdersRouter(deps.labOrderService));

  app.use((req, res) => {
    res.status(404).json({ error: `Not found: ${req.method} ${req.path}` });
  });

  app.use(errorHandler);

  return app;
}
