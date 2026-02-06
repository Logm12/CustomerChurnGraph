/**
 * Glossary Page - Premium UI
 * Technical Term Definitions with Searchable Grid
 */
import { useState } from 'react';
import { Input, Typography, Row, Col, Tag } from 'antd';
import { SearchOutlined, BookOutlined } from '@ant-design/icons';

const { Title, Text, Paragraph } = Typography;

interface GlossaryTerm {
    term: string;
    definition: string;
    category: 'core' | 'ai' | 'metric' | 'business';
}

const glossaryData: GlossaryTerm[] = [
    {
        term: 'Uplift Score',
        definition: 'The predicted increase in conversion probability when a treatment (e.g., discount offer) is applied to a customer compared to no treatment.',
        category: 'metric',
    },
    {
        term: 'Causal Graph',
        definition: 'A directed acyclic graph (DAG) representing cause-and-effect relationships between features. Nodes are variables, edges indicate causal influence.',
        category: 'ai',
    },
    {
        term: 'T-Learner',
        definition: 'A meta-learner that trains separate models for treatment and control groups, then estimates uplift as the difference in predictions.',
        category: 'ai',
    },
    {
        term: 'Counterfactual',
        definition: 'A "what-if" scenario that estimates what would have happened under different conditions. Used to evaluate untaken actions.',
        category: 'ai',
    },
    {
        term: 'Treatment Group',
        definition: 'Customers who received an intervention (e.g., discount, personalized offer) to measure its impact on behavior.',
        category: 'business',
    },
    {
        term: 'Control Group',
        definition: 'Customers who did not receive any intervention, serving as a baseline for comparison.',
        category: 'business',
    },
    {
        term: 'Conversion Rate',
        definition: 'The percentage of customers who completed a desired action (e.g., purchase, renewal) out of the total targeted.',
        category: 'metric',
    },
    {
        term: 'Churn Probability',
        definition: 'The predicted likelihood that a customer will stop using the service within a given time period.',
        category: 'metric',
    },
    {
        term: 'Feature Importance',
        definition: 'A measure of how much each input variable contributes to the model\'s predictions.',
        category: 'core',
    },
    {
        term: 'ROI (Return on Investment)',
        definition: 'The ratio of net profit to cost of investment, used to evaluate the efficiency of retention campaigns.',
        category: 'business',
    },
];

const categoryColors: Record<string, { bg: string; border: string; text: string }> = {
    core: { bg: 'rgba(99, 102, 241, 0.15)', border: 'rgba(99, 102, 241, 0.4)', text: '#818cf8' },
    ai: { bg: 'rgba(0, 229, 255, 0.15)', border: 'rgba(0, 229, 255, 0.4)', text: '#00e5ff' },
    metric: { bg: 'rgba(34, 197, 94, 0.15)', border: 'rgba(34, 197, 94, 0.4)', text: '#22c55e' },
    business: { bg: 'rgba(255, 77, 255, 0.15)', border: 'rgba(255, 77, 255, 0.4)', text: '#ff4dff' },
};

const categoryLabels: Record<string, string> = {
    core: 'Core Concept',
    ai: 'AI / ML',
    metric: 'Metric',
    business: 'Business',
};

const Glossary = () => {
    const [searchQuery, setSearchQuery] = useState('');

    const filteredTerms = glossaryData.filter(
        (item) =>
            item.term.toLowerCase().includes(searchQuery.toLowerCase()) ||
            item.definition.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div style={{ padding: '8px 0' }}>
            {/* Page Header */}
            <div style={{ marginBottom: 32 }}>
                <Title level={2} style={{
                    margin: 0,
                    background: 'linear-gradient(90deg, #00e5ff 0%, #6366f1 50%, #ff4dff 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                    fontWeight: 700,
                }}>
                    Technical Glossary
                </Title>
                <Paragraph style={{ color: 'rgba(255,255,255,0.6)', marginTop: 8, marginBottom: 0 }}>
                    Definitions of key terms used throughout the Customer Retention Command Center.
                </Paragraph>
            </div>

            {/* Search Bar */}
            <div className="glass-card" style={{
                padding: '16px 24px',
                marginBottom: 24,
                display: 'flex',
                alignItems: 'center',
                gap: 16,
            }}>
                <SearchOutlined style={{ fontSize: 20, color: 'rgba(255,255,255,0.5)' }} />
                <Input
                    placeholder="Search definitions..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    bordered={false}
                    style={{
                        background: 'transparent',
                        fontSize: 16,
                        color: '#fff',
                    }}
                />
            </div>

            {/* Terms Grid */}
            <Row gutter={[20, 20]}>
                {filteredTerms.length > 0 ? (
                    filteredTerms.map((item, index) => {
                        const catStyle = categoryColors[item.category];
                        return (
                            <Col xs={24} md={12} lg={8} key={index}>
                                <div
                                    className="glass-card"
                                    style={{
                                        padding: 24,
                                        height: '100%',
                                        display: 'flex',
                                        flexDirection: 'column',
                                    }}
                                >
                                    {/* Term Header */}
                                    <div style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'flex-start',
                                        marginBottom: 16,
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                            <div style={{
                                                width: 36,
                                                height: 36,
                                                borderRadius: 10,
                                                background: catStyle.bg,
                                                border: `1px solid ${catStyle.border}`,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                            }}>
                                                <BookOutlined style={{ color: catStyle.text, fontSize: 16 }} />
                                            </div>
                                            <Text strong style={{ fontSize: 15, color: '#fff' }}>
                                                {item.term}
                                            </Text>
                                        </div>
                                        <Tag
                                            style={{
                                                background: catStyle.bg,
                                                border: `1px solid ${catStyle.border}`,
                                                color: catStyle.text,
                                                borderRadius: 6,
                                                fontSize: 11,
                                            }}
                                        >
                                            {categoryLabels[item.category]}
                                        </Tag>
                                    </div>

                                    {/* Definition */}
                                    <Paragraph style={{
                                        color: 'rgba(255,255,255,0.7)',
                                        marginBottom: 0,
                                        flex: 1,
                                        lineHeight: 1.7,
                                        fontSize: 14,
                                    }}>
                                        {item.definition}
                                    </Paragraph>
                                </div>
                            </Col>
                        );
                    })
                ) : (
                    <Col span={24}>
                        <div className="glass-card" style={{
                            padding: 48,
                            textAlign: 'center',
                        }}>
                            <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 16 }}>
                                No terms found matching "{searchQuery}"
                            </Text>
                        </div>
                    </Col>
                )}
            </Row>
        </div>
    );
};

export default Glossary;
