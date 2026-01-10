/**
 * MST Domain Calculations - Table
 * 
 * Čistá business logika pro výpočty související se stoly.
 * ŽÁDNÉ React importy. ŽÁDNÉ side effects.
 */

import { type TableSize, TABLE_SIZE_TO_STRINGS } from '../../domain';
import {
  PANELS_PER_STRING,
  KWP_PER_PANEL,
} from '../constants';
import type {
  Table,
  TableCalculatedValues,
  TableWithCalculations,
} from '../types';

/**
 * Vypočítá počet stringů pro danou velikost stolu
 */
export function calculateStringsForSize(size: TableSize): number {
  return TABLE_SIZE_TO_STRINGS[size];
}

/**
 * Vypočítá počet panelů z počtu stringů
 */
export function calculatePanelsFromStrings(strings: number, panelsPerString: number = PANELS_PER_STRING): number {
  return strings * panelsPerString;
}

/**
 * Vypočítá kWp z počtu panelů
 */
export function calculateKwpFromPanels(panels: number, kwpPerPanel: number = KWP_PER_PANEL): number {
  return panels * kwpPerPanel;
}

/**
 * Vypočítá všechny hodnoty pro stůl na základě jeho velikosti
 * Pokud je velikost neznámá (null), vrátí nuly
 */
export function calculateTableValues(
  size: TableSize | null,
  params?: { panelsPerString?: number; panelWp?: number }
): TableCalculatedValues {
  // Pokud velikost není známá, vrátíme nuly
  if (size === null) {
    return { strings: 0, panels: 0, kwp: 0 };
  }

  const strings = calculateStringsForSize(size);
  // Pokud mame Wp (napr 550), prevedeme na kWp (0.55). Default je KWP_PER_PANEL (napr 0.55)
  const kwpPerPanel = params?.panelWp ? params.panelWp / 1000 : KWP_PER_PANEL;

  const panels = calculatePanelsFromStrings(strings, params?.panelsPerString);
  const kwp = calculateKwpFromPanels(panels, kwpPerPanel);

  return {
    strings,
    panels,
    kwp,
  };
}

/**
 * Rozšíří stůl o vypočtené hodnoty
 */
export function enrichTableWithCalculations(
  table: Table,
  params?: { panelsPerString?: number; panelWp?: number }
): TableWithCalculations {
  return {
    ...table,
    calculated: calculateTableValues(table.size, params),
  };
}

/**
 * Rozšíří pole stolů o vypočtené hodnoty
 */
export function enrichTablesWithCalculations(
  tables: readonly Table[],
  params?: { panelsPerString?: number; panelWp?: number }
): readonly TableWithCalculations[] {
  return tables.map((table) => enrichTableWithCalculations(table, params));
}

/**
 * Sečte hodnoty pro více stolů
 */
export function sumTableValues(
  tables: readonly TableWithCalculations[]
): TableCalculatedValues {
  return tables.reduce(
    (acc, table) => ({
      strings: acc.strings + table.calculated.strings,
      panels: acc.panels + table.calculated.panels,
      kwp: acc.kwp + table.calculated.kwp,
    }),
    { strings: 0, panels: 0, kwp: 0 }
  );
}

/**
 * Formátuje kWp hodnotu pro zobrazení
 */
export function formatKwp(kwp: number, decimals: number = 2): string {
  return kwp.toFixed(decimals);
}
