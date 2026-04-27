import { useLeaderboard } from '@/hooks/useLeaderboard';
import { useUserStore } from '@/store/useUserStore';

export function Leaderboard() {
  const entries = useLeaderboard(8);
  const me = useUserStore((s) => s.user);

  return (
    <section className="rounded-xl bg-slate-900/70 p-4 ring-1 ring-white/10 backdrop-blur">
      <header className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-wide text-slate-200">Top claimers</h2>
        <span className="text-[10px] uppercase tracking-widest text-slate-500">Live</span>
      </header>

      {entries.length === 0 ? (
        <p className="text-xs text-slate-500">No squares claimed yet. Be first.</p>
      ) : (
        <ol className="space-y-1.5">
          {entries.map((e, i) => {
            const isMe = me?.id === e.userId;
            return (
              <li
                key={e.userId}
                className={[
                  'flex items-center gap-3 rounded-lg px-2 py-1.5 transition',
                  isMe ? 'bg-white/5' : '',
                ].join(' ')}
              >
                <span className="w-5 text-right text-xs tabular-nums text-slate-500">
                  {i + 1}
                </span>
                <span
                  className="h-3 w-3 rounded-sm ring-1 ring-black/30"
                  style={{ backgroundColor: e.userColor }}
                />
                <span
                  className={`flex-1 truncate text-sm ${
                    isMe ? 'font-semibold text-white' : 'text-slate-200'
                  }`}
                >
                  {e.userName}
                  {isMe && <span className="ml-1.5 text-[10px] text-slate-400">you</span>}
                </span>
                <span className="text-sm font-mono tabular-nums text-slate-300">
                  {e.ownedCells}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
