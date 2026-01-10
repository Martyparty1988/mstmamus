/**
 * FieldMap - SelectionBar Component
 * 
 * Spodní lišta zobrazující aktuální výběr stolů.
 * Zobrazí se pouze když je něco vybráno.
 * 
 * PRAVIDLA:
 * - Žádná business logika
 * - Pouze zobrazení + eventy
 */

import React, { useEffect } from 'react';
import { Button, hapticFeedback } from '../../../shared';
import type { FieldMapSelectionVM } from '../../../application';

/**
 * Props
 */
export interface SelectionBarProps {
  /** Selection state */
  selection: FieldMapSelectionVM;
  /** Callback pro potvrzení */
  onConfirm: () => void;
  /** Callback pro zrušení výběru */
  onClear: () => void;
  /** Je potvrzení disabled */
  confirmDisabled?: boolean;
  /** Custom className */
  className?: string;
}

/**
 * Pomocná funkce pro české skloňování "stůl"
 */
function getTableWord(count: number): string {
  if (count === 1) return 'stůl';
  if (count >= 2 && count <= 4) return 'stoly';
  return 'stolů';
}

/**
 * SelectionBar Component
 */
export function SelectionBar({
  selection,
  onConfirm,
  onClear,
  confirmDisabled = false,
  className = '',
}: SelectionBarProps) {
  // Haptic feedback při změně výběru
  useEffect(() => {
    if (selection.selectedCount > 0) {
      hapticFeedback('light');
    }
  }, [selection.selectedCount]);

  // Nezobrazovat pokud nic není vybráno
  if (selection.selectedCount === 0) {
    return null;
  }

  const handleConfirm = () => {
    hapticFeedback('medium');
    onConfirm();
  };

  const handleClear = () => {
    hapticFeedback('light');
    onClear();
  };

  return (
    <div
      className={`
        fixed bottom-0 left-0 right-0 z-fixed
        bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl
        border-t border-slate-200 dark:border-slate-800
        p-safe-bottom
        animate-in slide-in-from-bottom duration-500
        ${className}
      `}
    >
      <div className="px-5 py-4">
        {/* Summary row */}
        <div className="flex items-center justify-between mb-4">
          {/* Left - info */}
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-brand-500 flex items-center justify-center text-white shadow-lg shadow-brand-500/30">
              <span className="text-lg font-black">{selection.selectedCount}</span>
            </div>
            <div>
              <p className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight">
                {getTableWord(selection.selectedCount)} vybráno
              </p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{selection.summary.totalStrings} stringů</span>
                <div className="w-1 h-1 rounded-full bg-slate-300" />
                <span className="text-[10px] font-bold text-brand-600 dark:text-brand-400 uppercase tracking-widest">{selection.summary.totalKwp} kWp</span>
              </div>
            </div>
          </div>

          {/* Right - clear button */}
          <button
            onClick={handleClear}
            className="px-4 py-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-bold text-xs uppercase tracking-widest transition-colors"
          >
            Zrušit
          </button>
        </div>

        {/* Confirm button */}
        <Button
          variant="primary"
          size="lg"
          fullWidth
          onClick={handleConfirm}
          disabled={confirmDisabled}
          className="shadow-xl shadow-brand-500/20 py-4 font-black text-lg h-auto rounded-2xl"
        >
          POTVRDIT PRÁCI
        </Button>
      </div>
    </div>
  );
}

/**
 * SelectionBarCompact - kompaktní verze pro inline zobrazení
 */
export function SelectionBarCompact({
  selection,
  onConfirm,
  onClear,
}: Omit<SelectionBarProps, 'className' | 'confirmDisabled'>) {
  if (selection.selectedCount === 0) {
    return null;
  }

  return (
    <div className="flex items-center justify-between px-4 py-2 bg-ios-blue text-white rounded-ios-lg">
      <div className="flex items-center gap-2">
        <span className="font-semibold">{selection.selectedCount}</span>
        <span className="text-white/80">vybráno</span>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={onClear}
          className="px-3 py-1 text-sm text-white/80 touch-feedback"
        >
          Zrušit
        </button>
        <button
          onClick={onConfirm}
          className="px-3 py-1 text-sm font-semibold bg-white text-ios-blue rounded-full touch-feedback"
        >
          Potvrdit
        </button>
      </div>
    </div>
  );
}
