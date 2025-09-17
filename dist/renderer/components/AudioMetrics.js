"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const AudioMetrics = ({ metrics, showDetailedView = false, onResetCounters }) => {
    const [alerts, setAlerts] = (0, react_1.useState)([]);
    const [showDetailed, setShowDetailed] = (0, react_1.useState)(showDetailedView);
    (0, react_1.useEffect)(() => {
        // Listen for performance alerts from main process
        if (window.electronAPI) {
            const handleAlert = (alert) => {
                setAlerts(prev => {
                    // Keep only recent alerts (last 10)
                    const filtered = prev.filter(a => Date.now() - a.timestamp < 300000); // 5 minutes
                    return [...filtered, alert].slice(-10);
                });
            };
            window.electronAPI.on('audio:performance-alert', handleAlert);
            return () => {
                window.electronAPI.off('audio:performance-alert', handleAlert);
            };
        }
    }, []);
    if (!metrics) {
        return null;
    }
    const getPerformanceStatus = (value, thresholds) => {
        if (value <= thresholds.good)
            return 'good';
        if (value <= thresholds.fair)
            return 'fair';
        return 'poor';
    };
    const getCpuStatus = () => getPerformanceStatus(metrics.cpuUsage, { good: 10, fair: 25 });
    const getLatencyStatus = () => getPerformanceStatus(metrics.latency, { good: 20, fair: 50 });
    const getMemoryStatus = () => getPerformanceStatus(metrics.memoryUsage, { good: 200, fair: 500 });
    const getTrendIcon = (trend) => {
        switch (trend) {
            case 'rising': return '↗️';
            case 'falling': return '↘️';
            case 'stable': return '→';
            default: return '';
        }
    };
    const formatUptime = (seconds) => {
        if (!seconds)
            return '0s';
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        if (hours > 0) {
            return `${hours}h ${minutes}m ${secs}s`;
        }
        else if (minutes > 0) {
            return `${minutes}m ${secs}s`;
        }
        else {
            return `${secs}s`;
        }
    };
    const dismissAlert = (timestamp) => {
        setAlerts(prev => prev.filter(alert => alert.timestamp !== timestamp));
    };
    return ((0, jsx_runtime_1.jsxs)("section", { className: "metrics-section", children: [(0, jsx_runtime_1.jsxs)("div", { className: "metrics-header", children: [(0, jsx_runtime_1.jsx)("h2", { children: "Performance Metrics" }), (0, jsx_runtime_1.jsxs)("div", { className: "metrics-controls", children: [(0, jsx_runtime_1.jsx)("button", { className: "btn-secondary", onClick: () => setShowDetailed(!showDetailed), children: showDetailed ? 'Basic View' : 'Detailed View' }), onResetCounters && ((0, jsx_runtime_1.jsx)("button", { className: "btn-secondary", onClick: onResetCounters, title: "Reset performance counters", children: "Reset" }))] })] }), alerts.length > 0 && ((0, jsx_runtime_1.jsx)("div", { className: "performance-alerts", children: alerts.map((alert) => ((0, jsx_runtime_1.jsxs)("div", { className: `alert alert-${alert.severity}`, children: [(0, jsx_runtime_1.jsxs)("div", { className: "alert-content", children: [(0, jsx_runtime_1.jsx)("strong", { children: alert.message }), (0, jsx_runtime_1.jsx)("p", { children: alert.suggestion })] }), (0, jsx_runtime_1.jsx)("button", { className: "alert-dismiss", onClick: () => dismissAlert(alert.timestamp), children: "\u00D7" })] }, alert.timestamp))) })), (0, jsx_runtime_1.jsxs)("div", { className: "metrics-grid", children: [(0, jsx_runtime_1.jsxs)("div", { className: `metric-item ${getCpuStatus()}`, children: [(0, jsx_runtime_1.jsxs)("label", { children: ["CPU Usage ", getTrendIcon(metrics.cpuTrend)] }), (0, jsx_runtime_1.jsxs)("span", { children: [metrics.cpuUsage.toFixed(1), "%"] }), (0, jsx_runtime_1.jsx)("div", { className: "metric-bar", children: (0, jsx_runtime_1.jsx)("div", { className: "metric-fill", style: { width: `${Math.min(metrics.cpuUsage, 100)}%` } }) })] }), (0, jsx_runtime_1.jsxs)("div", { className: `metric-item ${getMemoryStatus()}`, children: [(0, jsx_runtime_1.jsxs)("label", { children: ["Memory ", getTrendIcon(metrics.memoryTrend)] }), (0, jsx_runtime_1.jsxs)("span", { children: [metrics.memoryUsage.toFixed(1), " MB"] }), (0, jsx_runtime_1.jsx)("div", { className: "metric-bar", children: (0, jsx_runtime_1.jsx)("div", { className: "metric-fill", style: { width: `${Math.min(metrics.memoryUsage / 1000 * 100, 100)}%` } }) })] }), (0, jsx_runtime_1.jsxs)("div", { className: `metric-item ${getLatencyStatus()}`, children: [(0, jsx_runtime_1.jsxs)("label", { children: ["Latency ", getTrendIcon(metrics.latencyTrend)] }), (0, jsx_runtime_1.jsxs)("span", { children: [metrics.latency.toFixed(1), " ms"] }), (0, jsx_runtime_1.jsx)("div", { className: "metric-bar", children: (0, jsx_runtime_1.jsx)("div", { className: "metric-fill", style: { width: `${Math.min(metrics.latency / 100 * 100, 100)}%` } }) })] }), (0, jsx_runtime_1.jsxs)("div", { className: "metric-item", children: [(0, jsx_runtime_1.jsx)("label", { children: "Streaming" }), (0, jsx_runtime_1.jsx)("span", { className: metrics.isStreaming ? 'status-active' : 'status-inactive', children: metrics.isStreaming ? 'Active' : 'Inactive' })] }), metrics.processingStability !== undefined && ((0, jsx_runtime_1.jsxs)("div", { className: `metric-item ${metrics.processingStability >= 95 ? 'good' : metrics.processingStability >= 90 ? 'fair' : 'poor'}`, children: [(0, jsx_runtime_1.jsx)("label", { children: "Stability" }), (0, jsx_runtime_1.jsxs)("span", { children: [metrics.processingStability.toFixed(1), "%"] }), (0, jsx_runtime_1.jsx)("div", { className: "metric-bar", children: (0, jsx_runtime_1.jsx)("div", { className: "metric-fill stability", style: { width: `${metrics.processingStability}%` } }) })] })), metrics.uptime !== undefined && ((0, jsx_runtime_1.jsxs)("div", { className: "metric-item", children: [(0, jsx_runtime_1.jsx)("label", { children: "Uptime" }), (0, jsx_runtime_1.jsx)("span", { children: formatUptime(metrics.uptime) })] }))] }), showDetailed && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("h3", { children: "Audio Processing" }), (0, jsx_runtime_1.jsxs)("div", { className: "metrics-grid", children: [metrics.audioProcessingLoad !== undefined && ((0, jsx_runtime_1.jsxs)("div", { className: `metric-item ${getPerformanceStatus(metrics.audioProcessingLoad, { good: 30, fair: 60 })}`, children: [(0, jsx_runtime_1.jsx)("label", { children: "Audio Processing Load" }), (0, jsx_runtime_1.jsxs)("span", { children: [metrics.audioProcessingLoad.toFixed(1), "%"] }), (0, jsx_runtime_1.jsx)("div", { className: "metric-bar", children: (0, jsx_runtime_1.jsx)("div", { className: "metric-fill processing", style: { width: `${Math.min(metrics.audioProcessingLoad, 100)}%` } }) })] })), metrics.powerConsumption !== undefined && ((0, jsx_runtime_1.jsxs)("div", { className: "metric-item", children: [(0, jsx_runtime_1.jsx)("label", { children: "Power Consumption" }), (0, jsx_runtime_1.jsxs)("span", { children: [metrics.powerConsumption.toFixed(0), " mW"] })] })), metrics.qualityScore !== undefined && ((0, jsx_runtime_1.jsxs)("div", { className: "metric-item", children: [(0, jsx_runtime_1.jsx)("label", { children: "Quality Score" }), (0, jsx_runtime_1.jsxs)("span", { children: [metrics.qualityScore.toFixed(0), "/100"] }), (0, jsx_runtime_1.jsx)("div", { className: "metric-bar", children: (0, jsx_runtime_1.jsx)("div", { className: "metric-fill quality", style: { width: `${metrics.qualityScore}%` } }) })] })), metrics.signalToNoiseRatio !== undefined && ((0, jsx_runtime_1.jsxs)("div", { className: "metric-item", children: [(0, jsx_runtime_1.jsx)("label", { children: "SNR" }), (0, jsx_runtime_1.jsxs)("span", { children: [metrics.signalToNoiseRatio.toFixed(1), " dB"] })] }))] }), (0, jsx_runtime_1.jsx)("h3", { children: "Buffer Statistics" }), (0, jsx_runtime_1.jsxs)("div", { className: "metrics-grid", children: [metrics.bufferUnderruns !== undefined && ((0, jsx_runtime_1.jsxs)("div", { className: `metric-item ${metrics.bufferUnderruns > 0 ? 'poor' : 'good'}`, children: [(0, jsx_runtime_1.jsx)("label", { children: "Buffer Underruns" }), (0, jsx_runtime_1.jsx)("span", { children: metrics.bufferUnderruns })] })), metrics.bufferOverruns !== undefined && ((0, jsx_runtime_1.jsxs)("div", { className: `metric-item ${metrics.bufferOverruns > 0 ? 'poor' : 'good'}`, children: [(0, jsx_runtime_1.jsx)("label", { children: "Buffer Overruns" }), (0, jsx_runtime_1.jsx)("span", { children: metrics.bufferOverruns })] })), metrics.droppedFrames !== undefined && ((0, jsx_runtime_1.jsxs)("div", { className: `metric-item ${metrics.droppedFrames > 0 ? 'poor' : 'good'}`, children: [(0, jsx_runtime_1.jsx)("label", { children: "Dropped Frames" }), (0, jsx_runtime_1.jsx)("span", { children: metrics.droppedFrames })] }))] })] }))] }));
};
exports.default = AudioMetrics;
