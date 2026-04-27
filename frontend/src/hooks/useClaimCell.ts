import { useCallback } from 'react';
import { api, ApiClientError } from '@/services/api';
import { useGridStore } from '@/store/useGridStore';
import { useUiStore } from '@/store/useUiStore';
import { useUserStore } from '@/store/useUserStore';

/**
 * Returns a stable `claim(x, y)` function.
 *
 * Design choice: NO client-side optimistic update.
 *
 * Why: the WS broadcast arrives ~10-30ms after the REST response, so the
 * perceived latency is already imperceptible. Optimistic updates require
 * delicate version reconciliation against the authoritative WS feed and
 * tend to mask conflict feedback. Skipping them keeps the data flow
 * unambiguous: server -> WS -> store -> UI.
 *
 * What we DO handle on the client:
 *   - 409 (conflict)        -> visible "someone beat you" toast
 *   - 429 (cooldown)        -> client-side cooldown timer + progress bar
 *   - any other error       -> generic toast, no state change
 *   - successful response   -> we ignore the body; the WS broadcast will
 *                              update our store within milliseconds.
 */
export function useClaimCell() {
  const user = useUserStore((s) => s.user);
  const applyCellUpdate = useGridStore((s) => s.applyCellUpdate);
  const pushToast = useUiStore((s) => s.pushToast);
  const cooldownUntil = useUiStore((s) => s.cooldownUntil);
  const startCooldown = useUiStore((s) => s.startCooldown);

  return useCallback(
    async (x: number, y: number) => {
      if (!user) {
        pushToast({ kind: 'error', text: 'Pick a name & color first.' });
        return;
      }
      const now = Date.now();
      if (cooldownUntil > now) {
        pushToast({
          kind: 'info',
          text: `Slow down. Try again in ${Math.ceil((cooldownUntil - now) / 100) / 10}s`,
        });
        return;
      }

      try {
        const res = await api.claimCell({
          userId: user.id,
          userName: user.name,
          userColor: user.color,
          x,
          y,
        });
        // Apply immediately as a tiny snappy boost in the rare case the WS
        // broadcast is delayed. The store guards against out-of-order WS
        // frames by version, so this is safe.
        applyCellUpdate(res.cell);
      } catch (err) {
        if (err instanceof ApiClientError) {
          if (err.status === 409) {
            pushToast({ kind: 'error', text: 'Someone beat you to that cell.' });
          } else if (err.status === 429 && err.retryAfterMs) {
            startCooldown(err.retryAfterMs);
            pushToast({
              kind: 'info',
              text: `Cooldown active. Try again in ${Math.ceil(err.retryAfterMs / 100) / 10}s`,
            });
          } else {
            pushToast({ kind: 'error', text: err.message });
          }
        } else {
          pushToast({ kind: 'error', text: 'Network error. Try again.' });
        }
      }
    },
    [user, applyCellUpdate, pushToast, cooldownUntil, startCooldown],
  );
}
