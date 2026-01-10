/**
 * FieldMap - WorkConfirmationSheet Component
 * 
 * iOS-style bottom sheet pro potvrzení práce.
 * KLÍČOVÁ KOMPONENTA - jediné místo kde se spouští zápis dat.
 * 
 * PRAVIDLA:
 * - Žádná business logika
 * - Žádné přímé ukládání dat
 * - Pouze UI + volání onSubmit
 */

import React from 'react';
import {
  BottomSheet,
  BottomSheetHeader,
  BottomSheetContent,
  BottomSheetFooter,
  Button,
  TextButton,
  TextArea,
  ChipGroup,
  SuccessBanner,
  ErrorBanner,
  hapticFeedback,
  type ChipOption,
} from '../../../shared';
import type { WorkConfirmationSheetVM } from '../../../application';
import { WORK_TYPE_LABELS } from '../../../application';
import type { WorkType, TableSize } from '../../../domain';

/**
 * Props
 */
export interface WorkConfirmationSheetProps {
  /** Sheet state */
  sheet: WorkConfirmationSheetVM;
  /** Zavření sheetu */
  onClose: () => void;
  /** Změna work type */
  onWorkTypeChange: (workType: WorkType) => void;
  /** Změna poznámek */
  onNotesChange: (notes: string) => void;
  /** Potvrzení - SPOUŠTÍ ZÁPIS */
  onSubmit: () => void;
  /** Je submit loading */
  isSubmitting?: boolean;
  /** Submit error */
  submitError?: string | null;
  /** Submit success */
  submitSuccess?: boolean;
}

/**
 * Work type options pro ChipGroup
 */
const WORK_TYPE_OPTIONS: readonly ChipOption[] = [
  { value: 'installation', label: WORK_TYPE_LABELS.installation },
  { value: 'inspection', label: WORK_TYPE_LABELS.inspection },
  { value: 'maintenance', label: WORK_TYPE_LABELS.maintenance },
  { value: 'repair', label: WORK_TYPE_LABELS.repair },
];

/**
 * WorkConfirmationSheet Component
 */
