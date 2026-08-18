import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { httpPatientApi } from './patient-dashboard.http-api';

describe('httpPatientApi', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('resolves with the parsed patient on a successful response', async () => {
    const patient = { id: 'patient-1', firstName: 'Ada', lastName: 'Lovelace' };
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify(patient), { status: 200 }),
    );

    await expect(httpPatientApi.getPatient('patient-1')).resolves.toEqual(patient);
  });

  it('throws a generic, patient-facing message on a non-OK response, not the raw server body', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ error: 'No Patient found for id "patient-1"' }), {
        status: 404,
      }),
    );

    await expect(httpPatientApi.getPatient('patient-1')).rejects.toThrow(
      /unable to load your results/i,
    );
  });

  it('throws a generic, patient-facing message when the network request itself fails', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('network down'));

    await expect(httpPatientApi.getBiomarkerHistory('patient-1')).rejects.toThrow(
      /unable to load your results/i,
    );
  });
});
