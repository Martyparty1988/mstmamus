/**
 * FieldMap - QuickActions Component
 * 
 * Rychlé akce pro výběr stolů.
 */

import React from 'react';
import { Chip } from '../../../shared';

/**
 * Props
 */
export interface QuickActionsProps {
  /** Je něco vybráno */
  hasSelection: boolean;
  /** Počet pending stolů */
  pendingCount: number;
  /** Vybrat všechny pending */
  onSelectAllPending: () => void;
  /** Zrušit výběr */
  onClearSelection: () => void;
  /** Refresh */
  onRefresh: () => void;
  /** Custom className */
  className?: string;
}

/**
 * QuickActions Component
 */
export function QuickActions({
  hasSelection,
  pendingCount,
  onSelectAllPending,
  onClearSelection,
  onRefresh,
  className = '',
}: QuickActionsProps) {
  return (
    <div className={`flex items-center gap-2 overflow-x-auto scrollbar-hide py-1 ${className}`}>
      {/* Select all pending */}
      {pendingCount > 0 && !hasSelection && (
        <button
          onClick={onSelectAllPending}
          className="flex items-center gap-2 px-4 py-2 bg-brand-500/10 dark:bg-brand-500/20 text-brand-600 dark:text-brand-400 rounded-xl border border-brand-200 dark:border-brand-800/50 font-bold text-[10px] uppercase tracking-widest whitespace-nowrap active:scale-95 transition-all"
        >
          <SelectAllIcon />
          Vybrat vše ({pendingCount})
        </button>
      )}

      {/* Clear selection */}
      {hasSelection && (
        <button
          onClick={onClearSelection}
          className="flex items-center gap-2 px-4 py-2 bg-neutral-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl border border-slate-200 dark:border-slate-700 font-bold text-[10px] uppercase tracking-widest whitespace-nowrap active:scale-95 transition-all"
        >
          <ClearIcon />
          Zrušit výběr
        </button>
      )}

      {/* Refresh */}
      <button
        onClick={onRefresh}
        className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 rounded-xl border border-slate-100 dark:border-slate-800 font-bold text-[10px] uppercase tracking-widest whitespace-nowrap active:scale-95 transition-all"
      >
        <RefreshIcon />
        Obnovit
      </button>
    </div>
  );
}

/**
 * Icons
 */
function SelectAllIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function ClearIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
  );
}
