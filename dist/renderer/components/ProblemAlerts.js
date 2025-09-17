"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const jsx_runtime_1 = require("react/jsx-runtime");
const types_1 = require("../../audio/types");
const ProblemAlerts = ({ problems, onDismissAlert, onAutoFix }) => {
    if (!problems || problems.length === 0) {
        return null;
    }
    const getSeverityIcon = (severity) => {
        switch (severity) {
            case 'critical': return '🔴';
            case 'high': return '🟠';
            case 'medium': return '🟡';
            case 'low': return '🟢';
            default: return 'ℹ️';
        }
    };
    const getProblemIcon = (problem) => {
        switch (problem) {
            case types_1.AudioProblem.MUTED_MICROPHONE: return '🔇';
            case types_1.AudioProblem.LOW_VOLUME: return '🔉';
            case types_1.AudioProblem.CLIPPING: return '📢';
            case types_1.AudioProblem.EXCESSIVE_NOISE: return '🌪️';
            case types_1.AudioProblem.PACKET_LOSS: return '📡';
            case types_1.AudioProblem.ECHO_DETECTED: return '🔄';
            case types_1.AudioProblem.DISTORTION: return '📻';
            case types_1.AudioProblem.DEVICE_DISCONNECTED: return '🔌';
            default: return '⚠️';
        }
    };
    const getProblemTitle = (problem) => {
        switch (problem) {
            case types_1.AudioProblem.MUTED_MICROPHONE: return 'Microphone Muted';
            case types_1.AudioProblem.LOW_VOLUME: return 'Low Volume Detected';
            case types_1.AudioProblem.CLIPPING: return 'Audio Clipping';
            case types_1.AudioProblem.EXCESSIVE_NOISE: return 'Excessive Background Noise';
            case types_1.AudioProblem.PACKET_LOSS: return 'Packet Loss Detected';
            case types_1.AudioProblem.ECHO_DETECTED: return 'Echo Detected';
            case types_1.AudioProblem.DISTORTION: return 'Audio Distortion';
            case types_1.AudioProblem.DEVICE_DISCONNECTED: return 'Device Disconnected';
            default: return 'Audio Issue';
        }
    };
    const getSeverityColorClass = (severity) => {
        switch (severity) {
            case 'critical': return 'alert-critical';
            case 'high': return 'alert-high';
            case 'medium': return 'alert-medium';
            case 'low': return 'alert-low';
            default: return 'alert-info';
        }
    };
    const sortedProblems = [...problems].sort((a, b) => {
        const severityOrder = { 'critical': 4, 'high': 3, 'medium': 2, 'low': 1 };
        return severityOrder[b.severity] - severityOrder[a.severity];
    });
    return ((0, jsx_runtime_1.jsxs)("div", { className: "problem-alerts", children: [(0, jsx_runtime_1.jsxs)("div", { className: "alerts-header", children: [(0, jsx_runtime_1.jsx)("h3", { children: "Audio Issues Detected" }), (0, jsx_runtime_1.jsxs)("span", { className: "alert-count", children: [problems.length, " issue", problems.length > 1 ? 's' : ''] })] }), (0, jsx_runtime_1.jsx)("div", { className: "alerts-list", children: sortedProblems.map((problemResult, index) => ((0, jsx_runtime_1.jsxs)("div", { className: `alert-item ${getSeverityColorClass(problemResult.severity)}`, children: [(0, jsx_runtime_1.jsxs)("div", { className: "alert-header", children: [(0, jsx_runtime_1.jsxs)("div", { className: "alert-icons", children: [(0, jsx_runtime_1.jsx)("span", { className: "severity-icon", children: getSeverityIcon(problemResult.severity) }), (0, jsx_runtime_1.jsx)("span", { className: "problem-icon", children: getProblemIcon(problemResult.problem) })] }), (0, jsx_runtime_1.jsxs)("div", { className: "alert-title", children: [(0, jsx_runtime_1.jsx)("h4", { children: getProblemTitle(problemResult.problem) }), (0, jsx_runtime_1.jsx)("span", { className: "severity-badge", children: problemResult.severity.toUpperCase() })] }), (0, jsx_runtime_1.jsxs)("div", { className: "alert-actions", children: [problemResult.autoFixAvailable && onAutoFix && ((0, jsx_runtime_1.jsx)("button", { className: "auto-fix-btn", onClick: () => onAutoFix(problemResult.problem), title: "Auto-fix this issue", children: "\uD83D\uDD27 Fix" })), onDismissAlert && ((0, jsx_runtime_1.jsx)("button", { className: "dismiss-btn", onClick: () => onDismissAlert(problemResult.problem), title: "Dismiss this alert", children: "\u2715" }))] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "alert-content", children: [(0, jsx_runtime_1.jsx)("p", { className: "suggested-action", children: problemResult.suggestedAction }), (0, jsx_runtime_1.jsxs)("div", { className: "alert-meta", children: [(0, jsx_runtime_1.jsxs)("span", { className: "confidence", children: ["Confidence: ", problemResult.confidence, "%"] }), problemResult.autoFixAvailable && ((0, jsx_runtime_1.jsx)("span", { className: "auto-fix-available", children: "\uD83D\uDD27 Auto-fix available" }))] })] })] }, `${problemResult.problem}-${index}`))) })] }));
};
exports.default = ProblemAlerts;
