/**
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
                    change: 'same' as const,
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

    return {
        items: state.data || [],
        loading: state.status === 'loading',
        refresh: loadLeaderboard,
        error: state.error
    };
}
