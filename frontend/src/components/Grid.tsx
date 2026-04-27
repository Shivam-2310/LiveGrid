import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGridStore } from '@/store/useGridStore';
import { useClaimCell } from '@/hooks/useClaimCell';
import { Cell } from './Cell';

const BASE_CELL_SIZE = 18; // px at 1x zoom
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.15;

/**
 * Renders the grid inside a zoomable + pannable viewport.
 *
 * Architecture:
 *   - The grid itself is a CSS grid laid out by computed cell-size.
 *   - Zoom & pan are applied via CSS transform on a wrapper, which keeps
 *     individual <Cell /> renders untouched (no re-layout, no re-render
 *     storm when the user pans).
 *   - Drag-to-pan is engaged on middle-mouse / shift+left-drag, leaving
 *     plain left-click free for claims.
 */
export function Grid() {
  const width = useGridStore((s) => s.width);
  const height = useGridStore((s) => s.height);
  const claim = useClaimCell();

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ startX: number; startY: number; baseX: number; baseY: number } | null>(null);

  const onWheel = useCallback((e: React.WheelEvent) => {
    if (!e.ctrlKey && !e.metaKey) return; // hold ctrl/cmd to zoom
    e.preventDefault();
    setZoom((z) => {
      const dir = e.deltaY > 0 ? -1 : 1;
      const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z + dir * ZOOM_STEP));
      return Math.round(next * 100) / 100;
    });
  }, []);

  const onMouseDown = useCallback(
    (e: React.MouseEvent) => {
      const isPanGesture = e.button === 1 || (e.button === 0 && e.shiftKey);
      if (!isPanGesture) return;
      e.preventDefault();
      dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        baseX: pan.x,
        baseY: pan.y,
      };
    },
    [pan.x, pan.y],
  );

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      const d = dragRef.current;
      if (!d) return;
      setPan({ x: d.baseX + (e.clientX - d.startX), y: d.baseY + (e.clientY - d.startY) });
    };
    const handleUp = () => {
      dragRef.current = null;
    };
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, []);

  const cellSize = BASE_CELL_SIZE * zoom;

  const cells = useMemo(() => {
    if (!width || !height) return null;
    const out: React.ReactElement[] = [];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        out.push(<Cell key={`${x},${y}`} x={x} y={y} size={cellSize} onClaim={claim} />);
      }
    }
    return out;
  }, [width, height, cellSize, claim]);

  if (!width || !height) {
    return (
      <div className="flex h-full w-full items-center justify-center text-slate-400">
        Loading grid…
      </div>
    );
  }

  return (
    <div
      className="relative h-full w-full overflow-hidden no-scrollbar"
      onWheel={onWheel}
      onMouseDown={onMouseDown}
    >
      <div
        className="absolute left-1/2 top-1/2"
        style={{
          transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px))`,
          transformOrigin: 'center center',
          willChange: 'transform',
        }}
      >
        <div
          className="grid gap-px rounded-md bg-slate-900/60 p-1 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.7)] ring-1 ring-white/5"
          style={{
            gridTemplateColumns: `repeat(${width}, ${cellSize}px)`,
            gridAutoRows: `${cellSize}px`,
          }}
        >
          {cells}
        </div>
      </div>

      <ZoomControls zoom={zoom} setZoom={setZoom} setPan={setPan} />
      <HelpHint />
    </div>
  );
}

function ZoomControls({
  zoom,
  setZoom,
  setPan,
}: {
  zoom: number;
  setZoom: (fn: (z: number) => number) => void;
  setPan: (p: { x: number; y: number }) => void;
}) {
  const reset = () => {
    setZoom(() => 1);
    setPan({ x: 0, y: 0 });
  };
  return (
    <div className="absolute bottom-4 right-4 flex items-center gap-1 rounded-lg bg-slate-900/80 p-1 ring-1 ring-white/10 backdrop-blur">
      <button
        onClick={() => setZoom((z) => Math.max(MIN_ZOOM, +(z - ZOOM_STEP).toFixed(2)))}
        className="grid h-8 w-8 place-items-center rounded text-slate-200 hover:bg-white/10"
        title="Zoom out"
        type="button"
      >
        −
      </button>
      <button
        onClick={reset}
        className="px-2 text-xs tabular-nums text-slate-300 hover:text-white"
        title="Reset"
        type="button"
      >
        {Math.round(zoom * 100)}%
      </button>
      <button
        onClick={() => setZoom((z) => Math.min(MAX_ZOOM, +(z + ZOOM_STEP).toFixed(2)))}
        className="grid h-8 w-8 place-items-center rounded text-slate-200 hover:bg-white/10"
        title="Zoom in"
        type="button"
      >
        +
      </button>
    </div>
  );
}

function HelpHint() {
  return (
    <div className="pointer-events-none absolute bottom-4 left-4 max-w-xs rounded-lg bg-slate-900/80 px-3 py-2 text-xs text-slate-400 ring-1 ring-white/10 backdrop-blur">
      <span className="text-slate-300">Click</span> to claim ·{' '}
      <span className="text-slate-300">Shift+Drag</span> to pan ·{' '}
      <span className="text-slate-300">Ctrl/⌘+Wheel</span> to zoom
    </div>
  );
}
