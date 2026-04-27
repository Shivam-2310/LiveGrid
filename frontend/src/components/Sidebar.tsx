import { useEffect, useState } from 'react';
import { useGridStore } from '@/store/useGridStore';
import { useUiStore } from '@/store/useUiStore';
import { useUserStore } from '@/store/useUserStore';
import { Leaderboard } from './Leaderboard';
import { ConnectionStatus } from './ConnectionStatus';

export function Sidebar() {
  const me = useUserStore((s) => s.user);
  const clearUser = useUserStore((s) => s.clear);
  const cells = useGridStore((s) => s.cells);
  const width = useGridStore((s) => s.width);
  const height = useGridStore((s) => s.height);
  const cooldownUntil = useUiStore((s) => s.cooldownUntil);
  const cooldownDurationMs = useUiStore((s) => s.cooldownDurationMs);

  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (cooldownUntil <= now) return;
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [cooldownUntil, now]);

  const myCells = me
    ? Array.from(cells.values()).filter((c) => c.ownerId === me.id).length
    : 0;
  const ownedCells = Array.from(cells.values()).filter((c) => c.ownerId).length;
  const total = width * height;
  const ownership = total > 0 ? Math.round((ownedCells / total) * 100) : 0;
  const cooldownLeftMs = Math.max(0, cooldownUntil - now);

  return (
    <aside className="flex h-full w-80 flex-col gap-4 border-l border-white/5 bg-slate-950/40 p-4 backdrop-blur">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="grid h-8 w-8 place-items-center rounded-md bg-gradient-to-br from-blue-500 to-purple-500">
            <div className="grid grid-cols-2 gap-px">
              <span className="h-1.5 w-1.5 rounded-[1px] bg-white/90" />
              <span className="h-1.5 w-1.5 rounded-[1px] bg-white/60" />
              <span className="h-1.5 w-1.5 rounded-[1px] bg-white/60" />
              <span className="h-1.5 w-1.5 rounded-[1px] bg-white/90" />
            </div>
          </div>
          <h1 className="text-base font-semibold tracking-tight">PixelBoard</h1>
        </div>
        <ConnectionStatus />
      </div>

      {me && (
        <section className="rounded-xl bg-slate-900/70 p-4 ring-1 ring-white/10 backdrop-blur">
          <div className="flex items-center gap-3">
            <span
              className="h-9 w-9 shrink-0 rounded-lg ring-1 ring-black/30"
              style={{ backgroundColor: me.color }}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{me.name}</p>
              <p className="font-mono text-[10px] uppercase text-slate-400">{me.color}</p>
            </div>
            <button
              type="button"
              onClick={clearUser}
              className="rounded-md px-2 py-1 text-xs text-slate-400 hover:bg-white/5 hover:text-white"
              title="Switch user"
            >
              switch
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <Stat label="Your squares" value={myCells} />
            <Stat label="Of grid" value={`${total > 0 ? Math.round((myCells / total) * 100) : 0}%`} />
          </div>

          {cooldownLeftMs > 0 && (
            <div className="mt-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Cooldown</span>
                <span className="font-mono tabular-nums text-amber-300">
                  {(cooldownLeftMs / 1000).toFixed(1)}s
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-rose-400 transition-[width] duration-100"
                  style={{
                    width: `${
                      cooldownDurationMs > 0
                        ? Math.min(100, (cooldownLeftMs / cooldownDurationMs) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          )}
        </section>
      )}

      <section className="rounded-xl bg-slate-900/70 p-4 ring-1 ring-white/10 backdrop-blur">
        <header className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold tracking-wide text-slate-200">Board</h2>
          <span className="text-[10px] uppercase tracking-widest text-slate-500">
            {width}×{height}
          </span>
        </header>
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Claimed" value={ownedCells} />
          <Stat label="Coverage" value={`${ownership}%`} />
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full bg-gradient-to-r from-blue-400 to-purple-400 transition-[width] duration-300"
            style={{ width: `${ownership}%` }}
          />
        </div>
      </section>

      <Leaderboard />

      <p className="mt-auto text-center text-[10px] leading-relaxed text-slate-500">
        Real-time shared grid · Spring Boot + WebSocket + React
      </p>
    </aside>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg bg-slate-950/60 px-3 py-2 ring-1 ring-white/5">
      <p className="text-[10px] uppercase tracking-widest text-slate-500">{label}</p>
      <p className="mt-0.5 text-lg font-semibold tabular-nums text-slate-100">{value}</p>
    </div>
  );
}
