/**
 * MST Project Form Screen - 2026 Glassmorphism Edition
 * 
 * Formulář pro vytvoření a editaci projektu.
 */

import React, { useState, useEffect } from 'react';
import {
  Screen,
  ScreenHeader,
  ScreenFooter,
  BackButton,
  Card,
  Section,
  Input,
  TextArea,
  Button,
  GradientButton,
  LoadingScreen,
} from '../../shared';
import { useProjects, type ProjectDetailVM, DEFAULT_CREATE_PROJECT_FORM } from '../../application';
import type { CreateProjectDto, UpdateProjectDto, Table } from '../../domain';
import { parseTableList } from '../../domain/factories/table.factory';
import { GridEditor, type GridCell } from './components/GridEditor';

/**
 * Props
 */
export interface ProjectFormScreenProps {
  /** ID projektu pro editaci (undefined = nový projekt) */
  projectId?: string;
  onBack: () => void;
  onSuccess: (project: ProjectDetailVM) => void;
}

/**
 * Form state
 */
interface FormState {
  name: string;
  description: string;
  location: string;
  gridRows: string;
  gridColumns: string;
  gridCells: GridCell[];
  panelWp: string;
  panelsPerString: string;
  tableList: string;
}

/**
 * Form errors
 */
interface FormErrors {
  name?: string;
  gridRows?: string;
  gridColumns?: string;
  tableList?: string;
  grid?: string;
}

/**
 * ProjectFormScreen Component
 */
