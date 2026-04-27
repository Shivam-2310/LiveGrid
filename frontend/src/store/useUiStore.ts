import { create } from 'zustand';
import type { ConnectionStatus, ToastMsg } from '@/types';

interface UiState {
  status: ConnectionStatus;
  setStatus: (s: ConnectionStatus) => void;

  toasts: ToastMsg[];
  pushToast: (t: Omit<ToastMsg, 'id'> & { id?: string }) => void;
  removeToast: (id: string) => void;

  /** When the active cooldown ends (epoch ms). 0 if no active cooldown. */
  cooldownUntil: number;
  /** Total length of the active cooldown window, used for progress UI. */
  cooldownDurationMs: number;
  startCooldown: (durationMs: number) => void;
}

let toastCounter = 0;

export const useUiStore = create<UiState>((set) => ({
  status: 'connecting',
  setStatus: (status) => set({ status }),

  toasts: [],
  pushToast: ({ id, kind, text, ttlMs = 2_500 }) => {
    const tid = id ?? `t-${++toastCounter}`;
    set((s) => ({ toasts: [...s.toasts, { id: tid, kind, text, ttlMs }] }));
    if (ttlMs > 0) {
      window.setTimeout(() => {
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== tid) }));
      }, ttlMs);
    }
  },
  removeToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  cooldownUntil: 0,
  cooldownDurationMs: 0,
  startCooldown: (durationMs) =>
    set({
      cooldownUntil: Date.now() + durationMs,
      cooldownDurationMs: durationMs,
    }),
}));
