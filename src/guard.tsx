import React, { useCallback, useState } from 'react';
import LockChallenge from './components/LockChallenge';
import { loosens, Settings, useSettings } from './settings';

/**
 * Change settings, asking for the Lock it in check first when the change
 * loosens anything and Lock it in is on.
 *
 * Each screen renders `challenge` inside itself, so the check opens on top
 * of whatever sheet or modal you're in.
 */
export function useGuardedSettings() {
  const { settings, replaceAll } = useSettings();
  const [pending, setPending] = useState<{ next: Settings; title: string } | null>(null);

  const request = useCallback(
    (patch: Partial<Settings>, title: string) => {
      const next = { ...settings, ...patch };
      if (settings.hardMode && loosens(settings, next)) setPending({ next, title });
      else replaceAll(next);
    },
    [settings, replaceAll],
  );

  const challenge = (
    <LockChallenge
      visible={pending !== null}
      title={pending?.title ?? ''}
      onCancel={() => setPending(null)}
      onDone={() => {
        if (pending) replaceAll(pending.next);
        setPending(null);
      }}
    />
  );

  return { settings, request, challenge };
}