export function ProjectFormScreen({
  projectId,
  onBack,
  onSuccess,
}: ProjectFormScreenProps) {
  const {
    activeProject,
    loadProjectDetail,
    createProject,
    updateProject,
    createMutation,
    updateMutation,
  } = useProjects();

  const isEditing = !!projectId;

  // Form state
  const [form, setForm] = useState<FormState>({
    name: '',
    description: '',
    location: '',
    gridRows: '15',
    gridColumns: '20',
    gridCells: [],
    panelWp: '550',
    panelsPerString: '18',
    tableList: '',
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Set<string>>(new Set());

  // Load existing project for editing
  useEffect(() => {
    if (projectId) {
      loadProjectDetail(projectId);
    }
  }, [projectId, loadProjectDetail]);

  // Populate form when project loads
  useEffect(() => {
    if (isEditing && activeProject.data) {
      const p = activeProject.data;
      setForm({
        name: p.name,
        description: p.description ?? '',
        location: p.location ?? '',
        gridRows: p.gridRows.toString(),
        gridColumns: p.gridColumns.toString(),
        panelWp: p.technicalParams?.panelWp.toString() ?? '550',
        panelsPerString: p.technicalParams?.panelsPerString.toString() ?? '18',
        gridCells: [], // TODO: If editing, we should ideally map tables back to cells. 
        // But since positions are persisted, we can try to reconstruct it.
        // For now, let's leave it empty as re-editing grid layout for active project is complex.
        // Maybe show warning that layout editing resets progress?
        tableList: '', // Not editable when editing
      });
    }
  }, [isEditing, activeProject.data]);

  // Loading state for edit mode
  if (isEditing && activeProject.status === 'loading' && !activeProject.data) {
    return <LoadingScreen message="Načítám projekt..." />;
  }

  /**
   * Validate form
   */
  /**
   * Validate form
   */
  const validate = (): FormErrors => {
    const newErrors: FormErrors = {};

    if (!form.name.trim()) {
      newErrors.name = 'Vyplňte název projektu';
    }

    if (form.gridCells.length === 0 && !form.tableList.trim()) {
      newErrors.grid = 'Nakreslete stoly do mapy nebo vložte seznam stolů';
    }

    return newErrors;
  };

  /**
   * Handle field change
   */
  const handleChange = (field: keyof FormState, value: string | number) => {
    setForm((prev) => ({ ...prev, [field]: value }));

    // Clear error on change
    if (errors[field as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  /**
   * Handle field blur
   */
  const handleBlur = (field: string) => {
    setTouched((prev) => new Set(prev).add(field));

    // Logic for emptying "0" or empty
    if (field === 'gridRows' || field === 'gridColumns') {
      const val = form[field as keyof FormState] as string;
      if (!val || val === '0') {
        handleChange(field as any, '1');
      }
    }

    // Validate on blur
    const newErrors = validate();
    setErrors(newErrors);
  };

  const handleFocus = (field: string) => {
    if (field === 'gridRows' || field === 'gridColumns') {
      const val = form[field as keyof FormState] as string;
      if (val === '0') {
        handleChange(field as any, '');
      }
    }
  };

  /**
   * Handle submit
   */
  const handleSubmit = async () => {
    // Mark basic fields as touched
    setTouched(new Set(['name']));

    // Validate
    const newErrors = validate();
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      return;
    }

    if (isEditing && projectId) {
      // Update basic info only
      const dto: UpdateProjectDto = {
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        location: form.location.trim() || undefined,
      };

      await updateProject(projectId, dto, {
        onSuccess: (project) => {
          onSuccess(project);
        },
      });
    } else {
      // Create with tables from grid OR list
      let tables: any[] = [];

      if (form.tableList.trim()) {
        // Parse from text list
        tables = form.tableList.split('\n')
          .map(line => line.trim())
          .filter(line => line.length > 0)
          .map(line => {
            // Match ID and Size
            // Formats: "2E75-1", "2E75-1 S", "2E75-1:L"
            const parts = line.split(/[:\s]+/);
            // If last part is S/M/L, it's size. Otherwise everything is ID.
            const lastPart = parts[parts.length - 1]?.toUpperCase();
            let size: 'small' | 'medium' | 'large' | null = null;
            let id = line;

            if (['S', 'M', 'L'].includes(lastPart)) {
              if (lastPart === 'S') size = 'small';
              if (lastPart === 'M') size = 'medium';
              if (lastPart === 'L') size = 'large';
              // Remove size from ID
              const idParts = parts.slice(0, parts.length - 1);
              id = idParts.join(' '); // Rejoin remaining parts? Or just take first?
              // Safer: Regex replacement
              id = line.replace(/[:\s]+[SMLsml]$/, '').trim();
            }

            return {
              projectId: '',
              id: id,
              size: size,
              label: id,
            };
          });
      } else {
        // Parse from grid
        tables = form.gridCells.map(cell => {
          const rowStr = (cell.row + 1).toString().padStart(2, '0');
          const colStr = (cell.col + 1).toString().padStart(2, '0');
          const id = `R${rowStr}-P${colStr}`;

          return {
            projectId: '',
            id: id,
            size: cell.size === 'L' ? 'large' : (cell.size === 'M' ? 'medium' : 'small'),
            position: { row: cell.row, column: cell.col },
          };
        });
      }

      const dto: CreateProjectDto = {
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        location: form.location.trim() || undefined,
        gridConfig: {
          rows: parseInt(form.gridRows) || 20,
          columns: parseInt(form.gridColumns) || 20,
        },
        technicalParams: {
          panelWp: parseInt(form.panelWp) || 550,
          panelsPerString: parseInt(form.panelsPerString) || 18,
        },
        tables: tables,
      };

      await createProject(dto, {
        onSuccess: (project) => {
          onSuccess(project);
        },
      });
    }
  };

  const isLoading = createMutation.isLoading || updateMutation.isLoading;
  const mutationError = createMutation.error || updateMutation.error;
  const totalTables = form.gridCells.length;
  const estimatedStrings = form.gridCells.reduce((acc, cell) => {
    if (cell.size === 'L') return acc + 2;
    if (cell.size === 'M') return acc + 1.5;
    if (cell.size === 'S') return acc + 1;
    return acc;
  }, 0);

  return (
    <Screen
      header={
        <ScreenHeader
          title={isEditing ? 'Upravit projekt' : 'Nový projekt'}
          leftAction={<BackButton onClick={onBack} label="Zrušit" />}
        />
      }
      footer={
        <ScreenFooter>
          <GradientButton
            gradient="brand"
            fullWidth
            size="lg"
            onClick={handleSubmit}
            loading={isLoading}
          >
            {isEditing ? 'Uložit změny' : 'Vytvořit projekt'}
          </GradientButton>
        </ScreenFooter>
      }
    >
      {/* Error Banner */}
      {mutationError && (
        <div className="mb-4 p-4 rounded-xl bg-error-100 dark:bg-error-900/30 border border-error-200 dark:border-error-800">
          <p className="text-sm text-error-700 dark:text-error-300">{mutationError}</p>
        </div>
      )}

      {/* Basic Info */}
      <Section title="Základní informace">
        <Card variant="glass" padding="lg" className="space-y-4">
          <Input
            label="Název projektu *"
            placeholder="např. Solární elektrárna Brno"
            value={form.name}
            onChange={(e) => handleChange('name', e.target.value)}
            onBlur={() => handleBlur('name')}
            error={touched.has('name') ? errors.name : undefined}
            variant="solid"
          />

          <Input
            label="Lokalita"
            placeholder="např. Brno, Česká republika"
            value={form.location}
            onChange={(e) => handleChange('location', e.target.value)}
            variant="solid"
            leftIcon={<LocationIcon className="w-5 h-5" />}
          />

          <TextArea
            label="Popis"
            placeholder="Volitelný popis projektu..."
            value={form.description}
            onChange={(e) => handleChange('description', e.target.value)}
            variant="solid"
            rows={3}
          />

        </Card>
      </Section>

      {/* Visual Editor */}
      {!isEditing && (
        <>
          <Section title="Mapa pole" className="mt-6">
            <Card variant="glass" padding="lg" className="space-y-6">
              <div className="flex gap-4 items-end">
                <Input
                  label="Šířka mapy (míst)"
                  type="number"
                  min={5}
                  max={50}
                  value={form.gridColumns}
                  onChange={(e) => handleChange('gridColumns', e.target.value)}
                  variant="solid"
                  className="w-32"
                />
                <Input
                  label="Výška mapy (řad)"
                  type="number"
                  min={5}
                  max={50}
                  value={form.gridRows}
                  onChange={(e) => handleChange('gridRows', e.target.value)}
                  variant="solid"
                  className="w-32"
                />
              </div>

              {errors.grid && (
                <p className="text-sm text-error-500 font-medium">{errors.grid}</p>
              )}

              <GridEditor
                rows={parseInt(form.gridRows) || 20}
                columns={parseInt(form.gridColumns) || 20}
                value={form.gridCells}
                onChange={(cells) => setForm(prev => ({ ...prev, gridCells: cells }))}
              />
            </Card>
          </Section>

          {/* Bulk Import */}
          <Section title="Import stolů (alternativní)" className="mt-6">
            <Card variant="glass" padding="lg">
              <TextArea
                label="Seznam stolů (text)"
                placeholder={`2E75-1\n2E75-2 S\n2E75-3:L`}
                value={form.tableList}
                onChange={(e) => handleChange('tableList', e.target.value)}
                variant="solid"
                rows={6}
              />
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Můžete vložit seznam stolů místo kreslení do mapy.
                <br />
                Formát: ID [velikost S/M/L]. Pokud velikost neuvedete, bude "neznámá".
              </p>
            </Card>
          </Section>

          {/* Technical Params */}
          <Section title="Technické parametry" className="mt-6">
            <Card variant="glass" padding="lg" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Výkon panelu (Wp)"
                  type="number"
                  min={0}
                  value={form.panelWp}
                  onChange={(e) => handleChange('panelWp', e.target.value)}
                  variant="solid"
                  placeholder="550"
                />
                <Input
                  label="Panelů na string"
                  type="number"
                  min={1}
                  value={form.panelsPerString}
                  onChange={(e) => handleChange('panelsPerString', e.target.value)}
                  variant="solid"
                  placeholder="18"
                />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tyto hodnoty určují výpočet celkového výkonu (kWp) a počtu panelů.
                <br />
                Velký stůl = 2 stringy, Střední = 1.5, Malý = 1.
              </p>
            </Card>
          </Section>
        </>
      )}

      {/* Info for edit mode */}
      {isEditing && (
        <Section title="Konfigurace gridu" className="mt-6">
          <Card variant="glass" padding="md">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                <InfoIcon className="w-5 h-5 text-slate-400" />
              </div>
              <div>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Velikost gridu nelze měnit po vytvoření projektu.
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Aktuální: {activeProject.data?.gridRows} × {activeProject.data?.gridColumns} stolů
                </p>
              </div>
            </div>
          </Card>
        </Section>
      )}

      {/* Summary */}
      {!isEditing && totalTables > 0 && (
        <Section title="Souhrn" className="mt-6 mb-8">
          <Card variant="gradient" padding="lg">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{totalTables}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Stolů</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{estimatedStrings}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Stringů</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-brand-600 dark:text-brand-400">
                  {(estimatedStrings * (parseInt(form.panelsPerString) || 18) * (parseInt(form.panelWp) || 550) / 1000).toFixed(1)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">kWp</p>
              </div>
            </div>
          </Card>
        </Section>
      )}
    </Screen>
  );
}

/**
 * Grid Preview Component
 */
function GridPreview({ rows, columns }: { rows: number; columns: number }) {
  const cellSize = Math.min(24, Math.floor(280 / Math.max(rows, columns)));
  const gap = 2;

  return (
    <div
      className="flex flex-wrap justify-center"
      style={{
        width: columns * (cellSize + gap),
        gap: `${gap}px`,
      }}
    >
      {Array.from({ length: rows * columns }).map((_, index) => (
        <div
          key={index}
          className="rounded bg-brand-200 dark:bg-brand-800/50"
          style={{
            width: cellSize,
            height: cellSize,
          }}
        />
      ))}
    </div>
  );
}

/**
 * Icons
 */
function LocationIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
    </svg>
  );
}

function InfoIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
    </svg>
  );
}

export default ProjectFormScreen;
