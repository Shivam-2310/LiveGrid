import { useEffect } from 'react';
import { api } from '@/services/api';
import { wsService } from '@/services/websocket';
import { useGridStore } from '@/store/useGridStore';
import { useUiStore } from '@/store/useUiStore';

/**
 * Bootstraps realtime state for the app:
 *   1. Fetches an initial snapshot so the grid renders immediately.
 *   2. Connects the STOMP client.
 *   3. Pipes connection-status changes into the UI store.
 *   4. Pipes /topic/cell-updates into the grid store.
 *
 * Reconnection note: when the socket transitions reconnecting -> connected
 * we re-fetch the snapshot once. This bridges any updates that were
 * missed while the socket was down.
 */
export function useRealtimeGrid() {
  const applySnapshot = useGridStore((s) => s.applySnapshot);
  const applyCellUpdate = useGridStore((s) => s.applyCellUpdate);
  const setStatus = useUiStore((s) => s.setStatus);
  const pushToast = useUiStore((s) => s.pushToast);

  useEffect(() => {
    let cancelled = false;
    let lastStatus: ReturnType<typeof wsService.getStatus> = wsService.getStatus();

    const bootstrap = async () => {
      try {
        const snap = await api.fetchGrid();
        if (!cancelled) applySnapshot(snap);
      } catch (e) {
        console.error('Failed to fetch grid snapshot', e);
        pushToast({ kind: 'error', text: 'Could not load grid. Retrying…' });
      }
    };

    void bootstrap();

    const unsubStatus = wsService.onStatusChange((status) => {
      setStatus(status);
      if (lastStatus === 'reconnecting' && status === 'connected') {
        void bootstrap();
        pushToast({ kind: 'success', text: 'Reconnected. Grid resynced.' });
      }
      lastStatus = status;
    });

    const unsubCell = wsService.onCellUpdate(applyCellUpdate);
    wsService.connect();

    return () => {
      cancelled = true;
      unsubStatus();
      unsubCell();
      wsService.disconnect();
    };
  }, [applySnapshot, applyCellUpdate, setStatus, pushToast]);
}
