import { Router } from 'express';
import type { LabOrderStatus } from '../../models/labOrder.js';
import type { LabOrderService } from '../../services/labOrderService.js';
import { HttpError } from '../httpError.js';

const ORDER_STATUSES: readonly LabOrderStatus[] = [
  'draft',
  'submitted',
  'accepted',
  'resulted',
  'cancelled',
];

/** Order endpoints: create+submit, lookup, lab/status-filtered listing, and cancellation. */
export function createOrdersRouter(labOrderService: LabOrderService): Router {
  const router = Router();

  router.post('/', async (req, res) => {
    const { patientId, labId, testPanelId, idempotencyKey } = req.body ?? {};
    requireString(patientId, 'patientId');
    requireString(labId, 'labId');
    requireString(testPanelId, 'testPanelId');
    requireString(idempotencyKey, 'idempotencyKey');

    const draft = await labOrderService.createDraft({ patientId, labId, testPanelId, idempotencyKey });
    const order = await labOrderService.submit(draft.id);

    res.status(201).json(order);
  });

  router.get('/', async (req, res) => {
    const labId = optionalString(req.query.labId, 'labId');
    const status = optionalStatus(req.query.status);

    const orders = await labOrderService.list({ labId, status });
    res.json(orders);
  });

  router.get('/:id', async (req, res) => {
    const order = await labOrderService.getById(req.params.id);
    res.json(order);
  });

  router.post('/:id/cancel', async (req, res) => {
    const order = await labOrderService.cancel(req.params.id);
    res.json(order);
  });

  return router;
}

function requireString(value: unknown, field: string): asserts value is string {
  if (typeof value !== 'string' || value.length === 0) {
    throw new HttpError(400, `${field} is required`);
  }
}

function optionalString(value: unknown, field: string): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== 'string' || value.length === 0) {
    throw new HttpError(400, `${field} must be a string`);
  }
  return value;
}

function optionalStatus(value: unknown): LabOrderStatus | undefined {
  const status = optionalString(value, 'status');
  if (status === undefined) {
    return undefined;
  }
  if (!ORDER_STATUSES.includes(status as LabOrderStatus)) {
    throw new HttpError(400, `status must be one of: ${ORDER_STATUSES.join(', ')}`);
  }
  return status as LabOrderStatus;
}
