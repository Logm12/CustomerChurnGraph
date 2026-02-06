/**
 * Custom hooks for API calls with loading states and error handling
 */
import { useState, useCallback, useEffect, useRef } from 'react';
import type { DashboardStats, SimulationResponse, BatchAnalyzeResponse, CustomerFeatures } from '../services/api';
import { getDashboardStats, simulateCampaign, analyzeCustomers, healthCheck } from '../services/api';

// Generic async state hook
interface AsyncState<T> {
    data: T | null;
    loading: boolean;
    error: string | null;
}

export function useAsync<T>(
    asyncFn: () => Promise<T>,
    immediate = true
): AsyncState<T> & { execute: () => Promise<void>; reset: () => void } {
    const [state, setState] = useState<AsyncState<T>>({
        data: null,
        loading: immediate,
        error: null,
    });

    const execute = useCallback(async () => {
        setState(prev => ({ ...prev, loading: true, error: null }));
        try {
            const result = await asyncFn();
            setState({ data: result, loading: false, error: null });
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Unknown error';
            setState({ data: null, loading: false, error: message });
        }
    }, [asyncFn]);

    const reset = useCallback(() => {
        setState({ data: null, loading: false, error: null });
    }, []);

    useEffect(() => {
        if (immediate) {
            execute();
        }
    }, [immediate, execute]);

    return { ...state, execute, reset };
}

// Dashboard stats hook with mock fallback
export function useDashboardStats() {
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isDemo, setIsDemo] = useState(false);

    const mockStats: DashboardStats = {
        total_customers: 20000,
        segments: {
            'Persuadables': { count: 421, percentage: 2.1, avg_uplift: 0.025, avg_propensity: 0.15, action: 'TARGET' },
            'Sure Things': { count: 0, percentage: 0, avg_uplift: 0.005, avg_propensity: 0.65, action: 'NONE' },
            'Lost Causes': { count: 19551, percentage: 97.8, avg_uplift: 0.001, avg_propensity: 0.08, action: 'NONE' },
            'Sleeping Dogs': { count: 28, percentage: 0.1, avg_uplift: -0.02, avg_propensity: 0.12, action: 'AVOID' },
        },
        model_info: { is_loaded: true, model_type: 'T-Learner' },
        roi_analysis: { incremental_roi: 19122.80, cost_savings: 19579.00, optimal_budget: 421 },
    };

    const fetchStats = useCallback(async () => {
        setLoading(true);
        try {
            const data = await getDashboardStats();
            setStats(data);
            setIsDemo(false);
            setError(null);
        } catch (err) {
            setStats(mockStats);
            setIsDemo(true);
            setError('Backend unavailable - using demo data');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchStats();
    }, [fetchStats]);

    return { stats, loading, error, isDemo, refetch: fetchStats };
}

// Simulation hook
export function useSimulation(initialBudget = 200) {
    const [budget, setBudget] = useState(initialBudget);
    const [simulation, setSimulation] = useState<SimulationResponse | null>(null);
    const [loading, setLoading] = useState(false);

    const runSimulation = useCallback(async (targetBudget: number) => {
        setLoading(true);
        try {
            const result = await simulateCampaign({ budget: targetBudget });
            setSimulation(result);
        } catch (err) {
            // Mock simulation
            const targeted = Math.min(targetBudget, 421);
            const conversions = targeted * 0.025;
            const revenue = conversions * 100;
            const cost = targeted * 1;
            setSimulation({
                budget: targetBudget,
                customers_targeted: targeted,
                expected_conversions: conversions,
                expected_revenue: revenue,
                expected_cost: cost,
                expected_roi: revenue - cost,
                comparison_vs_random: {
                    random_roi: (targetBudget * 0.002 * 100) - targetBudget,
                    improvement: (revenue - cost) - ((targetBudget * 0.002 * 100) - targetBudget),
                    improvement_percent: 0,
                },
            });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        runSimulation(budget);
    }, [budget, runSimulation]);

    return { budget, setBudget, simulation, loading, runSimulation };
}

// Real-time polling hook
export function usePolling<T>(
    fetchFn: () => Promise<T>,
    intervalMs: number,
    enabled = true
): { data: T | null; loading: boolean; error: string | null } {
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    useEffect(() => {
        if (!enabled) return;

        const poll = async () => {
            try {
                const result = await fetchFn();
                setData(result);
                setError(null);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Polling failed');
            } finally {
                setLoading(false);
            }
        };

        poll();
        intervalRef.current = setInterval(poll, intervalMs);

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
        };
    }, [fetchFn, intervalMs, enabled]);

    return { data, loading, error };
}

// Backend health hook
export function useBackendHealth() {
    const [isConnected, setIsConnected] = useState(false);
    const [lastCheck, setLastCheck] = useState<Date | null>(null);
    const [modelsLoaded, setModelsLoaded] = useState(false);

    const checkHealth = useCallback(async () => {
        try {
            const health = await healthCheck();
            setIsConnected(true);
            setModelsLoaded(health.models_loaded);
            setLastCheck(new Date());
            return true;
        } catch {
            setIsConnected(false);
            setModelsLoaded(false);
            setLastCheck(new Date());
            return false;
        }
    }, []);

    useEffect(() => {
        checkHealth();
        const interval = setInterval(checkHealth, 30000); // Check every 30s
        return () => clearInterval(interval);
    }, [checkHealth]);

    return { isConnected, modelsLoaded, lastCheck, checkHealth };
}

// Customer analysis hook
export function useCustomerAnalysis() {
    const [results, setResults] = useState<BatchAnalyzeResponse | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const analyze = useCallback(async (customers: CustomerFeatures[]) => {
        setLoading(true);
        setError(null);
        try {
            const data = await analyzeCustomers(customers);
            setResults(data);
            return data;
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Analysis failed';
            setError(message);
            return null;
        } finally {
            setLoading(false);
        }
    }, []);

    return { results, loading, error, analyze };
}
