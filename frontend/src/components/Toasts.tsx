import { useUiStore } from '@/store/useUiStore';

const TONE: Record<string, string> = {
  success: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100',
  error:   'border-rose-500/30 bg-rose-500/10 text-rose-100',
  info:    'border-sky-500/30 bg-sky-500/10 text-sky-100',
};

export function Toasts() {
  const toasts = useUiStore((s) => s.toasts);
  const remove = useUiStore((s) => s.removeToast);

  return (
    <div className="pointer-events-none fixed left-1/2 top-4 z-50 flex -translate-x-1/2 flex-col items-center gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-center gap-3 rounded-lg border px-4 py-2 text-sm shadow-lg backdrop-blur animate-fade-in ${TONE[t.kind]}`}
        >
          <span>{t.text}</span>
          <button
            onClick={() => remove(t.id)}
            className="text-xs opacity-70 hover:opacity-100"
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
