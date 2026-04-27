import { useUiStore } from '@/store/useUiStore';

const STATUS_COPY: Record<string, { label: string; tone: string; dot: string }> = {
  connecting:   { label: 'Connecting…',   tone: 'text-amber-300', dot: 'bg-amber-400' },
  connected:    { label: 'Live',          tone: 'text-emerald-300', dot: 'bg-emerald-400' },
  reconnecting: { label: 'Reconnecting…', tone: 'text-amber-300', dot: 'bg-amber-400 animate-pulse-soft' },
  disconnected: { label: 'Disconnected',  tone: 'text-rose-300', dot: 'bg-rose-400' },
};

export function ConnectionStatus() {
  const status = useUiStore((s) => s.status);
  const copy = STATUS_COPY[status] ?? STATUS_COPY.connecting;
  return (
    <div className="flex items-center gap-2 rounded-full bg-slate-900/70 px-3 py-1 text-xs ring-1 ring-white/10 backdrop-blur">
      <span className={`h-2 w-2 rounded-full ${copy.dot}`} />
      <span className={copy.tone}>{copy.label}</span>
    </div>
  );
}
