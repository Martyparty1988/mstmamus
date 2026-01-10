/**
 * FieldMap - StatsHeader Component
 * 
 * Horní část FieldMap se statistikami projektu.
 */

import React from 'react';
import { ProgressBadge } from '../../../shared';
import type { FieldMapStatisticsVM } from '../../../application';

/**
 * Props
 */
export interface StatsHeaderProps {
  /** Název projektu */
  projectName: string;
  /** Statistiky */
  statistics: FieldMapStatisticsVM;
  /** Custom className */
  className?: string;
}

/**
 * StatsHeader Component
 */
export function StatsHeader({
  projectName,
  statistics,
  className = '',
}: StatsHeaderProps) {
  return (
    <div className={`glass-card p-5 animate-in fade-in slide-in-from-top-4 duration-500 ${className}`}>
      {/* Project info header */}
      <div className="flex items-center justify-between mb-4">
        <div className="space-y-1">
          <p className="text-[10px] font-bold text-brand-600 dark:text-brand-400 uppercase tracking-widest">Aktivní projekt</p>
          <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight leading-none italic uppercase">{projectName}</h2>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-2xl font-black text-slate-900 dark:text-white tracking-tighter">
            {statistics.completionPercentage}%
          </span>
          <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Hotovo</span>
        </div>
      </div>

      {/* Modern Progress Bar */}
      <div className="relative h-3 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-6 border border-slate-50 dark:border-slate-800/50 shadow-inner">
        <div
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-brand-500 via-brand-600 to-accent-600 rounded-full transition-all duration-1000 ease-out shadow-glow"
          style={{ width: `${statistics.completionPercentage}%` }}
        >
          <div className="absolute inset-0 bg-shimmer animate-shimmer opacity-30" />
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-4 gap-3">
        <StatItem
          value={statistics.totalTables}
          label="Celkem"
          icon="📊"
        />
        <StatItem
          value={statistics.completedTables}
          label="Hotovo"
          color="text-success-500 dark:text-success-400"
          icon="✅"
        />
        <StatItem
          value={statistics.pendingTables}
          label="Čeká"
          color="text-slate-500 dark:text-slate-400"
          icon="⏳"
        />
        <StatItem
          value={statistics.todayCompleted}
          label="Dnes"
          color="text-brand-600 dark:text-brand-400"
          icon="⚡"
          highlight
        />
      </div>
    </div>
  );
}

/**
 * Stat item helper
 */
function StatItem({
  value,
  label,
  color = 'text-slate-900 dark:text-white',
  icon,
  highlight = false,
}: {
  value: number;
  label: string;
  color?: string;
  icon?: string;
  highlight?: boolean;
}) {
  return (
    <div className={`flex flex-col items-center p-2 rounded-xl transition-all duration-300 ${highlight ? 'bg-brand-50/50 dark:bg-brand-900/20 border border-brand-100 dark:border-brand-800/30' : ''}`}>
      <span className="text-lg mb-1">{icon}</span>
      <p className={`text-xl font-black tracking-tight ${color}`}>{value}</p>
      <p className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">{label}</p>
    </div>
  );
}

/**
 * StatsHeaderCompact - kompaktní verze
 */
export function StatsHeaderCompact({
  projectName,
  statistics,
  className = '',
}: StatsHeaderProps) {
  return (
    <div className={`flex items-center justify-between ${className}`}>
      <div>
        <h2 className="text-ios-headline text-gray-900">{projectName}</h2>
        <p className="text-ios-caption1 text-ios-gray">
          {statistics.completedTables}/{statistics.totalTables} stolů · {statistics.completionPercentage}%
        </p>
      </div>

      <div className="text-right">
        <p className="text-ios-title3 font-semibold text-ios-blue">
          {statistics.todayCompleted}
        </p>
        <p className="text-ios-caption2 text-ios-gray">dnes</p>
      </div>
    </div>
  );
}