export function WorkConfirmationSheet({
  sheet,
  onClose,
  onWorkTypeChange,
  onNotesChange,
  onSubmit,
  isSubmitting = false,
  submitError = null,
  submitSuccess = false,
}: WorkConfirmationSheetProps) {
  const [selectedSize, setSelectedSize] = React.useState<TableSize | null>(null);

  const hasMissingSize = sheet.tablesWithoutSize.length > 0;

  const handleSubmit = () => {
    if (hasMissingSize && !selectedSize) {
      hapticFeedback('light');
      return;
    }
    hapticFeedback('medium');
    (onSubmit as any)(selectedSize);
  };

  const handleClose = () => {
    setSelectedSize(null);
    hapticFeedback('light');
    onClose();
  };

  return (
    <BottomSheet
      isOpen={sheet.isOpen}
      onClose={handleClose}
      height="auto"
      showHandle
      disableSwipe={isSubmitting}
    >
      {/* Header */}
      <BottomSheetHeader
        title="Potvrdit práci"
        leftAction={
          <TextButton
            color="brand"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            Zrušit
          </TextButton>
        }
        rightAction={null}
      />

      {/* Content */}
      <BottomSheetContent>
        {/* Success message */}
        {submitSuccess && (
          <SuccessBanner
            message="Práce byla úspěšně uložena!"
            className="mb-4"
          />
        )}

        {/* Missing Size Warning */}
        {hasMissingSize && !submitSuccess && (
          <div className="mb-6 p-5 rounded-2xl bg-warning-50/50 dark:bg-warning-900/10 border border-warning-200 dark:border-warning-800/30 animate-in zoom-in-95 duration-300">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xl">📏</span>
              <p className="text-sm font-black text-warning-700 dark:text-warning-400 uppercase tracking-tight">
                Chybějící velikost
              </p>
            </div>
            <p className="text-xs text-warning-600 dark:text-warning-500/80 mb-5 font-medium leading-relaxed">
              U {sheet.tablesWithoutSize.length === 1 ? 'tohoto stolu' : 'těchto stolů'} není známa velikost. Prosím zvolte ji podle reality:
            </p>
            <div className="flex gap-2">
              <Button
                variant={selectedSize === 'small' ? 'primary' : 'secondary'}
                size="sm"
                className={`flex-1 font-bold rounded-xl transition-all ${selectedSize === 'small' ? 'shadow-lg shadow-brand-500/20' : ''}`}
                onClick={() => { hapticFeedback('light'); setSelectedSize('small'); }}
              >
                Small (S)
              </Button>
              <Button
                variant={selectedSize === 'medium' ? 'primary' : 'secondary'}
                size="sm"
                className={`flex-1 font-bold rounded-xl transition-all ${selectedSize === 'medium' ? 'shadow-lg shadow-brand-500/20' : ''}`}
                onClick={() => { hapticFeedback('light'); setSelectedSize('medium'); }}
              >
                Medium (M)
              </Button>
              <Button
                variant={selectedSize === 'large' ? 'primary' : 'secondary'}
                size="sm"
                className={`flex-1 font-bold rounded-xl transition-all ${selectedSize === 'large' ? 'shadow-lg shadow-brand-500/20' : ''}`}
                onClick={() => { hapticFeedback('light'); setSelectedSize('large'); }}
              >
                Large (L)
              </Button>
            </div>
          </div>
        )}

        {/* Summary Card */}
        <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 mb-6 shadow-inner">
          <div className="grid grid-cols-2 gap-6">
            <SummaryItem
              label="Počet stolů"
              value={sheet.summary.tableCount.toString()}
              icon="🏠"
            />
            <SummaryItem
              label="Celkem kWp"
              value={sheet.summary.totalKwp}
              icon="🔋"
              color="text-brand-600 dark:text-brand-400"
            />
            <SummaryItem
              label="Stringů"
              value={sheet.summary.totalStrings.toString()}
              icon="🧵"
            />
            <SummaryItem
              label="Panelů"
              value={sheet.summary.totalPanels.toString()}
              icon="☀️"
            />
          </div>
        </div>

        {/* Work type selection */}
        <div className="mb-4">
          <label className="block text-ios-subhead text-gray-700 mb-2">
            Typ práce
          </label>
          <ChipGroup
            options={WORK_TYPE_OPTIONS}
            value={sheet.workType}
            onChange={(value) => onWorkTypeChange(value as WorkType)}
          />
        </div>

        {/* Notes */}
        <TextArea
          label="Poznámky (volitelné)"
          placeholder="Přidejte poznámku k práci..."
          value={sheet.notes}
          onChange={(e) => onNotesChange(e.target.value)}
          rows={3}
          disabled={isSubmitting}
        />

        {/* Error */}
        {submitError && (
          <ErrorBanner
            message={submitError}
            className="mt-4"
          />
        )}
      </BottomSheetContent>

      {/* Footer */}
      <BottomSheetFooter>
        <Button
          variant="primary"
          size="lg"
          fullWidth
          onClick={handleSubmit}
          loading={isSubmitting}
          disabled={!sheet.canSubmit || isSubmitting || (hasMissingSize && !selectedSize)}
        >
          {isSubmitting ? 'Ukládám...' : 'Potvrdit a uložit'}
        </Button>
      </BottomSheetFooter>
    </BottomSheet>
  );
}

/**
 * Summary item helper - čistá prezentační komponenta
 */
function SummaryItem({ label, value, icon, color = 'text-slate-900 dark:text-white' }: { label: string; value: string; icon?: string; color?: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-8 h-8 rounded-lg bg-white dark:bg-slate-900 flex items-center justify-center text-sm shadow-sm border border-slate-100 dark:border-slate-800">
        {icon}
      </div>
      <div>
        <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">{label}</p>
        <p className={`text-lg font-black tracking-tight ${color}`}>{value}</p>
      </div>
    </div>
  );
}
