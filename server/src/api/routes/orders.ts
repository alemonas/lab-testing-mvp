import { Router } from 'express';
import type { LabOrderStatus } from '../../models/labOrder.js';
import type { LabOrderService } from '../../services/labOrderService.js';
import { HttpError } from '../httpError.js';
import { optionalProtocol, optionalString, requireString } from '../validation.js';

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
    const { patientId, labId, testPanelId, idempotencyKey, protocol } = req.body ?? {};
    requireString(patientId, 'patientId');
    requireString(labId, 'labId');
    requireString(testPanelId, 'testPanelId');
    requireString(idempotencyKey, 'idempotencyKey');
    const resolvedProtocol = optionalProtocol(protocol, 'protocol');

    const draft = await labOrderService.createDraft({
      patientId,
      labId,
      testPanelId,
      idempotencyKey,
      protocol: resolvedProtocol,
    });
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
