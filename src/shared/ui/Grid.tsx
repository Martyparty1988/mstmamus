/**
 * MST Grid Components
 * 
 * Grid a GridCell pro zobrazení mřížky stolů.
 * HLOUPÉ komponenty - neznají business logiku.
 */

import React, { useMemo, useCallback } from 'react';

/**
 * Status barvy pro buňky
 */
export type CellStatus = 'pending' | 'in-progress' | 'completed' | 'skipped';

const statusColors: Record<CellStatus, string> = {
  'pending': 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700',
  'in-progress': 'bg-warning-50 dark:bg-warning-900/20 text-warning-600 dark:text-warning-400 border border-warning-200 dark:border-warning-800/50',
  'completed': 'bg-success-500 text-white border border-success-600 shadow-lg shadow-success-500/20',
  'skipped': 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-600',
};

const statusSelectedColors: Record<CellStatus, string> = {
  'pending': 'bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 ring-2 ring-brand-500 border-transparent shadow-glass-glow',
  'in-progress': 'bg-warning-100 dark:bg-warning-900/40 text-warning-700 dark:text-warning-300 ring-2 ring-brand-500 border-transparent shadow-glass-glow',
  'completed': 'bg-success-400 text-white ring-2 ring-brand-500 border-transparent shadow-glass-glow-success',
  'skipped': 'bg-slate-300 dark:bg-slate-600 text-slate-600 dark:text-slate-300 ring-2 ring-brand-500 border-transparent shadow-glass-glow',
};

/**
 * GridCell props
 */
export interface GridCellProps {
  /** Unikátní ID buňky */
  id: string;
  /** Label zobrazený v buňce */
  label: string;
  /** Status buňky (určuje barvu) */
  status: CellStatus;
  /** Je buňka vybraná */
  isSelected?: boolean;
  /** Callback při kliknutí */
  onPress?: (id: string) => void;
  /** Callback při long press */
  onLongPress?: (id: string) => void;
  /** Velikost buňky */
  size?: 'sm' | 'md' | 'lg';
  /** Custom className */
  className?: string;
}

/**
 * GridCell - jednotlivá buňka v mřížce
 */
export function GridCell({
  id,
  label,
  status,
  isSelected = false,
  onPress,
  onLongPress,
  size = 'md',
  className = '',
}: GridCellProps) {
  const sizeClasses = {
    sm: 'min-w-[32px] min-h-[32px] text-ios-caption2',
    md: 'min-w-[44px] min-h-[44px] text-ios-caption1',
    lg: 'min-w-[56px] min-h-[56px] text-ios-footnote',
  };

  const handleClick = useCallback(() => {
    onPress?.(id);
  }, [id, onPress]);

  // Long press handling
  const longPressTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleTouchStart = useCallback(() => {
    if (onLongPress) {
      longPressTimer.current = setTimeout(() => {
        onLongPress(id);
      }, 500);
    }
  }, [id, onLongPress]);

  const handleTouchEnd = useCallback(() => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  }, []);

  const colorClass = isSelected
    ? statusSelectedColors[status]
    : statusColors[status];

  return (
    <button
      type="button"
      id={`table-cell-${id}`}
      onClick={handleClick}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className={`
        flex items-center justify-center
        rounded-xl
        font-bold
        transition-all duration-200
        active:scale-90
        hover:brightness-105 active:brightness-95
        ${sizeClasses[size]}
        ${colorClass}
        ${className}
        ${isSelected ? 'scale-105 z-10' : 'hover:-translate-y-0.5'}
      `}
      aria-pressed={isSelected}
      aria-label={`Stůl ${label}, ${status}`}
    >
      <span className="drop-shadow-sm">{label}</span>
      {isSelected && (
        <div className="absolute -top-1 -right-1 w-3 h-3 bg-brand-500 border-2 border-white dark:border-slate-900 rounded-full animate-bounce-in" />
      )}
    </button>
  );
}

/**
 * Grid props
 */
export interface GridProps<T extends { id: string }> {
  /** Data pro buňky */
  items: readonly T[];
  /** Počet sloupců */
  columns: number;
  /** Render funkce pro buňku */
  renderCell: (item: T, index: number) => React.ReactNode;
  /** Gap mezi buňkami */
  gap?: 'none' | 'sm' | 'md' | 'lg';
  /** Custom className */
  className?: string;
}

/**
 * Grid - mřížka buněk
 */
export function Grid<T extends { id: string }>({
  items,
  columns,
  renderCell,
  gap = 'sm',
  className = '',
}: GridProps<T>) {
  const gapClasses = {
    none: 'gap-0',
    sm: 'gap-1',
    md: 'gap-2',
    lg: 'gap-3',
  };

  return (
    <div
      className={`
        grid
        ${gapClasses[gap]}
        ${className}
      `}
      style={{
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
      }}
    >
      {items.map((item, index) => (
        <React.Fragment key={item.id}>
          {renderCell(item, index)}
        </React.Fragment>
      ))}
    </div>
  );
}

/**
 * ScrollableGrid - grid se scrollováním
 */
export interface ScrollableGridProps<T extends { id: string }> extends GridProps<T> {
  /** Maximální výška */
  maxHeight?: string;
}

export function ScrollableGrid<T extends { id: string }>({
  maxHeight = '100%',
  className = '',
  ...props
}: ScrollableGridProps<T>) {
  return (
    <div
      className={`overflow-auto scrollbar-hide ${className}`}
      style={{ maxHeight }}
    >
      <Grid {...props} />
    </div>
  );
}

/**
 * GridOverlay - overlay přes grid (např. pro loading)
 */
export interface GridOverlayProps {
  visible: boolean;
  children?: React.ReactNode;
}

export function GridOverlay({ visible, children }: GridOverlayProps) {
  if (!visible) return null;

  return (
    <div className="absolute inset-0 bg-white/60 backdrop-blur-sm flex items-center justify-center z-10">
      {children}
    </div>
  );
}

/**
 * GridLegend - legenda pro barvy
 */
export interface GridLegendItem {
  status: CellStatus;
  label: string;
}

export interface GridLegendProps {
  items: readonly GridLegendItem[];
  className?: string;
}

export function GridLegend({ items, className = '' }: GridLegendProps) {
  return (
    <div className={`flex flex-wrap gap-3 ${className}`}>
      {items.map((item) => (
        <div key={item.status} className="flex items-center gap-1.5">
          <div className={`w-3 h-3 rounded-md ${statusColors[item.status]}`} />
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{item.label}</span>
        </div>
      ))}
    </div>
  );
}

/**
 * Default legend items
 */
export const DEFAULT_GRID_LEGEND: readonly GridLegendItem[] = [
  { status: 'pending', label: 'Čeká' },
  { status: 'in-progress', label: 'Probíhá' },
  { status: 'completed', label: 'Hotovo' },
  { status: 'skipped', label: 'Přeskočeno' },
];
