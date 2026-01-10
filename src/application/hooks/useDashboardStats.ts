/**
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

    return {
        stats: state.data || { today: 0, week: 0, total: 0 },
        loading: state.status === 'loading',
        refresh: loadStats,
        error: state.error
    };
}
