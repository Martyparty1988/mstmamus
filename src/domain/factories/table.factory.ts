/**
 * MST Domain Factories - Table
 * 
 * Factory funkce pro vytváření table entit.
 * Zajišťuje konzistentní vytváření entit s validací.
 */

import type {
  Table,
  TableWorkState,
  TableWithCalculations,
  TableWithWorkState,
  CreateTableDto,
  IdGenerator,
  Result,
} from '../types';
import { WORK_STATUS } from '../constants';
import { validateCreateTableDto, type TableValidationError } from '../validation';
import { enrichTableWithCalculations } from '../calculations';
import { success, failure } from '../types';

/**
 * Výchozí ID generátor (může být nahrazen)
 */
const defaultIdGenerator: IdGenerator = () =>
  `table_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

/**
 * Vytvoří novou table entitu
 */
export function createTable(
  dto: CreateTableDto,
  idGenerator: IdGenerator = defaultIdGenerator
): Table {
  const now = Date.now();

  return {
    id: idGenerator(),
    projectId: dto.projectId,
    position: dto.position,
    size: dto.size,
    label: dto.label,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Vytvoří table s validací
 */
export function createTableWithValidation(
  input: unknown,
  idGenerator: IdGenerator = defaultIdGenerator
): Result<Table, TableValidationError> {
  const validationResult = validateCreateTableDto(input);

  if (!validationResult.success) {
    return validationResult;
  }

  return success(createTable(validationResult.data, idGenerator));
}

/**
 * Vytvoří výchozí work state pro table
 */
export function createDefaultWorkState(tableId: string): TableWorkState {
  return {
    tableId,
    status: WORK_STATUS.pending,
  };
}

/**
 * Vytvoří completed work state
 */
export function createCompletedWorkState(
  tableId: string,
  workRecordId: string
): TableWorkState {
  return {
    tableId,
    status: WORK_STATUS.completed,
    lastWorkRecordId: workRecordId,
    completedAt: Date.now(),
  };
}

/**
 * Rozšíří table o work state
 */
export function enrichTableWithWorkState(
  table: TableWithCalculations,
  workState?: TableWorkState
): TableWithWorkState {
  return {
    ...table,
    workState: workState || createDefaultWorkState(table.id),
  };
}

/**
 * Vytvoří kompletní table s kalkulacemi a work state
 */
export function createCompleteTable(
  dto: CreateTableDto,
  idGenerator: IdGenerator = defaultIdGenerator
): TableWithWorkState {
  const table = createTable(dto, idGenerator);
  const tableWithCalc = enrichTableWithCalculations(table);
  return enrichTableWithWorkState(tableWithCalc);
}

/**
 * Vytvoří pole stolů pro celý grid
 */
export function createTablesForGrid(
  projectId: string,
  rows: number,
  columns: number,
  defaultSize: 'large' | 'medium' | 'small' = 'large',
  idGenerator: IdGenerator = defaultIdGenerator
): readonly Table[] {
  const tables: Table[] = [];

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const table = createTable(
        {
          projectId,
          position: { row, column },
          size: defaultSize,
        },
        idGenerator
      );
      tables.push(table);
    }
  }

  return tables;
}

/**
 * Generuje label pro stůl na základě pozice
 */
export function generateTableLabel(row: number, column: number): string {
  const rowLabel = String.fromCharCode(65 + row); // A, B, C, ...
  const columnLabel = column + 1; // 1, 2, 3, ...
  return `${rowLabel}${columnLabel}`;
}

/**
 * Parser seznamu stolů z textového vstupu (Variant C)
 * Formát: <BASE>-<INDEX> <SIZE>
 * Např: 2E60-3 L
 * Podporuje i vizuální layout: [ 3E58-3 L ] [ 3E58-2 L ] || CESTA || [ 2E58-3 L ]
 */
/**
 * Parser seznamu stolů z textového vstupu
 * Podporované formáty:
 * - 2E76-3 L
 * - 2E76-3:L
 * - 2E75-1
 * - 2E75-1 S
 * 
 * Oddělovače: čárka, nový řádek
 * Normalizace: trim, odstranit dvojité mezery, S/M/L -> small/medium/large
 */
export function parseTableList(input: string): { tables: Partial<Table>[]; errors: string[] } {
  if (!input || !input.trim()) {
    return { tables: [], errors: [] };
  }

  const tables: Partial<Table>[] = [];
  const errors: string[] = [];
  const processedIds = new Set<string>();

  // 1. Normalizace vstupu a rozdělení na řádky/položky
  // Nahradíme čárky novými řádky a pak rozdělíme
  const rawItems = input
    .replace(/,/g, '\n')
    .split('\n')
    .map(item => item.trim())
    .filter(item => item.length > 0);

  // 2. Parsování jednotlivých položek
  for (const item of rawItems) {
    // Normalizace mezer: "2E76-3  L" -> "2E76-3 L"
    const normalizedItem = item.replace(/\s+/g, ' ');

    // Regex pro validní formáty
    // Group 1: ID (např. 2E76-3)
    // Group 3: Size (volitelné, S/M/L/s/m/l) - podporuje mezeru nebo dvojtečku jako oddělovač
    const match = normalizedItem.match(/^([A-Za-z0-9]+-[0-9]+)([:\s]+([SMLHsmlh]))?$/i);

    if (!match) {
      errors.push(`Neplatný řádek: '${item}'. Použijte formát '2E76-3 L' nebo '2E76-3'.`);
      continue;
    }

    const id = match[1];
    const sizeRaw = match[3]?.toUpperCase(); // Může být undefined

    // Validace duplicit
    if (processedIds.has(id)) {
      // Ignorujeme duplicity nebo můžeme vyhodit chybu, zadání nespecifikuje, 
      // ale pro jistotu je lepší je ignorovat a vzít první výskyt.
      continue;
    }
    processedIds.add(id);

    // Mapování velikosti
    let size: 'small' | 'medium' | 'large' | undefined = undefined; // Default null/undefined dle zadání
    if (sizeRaw === 'S') size = 'small';
    else if (sizeRaw === 'M') size = 'medium';
    else if (sizeRaw === 'L') size = 'large';

    tables.push({
      id,
      label: id,
      size: size as any, // Cast pro TS, pokud TableSize enum nesedí přesně stringům, ale zde předpokládáme shodu
      position: undefined, // Dle zadání position: null (v TS undefined pro optional)
    });
  }

  return { tables, errors };
}
