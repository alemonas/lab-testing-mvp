import { Router } from 'express';
import type { PatientService } from '../../services/patientService.js';

/** Read-only patient endpoints: patient lookup and the biomarker trend history. */
export function createPatientsRouter(patientService: PatientService): Router {
  const router = Router();

  router.get('/:id', async (req, res) => {
    const patient = await patientService.getPatient(req.params.id);
    res.json(patient);
  });

  router.get('/:id/biomarkers', async (req, res) => {
    const history = await patientService.getBiomarkerHistory(req.params.id);
    res.json(history);
  });

  return router;
}
