import type { Patient } from '../domain/patient-dashboard.types';
import { formatLongDate } from '@/shared/lib/format-date';

interface PatientHeaderProps {
  patient: Patient;
  lastUpdated: string | null;
}

export function PatientHeader({ patient, lastUpdated }: PatientHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-lg font-semibold text-ink">
          {patient.firstName} {patient.lastName}
        </p>
        <p className="mt-0.5 text-sm text-muted">Patient ID · {patient.id}</p>
      </div>
      {lastUpdated && (
        <p className="text-sm text-muted">Last updated {formatLongDate(lastUpdated)}</p>
      )}
    </div>
  );
}
