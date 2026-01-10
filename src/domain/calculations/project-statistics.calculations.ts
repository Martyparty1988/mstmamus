/**
 * MST Domain Calculations - Project Statistics
 * 
 * Čistá business logika pro výpočty statistik projektu.
 */

import { WORK_STATUS, type WorkStatus } from '../constants';
import type {
  Project,
  ProjectStatistics,
  ProjectWithStatistics,
  TableWithWorkState,
  ProjectTechnicalParams,
} from '../../domain/types';
import { sumTableValues, enrichTablesWithCalculations } from './table.calculations'; // Added enrichTablesWithCalculations

/**
 * Vypočítá statistiky projektu z dat stolů
 */
export function calculateProjectStatistics(
  tables: readonly TableWithWorkState[],
  technicalParams?: ProjectTechnicalParams
): ProjectStatistics {
  // Rozšíříme stoly o vypočtené hodnoty (použijeme parametry projektu)
  // Pozn: Pokud jsou stoly již TableWithWorkState, mají i calculations.
  // Ale technicalParams mohly změnit výpočet, takže bychom měli přepočítat?
  // Pro statistiky předpokládejme, že 'tables' už jsou aktuální nebo že enrichTablesWithCalculations
  // zachová workState structure pokud to funkce podporuje.
  // Vzhledem k tomu, že enrichTablesWithCalculations vrací TableWithCalculations,
  // musíme si dát pozor.
  // Pokud chceme jen sčítat, můžeme použít tables přímo, pokud jsou calculations OK.

  // Pro jistotu přepočítáme jen hodnoty (kwp, panels) ale zachováme statusy z vstupu.
  const enrichedTables = enrichTablesWithCalculations(tables, technicalParams);

  // Ale enrichTablesWithCalculations vrací TableWithCalculations[], čímž ztratíme workState!
  // Musíme to obejít nebo upravit enrich.
  // Jednodušší: spočítáme statistiky "ručně" iterací, protože máme workState.

  const totalTables = tables.length;

  const statusCounts = tables.reduce(
    (acc, table) => {
      const status = table.workState.status;
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  const completedTables = statusCounts['completed'] || 0;
  const pendingTables = statusCounts['pending'] || 0;
  const inProgressTables = statusCounts['in_progress'] || 0;
  const skippedTables = statusCounts['skipped'] || 0;

  // Spočítáme totální hodnoty z (případně nově) vypočtených stolů
  // Pokud technicalParams změní výpočet, musíme vzít hodnoty z enrichedTables.
  // EnrichedTables jsou TableWithCalculations (v pořadí odpovídajícím tables).
  let totalStrings = 0;
  let totalPanels = 0;
  let totalKwp = 0;

  enrichedTables.forEach(t => {
    totalStrings += t.calculated.strings;
    totalPanels += t.calculated.panels;
    totalKwp += t.calculated.kwp;
  });

  const completionPercentage =
    totalTables > 0
      ? Math.round((completedTables / totalTables) * 100)
      : 0;

  return {
    totalTables,
    completedTables,
    pendingTables,
    inProgressTables,
    skippedTables,
    totalStrings,
    totalPanels,
    totalKwp,
    completionPercentage,
  };
}

/**
 * Rozšíří projekt o statistiky
 */
export function enrichProjectWithStatistics(
  project: Project,
  tables: readonly TableWithWorkState[]
): ProjectWithStatistics {
  return {
    ...project,
    statistics: calculateProjectStatistics(tables),
  };
}

/**
 * Vytvoří prázdné statistiky pro projekt bez stolů
 */
export function createEmptyStatistics(): ProjectStatistics {
  return {
    totalTables: 0,
    completedTables: 0,
    pendingTables: 0,
    inProgressTables: 0,
    skippedTables: 0,
    totalStrings: 0,
    totalPanels: 0,
    totalKwp: 0,
    completionPercentage: 0,
  };
}

/**
 * Vypočítá procentuální rozdíl mezi dvěma statistikami
 */
export function calculateStatisticsDiff(
  current: ProjectStatistics,
  previous: ProjectStatistics
): {
  readonly completionDiff: number;
  readonly tablesDiff: number;
  readonly kwpDiff: number;
} {
  return {
    completionDiff: current.completionPercentage - previous.completionPercentage,
    tablesDiff: current.completedTables - previous.completedTables,
    kwpDiff: current.totalKwp - previous.totalKwp,
  };
}
