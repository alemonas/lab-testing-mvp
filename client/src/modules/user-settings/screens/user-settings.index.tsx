import { useEffect, useState } from 'react';
import { ACTIVE_PATIENT_ID } from '@/shared/config';
import { formatLongDate } from '@/shared/lib/format-date';
import { mockUserSettingsApi, type UserSettingsApi } from '../api/user-settings.api';
import type { AccountInfo } from '../domain/user-settings.types';

type UserSettingsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; account: AccountInfo };

interface UserSettingsScreenProps {
  api?: UserSettingsApi;
}

export default function UserSettingsScreen({
  api = mockUserSettingsApi,
}: UserSettingsScreenProps = {}) {
  const [state, setState] = useState<UserSettingsState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;

    api
      .getAccountInfo(ACTIVE_PATIENT_ID)
      .then((account) => {
        if (!cancelled) setState({ status: 'ready', account });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message =
          err instanceof Error ? err.message : 'Failed to load account information.';
        setState({ status: 'error', message });
      });

    return () => {
      cancelled = true;
    };
  }, [api]);

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-6">
      <h1 className="text-lg font-semibold text-ink">Account settings</h1>

      {state.status === 'loading' && (
        <p aria-live="polite" aria-busy="true" className="text-sm text-muted">
          Loading account information…
        </p>
      )}

      {state.status === 'error' && (
        <div role="alert" className="rounded-xl border border-border bg-card p-5 text-sm text-muted">
          <p className="font-medium text-ink">We couldn&apos;t load your account information.</p>
          <p className="mt-1">{state.message}</p>
        </div>
      )}

      {state.status === 'ready' && (
        <dl className="rounded-xl border border-border bg-card p-5 text-sm">
          <div className="flex items-center justify-between py-2">
            <dt className="text-muted">Name</dt>
            <dd className="text-ink">
              {state.account.firstName} {state.account.lastName}
            </dd>
          </div>
          <div className="flex items-center justify-between border-t border-border py-2">
            <dt className="text-muted">Date of birth</dt>
            <dd className="text-ink">{formatLongDate(state.account.dateOfBirth)}</dd>
          </div>
          <div className="flex items-center justify-between border-t border-border py-2">
            <dt className="text-muted">Email</dt>
            <dd className="text-ink">{state.account.email}</dd>
          </div>
          {state.account.phone && (
            <div className="flex items-center justify-between border-t border-border py-2">
              <dt className="text-muted">Phone</dt>
              <dd className="text-ink">{state.account.phone}</dd>
            </div>
          )}
        </dl>
      )}
    </div>
  );
}
