/**
 * Causal Insights Page
 * 
 * Provides interactive visualization of causal relationships between customer features
 * and their retention/churn outcomes. Allows for "What-If" scenario planning.
 */
import { useEffect, useState, useRef, useCallback } from 'react';
import { Row, Col, Typography, Spin, Form, InputNumber, Button, Statistic, Alert, Card, Divider, Collapse, Tag } from 'antd';
import ForceGraph2D from 'react-force-graph-2d';
import {
    getCausalGraph,
    performWhatIf,
    type CausalGraphResponse,
    type WhatIfResponse,
    type CustomerFeatures
} from '../../services/api';
import {
    ArrowUpOutlined,
    ArrowDownOutlined,
    ReloadOutlined,
    ExperimentOutlined,
    InfoCircleOutlined,
    QuestionCircleOutlined
} from '@ant-design/icons';

const { Title, Text, Paragraph } = Typography;
const { Panel } = Collapse;

// Base Customer Profile for Simulation Defaults
const DEFAULT_CUSTOMER_PROFILE: CustomerFeatures = {
    customer_id: "BS_TEST_001",
    f0: 0.5, f1: -0.2, f2: 1.0, f3: 0.0, f4: -0.5, f5: 0.8,
    f6: 2, f7: 5, f8: 3, f9: 1, f10: 7, f11: 4
};

