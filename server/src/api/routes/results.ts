import { Router } from 'express';
import type { ResultService } from '../../services/resultService.js';
import { requireDefined, requireString } from '../validation.js';

/**
 * Simulated inbound result webhook. A real deployment would give each lab
 * its own callback URL/credentials; here the caller (standing in for the
 * lab) names which lab it's calling from — that's what selects the
 * LabAdapter that parses `payload` (an HL7-shaped string for Quest, a FHIR
 * Bundle object for LabCorp).
 */
export function createResultsRouter(resultService: ResultService): Router {
  const router = Router();

  router.post('/webhook', async (req, res) => {
    const { labId, payload } = req.body ?? {};
    requireString(labId, 'labId');
    requireDefined(payload, 'payload');

    const result = await resultService.receiveResult(labId, payload);

    res.status(201).json(result);
  });

  return router;
}
