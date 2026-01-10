/**
 * MST Domain Constants - Table Configuration
 * 
 * Tyto konstanty definují business pravidla pro solární stoly.
 * NESMÍ být měněny v UI vrstvě.
 */

/**
 * Počet stringů pro jednotlivé velikosti stolů
 * 
 * L = 2 stringy (Velký)
 * M = 1.5 stringu (Střední)
 * S = 1 string (Malý)
 */
import { TableSize } from '../types/table.types';

export const TABLE_SIZE_TO_STRINGS = {
  L: 2,
  M: 1.5,
  S: 1,
} as const;

/**
 * Výchozí počet panelů na string (globální default, pokud není v projektu)
 */
export const PANELS_PER_STRING = 28;

/**
 * Výchozí kWp na panel (globální default, pokud není v projektu)
 */
export const KWP_PER_PANEL = 0.705; // 705 Wp

/**
 * Typy velikostí stolů
 */
/**
 * Validní velikosti stolů jako array pro validaci
 */
export const VALID_TABLE_SIZES: readonly TableSize[] = ['large', 'medium', 'small'] as const;
