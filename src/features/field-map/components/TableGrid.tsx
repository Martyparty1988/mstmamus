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
    const groups: Record<number, TableCellVM[]> = {};
    tables.forEach(table => {
      if (!groups[table.row]) {
        groups[table.row] = [];
      }
      groups[table.row].push(table);
    });
    
    // Seřazení řad podle indexu a stolů v řadě podle sloupce
    return Object.keys(groups)
      .map(Number)
      .sort((a, b) => a - b)
      .map(rowIndex => {
        const rowTables = groups[rowIndex].sort((a, b) => a.column - b.column);
        // Získání BASE z labelu (např. "2E60-3" -> "2E60")
        const base = rowTables[0]?.label.split('-')[0] || `Řada ${rowIndex + 1}`;
        return { base, tables: rowTables };
      });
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
        className="space-y-6 overflow-auto scrollbar-hide -mx-4 px-4 pb-4"
        style={{
          WebkitOverflowScrolling: 'touch',
        }}
      >
        {rows.map((row, idx) => (
          <div key={idx} className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider px-1">
              Řada {row.base}
            </h3>
            <div className="flex flex-wrap gap-2">
              {row.tables.map(table => renderCell(table))}
            </div>
          </div>
        ))}
        
        {rows.length === 0 && !isLoading && (
          <div className="py-12 text-center">
            <p className="text-slate-400">Žádné stoly k zobrazení</p>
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
