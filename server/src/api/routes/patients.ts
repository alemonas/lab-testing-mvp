import { Router } from 'express';
import type { PatientService } from '../../services/patientService.js';

/** Read-only patient endpoints — currently just the biomarker trend history. */
export function createPatientsRouter(patientService: PatientService): Router {
  const router = Router();

  router.get('/:id/biomarkers', async (req, res) => {
    const history = await patientService.getBiomarkerHistory(req.params.id);
    res.json(history);
  });

  return router;
}
