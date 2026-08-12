import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AdapterFactory } from '../../src/adapters/adapterFactory.js';
import { JsonDataStore } from '../../src/data/jsonDataStore.js';
import type { LabOrder } from '../../src/models/labOrder.js';
import type { Patient } from '../../src/models/patient.js';
import type { TestPanel } from '../../src/models/testPanel.js';
import { LabOrderService } from '../../src/services/labOrderService.js';
import { PatientService } from '../../src/services/patientService.js';
import { ResultService } from '../../src/services/resultService.js';

const patient: Patient = {
  id: 'pat_1',
  firstName: 'Ada',
  lastName: 'Lovelace',
  dateOfBirth: '1990-05-14',
  email: 'ada@example.com',
};

const testPanel: TestPanel = {
  id: 'panel_longevity',
  name: 'Longevity Baseline',
  biomarkers: [
    { id: 'bm_ldl', name: 'LDL Cholesterol', unit: 'mg/dL', referenceRange: { low: 0, high: 100 } },
  ],
};

/** Builds the ORU^R01-shaped payload Quest would send back for a submitted order. */
function buildOruR01Fixture(order: LabOrder, externalOrderId: string): string {
  const segments = [
    'MSH|^~\\&|QUEST|QUEST_LAB|READYRX|READYRX_LAB|2026-08-12T00:00:00.000Z||ORU^R01|msg_1|P|2.3',
    `PID|1||${order.patientId}`,
    `OBR|1|${order.id}|${externalOrderId}|${testPanel.id}^${testPanel.name}|${order.labId}`,
    'OBX|1|NM|bm_ldl^LDL Cholesterol||92|mg/dL|0-100|||F',
  ];
  return segments.join('\r');
}

describe('order-to-biomarker-history flow', () => {
  let dir: string;
  let dataStore: JsonDataStore;
  let labOrderService: LabOrderService;
  let resultService: ResultService;
  let patientService: PatientService;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'readyrx-flow-'));
    const filePath = path.join(dir, 'db.json');
    await writeFile(
      filePath,
      JSON.stringify({
        patients: { [patient.id]: patient },
        labs: { lab_quest: { id: 'lab_quest', name: 'Quest Diagnostics', protocol: 'HL7' } },
        testPanels: { [testPanel.id]: testPanel },
        labOrders: {},
        labResults: {},
      }),
    );
    dataStore = new JsonDataStore(filePath);
    const adapterFactory = new AdapterFactory(dataStore);
    labOrderService = new LabOrderService(dataStore, adapterFactory);
    resultService = new ResultService(dataStore, adapterFactory);
    patientService = new PatientService(dataStore);
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it('shows up in the patient biomarker history once the webhook delivers a matching result', async () => {
    const draft = await labOrderService.createDraft({
      patientId: patient.id,
      labId: 'lab_quest',
      testPanelId: testPanel.id,
      idempotencyKey: 'idem_1',
    });
    const submitted = await labOrderService.submit(draft.id);
    expect(submitted.status).toBe('accepted');
    expect(submitted.externalOrderId).toBeDefined();

    const beforeWebhook = await patientService.getBiomarkerHistory(patient.id);
    expect(beforeWebhook).toEqual([]);

    const payload = buildOruR01Fixture(submitted, submitted.externalOrderId!);
    await resultService.receiveResult('lab_quest', payload);

    const history = await patientService.getBiomarkerHistory(patient.id);

    expect(history).toEqual([
      {
        biomarkerId: 'bm_ldl',
        name: 'LDL Cholesterol',
        points: [
          expect.objectContaining({
            value: 92,
            unit: 'mg/dL',
            referenceRange: { low: 0, high: 100 },
          }),
        ],
      },
    ]);
  });
});
