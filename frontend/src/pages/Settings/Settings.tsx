/**
 * Settings Page - Application configuration
 */
import { useState, useEffect } from 'react';
import {
    Card, Row, Col, Typography, Switch, Select, InputNumber, Button,
    Divider, Space, Badge, Descriptions, Alert, message
} from 'antd';
import {
    SettingOutlined, ApiOutlined, DatabaseOutlined, BulbOutlined,
    SaveOutlined, ReloadOutlined, CheckCircleOutlined, CloseCircleOutlined,
    SyncOutlined
} from '@ant-design/icons';
import { theme } from '../../config/theme';
import { useBackendHealth } from '../../hooks/useApi';
import './Settings.css';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

function SettingsPage() {
    // Settings state
    const [settings, setSettings] = useState({
        apiUrl: 'http://localhost:8100',
        refreshInterval: 30,
        autoRefresh: true,
        showDemoData: true,
        modelType: 'T-Learner',
        theme: 'dark',
    });

    const [isDirty, setIsDirty] = useState(false);
    const { isConnected, modelsLoaded, lastCheck, checkHealth } = useBackendHealth();
    const [checking, setChecking] = useState(false);

    const handleChange = (key: string, value: any) => {
        setSettings(prev => ({ ...prev, [key]: value }));
        setIsDirty(true);
    };

    const handleSave = () => {
        // In a real app, save to localStorage or backend
        localStorage.setItem('retention_cc_settings', JSON.stringify(settings));
        message.success('Settings saved successfully!');
        setIsDirty(false);
    };

    const handleReset = () => {
        setSettings({
            apiUrl: 'http://localhost:8100',
            refreshInterval: 30,
            autoRefresh: true,
            showDemoData: true,
            modelType: 'T-Learner',
            theme: 'dark',
        });
        setIsDirty(true);
    };

    const handleCheckConnection = async () => {
        setChecking(true);
        const connected = await checkHealth();
        if (connected) {
            message.success('Backend is connected!');
        } else {
            message.error('Cannot connect to backend');
        }
        setChecking(false);
    };

    // Load settings from localStorage on mount
    useEffect(() => {
        const saved = localStorage.getItem('retention_cc_settings');
        if (saved) {
            try {
                setSettings(JSON.parse(saved));
            } catch (e) {
                console.error('Failed to load settings');
            }
        }
    }, []);

    return (
        <div className="settings-container">
            <Row gutter={[24, 24]}>
                {/* Connection Status */}
                <Col xs={24} lg={12}>
                    <Card
                        className="settings-card"
                        title={
                            <Space>
                                <ApiOutlined />
                                <span>Backend Connection</span>
                            </Space>
                        }
                    >
                        <Space direction="vertical" style={{ width: '100%' }} size="middle">
                            <Row align="middle" justify="space-between">
                                <Text style={{ color: theme.colors.textSecondary }}>Status</Text>
                                <Badge
                                    status={isConnected ? 'success' : 'error'}
                                    text={
                                        <Text style={{ color: isConnected ? theme.colors.success : theme.colors.error }}>
                                            {isConnected ? 'Connected' : 'Disconnected'}
                                        </Text>
                                    }
                                />
                            </Row>

                            <Row align="middle" justify="space-between">
                                <Text style={{ color: theme.colors.textSecondary }}>ML Models</Text>
                                <Badge
                                    status={modelsLoaded ? 'success' : 'warning'}
                                    text={
                                        <Text style={{ color: modelsLoaded ? theme.colors.success : theme.colors.warning }}>
                                            {modelsLoaded ? 'Loaded' : 'Not Loaded'}
                                        </Text>
                                    }
                                />
                            </Row>

                            <Row align="middle" justify="space-between">
                                <Text style={{ color: theme.colors.textSecondary }}>Last Check</Text>
                                <Text style={{ color: theme.colors.textMuted }}>
                                    {lastCheck ? lastCheck.toLocaleTimeString() : 'Never'}
                                </Text>
                            </Row>

                            <Divider style={{ margin: '16px 0', borderColor: '#303030' }} />

                            <Row align="middle" justify="space-between">
                                <Text style={{ color: theme.colors.textSecondary }}>API URL</Text>
                                <Text code style={{ color: theme.colors.primary }}>{settings.apiUrl}</Text>
                            </Row>

                            <Button
                                icon={checking ? <SyncOutlined spin /> : <ApiOutlined />}
                                onClick={handleCheckConnection}
                                loading={checking}
                                block
                            >
                                Test Connection
                            </Button>
                        </Space>
                    </Card>
                </Col>

                {/* Data Settings */}
                <Col xs={24} lg={12}>
                    <Card
                        className="settings-card"
                        title={
                            <Space>
                                <DatabaseOutlined />
                                <span>Data Settings</span>
                            </Space>
                        }
                    >
                        <Space direction="vertical" style={{ width: '100%' }} size="middle">
                            <Row align="middle" justify="space-between">
                                <Text style={{ color: theme.colors.textSecondary }}>Auto Refresh</Text>
                                <Switch
                                    checked={settings.autoRefresh}
                                    onChange={(v) => handleChange('autoRefresh', v)}
                                />
                            </Row>

                            <Row align="middle" justify="space-between">
                                <Text style={{ color: theme.colors.textSecondary }}>Refresh Interval (seconds)</Text>
                                <InputNumber
                                    value={settings.refreshInterval}
                                    onChange={(v) => handleChange('refreshInterval', v)}
                                    min={5}
                                    max={300}
                                    disabled={!settings.autoRefresh}
                                    style={{ width: 100 }}
                                />
                            </Row>

                            <Divider style={{ margin: '16px 0', borderColor: '#303030' }} />

                            <Row align="middle" justify="space-between">
                                <Text style={{ color: theme.colors.textSecondary }}>Default Model</Text>
                                <Select
                                    value={settings.modelType}
                                    onChange={(v) => handleChange('modelType', v)}
                                    style={{ width: 150 }}
                                >
                                    <Option value="T-Learner">T-Learner</Option>
                                    <Option value="S-Learner">S-Learner</Option>
                                </Select>
                            </Row>

                            <Row align="middle" justify="space-between">
                                <Text style={{ color: theme.colors.textSecondary }}>Use Demo Data When Offline</Text>
                                <Switch
                                    checked={settings.showDemoData}
                                    onChange={(v) => handleChange('showDemoData', v)}
                                />
                            </Row>
                        </Space>
                    </Card>
                </Col>

                {/* Appearance */}
                <Col xs={24} lg={12}>
                    <Card
                        className="settings-card"
                        title={
                            <Space>
                                <BulbOutlined />
                                <span>Appearance</span>
                            </Space>
                        }
                    >
                        <Space direction="vertical" style={{ width: '100%' }} size="middle">
                            <Row align="middle" justify="space-between">
                                <Text style={{ color: theme.colors.textSecondary }}>Theme</Text>
                                <Select
                                    value={settings.theme}
                                    onChange={(v) => handleChange('theme', v)}
                                    style={{ width: 150 }}
                                >
                                    <Option value="dark">Dark</Option>
                                    <Option value="light" disabled>Light (Coming Soon)</Option>
                                </Select>
                            </Row>

                            <Alert
                                message="Dark Theme Active"
                                description="The application is optimized for dark theme to reduce eye strain during analysis."
                                type="info"
                                showIcon
                            />
                        </Space>
                    </Card>
                </Col>

                {/* About */}
                <Col xs={24} lg={12}>
                    <Card
                        className="settings-card"
                        title={
                            <Space>
                                <SettingOutlined />
                                <span>About</span>
                            </Space>
                        }
                    >
                        <Descriptions column={1} labelStyle={{ color: theme.colors.textMuted }}>
                            <Descriptions.Item label="Application">Customer Retention Command Center</Descriptions.Item>
                            <Descriptions.Item label="Version">1.0.0</Descriptions.Item>
                            <Descriptions.Item label="Built With">React + Ant Design + ECharts</Descriptions.Item>
                            <Descriptions.Item label="Backend">FastAPI + LightGBM</Descriptions.Item>
                            <Descriptions.Item label="ML Algorithm">Uplift Modeling (T-Learner)</Descriptions.Item>
                        </Descriptions>
                    </Card>
                </Col>
            </Row>

            {/* Save Button */}
            {isDirty && (
                <div className="save-bar">
                    <Space>
                        <Text style={{ color: theme.colors.warning }}>You have unsaved changes</Text>
                        <Button onClick={handleReset} icon={<ReloadOutlined />}>Reset</Button>
                        <Button type="primary" onClick={handleSave} icon={<SaveOutlined />}>Save Settings</Button>
                    </Space>
                </div>
            )}
        </div>
    );
}

export default SettingsPage;
