import type { NextFunction, Request, Response } from 'express';
import { HttpError } from './httpError.js';

// Service/model errors are plain `Error`s with a consistent message shape
// (see LabOrder's guarded transitions and the services' "No X found for id"
// lookups) rather than typed exceptions — mapping by message pattern here
// keeps the service/model layer free of HTTP concerns.
const NOT_FOUND_PATTERN = /^No .+ found/;
const INVALID_TRANSITION_PATTERN = /^Cannot .+ in status/;

/**
 * Central error-to-HTTP-status mapping. Routes just `await` service calls;
 * thrown errors land here via Express 5's native async-handler rejection
 * forwarding, with no per-route try/catch needed.
 */
// Express identifies error middleware by arity (4 params) — `_next` must stay in the signature even though it's unused.
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }

  if (err instanceof Error) {
    if (NOT_FOUND_PATTERN.test(err.message)) {
      res.status(404).json({ error: err.message });
      return;
    }
    if (INVALID_TRANSITION_PATTERN.test(err.message)) {
      res.status(409).json({ error: err.message });
      return;
    }
    res.status(400).json({ error: err.message });
    return;
  }

  res.status(500).json({ error: 'Internal server error' });
}
