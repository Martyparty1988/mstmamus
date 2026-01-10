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
export function parseTableList(input: string): { tables: Partial<Table>[]; errors: string[] } {
  if (!input || !input.trim()) {
    return { tables: [], errors: [] };
  }

  // 1) Předzpracování: odstranění "|| CESTA ||", hranatých závorek a normalizace mezer
  const cleanedInput = input
    .replace(/\|\| CESTA \|\|/gi, ' ')
    .replace(/\[|\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // 2) Rozdělení na potenciální tokeny
  // Tokeny jsou ve formátu <BASE>-<INDEX> <SIZE>, např. "3E58-3 L"
  // Hledáme vzor: (něco)-(číslo) (S|M|L)
  const tokens: string[] = [];
  const tokenRegex = /([A-Z0-9]+-[0-9]+)\s+(S|M|L)/gi;
  let match;
  
  while ((match = tokenRegex.exec(cleanedInput)) !== null) {
    tokens.push(match[0]);
  }

  // Pokud jsme nenašli žádné tokeny pomocí regexu, zkusíme původní logiku po řádcích/čárkách
  // pro případ, že uživatel zadal jen jeden stůl bez závorek
  const finalTokens = tokens.length > 0 ? tokens : cleanedInput.split(/,|\n/).map(t => t.trim()).filter(Boolean);

  const tables: Partial<Table>[] = [];
  const errors: string[] = [];

  // Pomocná mapa pro seskupení podle BASE
  const groups: Record<string, { base: string; num: number; index: number; size: string; original: string }[]> = {};

  for (const token of finalTokens) {
    const norm = token.replace(/\s+/g, ' ').trim();
    // Match: (2E)(60)-(3) (L)
    const itemMatch = norm.match(/^(([A-Za-z0-9]+)([0-9]+))-([0-9]+)\s+(S|M|L)$/i);

    if (!itemMatch) {
      // Pokud jsme v režimu extrakce tokenů a tento token nepasuje, ignorujeme ho nebo přidáme chybu
      // Ale zadání říká: "Z textu musí extrahovat pouze platné tokeny"
      // A "Pokud po extrakci existuje alespoň jeden platný token, validace musí projít"
      continue;
    }

    const [, base, prefix, numStr, indexStr, sizeRaw] = itemMatch;
    const num = parseInt(numStr, 10);
    const index = parseInt(indexStr, 10);
    const size = sizeRaw.toUpperCase() === 'S' ? 'small' : sizeRaw.toUpperCase() === 'M' ? 'medium' : 'large';

    if (!groups[base]) {
      groups[base] = [];
    }

    groups[base].push({ base, num, index, size, original: norm });
  }

  // Pokud nemáme žádné platné stoly a vstup nebyl prázdný, nahlásíme chybu
  if (Object.keys(groups).length === 0 && cleanedInput.length > 0) {
    errors.push("Nebyly nalezeny žádné platné stoly ve formátu 'BASE-INDEX SIZE'.");
    return { tables: [], errors };
  }

  // Seřazení řad (BASE)
  const sortedBases = Object.keys(groups).sort((a, b) => {
    const matchA = a.match(/^([A-Za-z0-9]+?)([0-9]+)$/);
    const matchB = b.match(/^([A-Za-z0-9]+?)([0-9]+)$/);
    
    if (matchA && matchB) {
      const [, prefA, numA] = matchA;
      const [, prefB, numB] = matchB;
      
      if (prefA !== prefB) return prefA.localeCompare(prefB);
      return parseInt(numA, 10) - parseInt(numB, 10);
    }
    return a.localeCompare(b);
  });

  // Generování výsledných stolů s pozicemi
  sortedBases.forEach((base, rowIndex) => {
    const rowItems = groups[base];
    // Sloty vždy: 3 -> 2 -> 1 (sestupně podle indexu)
    rowItems.sort((a, b) => b.index - a.index);

    rowItems.forEach((item, colIndex) => {
      tables.push({
        id: `${item.base}-${item.index}`,
        label: `${item.base}-${item.index}`,
        size: item.size as any,
        position: { row: rowIndex, column: colIndex },
      });
    });
  });

  return { tables, errors };
}
