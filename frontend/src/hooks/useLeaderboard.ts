import { useEffect, useState } from 'react';
import { api } from '@/services/api';
import { useGridStore } from '@/store/useGridStore';
import type { LeaderboardEntry } from '@/types';

/**
 * Lightweight leaderboard:
 *   - Initial load comes from the REST endpoint.
 *   - We could subscribe to a dedicated WS topic, but for a small leaderboard
 *     we instead recompute it locally from grid mutations. That keeps the
 *     server simple and avoids an extra topic.
 *
 * The cells map is the source of truth; recomputation is O(N) where N is the
 * number of cells. For 50x50 = 2500 this is trivial. For very large grids,
 * we'd switch to a server-pushed leaderboard delta.
 */
export function useLeaderboard(limit = 5) {
  const cells = useGridStore((s) => s.cells);
  const [serverBoot, setServerBoot] = useState<LeaderboardEntry[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .fetchLeaderboard(limit)
      .then((data) => {
        if (!cancelled) setServerBoot(data);
      })
      .catch(() => {
        /* fall back to client-side compute */
      });
    return () => {
      cancelled = true;
    };
  }, [limit]);

  // Client-side aggregation from the live cell map.
  const computed = (() => {
    type Acc = {
      userId: string;
      userName: string;
      userColor: string;
      ownedCells: number;
    };
    const counts = new Map<string, Acc>();
    for (const c of cells.values()) {
      if (!c.ownerId) continue;
      const cur = counts.get(c.ownerId);
      if (cur) {
        cur.ownedCells += 1;
      } else {
        counts.set(c.ownerId, {
          userId: c.ownerId,
          userName: c.ownerName ?? 'unknown',
          userColor: c.ownerColor ?? '#888',
          ownedCells: 1,
        });
      }
    }
    return Array.from(counts.values())
      .sort((a, b) => b.ownedCells - a.ownedCells)
      .slice(0, limit);
  })();

  // Prefer the live computed leaderboard once we have any cells; fall back
  // to the server snapshot during the brief window before the WS arrives.
  return computed.length > 0 ? computed : (serverBoot ?? []);
}
