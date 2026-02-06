/**
 * Customers Page - View and manage customer data with analysis
 */
import { useState, useMemo } from 'react';
import {
    Table, Card, Input, Select, Tag, Space, Button, Modal, Descriptions,
    Row, Col, Statistic, Typography, Progress, Tooltip, Badge
} from 'antd';
import {
    SearchOutlined, FilterOutlined, UserOutlined, ThunderboltOutlined,
    CheckCircleOutlined, CloseCircleOutlined, WarningOutlined, EyeOutlined,
    ReloadOutlined
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { theme, SEGMENT_CONFIG } from '../../config/theme';
import './Customers.css';

const { Title, Text } = Typography;
const { Option } = Select;

// Customer type
interface Customer {
    id: string;
    name: string;
    email: string;
    segment: string;
    uplift_score: number;
    propensity_score: number;
    priority: number;
    action: string;
    lastActive: string;
    ltv: number;
}

// Generate mock customers
const generateMockCustomers = (count: number): Customer[] => {
    const segments = ['Persuadables', 'Sure Things', 'Lost Causes', 'Sleeping Dogs'];
    const names = ['Nguyen Van A', 'Tran Thi B', 'Le Van C', 'Pham Thi D', 'Hoang Van E'];

    return Array.from({ length: count }, (_, i) => {
        const segment = segments[Math.floor(Math.random() * segments.length)];
        const config = SEGMENT_CONFIG[segment as keyof typeof SEGMENT_CONFIG];
        return {
            id: `C${String(i + 1).padStart(5, '0')}`,
            name: `${names[i % names.length]} ${i + 1}`,
            email: `customer${i + 1}@example.com`,
            segment,
            uplift_score: segment === 'Persuadables' ? 0.02 + Math.random() * 0.03
                : segment === 'Sleeping Dogs' ? -0.01 - Math.random() * 0.02
                    : Math.random() * 0.01,
            propensity_score: Math.random() * 0.5,
            priority: config?.priority || 3,
            action: config?.action || 'NONE',
            lastActive: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            ltv: Math.floor(500 + Math.random() * 5000),
        };
    });
};

const SEGMENT_ICONS: Record<string, React.ReactNode> = {
    'Persuadables': <ThunderboltOutlined />,
    'Sure Things': <CheckCircleOutlined />,
    'Lost Causes': <CloseCircleOutlined />,
    'Sleeping Dogs': <WarningOutlined />,
};

function CustomersPage() {
    const [customers] = useState<Customer[]>(() => generateMockCustomers(100));
    const [searchText, setSearchText] = useState('');
    const [segmentFilter, setSegmentFilter] = useState<string | null>(null);
    const [actionFilter, setActionFilter] = useState<string | null>(null);
    const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    // Filtered customers
    const filteredCustomers = useMemo(() => {
        return customers.filter(c => {
            const matchesSearch = !searchText ||
                c.name.toLowerCase().includes(searchText.toLowerCase()) ||
                c.id.toLowerCase().includes(searchText.toLowerCase()) ||
                c.email.toLowerCase().includes(searchText.toLowerCase());
            const matchesSegment = !segmentFilter || c.segment === segmentFilter;
            const matchesAction = !actionFilter || c.action === actionFilter;
            return matchesSearch && matchesSegment && matchesAction;
        });
    }, [customers, searchText, segmentFilter, actionFilter]);

    // Segment statistics
    const segmentStats = useMemo(() => {
        const stats: Record<string, number> = {};
        customers.forEach(c => {
            stats[c.segment] = (stats[c.segment] || 0) + 1;
        });
        return stats;
    }, [customers]);

    // Table columns
    const columns: ColumnsType<Customer> = [
        {
            title: 'ID',
            dataIndex: 'id',
            key: 'id',
            width: 100,
            sorter: (a, b) => a.id.localeCompare(b.id),
        },
        {
            title: 'Name',
            dataIndex: 'name',
            key: 'name',
            sorter: (a, b) => a.name.localeCompare(b.name),
        },
        {
            title: 'Segment',
            dataIndex: 'segment',
            key: 'segment',
            width: 150,
            render: (segment: string) => {
                const config = SEGMENT_CONFIG[segment as keyof typeof SEGMENT_CONFIG];
                return (
                    <Tag color={config?.color} icon={SEGMENT_ICONS[segment]}>
                        {segment}
                    </Tag>
                );
            },
            sorter: (a, b) => a.segment.localeCompare(b.segment),
        },
        {
            title: 'Uplift Score',
            dataIndex: 'uplift_score',
            key: 'uplift_score',
            width: 130,
            render: (score: number) => (
                <Text style={{ color: score >= 0 ? theme.colors.success : theme.colors.error }}>
                    {(score * 100).toFixed(2)}%
                </Text>
            ),
            sorter: (a, b) => a.uplift_score - b.uplift_score,
        },
        {
            title: 'Propensity',
            dataIndex: 'propensity_score',
            key: 'propensity_score',
            width: 120,
            render: (score: number) => (
                <Progress
                    percent={score * 100}
                    size="small"
                    showInfo={false}
                    strokeColor={theme.colors.primary}
                    trailColor="#303030"
                />
            ),
            sorter: (a, b) => a.propensity_score - b.propensity_score,
        },
        {
            title: 'Action',
            dataIndex: 'action',
            key: 'action',
            width: 100,
            render: (action: string) => (
                <Tag color={action === 'TARGET' ? 'green' : action === 'AVOID' ? 'red' : 'default'}>
                    {action}
                </Tag>
            ),
        },
        {
            title: 'LTV',
            dataIndex: 'ltv',
            key: 'ltv',
            width: 100,
            render: (ltv: number) => `$${ltv.toLocaleString()}`,
            sorter: (a, b) => a.ltv - b.ltv,
        },
        {
            title: 'Actions',
            key: 'actions',
            width: 80,
            render: (_, record) => (
                <Tooltip title="View Details">
                    <Button
                        type="text"
                        icon={<EyeOutlined />}
                        onClick={() => {
                            setSelectedCustomer(record);
                            setIsModalOpen(true);
                        }}
                    />
                </Tooltip>
            ),
        },
    ];

    return (
        <div className="customers-container">
            {/* Stats Row */}
            <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                {Object.entries(SEGMENT_CONFIG).map(([name, config]) => (
                    <Col xs={12} sm={6} key={name}>
                        <Card className="segment-stat-card" style={{ borderTop: `3px solid ${config.color}` }}>
                            <Statistic
                                title={<Text style={{ color: theme.colors.textSecondary }}>{name}</Text>}
                                value={segmentStats[name] || 0}
                                valueStyle={{ color: config.color }}
                                prefix={SEGMENT_ICONS[name]}
                            />
                        </Card>
                    </Col>
                ))}
            </Row>

            {/* Filters */}
            <Card className="filter-card" style={{ marginBottom: 16 }}>
                <Space wrap size="middle">
                    <Input
                        placeholder="Search by ID, name, email..."
                        prefix={<SearchOutlined />}
                        value={searchText}
                        onChange={e => setSearchText(e.target.value)}
                        style={{ width: 250 }}
                        allowClear
                    />
                    <Select
                        placeholder="Filter by Segment"
                        value={segmentFilter}
                        onChange={setSegmentFilter}
                        style={{ width: 180 }}
                        allowClear
                        suffixIcon={<FilterOutlined />}
                    >
                        {Object.keys(SEGMENT_CONFIG).map(seg => (
                            <Option key={seg} value={seg}>{seg}</Option>
                        ))}
                    </Select>
                    <Select
                        placeholder="Filter by Action"
                        value={actionFilter}
                        onChange={setActionFilter}
                        style={{ width: 150 }}
                        allowClear
                    >
                        <Option value="TARGET">TARGET</Option>
                        <Option value="NONE">NONE</Option>
                        <Option value="AVOID">AVOID</Option>
                    </Select>
                    <Button icon={<ReloadOutlined />} onClick={() => {
                        setSearchText('');
                        setSegmentFilter(null);
                        setActionFilter(null);
                    }}>
                        Reset
                    </Button>
                    <Text style={{ color: theme.colors.textMuted }}>
                        Showing {filteredCustomers.length} of {customers.length} customers
                    </Text>
                </Space>
            </Card>

            {/* Table */}
            <Card className="table-card">
                <Table
                    columns={columns}
                    dataSource={filteredCustomers}
                    rowKey="id"
                    pagination={{
                        pageSize: 10,
                        showSizeChanger: true,
                        showTotal: (total, range) => `${range[0]}-${range[1]} of ${total}`,
                    }}
                    scroll={{ x: 1000 }}
                    size="middle"
                />
            </Card>

            {/* Customer Detail Modal */}
            <Modal
                title={
                    <Space>
                        <UserOutlined />
                        <span>Customer Details</span>
                    </Space>
                }
                open={isModalOpen}
                onCancel={() => setIsModalOpen(false)}
                footer={null}
                width={700}
            >
                {selectedCustomer && (
                    <div className="customer-detail">
                        <Row gutter={[16, 16]}>
                            <Col span={8}>
                                <Statistic
                                    title="Customer ID"
                                    value={selectedCustomer.id}
                                    valueStyle={{ fontSize: 18 }}
                                />
                            </Col>
                            <Col span={8}>
                                <Statistic
                                    title="Lifetime Value"
                                    value={selectedCustomer.ltv}
                                    prefix="$"
                                    valueStyle={{ color: theme.colors.success }}
                                />
                            </Col>
                            <Col span={8}>
                                <Statistic
                                    title="Priority"
                                    value={selectedCustomer.priority}
                                    suffix="/ 4"
                                />
                            </Col>
                        </Row>

                        <Descriptions
                            bordered
                            column={2}
                            style={{ marginTop: 24 }}
                            labelStyle={{ background: '#1a1a1a' }}
                            contentStyle={{ background: '#252525' }}
                        >
                            <Descriptions.Item label="Name">{selectedCustomer.name}</Descriptions.Item>
                            <Descriptions.Item label="Email">{selectedCustomer.email}</Descriptions.Item>
                            <Descriptions.Item label="Segment">
                                <Tag color={SEGMENT_CONFIG[selectedCustomer.segment as keyof typeof SEGMENT_CONFIG]?.color}>
                                    {selectedCustomer.segment}
                                </Tag>
                            </Descriptions.Item>
                            <Descriptions.Item label="Action">
                                <Tag color={selectedCustomer.action === 'TARGET' ? 'green' : selectedCustomer.action === 'AVOID' ? 'red' : 'default'}>
                                    {selectedCustomer.action}
                                </Tag>
                            </Descriptions.Item>
                            <Descriptions.Item label="Uplift Score">
                                <Text style={{ color: selectedCustomer.uplift_score >= 0 ? theme.colors.success : theme.colors.error }}>
                                    {(selectedCustomer.uplift_score * 100).toFixed(3)}%
                                </Text>
                            </Descriptions.Item>
                            <Descriptions.Item label="Propensity Score">
                                {(selectedCustomer.propensity_score * 100).toFixed(2)}%
                            </Descriptions.Item>
                            <Descriptions.Item label="Last Active" span={2}>
                                {selectedCustomer.lastActive}
                            </Descriptions.Item>
                            <Descriptions.Item label="Recommendation" span={2}>
                                <Text style={{ color: theme.colors.textSecondary }}>
                                    {SEGMENT_CONFIG[selectedCustomer.segment as keyof typeof SEGMENT_CONFIG]?.description}
                                </Text>
                            </Descriptions.Item>
                        </Descriptions>
                    </div>
                )}
            </Modal>
        </div>
    );
}

export default CustomersPage;
