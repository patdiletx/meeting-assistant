"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const jsx_runtime_1 = require("react/jsx-runtime");
const StatusIndicator = ({ status, message, error, qualityMetrics, onClearError }) => {
    const getQualityStatus = () => {
        if (!qualityMetrics?.overallScore)
            return 'unknown';
        const score = qualityMetrics.overallScore;
        if (score >= 80)
            return 'good';
        if (score >= 60)
            return 'fair';
        return 'poor';
    };
    const getStatusColor = () => {
        if (status === 'error')
            return '#e74c3c'; // Red
        if (status === 'inactive')
            return '#95a5a6'; // Gray
        // For active/streaming states, use quality-based colors
        if (status === 'streaming' || status === 'active') {
            const qualityStatus = getQualityStatus();
            switch (qualityStatus) {
                case 'good':
                    return '#27ae60'; // Green
                case 'fair':
                    return '#f39c12'; // Yellow/Orange
                case 'poor':
                    return '#e74c3c'; // Red
                case 'unknown':
                default:
                    return status === 'streaming' ? '#27ae60' : '#f39c12'; // Default colors
            }
        }
        return '#95a5a6'; // Default gray
    };
    const getStatusLabel = () => {
        switch (status) {
            case 'error':
                return 'Error';
            case 'streaming':
                const qualityStatus = getQualityStatus();
                if (qualityStatus === 'good')
                    return 'Excellent';
                if (qualityStatus === 'fair')
                    return 'Good';
                if (qualityStatus === 'poor')
                    return 'Poor Quality';
                return 'Active';
            case 'active':
                return 'Ready';
            case 'inactive':
            default:
                return 'Inactive';
        }
    };
    return ((0, jsx_runtime_1.jsxs)("div", { className: "status-section", children: [(0, jsx_runtime_1.jsxs)("div", { className: "status-indicator", children: [(0, jsx_runtime_1.jsxs)("div", { className: "status-light-container", children: [(0, jsx_runtime_1.jsx)("div", { className: "status-light", style: { backgroundColor: getStatusColor() }, title: getStatusLabel() }), (0, jsx_runtime_1.jsx)("span", { className: "status-label", children: getStatusLabel() })] }), (0, jsx_runtime_1.jsx)("span", { className: "status-text", children: message })] }), qualityMetrics && qualityMetrics.overallScore !== undefined && ((0, jsx_runtime_1.jsxs)("div", { className: "quality-metrics", children: [(0, jsx_runtime_1.jsxs)("div", { className: "quality-score", children: [(0, jsx_runtime_1.jsx)("label", { children: "Audio Quality:" }), (0, jsx_runtime_1.jsx)("div", { className: "quality-bar", children: (0, jsx_runtime_1.jsx)("div", { className: `quality-fill ${getQualityStatus()}`, style: { width: `${qualityMetrics.overallScore}%` } }) }), (0, jsx_runtime_1.jsxs)("span", { className: "quality-value", children: [qualityMetrics.overallScore, "/100"] })] }), qualityMetrics.signalToNoiseRatio !== undefined && ((0, jsx_runtime_1.jsxs)("div", { className: "metric-detail", children: [(0, jsx_runtime_1.jsx)("label", { children: "SNR:" }), (0, jsx_runtime_1.jsxs)("span", { children: [qualityMetrics.signalToNoiseRatio.toFixed(1), " dB"] })] })), qualityMetrics.distortionLevel !== undefined && ((0, jsx_runtime_1.jsxs)("div", { className: "metric-detail", children: [(0, jsx_runtime_1.jsx)("label", { children: "Distortion:" }), (0, jsx_runtime_1.jsxs)("span", { children: [qualityMetrics.distortionLevel.toFixed(2), "%"] })] }))] })), error && ((0, jsx_runtime_1.jsxs)("div", { className: "error-message", children: [(0, jsx_runtime_1.jsxs)("span", { children: [(0, jsx_runtime_1.jsx)("strong", { children: "Error:" }), " ", error] }), onClearError && ((0, jsx_runtime_1.jsx)("button", { onClick: onClearError, "aria-label": "Clear error", children: "\u00D7" }))] }))] }));
};
exports.default = StatusIndicator;
