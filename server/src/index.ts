import { AdapterFactory } from './adapters/adapterFactory.js';
import { createApp } from './api/app.js';
import { dataStore } from './data/dataStore.js';
import { LabOrderService } from './services/labOrderService.js';
import { PatientService } from './services/patientService.js';
import { ResultService } from './services/resultService.js';

const adapterFactory = new AdapterFactory(dataStore);
const labOrderService = new LabOrderService(dataStore, adapterFactory);
const resultService = new ResultService(dataStore, adapterFactory);
const patientService = new PatientService(dataStore);

const app = createApp({ labOrderService, resultService, patientService });
const port = process.env.PORT ?? 3000;

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