const CausalInsights = () => {
    // Graph Data State
    const [graphData, setGraphData] = useState<CausalGraphResponse | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);

    // Simulation State
    const [isSimulating, setIsSimulating] = useState(false);
    const [simulationResult, setSimulationResult] = useState<WhatIfResponse | null>(null);

    // UI Refs
    const [form] = Form.useForm();
    const graphRef = useRef<any>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [dimensions, setDimensions] = useState({ width: 800, height: 600 });

    // Handle Resize for Graph
    useEffect(() => {
        const updateDimensions = () => {
            if (containerRef.current) {
                setDimensions({
                    width: containerRef.current.offsetWidth,
                    height: 520 // Fixed height
                });
            }
        };

        window.addEventListener('resize', updateDimensions);
        updateDimensions();

        return () => window.removeEventListener('resize', updateDimensions);
    }, []);

    // Initial Data Load
    useEffect(() => {
        fetchGraphData();
    }, []);

    const fetchGraphData = async () => {
        setIsLoading(true);
        try {
            const data = await getCausalGraph();
            setGraphData(data);
            // Run initial simulation with default values
            runSimulation({});
        } catch (err) {
            setLoadError("Unable to retrieve causal structure. Please ensure the analysis pipeline has completed.");
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const runSimulation = async (values: any) => {
        setIsSimulating(true);
        try {
            // Filter only valid numeric inputs
            const modifications: Record<string, number> = {};
            Object.keys(values).forEach(key => {
                if (values[key] !== undefined && values[key] !== null) {
                    modifications[key] = Number(values[key]);
                }
            });

            const result = await performWhatIf({
                base_customer: DEFAULT_CUSTOMER_PROFILE,
                modifications
            });
            setSimulationResult(result);
        } catch (err) {
            console.error("Simulation Execution Failed", err);
        } finally {
            setIsSimulating(false);
        }
    };

    // Graph Styling
    const getNodeColor = useCallback((node: any) => {
        switch (node.group) {
            case 'target': return '#ef4444'; // Red for Outcome
            case 'treatment': return '#22c55e'; // Green for Intervention
            default: return '#6366f1'; // Blue for Features
        }
    }, []);

    return (
        <div style={{ padding: '8px 0' }}>
            {/* Page Title & Intro */}
            <div style={{ marginBottom: 32 }}>
                <Title level={2} style={{
                    margin: 0,
                    background: 'linear-gradient(90deg, #00e5ff 0%, #6366f1 50%, #ff4dff 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                    fontWeight: 700,
                }}>
                    Causal Insights
                </Title>
                <Paragraph style={{ color: 'rgba(255,255,255,0.6)', marginTop: 8, maxWidth: 800 }}>
                    Explore the hidden cause-and-effect relationships driving customer retention.
                    Use the graph to visualize dependencies and the simulator to predict how changes in strategy affect uplift.
                </Paragraph>
            </div>

            <Row gutter={[24, 24]}>
                {/* Visualizer Column */}
                <Col xs={24} xl={16}>
                    <div className="glass-card" style={{ padding: 24, height: '100%', minHeight: 600 }}>
                        {/* Card Header */}
                        <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: 20,
                            paddingBottom: 16,
                            borderBottom: '1px solid rgba(100, 150, 255, 0.1)',
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <div style={{
                                    width: 40,
                                    height: 40,
                                    borderRadius: 12,
                                    background: 'linear-gradient(135deg, rgba(0, 229, 255, 0.2), rgba(99, 102, 241, 0.2))',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    border: '1px solid rgba(0, 229, 255, 0.3)',
                                }}>
                                    <span style={{ fontSize: 20 }}>🕸️</span>
                                </div>
                                <div>
                                    <Text strong style={{ fontSize: 16, display: 'block' }}>
                                        Causal Structure
                                    </Text>
                                    <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12 }}>
                                        Feature Dependencies
                                    </Text>
                                </div>
                            </div>
                            <Button
                                icon={<ReloadOutlined />}
                                onClick={() => { fetchGraphData(); if (graphRef.current) graphRef.current.zoomToFit(400); }}
                                style={{
                                    background: 'rgba(99, 102, 241, 0.15)',
                                    border: '1px solid rgba(99, 102, 241, 0.3)',
                                    color: '#fff',
                                }}
                            >
                                Reset
                            </Button>
                        </div>

                        {/* Graph Canvas */}
                        <div
                            ref={containerRef}
                            style={{
                                height: 520,
                                borderRadius: 16,
                                background: 'rgba(10, 15, 30, 0.6)',
                                border: '1px solid rgba(100, 150, 255, 0.1)',
                                overflow: 'hidden',
                                position: 'relative',
                            }}
                        >
                            {isLoading ? (
                                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                                    <Spin size="large" tip="Analyzing dependencies..." />
                                </div>
                            ) : loadError ? (
                                <Alert message="Error" description={loadError} type="error" showIcon style={{ margin: 20 }} />
                            ) : graphData ? (
                                <ForceGraph2D
                                    ref={graphRef}
                                    width={dimensions.width}
                                    height={dimensions.height}
                                    graphData={graphData}
                                    nodeLabel="id"
                                    nodeColor={getNodeColor}
                                    nodeRelSize={8}
                                    linkDirectionalParticles={2}
                                    linkDirectionalParticleSpeed={(d: any) => d.value * 0.005}
                                    onEngineStop={() => graphRef.current?.zoomToFit(400)}
                                    backgroundColor="transparent"
                                />
                            ) : (
                                <div style={{ padding: 24, textAlign: 'center', color: 'rgba(255,255,255,0.5)' }}>
                                    No structure data available.
                                </div>
                            )}
                        </div>

                        {/* Legend */}
                        <div style={{ display: 'flex', justifyContent: 'center', gap: 24, marginTop: 16 }}>
                            {[
                                { color: '#ef4444', label: 'Outcome (Target)' },
                                { color: '#22c55e', label: 'Intervention' },
                                { color: '#6366f1', label: 'Feature' }
                            ].map(item => (
                                <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: item.color, boxShadow: `0 0 10px ${item.color}66` }} />
                                    <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13 }}>{item.label}</Text>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Mechanism Explanation */}
                    <div className="glass-card" style={{ padding: 24, marginTop: 24 }}>
                        <Collapse ghost>
                            <Panel
                                header={
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                        <InfoCircleOutlined style={{ color: '#00e5ff' }} />
                                        <Text strong style={{ color: '#fff' }}>How It Works: Causal Discovery & T-Learners</Text>
                                    </div>
                                }
                                key="1"
                            >
                                <Paragraph style={{ color: 'rgba(255,255,255,0.7)' }}>
                                    <strong style={{ color: '#fff' }}>Causal Discovery (NOTEARS):</strong> Unlike standard correlation, this algorithm identifies
                                    directionality (A causes B). It builds the graph above showing which features directly influence retention.
                                </Paragraph>
                                <Paragraph style={{ color: 'rgba(255,255,255,0.7)' }}>
                                    <strong style={{ color: '#fff' }}>T-Learner (Two-Model Learner):</strong> We train two separate models:
                                    one for treated customers (received discount) and one for control (no discount).
                                    The "Uplift" is the difference between their predictions:
                                    <code style={{ background: 'rgba(255,255,255,0.1)', padding: '2px 6px', borderRadius: 4, marginLeft: 6 }}>
                                        Uplift = P(Buy | Treat) - P(Buy | Control)
                                    </code>.
                                </Paragraph>
                                <Divider style={{ borderColor: 'rgba(255,255,255,0.1)', margin: '16px 0' }} />
                                <Text strong style={{ color: '#fff', display: 'block', marginBottom: 8 }}>Strategic Segments:</Text>
                                <ul style={{ paddingLeft: 20, color: 'rgba(255,255,255,0.7)', margin: 0 }}>
                                    <li><strong style={{ color: '#22c55e' }}>Persuadables:</strong> Buy only if treated. High positive uplift. Target these.</li>
                                    <li><strong style={{ color: '#6366f1' }}>Sure Things:</strong> Buy regardless of treatment. Zero uplift. Do not disturb (waste of budget).</li>
                                    <li><strong style={{ color: '#ef4444' }}>Lost Causes:</strong> Churn regardless of treatment. Zero uplift. Do not target.</li>
                                    <li><strong style={{ color: '#fbbf24' }}>Sleeping Dogs:</strong> Churn <em>because</em> of treatment. Negative uplift. Avoid at all costs!</li>
                                </ul>
                            </Panel>
                        </Collapse>
                    </div>
                </Col>

                {/* Simulator Column */}
                <Col xs={24} xl={8}>
                    <div className="glass-card" style={{ padding: 24 }}>
                        {/* Card Header */}
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                            marginBottom: 20,
                            paddingBottom: 16,
                            borderBottom: '1px solid rgba(100, 150, 255, 0.1)',
                        }}>
                            <div style={{
                                width: 40,
                                height: 40,
                                borderRadius: 12,
                                background: 'linear-gradient(135deg, rgba(255, 77, 255, 0.2), rgba(239, 68, 68, 0.2))',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                border: '1px solid rgba(255, 77, 255, 0.3)',
                            }}>
                                <ExperimentOutlined style={{ fontSize: 20, color: '#ff4dff' }} />
                            </div>
                            <div>
                                <Text strong style={{ fontSize: 16, display: 'block' }}>
                                    Scenario Simulator
                                </Text>
                                <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12 }}>
                                    Counterfactual Analysis
                                </Text>
                            </div>
                        </div>

                        {/* Customer Context */}
                        <div style={{ marginBottom: 20 }}>
                            <Alert
                                message={
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <Text style={{ color: 'rgba(255,255,255,0.9)' }}>Profile: <strong>BS_TEST_001</strong></Text>
                                        <Tag color="purple">High Value</Tag>
                                    </div>
                                }
                                type="info"
                                style={{
                                    background: 'rgba(99, 102, 241, 0.1)',
                                    border: '1px solid rgba(99, 102, 241, 0.2)',
                                }}
                            />
                        </div>

                        {/* Segments Definition */}
                        <div style={{ marginBottom: 24 }}>
                            <Tag color="cyan">Price Sensitive</Tag>
                            <Tag color="orange">At Risk</Tag>
                            <div style={{ marginTop: 8 }}>
                                <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', display: 'block', lineHeight: 1.4 }}>
                                    * <strong>Price Sensitive</strong>: High F0 score, responds well to discounts.
                                    <br />
                                    * <strong>At Risk</strong>: Low Satisfaction (F2) + High Tenure (F3).
                                </Text>
                            </div>
                        </div>

                        {/* Results Dashboard */}
                        {simulationResult && (
                            <div style={{
                                marginBottom: 24,
                                padding: 20,
                                borderRadius: 16,
                                background: 'rgba(30, 40, 80, 0.4)',
                                border: '1px solid rgba(100, 150, 255, 0.15)',
                            }}>
                                <Row gutter={16}>
                                    <Col span={12}>
                                        <Statistic
                                            title={<Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12 }}>Baseline Uplift</Text>}
                                            value={simulationResult.original_uplift * 100}
                                            precision={2}
                                            suffix="%"
                                            valueStyle={{ color: 'rgba(255,255,255,0.7)', fontSize: 20 }}
                                        />
                                    </Col>
                                    <Col span={12}>
                                        <Statistic
                                            title={<Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12 }}>Predicted Uplift</Text>}
                                            value={simulationResult.new_uplift * 100}
                                            precision={2}
                                            suffix="%"
                                            valueStyle={{
                                                color: simulationResult.delta >= 0 ? '#22c55e' : '#ef4444',
                                                fontSize: 20,
                                                fontWeight: 700,
                                            }}
                                            prefix={simulationResult.delta >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
                                        />
                                    </Col>
                                </Row>
                                <Divider style={{ margin: '12px 0', borderColor: 'rgba(255,255,255,0.1)' }} />
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12 }}>Net Impact</Text>
                                    <Tag color={simulationResult.delta >= 0 ? 'success' : 'error'}>
                                        {simulationResult.delta >= 0 ? '+' : ''}{(simulationResult.delta * 100).toFixed(2)}%
                                    </Tag>
                                </div>
                            </div>
                        )}

                        {/* Controls */}
                        <Form
                            layout="vertical"
                            form={form}
                            onFinish={runSimulation}
                            initialValues={{ f0: 0.5, f1: -0.2, f2: 1.0, f3: 0.0 }}
                        >
                            <Row gutter={12}>
                                <Col span={12}>
                                    <Form.Item label={<Text style={{ color: 'rgba(255,255,255,0.8)' }}>Price Sensitivity</Text>} name="f0">
                                        <InputNumber step={0.1} style={{ width: '100%' }} />
                                    </Form.Item>
                                </Col>
                                <Col span={12}>
                                    <Form.Item label={<Text style={{ color: 'rgba(255,255,255,0.8)' }}>Purchase Freq</Text>} name="f1">
                                        <InputNumber step={0.1} style={{ width: '100%' }} />
                                    </Form.Item>
                                </Col>
                                <Col span={12}>
                                    <Form.Item label={<Text style={{ color: 'rgba(255,255,255,0.8)' }}>Satisfaction</Text>} name="f2">
                                        <InputNumber step={0.1} style={{ width: '100%' }} />
                                    </Form.Item>
                                </Col>
                                <Col span={12}>
                                    <Form.Item label={<Text style={{ color: 'rgba(255,255,255,0.8)' }}>Tenure</Text>} name="f3">
                                        <InputNumber step={0.1} style={{ width: '100%' }} />
                                    </Form.Item>
                                </Col>
                            </Row>

                            <Button
                                type="primary"
                                htmlType="submit"
                                loading={isSimulating}
                                block
                                size="large"
                                className="premium-button"
                                style={{ marginTop: 12, height: 48 }}
                            >
                                Simulate Scenario
                            </Button>
                        </Form>
                    </div>
                </Col>
            </Row>
        </div>
    );
};

export default CausalInsights;
