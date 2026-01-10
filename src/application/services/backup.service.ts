/**
 * MST Service - Backup
 * 
 * Služba pro zálohování a obnovu dat.
 */

import { getDatabase, MSTDatabase, TABLE_SCHEMAS } from '../../data/database';

export interface BackupData {
    version: number;
    timestamp: number;
    tables: Record<string, any[]>;
}

export class BackupService {
    private db: MSTDatabase;

    constructor() {
        this.db = getDatabase();
    }

    /**
     * Vytvoří zálohu všech dat
     */
    async createBackup(): Promise<BackupData> {
        const tableNames = Object.keys(TABLE_SCHEMAS);
        const backup: BackupData = {
            version: 1,
            timestamp: Date.now(),
            tables: {},
        };

        for (const tableName of tableNames) {
            const table = this.db.table(tableName);
            if (table) {
                backup.tables[tableName] = await table.toArray();
            }
        }

        return backup;
    }

    /**
     * Stáhne zálohu jako JSON soubor
     */
    async downloadBackup(): Promise<void> {
        const backup = await this.createBackup();
        const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        // YYYY-MM-DD format
        const date = new Date().toISOString().split('T')[0];
        const filename = `mst-backup-${date}.json`;

        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();

        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    /**
     * Obnoví data ze zálohy
     * POZOR: Přeplaše všechna existující data!
     */
    async restoreBackup(file: File): Promise<void> {
        const text = await file.text();
        let data: BackupData;

        try {
            data = JSON.parse(text);
        } catch (e) {
            throw new Error('Neplatný formát souboru');
        }

        if (!data.tables || typeof data.tables !== 'object') {
            throw new Error('Neplatná struktura zálohy');
        }

        await this.db.transaction('rw', this.db.tables, async () => {
            // 1. Smazat všechna data
            for (const table of this.db.tables) {
                await table.clear();
            }

            // 2. Importovat data
            for (const [tableName, rows] of Object.entries(data.tables)) {
                const table = this.db.table(tableName);
                if (table && Array.isArray(rows)) {
                    await table.bulkAdd(rows);
                }
            }
        });
    }
}

// Singleton helper
export const backupService = new BackupService();
