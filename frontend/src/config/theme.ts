/**
 * Theme configuration for the Customer Retention Command Center
 * Provides consistent styling across all components
 */

export const theme = {
    // Colors
    colors: {
        primary: '#1890ff',
        success: '#52c41a',
        warning: '#faad14',
        error: '#ff4d4f',
        info: '#13c2c2',

        // Segment colors
        segments: {
            persuadables: '#52c41a',
            sureThings: '#1890ff',
            lostCauses: '#faad14',
            sleepingDogs: '#ff4d4f',
        },

        // Background
        bgPrimary: '#0a0a0a',
        bgSecondary: '#1a1a1a',
        bgCard: 'linear-gradient(145deg, #1a1a1a 0%, #252525 100%)',

        // Text
        textPrimary: 'rgba(255, 255, 255, 0.87)',
        textSecondary: 'rgba(255, 255, 255, 0.65)',
        textMuted: 'rgba(255, 255, 255, 0.45)',

        // Borders
        border: '#303030',
        borderHover: '#404040',
    },

    // Spacing
    spacing: {
        xs: 4,
        sm: 8,
        md: 16,
        lg: 24,
        xl: 32,
    },

    // Border radius
    borderRadius: {
        sm: 4,
        md: 8,
        lg: 12,
    },

    // Shadows
    shadows: {
        card: '0 4px 12px rgba(0, 0, 0, 0.3)',
        cardHover: '0 8px 24px rgba(0, 0, 0, 0.4)',
    },
};

// Segment display configuration
export const SEGMENT_CONFIG = {
    Persuadables: {
        color: theme.colors.segments.persuadables,
        icon: 'ThunderboltOutlined',
        action: 'TARGET',
        description: 'Send personalized offer/coupon',
        message: 'Gửi coupon giảm 20% hoặc tặng data miễn phí',
        priority: 1,
    },
    'Sure Things': {
        color: theme.colors.segments.sureThings,
        icon: 'CheckCircleOutlined',
        action: 'NONE',
        description: 'No action needed - will convert anyway',
        message: 'Không cần làm gì - khách hàng trung thành',
        priority: 4,
    },
    'Lost Causes': {
        color: theme.colors.segments.lostCauses,
        icon: 'CloseCircleOutlined',
        action: 'NONE',
        description: 'No action - won\'t respond to treatment',
        message: 'Không tốn tiền - xác suất churn cao',
        priority: 3,
    },
    'Sleeping Dogs': {
        color: theme.colors.segments.sleepingDogs,
        icon: 'WarningOutlined',
        action: 'AVOID',
        description: 'DO NOT CONTACT - treatment causes churn',
        message: 'TUYỆT ĐỐI KHÔNG liên hệ - sẽ gây khó chịu',
        priority: 2,
    },
};

export type SegmentName = keyof typeof SEGMENT_CONFIG;

export default theme;
