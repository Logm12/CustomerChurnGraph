/**
 * Customer Retention Command Center - Main Application
 * Premium UI with Glassmorphism Design
 */
import { useState } from 'react';
import { ConfigProvider, Layout, Menu, Typography, theme as antTheme } from 'antd';
import {
  DashboardOutlined,
  TeamOutlined,
  SettingOutlined,
  ExperimentOutlined,
  BarChartOutlined,
  BulbOutlined,
  BookOutlined,
} from '@ant-design/icons';

// Pages
import Dashboard from './components/Dashboard';
import CausalInsights from './pages/CausalInsights';
import CustomersPage from './pages/Customers';
import SimulationPage from './pages/Simulation';
import SettingsPage from './pages/Settings';
import MetricsPage from './pages/Metrics';
import Glossary from './pages/Glossary';

import './App.css';

const { Header, Content, Sider } = Layout;
const { Title, Text } = Typography;

type PageKey = 'dashboard' | 'insights' | 'customers' | 'simulation' | 'metrics' | 'settings' | 'glossary';

function App() {
  const [collapsed, setCollapsed] = useState(false);
  const [currentPage, setCurrentPage] = useState<PageKey>('dashboard');

  const menuItems = [
    {
      key: 'dashboard',
      icon: <DashboardOutlined style={{ fontSize: 18 }} />,
      label: 'Dashboard',
    },
    {
      key: 'insights',
      icon: <BulbOutlined style={{ fontSize: 18 }} />,
      label: 'Causal Insights',
    },
    {
      key: 'customers',
      icon: <TeamOutlined style={{ fontSize: 18 }} />,
      label: 'Customers',
    },
    {
      key: 'simulation',
      icon: <ExperimentOutlined style={{ fontSize: 18 }} />,
      label: 'Simulation',
    },
    {
      key: 'metrics',
      icon: <BarChartOutlined style={{ fontSize: 18 }} />,
      label: 'Metrics',
    },
    {
      key: 'glossary',
      icon: <BookOutlined style={{ fontSize: 18 }} />,
      label: 'Glossary',
    },
    {
      key: 'settings',
      icon: <SettingOutlined style={{ fontSize: 18 }} />,
      label: 'Settings',
    },
  ];

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard />;
      case 'insights':
        return <CausalInsights />;
      case 'customers':
        return <CustomersPage />;
      case 'simulation':
        return <SimulationPage />;
      case 'metrics':
        return <MetricsPage />;
      case 'glossary':
        return <Glossary />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <Dashboard />;
    }
  };

  const getPageTitle = () => {
    const titles: Record<PageKey, string> = {
      dashboard: 'Dashboard Overview',
      insights: 'Causal Insights',
      customers: 'Customer Management',
      simulation: 'Campaign Simulation',
      metrics: 'Model Metrics',
      glossary: 'Technical Glossary',
      settings: 'Settings',
    };
    return titles[currentPage];
  };

  return (
    <ConfigProvider
      theme={{
        algorithm: antTheme.darkAlgorithm,
        token: {
          colorPrimary: '#6366f1',
          borderRadius: 12,
          colorBgContainer: 'rgba(20, 25, 50, 0.6)',
          colorBgElevated: 'rgba(30, 35, 60, 0.8)',
          fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
        },
        components: {
          Menu: {
            itemBg: 'transparent',
            itemSelectedBg: 'rgba(99, 102, 241, 0.15)',
            itemHoverBg: 'rgba(100, 150, 255, 0.08)',
          },
          Card: {
            colorBgContainer: 'rgba(20, 25, 50, 0.6)',
          },
        },
      }}
    >
      <Layout style={{ minHeight: '100vh', background: 'transparent' }}>
        {/* Glassmorphism Sidebar */}
        <Sider
          collapsible
          collapsed={collapsed}
          onCollapse={setCollapsed}
          width={240}
          style={{
            background: 'rgba(15, 20, 40, 0.7)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            borderRight: '1px solid rgba(100, 150, 255, 0.1)',
            position: 'fixed',
            left: 0,
            top: 0,
            bottom: 0,
            zIndex: 100,
            boxShadow: '4px 0 30px rgba(0, 0, 0, 0.3)',
          }}
        >
          {/* Logo Section */}
          <div style={{
            height: 72,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderBottom: '1px solid rgba(100, 150, 255, 0.1)',
            padding: '0 16px',
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}>
              <div style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: 'linear-gradient(135deg, #00e5ff, #6366f1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 15px rgba(99, 102, 241, 0.4)',
              }}>
                <span style={{ fontSize: 18, fontWeight: 700 }}>RC</span>
              </div>
              {!collapsed && (
                <div>
                  <Text strong style={{ color: '#fff', fontSize: 15, display: 'block', lineHeight: 1.2 }}>
                    Retention
                  </Text>
                  <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11 }}>
                    Command Center
                  </Text>
                </div>
              )}
            </div>
          </div>

          {/* Navigation */}
          <Menu
            theme="dark"
            mode="inline"
            selectedKeys={[currentPage]}
            items={menuItems}
            onClick={({ key }) => setCurrentPage(key as PageKey)}
            style={{
              background: 'transparent',
              border: 'none',
              padding: '16px 8px',
            }}
          />
        </Sider>

        {/* Main Content Area */}
        <Layout style={{
          marginLeft: collapsed ? 80 : 240,
          transition: 'margin-left 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          background: 'transparent',
        }}>
          {/* Premium Header */}
          <Header style={{
            padding: '0 32px',
            background: 'rgba(15, 20, 40, 0.6)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid rgba(100, 150, 255, 0.1)',
            position: 'sticky',
            top: 0,
            zIndex: 99,
            height: 72,
          }}>
            <div>
              <Title level={3} style={{
                margin: 0,
                background: 'linear-gradient(90deg, #fff 0%, rgba(255,255,255,0.7) 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                fontWeight: 700,
              }}>
                {getPageTitle()}
              </Title>
            </div>

            {/* Status Indicator */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 16px',
              background: 'rgba(34, 197, 94, 0.1)',
              borderRadius: 20,
              border: '1px solid rgba(34, 197, 94, 0.2)',
            }}>
              <div style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: '#22c55e',
                boxShadow: '0 0 10px rgba(34, 197, 94, 0.5)',
                animation: 'pulse-glow 2s ease-in-out infinite',
              }} />
              <Text style={{ color: '#22c55e', fontSize: 13 }}>
                System Healthy
              </Text>
            </div>
          </Header>

          {/* Page Content */}
          <Content style={{
            padding: 24,
            background: 'transparent',
            minHeight: 'calc(100vh - 72px)',
          }}>
            {renderPage()}
          </Content>
        </Layout>
      </Layout>
    </ConfigProvider>
  );
}

export default App;
