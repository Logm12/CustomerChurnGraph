import axios from 'axios';

const API_BASE_URL = 'http://localhost:8100/api/v1';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Types - All exported interfaces
export interface CustomerFeatures {
    customer_id: string;
    f0: number;
    f1: number;
    f2: number;
    f3: number;
    f4: number;
    f5: number;
    f6: number;
    f7: number;
    f8: number;
    f9: number;
    f10: number;
    f11: number;
}

export interface CustomerAnalysisResult {
    customer_id: string;
    uplift_score: number;
    propensity_score: number;
    segment: string;
    recommended_action: string;
    action_description: string;
    priority: number;
}

export interface BatchAnalyzeResponse {
    total_customers: number;
    results: CustomerAnalysisResult[];
    segment_distribution: Record<string, number>;
    processing_time_ms: number;
}

export interface SegmentStats {
    count: number;
    percentage: number;
    avg_uplift: number;
    avg_propensity: number;
    action: string;
}

export interface DashboardStats {
    total_customers: number;
    segments: Record<string, SegmentStats>;
    model_info: Record<string, unknown>;
    roi_analysis: {
        incremental_roi: number;
        cost_savings: number;
        optimal_budget: number;
    };
}

export interface SimulationRequest {
    budget: number;
    cost_per_contact?: number;
    value_per_conversion?: number;
}

export interface SimulationResponse {
    budget: number;
    customers_targeted: number;
    expected_conversions: number;
    expected_revenue: number;
    expected_cost: number;
    expected_roi: number;
    comparison_vs_random: {
        random_roi: number;
        improvement: number;
        improvement_percent: number;
    };
}

export interface GraphNode {
    id: string;
    group: string;
}

export interface GraphLink {
    source: string;
    target: string;
    value: number;
}

export interface CausalGraphResponse {
    nodes: GraphNode[];
    links: GraphLink[];
}

export interface WhatIfRequest {
    base_customer: CustomerFeatures;
    modifications: Record<string, number>;
}

export interface WhatIfResponse {
    original_uplift: number;
    new_uplift: number;
    delta: number;
    applied_modifications: Record<string, number>;
}

// API Functions
export async function getDashboardStats(): Promise<DashboardStats> {
    const response = await api.get('/dashboard/stats');
    return response.data;
}

export async function analyzeCustomers(customers: CustomerFeatures[]): Promise<BatchAnalyzeResponse> {
    const response = await api.post('/analyze', { customers });
    return response.data;
}

export async function simulateCampaign(request: SimulationRequest): Promise<SimulationResponse> {
    const response = await api.post('/simulate', request);
    return response.data;
}

export async function healthCheck(): Promise<{ status: string; models_loaded: boolean }> {
    const response = await api.get('/health');
    return response.data;
}

export async function getCausalGraph(): Promise<CausalGraphResponse> {
    const response = await api.get('/insights/causal-graph');
    return response.data;
}

export async function performWhatIf(request: WhatIfRequest): Promise<WhatIfResponse> {
    const response = await api.post('/insights/what-if', request);
    return response.data;
}

export default api;
