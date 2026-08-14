import { Router } from 'express';
import type { ResultService } from '../../services/resultService.js';
import { optionalProtocol, requireDefined, requireString } from '../validation.js';

/**
 * Simulated inbound result webhook. A real deployment would give each lab
 * integration its own callback URL/credentials — the URL itself would
 * imply the protocol. Here the caller (standing in for the lab) names
 * which lab it's calling from, and may declare which protocol `payload`
 * is shaped as (an HL7-shaped string vs. a FHIR Bundle object) when that
 * lab supports more than one; omitted, it falls back to the lab's default.
 */
export function createResultsRouter(resultService: ResultService): Router {
  const router = Router();

  router.post('/webhook', async (req, res) => {
    const { labId, payload, protocol } = req.body ?? {};
    requireString(labId, 'labId');
    requireDefined(payload, 'payload');
    const resolvedProtocol = optionalProtocol(protocol, 'protocol');

    const result = await resultService.receiveResult(labId, payload, resolvedProtocol);

    res.status(201).json(result);
  });

  return router;
}
