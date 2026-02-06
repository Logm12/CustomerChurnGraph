/**
 * Simulation Page - Advanced campaign simulation with comparisons
 */
import { useState, useMemo } from 'react';
import {
    Card, Row, Col, Slider, InputNumber, Typography, Statistic, Space,
    Button, Divider, Table, Tooltip, Switch, Radio
} from 'antd';
import {
    DollarOutlined, RiseOutlined, FallOutlined, TeamOutlined,
    ThunderboltOutlined, CalculatorOutlined, LineChartOutlined,
    PlayCircleOutlined
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import { theme } from '../../config/theme';
import { useSimulation } from '../../hooks/useApi';
import './Simulation.css';

const { Title, Text, Paragraph } = Typography;

interface ScenarioResult {
    key: string;
    name: string;
    budget: number;
    targeted: number;
    conversions: number;
    revenue: number;
    cost: number;
    roi: number;
    roiPercent: number;
}

function SimulationPage() {
    const { budget, setBudget, simulation, loading } = useSimulation(200);

    // Advanced settings
    const [costPerContact, setCostPerContact] = useState(1.0);
    const [valuePerConversion, setValuePerConversion] = useState(100);
    const [showAdvanced, setShowAdvanced] = useState(false);
    const [comparisonMode, setComparisonMode] = useState<'single' | 'multi'>('single');

    // Multiple scenarios for comparison
    const [scenarios, setScenarios] = useState<number[]>([100, 200, 300, 421]);

    // Calculate scenario results
    const scenarioResults: ScenarioResult[] = useMemo(() => {
        const maxPersuadables = 421;
        return scenarios.map((b, i) => {
            const targeted = Math.min(b, maxPersuadables);
            const avgUplift = 0.025;
            const conversions = targeted * avgUplift;
            const revenue = conversions * valuePerConversion;
            const cost = targeted * costPerContact;
            const roi = revenue - cost;
            return {
                key: `scenario-${i}`,
                name: `Scenario ${i + 1}`,
                budget: b,
                targeted,
                conversions,
                revenue,
                cost,
                roi,
                roiPercent: cost > 0 ? (roi / cost) * 100 : 0,
            };
        });
    }, [scenarios, valuePerConversion, costPerContact]);

    // Best scenario
    const bestScenario = useMemo(() => {
        return scenarioResults.reduce((best, current) =>
            current.roi > best.roi ? current : best
            , scenarioResults[0]);
    }, [scenarioResults]);

    // Chart options for ROI curve
    const getROICurveOptions = () => {
        const budgets = Array.from({ length: 50 }, (_, i) => i * 10);
        const maxPersuadables = 421;

        const data = budgets.map(b => {
            const targeted = Math.min(b, maxPersuadables);
            const conversions = targeted * 0.025;
            const revenue = conversions * valuePerConversion;
            const cost = targeted * costPerContact;
            return revenue - cost;
        });

        return {
            tooltip: {
                trigger: 'axis',
                formatter: (params: any) => {
                    const point = params[0];
                    return `Budget: ${point.axisValue}<br/>ROI: $${point.value.toFixed(2)}`;
                },
            },
            xAxis: {
                type: 'category',
                data: budgets,
                name: 'Budget (customers)',
                nameLocation: 'center',
                nameGap: 30,
                axisLabel: { color: '#fff' },
                nameTextStyle: { color: '#fff' },
            },
            yAxis: {
                type: 'value',
                name: 'Expected ROI ($)',
                axisLabel: { color: '#fff' },
                nameTextStyle: { color: '#fff' },
                splitLine: { lineStyle: { color: '#303030' } },
            },
            series: [{
                type: 'line',
                data,
                smooth: true,
                lineStyle: { width: 3, color: theme.colors.primary },
                areaStyle: {
                    color: {
                        type: 'linear',
                        x: 0, y: 0, x2: 0, y2: 1,
                        colorStops: [
                            { offset: 0, color: 'rgba(24, 144, 255, 0.3)' },
                            { offset: 1, color: 'rgba(24, 144, 255, 0.05)' },
                        ],
                    },
                },
                markLine: {
                    data: [
                        { xAxis: budget, lineStyle: { color: theme.colors.success, width: 2, type: 'dashed' } },
                    ],
                    label: { formatter: `Current: ${budget}`, color: '#fff' },
                },
            }],
        };
    };

    // Comparison bar chart
    const getComparisonChartOptions = () => {
        return {
            tooltip: { trigger: 'axis' },
            legend: {
                data: ['Revenue', 'Cost', 'ROI'],
                textStyle: { color: '#fff' },
            },
            xAxis: {
                type: 'category',
                data: scenarioResults.map(s => s.name),
                axisLabel: { color: '#fff' },
            },
            yAxis: {
                type: 'value',
                axisLabel: { color: '#fff' },
                splitLine: { lineStyle: { color: '#303030' } },
            },
            series: [
                {
                    name: 'Revenue',
                    type: 'bar',
                    data: scenarioResults.map(s => s.revenue),
                    itemStyle: { color: theme.colors.success },
                },
                {
                    name: 'Cost',
                    type: 'bar',
                    data: scenarioResults.map(s => s.cost),
                    itemStyle: { color: theme.colors.warning },
                },
                {
                    name: 'ROI',
                    type: 'bar',
                    data: scenarioResults.map(s => s.roi),
                    itemStyle: { color: theme.colors.primary },
                },
            ],
        };
    };

    // Scenario table columns
    const scenarioColumns = [
        { title: 'Scenario', dataIndex: 'name', key: 'name' },
        { title: 'Budget', dataIndex: 'budget', key: 'budget' },
        { title: 'Targeted', dataIndex: 'targeted', key: 'targeted' },
        {
            title: 'Conversions', dataIndex: 'conversions', key: 'conversions',
            render: (v: number) => v.toFixed(1)
        },
        {
            title: 'Revenue', dataIndex: 'revenue', key: 'revenue',
            render: (v: number) => `$${v.toFixed(2)}`
        },
        {
            title: 'Cost', dataIndex: 'cost', key: 'cost',
            render: (v: number) => `$${v.toFixed(2)}`
        },
        {
            title: 'ROI', dataIndex: 'roi', key: 'roi',
            render: (v: number) => (
                <Text style={{ color: v >= 0 ? theme.colors.success : theme.colors.error }}>
                    ${v.toFixed(2)}
                </Text>
            )
        },
        {
            title: 'ROI %', dataIndex: 'roiPercent', key: 'roiPercent',
            render: (v: number) => `${v.toFixed(1)}%`
        },
    ];

    return (
        <div className="simulation-container">
            <Row gutter={[16, 16]}>
                {/* Left: Controls */}
                <Col xs={24} lg={10}>
                    <Card className="control-card" title={
                        <Space>
                            <CalculatorOutlined />
                            <span>Campaign Parameters</span>
                        </Space>
                    }>
                        <Space direction="vertical" style={{ width: '100%' }} size="large">
                            {/* Budget Slider */}
                            <div>
                                <Text strong style={{ color: theme.colors.textPrimary }}>
                                    Marketing Budget (# Customers)
                                </Text>
                                <Row gutter={16} align="middle" style={{ marginTop: 8 }}>
                                    <Col flex="auto">
                                        <Slider
                                            min={0}
                                            max={500}
                                            value={budget}
                                            onChange={setBudget}
                                            marks={{
                                                0: '0',
                                                100: '100',
                                                200: '200',
                                                300: '300',
                                                421: { label: <span style={{ color: theme.colors.success }}>Optimal</span> },
                                                500: '500',
                                            }}
                                        />
                                    </Col>
                                    <Col>
                                        <InputNumber
                                            min={0}
                                            max={500}
                                            value={budget}
                                            onChange={(v) => setBudget(v || 0)}
                                            style={{ width: 80 }}
                                        />
                                    </Col>
                                </Row>
                            </div>

                            {/* Advanced Settings Toggle */}
                            <div>
                                <Space>
                                    <Switch checked={showAdvanced} onChange={setShowAdvanced} />
                                    <Text style={{ color: theme.colors.textSecondary }}>Advanced Settings</Text>
                                </Space>
                            </div>

                            {showAdvanced && (
                                <>
                                    <Divider style={{ margin: '12px 0', borderColor: '#303030' }} />
                                    <Row gutter={16}>
                                        <Col span={12}>
                                            <Text style={{ color: theme.colors.textSecondary }}>Cost per Contact ($)</Text>
                                            <InputNumber
                                                value={costPerContact}
                                                onChange={(v) => setCostPerContact(v || 1)}
                                                min={0.1}
                                                step={0.1}
                                                style={{ width: '100%', marginTop: 8 }}
                                            />
                                        </Col>
                                        <Col span={12}>
                                            <Text style={{ color: theme.colors.textSecondary }}>Value per Conversion ($)</Text>
                                            <InputNumber
                                                value={valuePerConversion}
                                                onChange={(v) => setValuePerConversion(v || 100)}
                                                min={1}
                                                style={{ width: '100%', marginTop: 8 }}
                                            />
                                        </Col>
                                    </Row>
                                </>
                            )}

                            <Divider style={{ margin: '12px 0', borderColor: '#303030' }} />

                            {/* Results */}
                            <Row gutter={[16, 16]}>
                                <Col span={12}>
                                    <Statistic
                                        title={<Text style={{ color: theme.colors.textSecondary }}>Expected Conversions</Text>}
                                        value={simulation?.expected_conversions || 0}
                                        precision={1}
                                        valueStyle={{ color: theme.colors.success }}
                                        prefix={<ThunderboltOutlined />}
                                    />
                                </Col>
                                <Col span={12}>
                                    <Statistic
                                        title={<Text style={{ color: theme.colors.textSecondary }}>Expected Revenue</Text>}
                                        value={simulation?.expected_revenue || 0}
                                        precision={2}
                                        prefix={<DollarOutlined />}
                                        valueStyle={{ color: theme.colors.primary }}
                                    />
                                </Col>
                                <Col span={12}>
                                    <Statistic
                                        title={<Text style={{ color: theme.colors.textSecondary }}>Campaign Cost</Text>}
                                        value={simulation?.expected_cost || 0}
                                        precision={2}
                                        prefix={<DollarOutlined />}
                                        valueStyle={{ color: theme.colors.warning }}
                                    />
                                </Col>
                                <Col span={12}>
                                    <Statistic
                                        title={<Text style={{ color: theme.colors.textSecondary }}>Net ROI</Text>}
                                        value={simulation?.expected_roi || 0}
                                        precision={2}
                                        prefix={simulation?.expected_roi && simulation.expected_roi >= 0 ? <RiseOutlined /> : <FallOutlined />}
                                        valueStyle={{ color: (simulation?.expected_roi || 0) >= 0 ? theme.colors.success : theme.colors.error }}
                                    />
                                </Col>
                            </Row>
                        </Space>
                    </Card>

                    {/* Comparison Mode */}
                    <Card className="control-card" style={{ marginTop: 16 }} title={
                        <Space>
                            <LineChartOutlined />
                            <span>View Mode</span>
                        </Space>
                    }>
                        <Radio.Group value={comparisonMode} onChange={e => setComparisonMode(e.target.value)}>
                            <Radio.Button value="single">Single Budget</Radio.Button>
                            <Radio.Button value="multi">Compare Scenarios</Radio.Button>
                        </Radio.Group>
                    </Card>
                </Col>

                {/* Right: Charts */}
                <Col xs={24} lg={14}>
                    {comparisonMode === 'single' ? (
                        <Card className="chart-card" title={
                            <Space>
                                <LineChartOutlined />
                                <span>ROI Optimization Curve</span>
                            </Space>
                        }>
                            <ReactECharts option={getROICurveOptions()} style={{ height: 400 }} />
                            <Paragraph style={{ color: theme.colors.textMuted, marginTop: 16 }}>
                                The green dashed line shows your current budget selection.
                                The optimal point is at 421 customers (all Persuadables).
                            </Paragraph>
                        </Card>
                    ) : (
                        <>
                            <Card className="chart-card" title="Scenario Comparison">
                                <ReactECharts option={getComparisonChartOptions()} style={{ height: 300 }} />
                            </Card>
                            <Card className="chart-card" style={{ marginTop: 16 }} title="Scenario Details">
                                <Table
                                    columns={scenarioColumns}
                                    dataSource={scenarioResults}
                                    pagination={false}
                                    size="small"
                                    rowClassName={(record) => record.key === bestScenario.key ? 'best-scenario-row' : ''}
                                />
                                <Text style={{ color: theme.colors.success, marginTop: 16, display: 'block' }}>
                                    <ThunderboltOutlined /> Best scenario: {bestScenario.name} with ROI of ${bestScenario.roi.toFixed(2)}
                                </Text>
                            </Card>
                        </>
                    )}
                </Col>
            </Row>
        </div>
    );
}

export default SimulationPage;
