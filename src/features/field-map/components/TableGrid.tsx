/**
 * FieldMap - TableGrid Component
 * 
 * Mřížka stolů pro FieldMap.
 * Kompozice shared/ui Grid + application view-models.
 * 
 * PRAVIDLA:
 * - Žádná business logika
 * - Pouze zobrazení + eventy
 * - Žádné výpočty
 */

import React, { useCallback, useRef, useMemo } from 'react';
import {
  Grid,
  GridCell,
  GridLegend,
  GridOverlay,
  DEFAULT_GRID_LEGEND,
  Spinner,
  type CellStatus
} from '../../../shared';
import type { TableCellVM } from '../../../application';

/**
 * Props
 */
export interface TableGridProps {
  /** Stoly k zobrazení */
  tables: readonly TableCellVM[];
  /** Počet sloupců */
  columns: number;
  /** Callback při kliknutí na stůl */
  onTablePress: (tableId: string) => void;
  /** Callback při long press */
  onTableLongPress?: (tableId: string) => void;
  /** Zobrazit legendu */
  showLegend?: boolean;
  /** Je načítání */
  isLoading?: boolean;
  /** Custom className */
  className?: string;
}

/**
 * Mapování work status na cell status
 */
function mapWorkStatusToCellStatus(status: string): CellStatus {
  switch (status) {
    case 'completed':
      return 'completed';
    case 'in_progress':
      return 'in-progress';
    case 'skipped':
      return 'skipped';
    default:
      return 'pending';
  }
}

/**
 * TableGrid Component (Variant C)
 */
