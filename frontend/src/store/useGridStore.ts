import { create } from 'zustand';
import type { CellDto, GridSnapshot } from '@/types';

/**
 * Per-coordinate cell state, kept as a flat Map keyed by "x,y".
 *
 * Why a Map and not a 2D array on the store:
 *   - O(1) lookup for a single cell.
 *   - Cells subscribe to themselves with a fine-grained selector
 *     (see `useCellState`), so a single update only re-renders one
 *     <Cell />, not the whole grid.
 */
interface GridState {
  width: number;
  height: number;
  cells: Map<string, CellDto>;
  /** monotonic counter bumped per cell mutation; used as a render hint */
  ticks: Map<string, number>;
  applySnapshot: (snap: GridSnapshot) => void;
  applyCellUpdate: (cell: CellDto) => void;
  reset: () => void;
}

export const cellKey = (x: number, y: number) => `${x},${y}`;

export const useGridStore = create<GridState>((set, get) => ({
  width: 0,
  height: 0,
  cells: new Map(),
  ticks: new Map(),

  applySnapshot: (snap) => {
    const cells = new Map<string, CellDto>();
    for (const c of snap.cells) cells.set(cellKey(c.x, c.y), c);
    set({ width: snap.width, height: snap.height, cells, ticks: new Map() });
  },

  applyCellUpdate: (cell) => {
    const key = cellKey(cell.x, cell.y);
    const existing = get().cells.get(key);
    // Drop stale updates (out-of-order WS frames).
    if (existing && existing.version > cell.version) return;

    const cells = new Map(get().cells);
    cells.set(key, cell);

    const ticks = new Map(get().ticks);
    ticks.set(key, (ticks.get(key) ?? 0) + 1);

    set({ cells, ticks });
  },

  reset: () => set({ width: 0, height: 0, cells: new Map(), ticks: new Map() }),
}));

/** Selector hook so a Cell only re-renders when its own state changes. */
export const useCellState = (x: number, y: number) => {
  const key = cellKey(x, y);
  const cell = useGridStore((s) => s.cells.get(key));
  const tick = useGridStore((s) => s.ticks.get(key) ?? 0);
  return { cell, tick };
};
