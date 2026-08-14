import { randomUUID } from 'node:crypto';
import type { LabOrder } from '../models/labOrder.js';
import { createLabResult, type BiomarkerReading, type LabResult } from '../models/labResult.js';
import type { LabAdapter, LabOrderSubmissionResult } from './labAdapter.js';

const SEGMENT_SEPARATOR = '\r';
const FIELD_SEPARATOR = '|';
const COMPONENT_SEPARATOR = '^';

/**
 * HL7-flavored adapter shared by every Lab configured with protocol 'HL7'
 * (currently Quest Diagnostics). No live network call is made — submission
 * and result parsing both operate on realistic HL7v2-shaped pipe-delimited
 * messages (ORM^O01 for orders, ORU^R01 for results). Field layout is
 * simplified where exact HL7 conformance wouldn't add anything (e.g. ISO
 * timestamps instead of HL7's YYYYMMDDHHMMSS), but segment/field positions
 * are consistent between what submitOrder builds and what parseResult reads.
 * The receiving application/facility fields are derived from `order.labId`
 * (not a hardcoded lab name) so this instance stays correct for any lab
 * that's configured with the HL7 protocol, not just Quest.
 */
export class Hl7Adapter implements LabAdapter {
  async submitOrder(order: LabOrder): Promise<LabOrderSubmissionResult> {
    const messageControlId = randomUUID();
    const rawMessage = buildOrmO01Message(order, messageControlId);
    const externalOrderId = `QST-${randomUUID().slice(0, 8).toUpperCase()}`;

    return { externalOrderId, rawMessage };
  }

  parseResult(payload: unknown): LabResult {
    if (typeof payload !== 'string') {
      throw new Error('Hl7Adapter.parseResult expects an HL7-shaped string payload');
    }

    const segments = payload
      .split(SEGMENT_SEPARATOR)
      .map((segment) => segment.trim())
      .filter((segment) => segment.length > 0)
      .map((segment) => segment.split(FIELD_SEPARATOR));

    const msh = segments.find((fields) => fields[0] === 'MSH');
    const pid = segments.find((fields) => fields[0] === 'PID');
    const obr = segments.find((fields) => fields[0] === 'OBR');
    const obxSegments = segments.filter((fields) => fields[0] === 'OBX');

    if (!pid || !obr || obxSegments.length === 0) {
      throw new Error(
        'Hl7Adapter.parseResult: HL7 message is missing PID, OBR, or OBX segments',
      );
    }

    const patientId = pid[3];
    const labOrderId = obr[2]; // placer order number — our LabOrder id
    const externalOrderId = obr[3]; // filler order number — the lab's accession number
    const labId = obr[5];

    if (!patientId || !labOrderId || !externalOrderId || !labId) {
      throw new Error('Hl7Adapter.parseResult: OBR/PID segment is missing required fields');
    }

    return createLabResult({
      id: randomUUID(),
      labOrderId,
      externalOrderId,
      patientId,
      labId,
      readings: obxSegments.map((fields) => parseObxSegment(fields)),
      reportedAt: msh?.[6] || undefined,
    });
  }
}

function buildOrmO01Message(order: LabOrder, messageControlId: string): string {
  const panel = order.panelSnapshot;
  const receivingApplication = order.labId.toUpperCase();
  const segments = [
    [
      'MSH',
      '^~\\&',
      'READYRX',
      'READYRX_LAB',
      receivingApplication,
      `${receivingApplication}_LAB`,
      order.createdAt,
      '',
      'ORM^O01',
      messageControlId,
      'P',
      '2.3',
    ],
    ['PID', '1', '', order.patientId],
    ['ORC', 'NW', order.id],
    ['OBR', '1', order.id, '', `${panel.id}^${panel.name}`, order.labId],
  ];

  return segments.map((fields) => fields.join(FIELD_SEPARATOR)).join(SEGMENT_SEPARATOR);
}

function parseObxSegment(fields: string[]): BiomarkerReading {
  const [biomarkerId = '', name = ''] = (fields[3] ?? '').split(COMPONENT_SEPARATOR);
  const rangeParts = (fields[7] ?? '').split('-').map(Number);
  const low = rangeParts[0];
  const high = rangeParts[1];

  if (low === undefined || high === undefined || Number.isNaN(low) || Number.isNaN(high)) {
    throw new Error('Hl7Adapter.parseResult: OBX segment has a malformed reference range');
  }

  return {
    biomarkerId,
    name,
    value: Number(fields[5]),
    unit: fields[6] ?? '',
    referenceRange: { low, high },
  };
}
