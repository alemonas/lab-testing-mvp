/** Integration protocol a lab's adapter speaks. Selects which LabAdapter handles its orders. */
export type LabProtocol = 'HL7' | 'FHIR';

/** Catalog/reference entry for a partner lab (e.g. Quest, LabCorp). */
export interface Lab {
  id: string;
  name: string;
  protocol: LabProtocol;
}

export interface CreateLabInput {
  id: string;
  name: string;
  protocol: LabProtocol;
}

/** Validates and constructs a Lab. Throws on missing required fields. */
export function createLab(input: CreateLabInput): Lab {
  if (!input.id) {
    throw new Error('Lab requires an id');
  }
  if (!input.name) {
    throw new Error('Lab requires a name');
  }

  return { id: input.id, name: input.name, protocol: input.protocol };
}
