import { describe, expect, it } from 'vitest';
import { createLab } from '../../src/models/lab.js';

describe('createLab', () => {
  it('constructs a Lab from valid input', () => {
    const lab = createLab({ id: 'lab_quest', name: 'Quest Diagnostics', protocol: 'HL7' });

    expect(lab).toEqual({ id: 'lab_quest', name: 'Quest Diagnostics', protocol: 'HL7' });
  });

  it('throws when id is missing', () => {
    expect(() => createLab({ id: '', name: 'Quest Diagnostics', protocol: 'HL7' })).toThrow(
      /id/,
    );
  });

  it('throws when name is missing', () => {
    expect(() => createLab({ id: 'lab_quest', name: '', protocol: 'HL7' })).toThrow(/name/);
  });
});
