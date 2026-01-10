/**
 * MST Export Service
 * 
 * Služba pro export dat do CSV.
 */

import type { Project, TableWithWorkState, ProjectStatistics } from '../../domain';
import { formatKwp } from '../../domain';
import { WORK_STATUS_LABELS } from '../view-models';

export const exportService = {
    /**
     * Vygeneruje CSV export projektu
     */
    generateProjectCSV(
        project: Project,
        tables: readonly TableWithWorkState[],
        stats: ProjectStatistics
    ): void {
        const rows = [
            ['Projekt', project.name],
            ['Lokace', project.location || '-'],
            ['Status', project.status],
            ['Vytvořeno', new Date(project.createdAt).toLocaleDateString('cs-CZ')],
            [],
            ['Statistiky'],
            ['Celkem stolů', stats.totalTables],
            ['Dokončeno', stats.completedTables],
            ['Progres', `${stats.completionPercentage}%`],
            ['Celkem kWp', formatKwp(stats.totalKwp)],
            ['Celkem panelů', stats.totalPanels],
            ['Celkem stringů', stats.totalStrings],
            [],
            ['Detail stolů'],
            ['ID', 'Řada', 'Pozice', 'Velikost', 'Status', 'Stringy', 'Panely', 'kWp'],
        ];

        // Přidáme data stolů
        tables.forEach((table) => {
            rows.push([
                table.id,
                (table.position?.row ?? '-').toString(),
                (table.position?.column ?? '-').toString(),
                table.size ?? '?',
                WORK_STATUS_LABELS[table.workState.status],
                table.calculated.strings.toString(),
                table.calculated.panels.toString(),
                formatKwp(table.calculated.kwp),
            ]);
        });

        // Konverze na CSV string
        const csvContent = rows
            .map((row) => row.map((cell) => `"${cell}"`).join(','))
            .join('\n');

        // Download
        const blob = new Blob([`\ufeff${csvContent}`], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${project.name.replace(/\s+/g, '_')}_export_${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    },
};
