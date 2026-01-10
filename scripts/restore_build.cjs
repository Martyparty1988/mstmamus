const fs = require('fs');
const path = require('path');

const files = [
    {
        path: 'src/application/hooks/useDashboardStats.ts',
        content: `/**
 * Hook for loading dashboard statistics
 */
import { useState, useCallback, useEffect } from 'react';
import { getWorkRecordRepository } from '../../data/repositories/work-record.repository';
import { AsyncState, loadingState, successState, errorState } from '../types';

export interface DashboardStats {
  today: number;
  week: number;
  total: number;
}

export function useDashboardStats() {
  const [state, setState] = useState<AsyncState<DashboardStats>>(loadingState());

  const loadStats = useCallback(async () => {
      try {
        setState(loadingState());
        const repo = getWorkRecordRepository();
        const data = await repo.getDashboardStats();
        setState(successState(data));
      } catch (err) {
        setState(errorState(err instanceof Error ? err.message : String(err)));
      }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  return { ...state, refresh: loadStats };
}
`
    },
    {
        path: 'src/application/hooks/useLeaderboard.ts',
        content: `/**
 * Hook for loading leaderboard
 */
import { useState, useCallback, useEffect } from 'react';
import { getWorkRecordRepository } from '../../data/repositories/work-record.repository';
import { AsyncState, loadingState, successState, errorState } from '../types';

export interface LeaderboardItem {
  id: string; // userId
  name: string; // Will require user resolution? For now just userId
  score: number;
  rank: number;
  change: 'up' | 'down' | 'same';
  department: string;
  avatar?: string;
}

export function useLeaderboard(timeRange: 'today' | 'week' | 'month' = 'week') {
  const [state, setState] = useState<AsyncState<LeaderboardItem[]>>(loadingState());

  const loadLeaderboard = useCallback(async () => {
    try {
      setState(loadingState());
      const repo = getWorkRecordRepository();
      const stats = await repo.getLeaderboardStats(timeRange);
      
      // Mock data enrichment
      const items: LeaderboardItem[] = Object.entries(stats)
        .map(([userId, score]) => ({
            id: userId,
            name: userId.split('@')[0] || 'Uživatel',
            score,
            rank: 0,
            change: 'same',
            department: 'Montáže'
        }))
        .sort((a, b) => b.score - a.score)
        .map((item, index) => ({ ...item, rank: index + 1 }));

      setState(successState(items));
    } catch (err) {
      setState(errorState(err instanceof Error ? err.message : String(err)));
    }
  }, [timeRange]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  return { ...state, refresh: loadLeaderboard };
}
`
    },
    {
        path: 'src/application/services/index.ts',
        content: `export * from './backup.service';
export * from './export.service';
`
    }
];

files.forEach(file => {
    const absolutePath = path.resolve(process.cwd(), file.path);
    console.log('Restoring:', absolutePath);
    try {
        fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
        fs.writeFileSync(absolutePath, file.content);
        console.log('Success');
    } catch (err) {
        console.error('Failed:', err.message);
    }
});
