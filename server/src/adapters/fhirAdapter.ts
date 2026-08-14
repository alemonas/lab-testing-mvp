import { randomUUID } from 'node:crypto';
import type { LabOrder } from '../models/labOrder.js';
import { createLabResult, type BiomarkerReading, type LabResult } from '../models/labResult.js';
import type { LabAdapter, LabOrderSubmissionResult } from './labAdapter.js';

/**
 * FHIR-flavored adapter shared by every Lab configured with protocol
 * 'FHIR' (currently LabCorp and UmbrellaCorp). No live network call is
 * made — submission builds a FHIR `ServiceRequest` resource; result
 * parsing reads a FHIR `Bundle` containing one `DiagnosticReport` and its
 * `Observation` resources. Field layout is simplified where exact FHIR
 * conformance wouldn't add anything, but stays consistent between what
 * submitOrder builds and what parseResult reads (e.g. `DiagnosticReport.
 * basedOn` echoes our `LabOrder.id`, `DiagnosticReport.identifier` carries
 * the lab's own accession-equivalent id). Every field that identifies the
 * lab is read from `order.labId`/the resource references rather than
 * hardcoded, so this instance stays correct for any lab on the FHIR
 * protocol, not just LabCorp.
 */
export class FhirAdapter implements LabAdapter {
  async submitOrder(order: LabOrder): Promise<LabOrderSubmissionResult> {
    const serviceRequest = buildServiceRequest(order);
    const externalOrderId = `LC-${randomUUID().slice(0, 8).toUpperCase()}`;

    return { externalOrderId, rawMessage: JSON.stringify(serviceRequest) };
  }

  parseResult(payload: unknown): LabResult {
    if (!isRecord(payload) || payload.resourceType !== 'Bundle' || !Array.isArray(payload.entry)) {
      throw new Error('FhirAdapter.parseResult expects a FHIR Bundle payload');
    }

    const resources = (payload.entry as unknown[])
      .map((entry) => (isRecord(entry) ? entry.resource : undefined))
      .filter(isRecord);

    const diagnosticReport = resources.find(
      (resource) => resource.resourceType === 'DiagnosticReport',
    );
    const observations = resources.filter((resource) => resource.resourceType === 'Observation');

    if (!diagnosticReport || observations.length === 0) {
      throw new Error(
        'FhirAdapter.parseResult: Bundle is missing a DiagnosticReport or Observation resources',
      );
    }

    const labOrderId = readReference(diagnosticReport, 'basedOn');
    const externalOrderId = readIdentifierValue(diagnosticReport);
    const patientId = readReference(diagnosticReport, 'subject');
    const labId = readReference(diagnosticReport, 'performer');

    if (!labOrderId || !externalOrderId || !patientId || !labId) {
      throw new Error('FhirAdapter.parseResult: DiagnosticReport is missing required references');
    }

    const effectiveDateTime = diagnosticReport.effectiveDateTime;

    return createLabResult({
      id: randomUUID(),
      labOrderId,
      externalOrderId,
      patientId,
      labId,
      readings: observations.map(parseObservation),
      reportedAt: typeof effectiveDateTime === 'string' ? effectiveDateTime : undefined,
    });
  }
}

function buildServiceRequest(order: LabOrder): Record<string, unknown> {
  const panel = order.panelSnapshot;
  return {
    resourceType: 'ServiceRequest',
    id: order.id,
    status: 'active',
    intent: 'order',
    subject: { reference: `Patient/${order.patientId}` },
    code: { coding: [{ code: panel.id, display: panel.name }] },
    performer: [{ reference: `Organization/${order.labId}` }],
    authoredOn: order.createdAt,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Reads a FHIR reference field (singular object or array of references) and strips the "ResourceType/" prefix. */
function readReference(resource: Record<string, unknown>, field: string): string | undefined {
  const value = resource[field];
  const target = Array.isArray(value) ? value[0] : value;

  if (!isRecord(target) || typeof target.reference !== 'string') {
    return undefined;
  }

  return target.reference.split('/')[1];
}

function readIdentifierValue(resource: Record<string, unknown>): string | undefined {
  const identifiers = resource.identifier;
  const first = Array.isArray(identifiers) ? identifiers[0] : undefined;
  return isRecord(first) && typeof first.value === 'string' ? first.value : undefined;
}

function parseObservation(resource: Record<string, unknown>): BiomarkerReading {
  const coding = isRecord(resource.code) && Array.isArray(resource.code.coding)
    ? resource.code.coding[0]
    : undefined;
  const biomarkerId = isRecord(coding) && typeof coding.code === 'string' ? coding.code : '';
  const name = isRecord(coding) && typeof coding.display === 'string' ? coding.display : '';

  const valueQuantity = resource.valueQuantity;
  const value =
    isRecord(valueQuantity) && typeof valueQuantity.value === 'number'
      ? valueQuantity.value
      : undefined;
  const unit =
    isRecord(valueQuantity) && typeof valueQuantity.unit === 'string' ? valueQuantity.unit : '';

  const range = Array.isArray(resource.referenceRange) ? resource.referenceRange[0] : undefined;
  const low =
    isRecord(range) && isRecord(range.low) && typeof range.low.value === 'number'
      ? range.low.value
      : undefined;
  const high =
    isRecord(range) && isRecord(range.high) && typeof range.high.value === 'number'
      ? range.high.value
      : undefined;

  if (value === undefined || low === undefined || high === undefined) {
    throw new Error(
      `FhirAdapter.parseResult: Observation "${biomarkerId || '(unknown)'}" is missing a value or reference range`,
    );
  }

  return { biomarkerId, name, value, unit, referenceRange: { low, high } };
}