export function TableGrid({
  tables,
  columns,
  onTablePress,
  onTableLongPress,
  showLegend = true,
  isLoading = false,
  className = '',
}: TableGridProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  /**
   * Render jednotlivé buňky
   */
  const renderCell = useCallback(
    (table: TableCellVM) => (
      <GridCell
        key={table.id}
        id={table.id}
        label={table.label}
        status={mapWorkStatusToCellStatus(table.status)}
        isSelected={table.isSelected}
        onPress={onTablePress}
        onLongPress={onTableLongPress}
        size="md"
      />
    ),
    [onTablePress, onTableLongPress]
  );

  // Seskupení stolů podle řad (BASE) pro Variantu C
  const rows = useMemo(() => {
    const groups: Record<string, TableCellVM[]> = {};
    const unpositionedInfo: TableCellVM[] = [];

    tables.forEach(table => {
      // Pokud nemame row/column (parsovane ze seznamu bez gridu), dame do specialni skupiny
      if (table.row === undefined || table.column === undefined) {
        unpositionedInfo.push(table);
        return;
      }

      const rowKey = table.row.toString();
      if (!groups[rowKey]) {
        groups[rowKey] = [];
      }
      groups[rowKey].push(table);
    });

    const standardRows = Object.keys(groups)
      .map(Number)
      .sort((a, b) => a - b)
      .map(rowIndex => {
        const rowTables = groups[rowIndex].sort((a, b) => (a.column ?? 0) - (b.column ?? 0));
        // Získání BASE z labelu (např. "2E60-3" -> "2E60")
        const base = rowTables[0]?.label.split('-')[0] || `Řada ${rowIndex + 1}`;
        return { base, tables: rowTables };
      });

    // Pokud existují stoly bez pozice, přidáme je jako jednu velkou "řadu" (Auto-layout)
    if (unpositionedInfo.length > 0) {
      // Zkusíme je seřadit podle ID/Labelu
      unpositionedInfo.sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
      standardRows.push({ base: 'Seznam', tables: unpositionedInfo });
    }

    return standardRows;
  }, [tables]);

  return (
    <div className={`relative ${className}`}>
      {/* Legend */}
      {showLegend && (
        <div className="mb-3 px-1">
          <GridLegend items={DEFAULT_GRID_LEGEND} />
        </div>
      )}

      {/* Rows container */}
      <div
        ref={containerRef}
        className="space-y-8 overflow-auto scrollbar-hide -mx-4 px-4 pb-8"
        style={{
          WebkitOverflowScrolling: 'touch',
        }}
      >
        {/* Positioned Rows (Grid) */}
        {rows.map((row, idx) => {
          if (row.base === 'Seznam') return null; // Skip Auto-Layout here
          return (
            <div key={idx} className="space-y-4 animate-in fade-in slide-in-from-left-4 duration-500" style={{ animationDelay: `${idx * 100}ms` }}>
              <div className="flex items-center gap-3 px-1">
                <div className="h-6 w-1 rounded-full bg-gradient-to-b from-brand-500 to-accent-500 shadow-sm" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">
                  Řada <span className="text-brand-600 dark:text-brand-400">{row.base}</span>
                </h3>
                <div className="h-[1px] flex-1 bg-slate-100 dark:bg-slate-800" />
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest bg-slate-50 dark:bg-slate-900/50 px-2 py-0.5 rounded-md border border-slate-100 dark:border-slate-800">
                  {row.tables.length} stolů
                </span>
              </div>
              <div className="flex flex-wrap gap-4 p-1">
                {row.tables.map(table => renderCell(table))}
              </div>
            </div>
          );
        })}

        {/* Auto-Layout Section (Seznam) */}
        {rows.find(r => r.base === 'Seznam') && (
          <div className="space-y-4 pt-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-3">
                <div className="h-6 w-1 rounded-full bg-gradient-to-b from-accent-500 to-brand-500 shadow-sm" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">
                  Ostatní stoly <span className="text-xs font-medium text-slate-400 ml-1">(Seznam)</span>
                </h3>
              </div>
              <span className="text-[10px] font-bold text-accent-600 dark:text-accent-400 uppercase tracking-widest bg-accent-50 dark:bg-accent-900/30 px-2 py-0.5 rounded-md border border-accent-100 dark:border-accent-800">
                {rows.find(r => r.base === 'Seznam')?.tables.length} celkem
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3 stagger-enter">
              {rows.find(r => r.base === 'Seznam')?.tables.map(table => (
                <div key={table.id} className="w-full">
                  <GridCell
                    id={table.id}
                    label={table.label}
                    status={mapWorkStatusToCellStatus(table.status)}
                    isSelected={table.isSelected}
                    onPress={onTablePress}
                    onLongPress={onTableLongPress}
                    size="lg" // Larger touch target for list items
                    className="w-full !min-w-0 !h-auto aspect-[4/3] glass-card-hover"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {rows.length === 0 && !isLoading && (
          <div className="py-20 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 mb-4">
              <svg className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <p className="text-sm font-medium text-slate-900 dark:text-white mb-1">Žádné stoly</p>
            <p className="text-xs text-slate-500 max-w-[200px] mx-auto leading-relaxed">
              Zatím zde nejsou žádné stoly. Přidejte je v nastavení projektu.
            </p>
          </div>
        )}
      </div>

      {/* Loading overlay */}
      <GridOverlay visible={isLoading}>
        <Spinner size="lg" />
      </GridOverlay>
    </div>
  );
}

/**
 * TableGridMini - miniatura pro preview
 */
export interface TableGridMiniProps {
  tables: readonly TableCellVM[];
  columns: number;
  className?: string;
}

export function TableGridMini({
  tables,
  columns,
  className = '',
}: TableGridMiniProps) {
  const renderCell = useCallback(
    (table: TableCellVM) => (
      <div
        key={table.id}
        className={`
          w-2 h-2 rounded-sm
          ${table.status === 'completed' ? 'bg-ios-green' :
            table.status === 'in_progress' ? 'bg-ios-yellow' :
              table.status === 'skipped' ? 'bg-ios-gray' : 'bg-ios-gray-4'}
        `}
      />
    ),
    []
  );

  return (
    <div className={className}>
      <Grid
        items={tables}
        columns={columns}
        renderCell={renderCell}
        gap="none"
      />
    </div>
  );
}

/**
 * TableGridCompact - kompaktní verze pro menší obrazovky
 */
export function TableGridCompact({
  tables,
  columns,
  onTablePress,
  className = '',
}: Omit<TableGridProps, 'showLegend' | 'onTableLongPress' | 'isLoading'>) {
  const renderCell = useCallback(
    (table: TableCellVM) => (
      <GridCell
        key={table.id}
        id={table.id}
        label={table.label}
        status={mapWorkStatusToCellStatus(table.status)}
        isSelected={table.isSelected}
        onPress={onTablePress}
        size="sm"
      />
    ),
    [onTablePress]
  );

  return (
    <div className={`overflow-auto scrollbar-hide ${className}`}>
      <Grid
        items={tables}
        columns={columns}
        renderCell={renderCell}
        gap="none"
      />
    </div>
  );
}
