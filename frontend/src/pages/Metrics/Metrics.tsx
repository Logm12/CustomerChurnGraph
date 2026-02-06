/**
 * Metrics Page - Model performance, accuracy, latency, and evaluation metrics
 */
import { useState, useEffect, useMemo } from 'react';
import {
    Card, Row, Col, Typography, Statistic, Progress, Table, Tag, Space,
    Badge, Tooltip, Divider
} from 'antd';
import {
    DashboardOutlined, ClockCircleOutlined, AimOutlined, ThunderboltOutlined,
    CheckCircleOutlined, LineChartOutlined, BarChartOutlined, SyncOutlined,
    DatabaseOutlined, RocketOutlined
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import { theme } from '../../config/theme';
import { useBackendHealth, usePolling } from '../../hooks/useApi';
import './Metrics.css';

const { Title, Text, Paragraph } = Typography;

// Mock metrics data
const metricsData = {
    model: {
        type: 'T-Learner',
        version: '1.0.0',
        trainedOn: '2026-01-11',
        samples: 80000,
        features: 12,
    },
    performance: {
        qiniCoefficient: 33.7873,
        auc: 0.682,
        precision: 0.78,
        recall: 0.65,
        f1Score: 0.71,
    },
    inference: {
        avgLatencyMs: 12.5,
        p50LatencyMs: 10.2,
        p95LatencyMs: 28.4,
        p99LatencyMs: 45.1,
        throughput: 1250, // requests per second
        lastUpdated: new Date().toISOString(),
    },
    decileMetrics: [
        { decile: 1, uplift: 0.045, cumConversions: 45, cumTreated: 1000, qiniValue: 35.2 },
        { decile: 2, uplift: 0.032, cumConversions: 77, cumTreated: 2000, qiniValue: 57.4 },
        { decile: 3, uplift: 0.025, cumConversions: 102, cumTreated: 3000, qiniValue: 72.1 },
        { decile: 4, uplift: 0.018, cumConversions: 120, cumTreated: 4000, qiniValue: 80.5 },
        { decile: 5, uplift: 0.012, cumConversions: 132, cumTreated: 5000, qiniValue: 82.3 },
        { decile: 6, uplift: 0.008, cumConversions: 140, cumTreated: 6000, qiniValue: 80.1 },
        { decile: 7, uplift: 0.004, cumConversions: 144, cumTreated: 7000, qiniValue: 74.2 },
        { decile: 8, uplift: 0.001, cumConversions: 145, cumTreated: 8000, qiniValue: 65.1 },
        { decile: 9, uplift: -0.002, cumConversions: 143, cumTreated: 9000, qiniValue: 53.2 },
        { decile: 10, uplift: -0.008, cumConversions: 135, cumTreated: 10000, qiniValue: 35.0 },
    ],
    latencyHistory: Array.from({ length: 60 }, (_, i) => ({
        time: new Date(Date.now() - (59 - i) * 1000).toLocaleTimeString(),
        latency: 10 + Math.random() * 15,
    })),
};

function MetricsPage() {
    const { isConnected, modelsLoaded, lastCheck } = useBackendHealth();
    const [latencyHistory, setLatencyHistory] = useState(metricsData.latencyHistory);
    const [currentTime, setCurrentTime] = useState(new Date());

    // Simulate real-time latency updates
    useEffect(() => {
        const interval = setInterval(() => {
            setLatencyHistory(prev => {
                const newEntry = {
                    time: new Date().toLocaleTimeString(),
                    latency: 10 + Math.random() * 15,
                };
                return [...prev.slice(1), newEntry];
            });
            setCurrentTime(new Date());
        }, 1000);

        return () => clearInterval(interval);
    }, []);

    // Qini Curve Chart
    const getQiniChartOptions = () => {
        const data = metricsData.decileMetrics;
        return {
            tooltip: { trigger: 'axis' },
            legend: {
                data: ['Qini Curve', 'Random'],
                textStyle: { color: '#fff' },
            },
            xAxis: {
                type: 'category',
                data: data.map(d => `${d.decile * 10}%`),
                name: 'Population Targeted',
                axisLabel: { color: '#fff' },
                nameTextStyle: { color: '#fff' },
            },
            yAxis: {
                type: 'value',
                name: 'Qini Value',
                axisLabel: { color: '#fff' },
                nameTextStyle: { color: '#fff' },
                splitLine: { lineStyle: { color: '#303030' } },
            },
            series: [
                {
                    name: 'Qini Curve',
                    type: 'line',
                    data: data.map(d => d.qiniValue),
                    smooth: true,
                    lineStyle: { width: 3, color: theme.colors.success },
                    areaStyle: {
                        color: {
                            type: 'linear',
                            x: 0, y: 0, x2: 0, y2: 1,
                            colorStops: [
                                { offset: 0, color: 'rgba(82, 196, 26, 0.3)' },
                                { offset: 1, color: 'rgba(82, 196, 26, 0.05)' },
                            ],
                        },
                    },
                },
                {
                    name: 'Random',
                    type: 'line',
                    data: data.map((_, i) => (i + 1) * 3.5),
                    lineStyle: { type: 'dashed', color: theme.colors.textMuted },
                },
            ],
        };
    };

    // Real-time Latency Chart
    const getLatencyChartOptions = () => {
        return {
            tooltip: { trigger: 'axis' },
            xAxis: {
                type: 'category',
                data: latencyHistory.map(d => d.time),
                axisLabel: {
                    color: '#fff',
                    interval: 9,
                    rotate: 45,
                },
            },
            yAxis: {
                type: 'value',
                name: 'Latency (ms)',
                min: 0,
                max: 50,
                axisLabel: { color: '#fff' },
                nameTextStyle: { color: '#fff' },
                splitLine: { lineStyle: { color: '#303030' } },
            },
            series: [{
                type: 'line',
                data: latencyHistory.map(d => d.latency),
                smooth: true,
                showSymbol: false,
                lineStyle: { width: 2, color: theme.colors.primary },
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
            }],
        };
    };

    // Decile table columns
    const decileColumns = [
        { title: 'Decile', dataIndex: 'decile', key: 'decile' },
        {
            title: 'Avg Uplift',
            dataIndex: 'uplift',
            key: 'uplift',
            render: (v: number) => (
                <Text style={{ color: v >= 0 ? theme.colors.success : theme.colors.error }}>
                    {(v * 100).toFixed(2)}%
                </Text>
            ),
        },
        { title: 'Cum. Conversions', dataIndex: 'cumConversions', key: 'cumConversions' },
        { title: 'Cum. Treated', dataIndex: 'cumTreated', key: 'cumTreated' },
        {
            title: 'Qini Value',
            dataIndex: 'qiniValue',
            key: 'qiniValue',
            render: (v: number) => v.toFixed(2),
        },
    ];

    return (
        <div className="metrics-container">
            {/* Status Bar */}
            <Card className="status-bar" size="small">
                <Row justify="space-between" align="middle">
                    <Space size="large">
                        <Badge
                            status={isConnected ? 'success' : 'error'}
                            text={<Text style={{ color: theme.colors.textSecondary }}>Backend</Text>}
                        />
                        <Badge
                            status={modelsLoaded ? 'success' : 'warning'}
                            text={<Text style={{ color: theme.colors.textSecondary }}>Model</Text>}
                        />
                        <SyncOutlined spin style={{ color: theme.colors.success }} />
                        <Text style={{ color: theme.colors.textMuted }}>Real-time updates active</Text>
                    </Space>
                    <Text style={{ color: theme.colors.textMuted }}>
                        Last update: {currentTime.toLocaleTimeString()}
                    </Text>
                </Row>
            </Card>

            {/* Model Info & Key Metrics */}
            <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
                <Col xs={24} md={6}>
                    <Card className="metric-card metric-card-primary">
                        <Statistic
                            title={<Text style={{ color: theme.colors.textSecondary }}>Qini Coefficient</Text>}
                            value={metricsData.performance.qiniCoefficient}
                            precision={2}
                            prefix={<AimOutlined />}
                            valueStyle={{ color: theme.colors.success }}
                        />
                        <Tooltip title="Higher is better. Measures uplift model quality.">
                            <Tag color="green" style={{ marginTop: 8 }}>Excellent</Tag>
                        </Tooltip>
                    </Card>
                </Col>
                <Col xs={24} md={6}>
                    <Card className="metric-card metric-card-blue">
                        <Statistic
                            title={<Text style={{ color: theme.colors.textSecondary }}>Avg Latency</Text>}
                            value={metricsData.inference.avgLatencyMs}
                            precision={1}
                            suffix="ms"
                            prefix={<ClockCircleOutlined />}
                            valueStyle={{ color: theme.colors.primary }}
                        />
                        <Progress
                            percent={100 - (metricsData.inference.avgLatencyMs / 50 * 100)}
                            size="small"
                            showInfo={false}
                            strokeColor={theme.colors.primary}
                            trailColor="#303030"
                            style={{ marginTop: 8 }}
                        />
                    </Card>
                </Col>
                <Col xs={24} md={6}>
                    <Card className="metric-card metric-card-green">
                        <Statistic
                            title={<Text style={{ color: theme.colors.textSecondary }}>Throughput</Text>}
                            value={metricsData.inference.throughput}
                            suffix="req/s"
                            prefix={<RocketOutlined />}
                            valueStyle={{ color: theme.colors.success }}
                        />
                    </Card>
                </Col>
                <Col xs={24} md={6}>
                    <Card className="metric-card metric-card-cyan">
                        <Statistic
                            title={<Text style={{ color: theme.colors.textSecondary }}>AUC Score</Text>}
                            value={metricsData.performance.auc}
                            precision={3}
                            prefix={<BarChartOutlined />}
                            valueStyle={{ color: theme.colors.info }}
                        />
                    </Card>
                </Col>
            </Row>

            {/* Charts */}
            <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
                <Col xs={24} lg={12}>
                    <Card
                        className="chart-card"
                        title={
                            <Space>
                                <LineChartOutlined />
                                <span>Qini Curve</span>
                                <Tag color="green">Uplift Quality</Tag>
                            </Space>
                        }
                    >
                        <ReactECharts option={getQiniChartOptions()} style={{ height: 300 }} />
                        <Paragraph style={{ color: theme.colors.textMuted, marginTop: 8 }}>
                            Area above random line indicates model's ability to identify high-uplift customers.
                        </Paragraph>
                    </Card>
                </Col>
                <Col xs={24} lg={12}>
                    <Card
                        className="chart-card"
                        title={
                            <Space>
                                <SyncOutlined spin />
                                <span>Real-time Latency</span>
                                <Tag color="blue">Live</Tag>
                            </Space>
                        }
                    >
                        <ReactECharts option={getLatencyChartOptions()} style={{ height: 300 }} />
                        <Row gutter={16} style={{ marginTop: 16 }}>
                            <Col span={8}>
                                <Text style={{ color: theme.colors.textMuted }}>P50:</Text>
                                <Text strong style={{ marginLeft: 8 }}>{metricsData.inference.p50LatencyMs}ms</Text>
                            </Col>
                            <Col span={8}>
                                <Text style={{ color: theme.colors.textMuted }}>P95:</Text>
                                <Text strong style={{ marginLeft: 8 }}>{metricsData.inference.p95LatencyMs}ms</Text>
                            </Col>
                            <Col span={8}>
                                <Text style={{ color: theme.colors.textMuted }}>P99:</Text>
                                <Text strong style={{ marginLeft: 8 }}>{metricsData.inference.p99LatencyMs}ms</Text>
                            </Col>
                        </Row>
                    </Card>
                </Col>
            </Row>

            {/* Model Details & Decile Analysis */}
            <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
                <Col xs={24} lg={8}>
                    <Card className="detail-card" title={
                        <Space><DatabaseOutlined /><span>Model Details</span></Space>
                    }>
                        <Space direction="vertical" style={{ width: '100%' }}>
                            <Row justify="space-between">
                                <Text style={{ color: theme.colors.textMuted }}>Type</Text>
                                <Tag color="blue">{metricsData.model.type}</Tag>
                            </Row>
                            <Row justify="space-between">
                                <Text style={{ color: theme.colors.textMuted }}>Version</Text>
                                <Text>{metricsData.model.version}</Text>
                            </Row>
                            <Row justify="space-between">
                                <Text style={{ color: theme.colors.textMuted }}>Trained On</Text>
                                <Text>{metricsData.model.trainedOn}</Text>
                            </Row>
                            <Row justify="space-between">
                                <Text style={{ color: theme.colors.textMuted }}>Training Samples</Text>
                                <Text>{metricsData.model.samples.toLocaleString()}</Text>
                            </Row>
                            <Row justify="space-between">
                                <Text style={{ color: theme.colors.textMuted }}>Features</Text>
                                <Text>{metricsData.model.features}</Text>
                            </Row>
                            <Divider style={{ margin: '12px 0', borderColor: '#303030' }} />
                            <Row justify="space-between">
                                <Text style={{ color: theme.colors.textMuted }}>Precision</Text>
                                <Text style={{ color: theme.colors.success }}>{(metricsData.performance.precision * 100).toFixed(1)}%</Text>
                            </Row>
                            <Row justify="space-between">
                                <Text style={{ color: theme.colors.textMuted }}>Recall</Text>
                                <Text style={{ color: theme.colors.primary }}>{(metricsData.performance.recall * 100).toFixed(1)}%</Text>
                            </Row>
                            <Row justify="space-between">
                                <Text style={{ color: theme.colors.textMuted }}>F1 Score</Text>
                                <Text style={{ color: theme.colors.info }}>{(metricsData.performance.f1Score * 100).toFixed(1)}%</Text>
                            </Row>
                        </Space>
                    </Card>
                </Col>
                <Col xs={24} lg={16}>
                    <Card className="detail-card" title={
                        <Space><BarChartOutlined /><span>Decile Analysis</span></Space>
                    }>
                        <Table
                            columns={decileColumns}
                            dataSource={metricsData.decileMetrics.map(d => ({ ...d, key: d.decile }))}
                            pagination={false}
                            size="small"
                            scroll={{ x: 500 }}
                        />
                    </Card>
                </Col>
            </Row>
        </div>
    );
}

export default MetricsPage;
