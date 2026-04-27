import { memo, useEffect, useRef, useState } from 'react';
import { useCellState } from '@/store/useGridStore';
import { useUserStore } from '@/store/useUserStore';

interface CellProps {
  x: number;
  y: number;
  size: number;
  onClaim: (x: number, y: number) => void;
}

/**
 * A single grid cell.
 *
 * Performance:
 *   - `memo` + the per-cell selector (`useCellState`) means a single
 *     cell update only re-renders this one component, never the whole grid.
 *   - `tick` from the store is used to retrigger the pop animation on every
 *     mutation, even when the owner doesn't change.
 */
function CellInner({ x, y, size, onClaim }: CellProps) {
  const { cell, tick } = useCellState(x, y);
  const me = useUserStore((s) => s.user);
  const [pulseKey, setPulseKey] = useState(0);
  const lastTick = useRef(tick);

  useEffect(() => {
    if (tick !== lastTick.current) {
      lastTick.current = tick;
      setPulseKey((k) => k + 1);
    }
  }, [tick]);

  const owned = !!cell?.ownerId;
  const ownedByMe = owned && me?.id === cell?.ownerId;

  const baseColor = cell?.ownerColor ?? 'transparent';
  const borderColor = ownedByMe ? 'ring-2 ring-white/70' : '';

  return (
    <button
      type="button"
      aria-label={
        owned
          ? `Cell ${x},${y} owned by ${cell?.ownerName ?? 'unknown'}`
          : `Empty cell ${x},${y}`
      }
      title={owned ? `${cell?.ownerName} · (${x}, ${y})` : `(${x}, ${y})`}
      onClick={() => onClaim(x, y)}
      style={{
        width: size,
        height: size,
        backgroundColor: owned ? baseColor : undefined,
      }}
      className={[
        'group relative shrink-0 select-none outline-none',
        'transition-[transform,filter] duration-150 ease-out',
        owned
          ? 'shadow-[inset_0_0_0_1px_rgba(0,0,0,0.25)]'
          : 'bg-slate-800/40 hover:bg-slate-700/70',
        'border border-slate-900/40',
        'hover:scale-[1.08] hover:z-10 hover:brightness-110',
        'active:scale-95',
        borderColor,
      ].join(' ')}
    >
      {/* Pop animation on every mutation; key ensures restart */}
      {owned && (
        <span
          key={pulseKey}
          className="pointer-events-none absolute inset-0 animate-cell-pop"
          style={{ backgroundColor: baseColor }}
        />
      )}
    </button>
  );
}

export const Cell = memo(CellInner);
