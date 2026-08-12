import { AdapterFactory } from './adapters/adapterFactory.js';
import { createApp } from './api/app.js';
import { dataStore } from './data/dataStore.js';
import { LabOrderService } from './services/labOrderService.js';

const adapterFactory = new AdapterFactory(dataStore);
const labOrderService = new LabOrderService(dataStore, adapterFactory);

const app = createApp({ labOrderService });
const port = process.env.PORT ?? 3000;

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
