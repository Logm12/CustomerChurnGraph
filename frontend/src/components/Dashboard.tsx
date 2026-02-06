import { useState, useEffect } from 'react';
import { Row, Col, Card, Statistic, Typography, Spin, Alert, Slider, InputNumber, Space, Tag, Progress } from 'antd';
import {
    DollarOutlined,
    UserOutlined,
    RiseOutlined,
    FallOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined,
    WarningOutlined,
    ThunderboltOutlined,
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import type { DashboardStats, SimulationResponse } from '../services/api';
import { getDashboardStats, simulateCampaign } from '../services/api';
import './Dashboard.css';

const { Title, Text } = Typography;

// Segment colors
const SEGMENT_COLORS: Record<string, string> = {
    'Persuadables': '#52c41a',
    'Sure Things': '#1890ff',
    'Lost Causes': '#faad14',
    'Sleeping Dogs': '#ff4d4f',
};

const SEGMENT_ICONS: Record<string, React.ReactNode> = {
    'Persuadables': <ThunderboltOutlined />,
    'Sure Things': <CheckCircleOutlined />,
    'Lost Causes': <CloseCircleOutlined />,
    'Sleeping Dogs': <WarningOutlined />,
};

function Dashboard() {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [budget, setBudget] = useState(200);
    const [simulation, setSimulation] = useState<SimulationResponse | null>(null);
    const [simLoading, setSimLoading] = useState(false);

    // Fetch dashboard stats
    useEffect(() => {
        const fetchStats = async () => {
            try {
                setLoading(true);
                const data = await getDashboardStats();
                setStats(data);
                setError(null);
            } catch (err) {
                console.error('Failed to fetch stats:', err);
                setError('Backend không khả dụng. Vui lòng chạy server tại port 8100.');
                // Use mock data for demo
                setStats({
                    total_customers: 20000,
                    segments: {
                        'Persuadables': { count: 421, percentage: 2.1, avg_uplift: 0.025, avg_propensity: 0.15, action: 'TARGET' },
                        'Sure Things': { count: 0, percentage: 0, avg_uplift: 0.005, avg_propensity: 0.65, action: 'NONE' },
                        'Lost Causes': { count: 19551, percentage: 97.8, avg_uplift: 0.001, avg_propensity: 0.08, action: 'NONE' },
                        'Sleeping Dogs': { count: 28, percentage: 0.1, avg_uplift: -0.02, avg_propensity: 0.12, action: 'AVOID' },
                    },
                    model_info: { is_loaded: true, model_type: 'T-Learner' },
                    roi_analysis: { incremental_roi: 19122.80, cost_savings: 19579.00, optimal_budget: 421 },
                });
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    // Simulate campaign when budget changes
    useEffect(() => {
        const runSimulation = async () => {
            if (!stats) return;
            try {
                setSimLoading(true);
                const result = await simulateCampaign({ budget });
                setSimulation(result);
            } catch (err) {
                // Mock simulation
                const persuadables = stats.segments['Persuadables']?.count || 421;
                const targeted = Math.min(budget, persuadables);
                const avgUplift = 0.025;
                const conversions = targeted * avgUplift;
                const revenue = conversions * 100;
                const cost = targeted * 1;
                setSimulation({
                    budget,
                    customers_targeted: targeted,
                    expected_conversions: conversions,
                    expected_revenue: revenue,
                    expected_cost: cost,
                    expected_roi: revenue - cost,
                    comparison_vs_random: {
                        random_roi: (budget * 0.002 * 100) - budget,
                        improvement: (revenue - cost) - ((budget * 0.002 * 100) - budget),
                        improvement_percent: 0,
                    },
                });
            } finally {
                setSimLoading(false);
            }
        };
        runSimulation();
    }, [budget, stats]);

    // Pie chart options
    const getPieChartOptions = () => {
        if (!stats) return {};

        const data = Object.entries(stats.segments)
            .filter(([_, v]) => v.count > 0)
            .map(([name, value]) => ({
                name,
                value: value.count,
                itemStyle: { color: SEGMENT_COLORS[name] },
            }));

        return {
            tooltip: {
                trigger: 'item',
                formatter: '{b}: {c} ({d}%)',
            },
            legend: {
                orient: 'vertical',
                right: 10,
                top: 'center',
                textStyle: { color: '#fff' },
            },
            series: [{
                type: 'pie',
                radius: ['40%', '70%'],
                center: ['40%', '50%'],
                avoidLabelOverlap: false,
                itemStyle: {
                    borderRadius: 10,
                    borderColor: '#1a1a1a',
                    borderWidth: 2,
                },
                label: {
                    show: false,
                },
                emphasis: {
                    label: {
                        show: true,
                        fontSize: 16,
                        fontWeight: 'bold',
                        color: '#fff',
                    },
                },
                data,
            }],
        };
    };

    // ROI comparison bar chart
    const getROIChartOptions = () => {
        if (!simulation) return {};

        return {
            tooltip: { trigger: 'axis' },
            xAxis: {
                type: 'category',
                data: ['AI Targeting', 'Random Targeting'],
                axisLabel: { color: '#fff' },
            },
            yAxis: {
                type: 'value',
                name: 'ROI ($)',
                axisLabel: { color: '#fff' },
                nameTextStyle: { color: '#fff' },
            },
            series: [{
                type: 'bar',
                data: [
                    { value: simulation.expected_roi, itemStyle: { color: '#52c41a' } },
                    { value: simulation.comparison_vs_random.random_roi, itemStyle: { color: '#faad14' } },
                ],
                barWidth: '50%',
            }],
        };
    };

    if (loading) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', padding: 48 }}>
                <Spin size="large" tip="Loading Dashboard..." />
            </div>
        );
    }

    return (
        <div className="dashboard-container">
            {error && (
                <Alert
                    message="Demo Mode"
                    description={error}
                    type="warning"
                    showIcon
                    closable
                    style={{ marginBottom: 16 }}
                />
            )}

            {/* Top Stats Cards */}
            <Row gutter={[16, 16]}>
                <Col xs={24} sm={12} lg={6}>
                    <Card className="stat-card stat-card-blue">
                        <Statistic
                            title={<Text style={{ color: 'rgba(255,255,255,0.85)' }}>Total Customers</Text>}
                            value={stats?.total_customers || 0}
                            prefix={<UserOutlined />}
                            valueStyle={{ color: '#1890ff' }}
                        />
                    </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                    <Card className="stat-card stat-card-green">
                        <Statistic
                            title={<Text style={{ color: 'rgba(255,255,255,0.85)' }}>Persuadables</Text>}
                            value={stats?.segments['Persuadables']?.count || 0}
                            prefix={<ThunderboltOutlined />}
                            suffix={<Tag color="green">Target</Tag>}
                            valueStyle={{ color: '#52c41a' }}
                        />
                    </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                    <Card className="stat-card stat-card-gold">
                        <Statistic
                            title={<Text style={{ color: 'rgba(255,255,255,0.85)' }}>Incremental ROI</Text>}
                            value={stats?.roi_analysis.incremental_roi || 0}
                            precision={2}
                            prefix={<DollarOutlined />}
                            valueStyle={{ color: '#faad14' }}
                        />
                    </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                    <Card className="stat-card stat-card-cyan">
                        <Statistic
                            title={<Text style={{ color: 'rgba(255,255,255,0.85)' }}>Cost Savings</Text>}
                            value={stats?.roi_analysis.cost_savings || 0}
                            precision={2}
                            prefix={<RiseOutlined />}
                            valueStyle={{ color: '#13c2c2' }}
                        />
                    </Card>
                </Col>
            </Row>

            {/* Charts Row */}
            <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
                <Col xs={24} lg={12}>
                    <Card
                        title={<Title level={5} style={{ color: '#fff', margin: 0 }}>Customer Segmentation</Title>}
                        className="chart-card"
                    >
                        <ReactECharts option={getPieChartOptions()} style={{ height: 300 }} />
                    </Card>
                </Col>
                <Col xs={24} lg={12}>
                    <Card
                        title={<Title level={5} style={{ color: '#fff', margin: 0 }}>ROI Comparison</Title>}
                        className="chart-card"
                    >
                        <ReactECharts option={getROIChartOptions()} style={{ height: 300 }} />
                    </Card>
                </Col>
            </Row>

            {/* Budget Simulation */}
            <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
                <Col span={24}>
                    <Card
                        title={<Title level={5} style={{ color: '#fff', margin: 0 }}>Marketing Budget Simulation</Title>}
                        className="simulation-card"
                    >
                        <Row gutter={24} align="middle">
                            <Col xs={24} md={12}>
                                <Space direction="vertical" style={{ width: '100%' }}>
                                    <Text style={{ color: 'rgba(255,255,255,0.85)' }}>Budget (Number of Customers to Target)</Text>
                                    <Slider
                                        min={0}
                                        max={500}
                                        value={budget}
                                        onChange={setBudget}
                                        tooltip={{ formatter: (value) => `${value} customers` }}
                                        marks={{
                                            0: '0',
                                            100: '100',
                                            200: '200',
                                            300: '300',
                                            421: { label: <span style={{ color: '#52c41a' }}>Max</span>, style: { color: '#52c41a' } },
                                            500: '500',
                                        }}
                                    />
                                    <Space>
                                        <Text style={{ color: 'rgba(255,255,255,0.65)' }}>Target:</Text>
                                        <InputNumber
                                            min={0}
                                            max={500}
                                            value={budget}
                                            onChange={(v) => setBudget(v || 0)}
                                            style={{ width: 100 }}
                                        />
                                        <Text style={{ color: 'rgba(255,255,255,0.65)' }}>customers</Text>
                                    </Space>
                                </Space>
                            </Col>
                            <Col xs={24} md={12}>
                                {simLoading ? (
                                    <Spin />
                                ) : simulation && (
                                    <Row gutter={16}>
                                        <Col span={8}>
                                            <Statistic
                                                title={<Text style={{ color: 'rgba(255,255,255,0.65)' }}>Expected Conversions</Text>}
                                                value={simulation.expected_conversions}
                                                precision={1}
                                                valueStyle={{ color: '#52c41a' }}
                                            />
                                        </Col>
                                        <Col span={8}>
                                            <Statistic
                                                title={<Text style={{ color: 'rgba(255,255,255,0.65)' }}>Expected ROI</Text>}
                                                value={simulation.expected_roi}
                                                precision={2}
                                                prefix="$"
                                                valueStyle={{ color: '#1890ff' }}
                                            />
                                        </Col>
                                        <Col span={8}>
                                            <Statistic
                                                title={<Text style={{ color: 'rgba(255,255,255,0.65)' }}>vs Random</Text>}
                                                value={simulation.comparison_vs_random.improvement}
                                                precision={2}
                                                prefix={simulation.comparison_vs_random.improvement >= 0 ? <RiseOutlined /> : <FallOutlined />}
                                                valueStyle={{ color: simulation.comparison_vs_random.improvement >= 0 ? '#52c41a' : '#ff4d4f' }}
                                            />
                                        </Col>
                                    </Row>
                                )}
                            </Col>
                        </Row>
                    </Card>
                </Col>
            </Row>

            {/* Segment Details */}
            <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
                {stats && Object.entries(stats.segments).map(([name, segment]) => (
                    <Col xs={24} sm={12} lg={6} key={name}>
                        <Card className="segment-card" style={{ borderLeft: `4px solid ${SEGMENT_COLORS[name]}` }}>
                            <Space direction="vertical" style={{ width: '100%' }}>
                                <Space>
                                    <span style={{ color: SEGMENT_COLORS[name], fontSize: 20 }}>
                                        {SEGMENT_ICONS[name]}
                                    </span>
                                    <Text strong style={{ color: '#fff' }}>{name}</Text>
                                </Space>
                                <Text style={{ color: 'rgba(255,255,255,0.65)' }}>
                                    {segment.count.toLocaleString()} customers ({segment.percentage}%)
                                </Text>
                                <Progress
                                    percent={segment.percentage}
                                    strokeColor={SEGMENT_COLORS[name]}
                                    trailColor="#303030"
                                    showInfo={false}
                                />
                                <Tag color={segment.action === 'TARGET' ? 'green' : segment.action === 'AVOID' ? 'red' : 'default'}>
                                    {segment.action}
                                </Tag>
                            </Space>
                        </Card>
                    </Col>
                ))}
            </Row>
        </div>
    );
}

export default Dashboard;
