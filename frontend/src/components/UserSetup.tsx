import { useState } from 'react';
import { api, ApiClientError } from '@/services/api';
import { useUserStore } from '@/store/useUserStore';
import { useUiStore } from '@/store/useUiStore';

const PRESET_COLORS = [
  '#3B82F6', '#10B981', '#F59E0B', '#EF4444',
  '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16',
  '#F97316', '#A855F7', '#14B8A6', '#FACC15',
];

export function UserSetup() {
  const setUser = useUserStore((s) => s.setUser);
  const pushToast = useUiStore((s) => s.pushToast);
  const [name, setName] = useState('');
  const [color, setColor] = useState(PRESET_COLORS[0]);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      pushToast({ kind: 'error', text: 'Pick a name.' });
      return;
    }
    if (trimmed.length > 32) {
      pushToast({ kind: 'error', text: 'Name too long (max 32).' });
      return;
    }
    setSubmitting(true);
    try {
      const user = await api.registerUser({ name: trimmed, color });
      setUser(user);
    } catch (err) {
      const message = err instanceof ApiClientError ? err.message : 'Registration failed';
      pushToast({ kind: 'error', text: message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex h-full w-full items-center justify-center app-bg">
      <form
        onSubmit={submit}
        className="w-full max-w-md rounded-2xl bg-slate-900/80 p-8 shadow-2xl ring-1 ring-white/10 backdrop-blur"
      >
        <div className="mb-6 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-gradient-to-br from-blue-500 to-purple-500 shadow-lg">
            <div className="grid grid-cols-2 gap-0.5">
              <span className="h-2 w-2 rounded-sm bg-white/90" />
              <span className="h-2 w-2 rounded-sm bg-white/60" />
              <span className="h-2 w-2 rounded-sm bg-white/60" />
              <span className="h-2 w-2 rounded-sm bg-white/90" />
            </div>
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">PixelBoard</h1>
            <p className="text-xs text-slate-400">Claim your square. In real time.</p>
          </div>
        </div>

        <label className="block">
          <span className="text-sm font-medium text-slate-200">Display name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={32}
            placeholder="e.g. ada"
            autoFocus
            className="mt-1.5 w-full rounded-lg border border-white/10 bg-slate-950/60 px-3 py-2 text-slate-100 placeholder:text-slate-500 outline-none focus:border-white/30 focus:ring-2 focus:ring-blue-500/40"
          />
        </label>

        <div className="mt-5">
          <span className="text-sm font-medium text-slate-200">Pick a color</span>
          <div className="mt-2 grid grid-cols-6 gap-2">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                style={{ backgroundColor: c }}
                className={[
                  'h-10 w-full rounded-lg ring-1 ring-black/20 transition-transform',
                  color === c
                    ? 'scale-110 outline outline-2 outline-white shadow-lg'
                    : 'hover:scale-105',
                ].join(' ')}
                aria-label={`Pick color ${c}`}
              />
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
            <span>or:</span>
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value.toUpperCase())}
              className="h-7 w-10 cursor-pointer rounded border border-white/10 bg-transparent"
            />
            <span className="font-mono text-slate-300">{color}</span>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-6 w-full rounded-lg bg-gradient-to-r from-blue-500 to-purple-500 py-2.5 font-medium text-white shadow-lg transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
        >
          {submitting ? 'Joining…' : 'Join the board'}
        </button>
      </form>
    </div>
  );
}
