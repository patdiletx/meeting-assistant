"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LanguageDetectionDisplay = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
/**
 * Language Detection Display Component
 * Shows current detected language, confidence, and statistics
 * Part of AI-004 implementation
 */
const react_1 = require("react");
const LANGUAGE_NAMES = {
    'en': 'English',
    'es': 'Spanish',
    'fr': 'French',
    'de': 'German',
    'it': 'Italian',
    'pt': 'Portuguese',
    'ru': 'Russian',
    'zh': 'Chinese',
    'ja': 'Japanese',
    'ar': 'Arabic',
    'auto': 'Auto-detect',
    'unknown': 'Unknown'
};
const LANGUAGE_FLAGS = {
    'en': '🇺🇸',
    'es': '🇪🇸',
    'fr': '🇫🇷',
    'de': '🇩🇪',
    'it': '🇮🇹',
    'pt': '🇵🇹',
    'ru': '🇷🇺',
    'zh': '🇨🇳',
    'ja': '🇯🇵',
    'ar': '🇸🇦',
    'auto': '🌐',
    'unknown': '❓'
};
const LanguageDetectionDisplay = ({ enabled, currentLanguage, confidence, stats, detectionHistory, onToggleEnabled, onConfirmDetection, className = '' }) => {
    const [showDetails, setShowDetails] = (0, react_1.useState)(false);
    const [showHistory, setShowHistory] = (0, react_1.useState)(false);
    const languageName = LANGUAGE_NAMES[currentLanguage] || currentLanguage;
    const languageFlag = LANGUAGE_FLAGS[currentLanguage] || '🌍';
    const getConfidenceColor = (conf) => {
        if (conf >= 0.8)
            return 'text-green-600';
        if (conf >= 0.6)
            return 'text-yellow-600';
        return 'text-red-600';
    };
    const getConfidenceBackground = (conf) => {
        if (conf >= 0.8)
            return 'bg-green-100';
        if (conf >= 0.6)
            return 'bg-yellow-100';
        return 'bg-red-100';
    };
    const formatPercentage = (value) => {
        return `${Math.round(value * 100)}%`;
    };
    const handleConfirmCorrect = () => {
        if (onConfirmDetection) {
            onConfirmDetection(currentLanguage, true);
        }
    };
    const handleConfirmIncorrect = () => {
        if (onConfirmDetection) {
            onConfirmDetection(currentLanguage, false);
        }
    };
    return ((0, jsx_runtime_1.jsxs)("div", { className: `language-detection ${className}`, children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-center space-x-3 p-4 bg-white rounded-lg shadow-sm border", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-center space-x-2", children: [(0, jsx_runtime_1.jsx)("span", { className: "text-2xl", children: languageFlag }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("div", { className: "font-medium text-gray-900", children: languageName }), (0, jsx_runtime_1.jsxs)("div", { className: `text-sm ${getConfidenceColor(confidence)}`, children: [formatPercentage(confidence), " confidence"] })] })] }), (0, jsx_runtime_1.jsx)("div", { className: "flex-1" }), (0, jsx_runtime_1.jsx)("button", { onClick: () => onToggleEnabled?.(!enabled), className: `px-3 py-1 rounded-full text-sm font-medium transition-colors ${enabled
                            ? 'bg-green-100 text-green-800 hover:bg-green-200'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`, children: enabled ? 'Auto-detect ON' : 'Auto-detect OFF' }), (0, jsx_runtime_1.jsx)("button", { onClick: () => setShowDetails(!showDetails), className: "p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded", title: "Show details", children: (0, jsx_runtime_1.jsx)("svg", { className: `w-4 h-4 transition-transform ${showDetails ? 'rotate-180' : ''}`, fill: "none", stroke: "currentColor", viewBox: "0 0 24 24", children: (0, jsx_runtime_1.jsx)("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M19 9l-7 7-7-7" }) }) })] }), showDetails && ((0, jsx_runtime_1.jsxs)("div", { className: "mt-3 space-y-3", children: [(0, jsx_runtime_1.jsxs)("div", { className: "p-3 bg-gray-50 rounded-lg", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-center justify-between mb-2", children: [(0, jsx_runtime_1.jsx)("span", { className: "text-sm font-medium text-gray-700", children: "Detection Confidence" }), (0, jsx_runtime_1.jsx)("span", { className: `text-sm font-medium ${getConfidenceColor(confidence)}`, children: formatPercentage(confidence) })] }), (0, jsx_runtime_1.jsx)("div", { className: "w-full bg-gray-200 rounded-full h-2", children: (0, jsx_runtime_1.jsx)("div", { className: `h-2 rounded-full transition-all duration-300 ${confidence >= 0.8 ? 'bg-green-500' :
                                        confidence >= 0.6 ? 'bg-yellow-500' : 'bg-red-500'}`, style: { width: `${confidence * 100}%` } }) })] }), enabled && currentLanguage !== 'unknown' && ((0, jsx_runtime_1.jsxs)("div", { className: "p-3 bg-blue-50 rounded-lg", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-sm font-medium text-gray-700 mb-2", children: "Is this language detection correct?" }), (0, jsx_runtime_1.jsxs)("div", { className: "flex space-x-2", children: [(0, jsx_runtime_1.jsx)("button", { onClick: handleConfirmCorrect, className: "px-3 py-1 bg-green-500 text-white text-sm rounded hover:bg-green-600 transition-colors", children: "\u2713 Correct" }), (0, jsx_runtime_1.jsx)("button", { onClick: handleConfirmIncorrect, className: "px-3 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600 transition-colors", children: "\u2717 Wrong" })] })] })), stats && ((0, jsx_runtime_1.jsxs)("div", { className: "p-3 bg-gray-50 rounded-lg", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-sm font-medium text-gray-700 mb-2", children: "Statistics" }), (0, jsx_runtime_1.jsxs)("div", { className: "grid grid-cols-2 gap-3 text-sm", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("span", { className: "text-gray-600", children: "Total Detections:" }), (0, jsx_runtime_1.jsx)("span", { className: "ml-1 font-medium", children: stats.totalDetections })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("span", { className: "text-gray-600", children: "Accuracy:" }), (0, jsx_runtime_1.jsxs)("span", { className: "ml-1 font-medium", children: [stats.accuracyRate.toFixed(1), "%"] })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("span", { className: "text-gray-600", children: "Avg Confidence:" }), (0, jsx_runtime_1.jsx)("span", { className: "ml-1 font-medium", children: formatPercentage(stats.averageConfidence) })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("span", { className: "text-gray-600", children: "Processing Time:" }), (0, jsx_runtime_1.jsxs)("span", { className: "ml-1 font-medium", children: [stats.averageProcessingTime.toFixed(0), "ms"] })] })] }), stats.languageDistribution.size > 0 && ((0, jsx_runtime_1.jsxs)("div", { className: "mt-3", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-xs font-medium text-gray-600 mb-1", children: "Language Distribution" }), (0, jsx_runtime_1.jsx)("div", { className: "space-y-1", children: Array.from(stats.languageDistribution.entries())
                                            .sort(([, a], [, b]) => b - a)
                                            .slice(0, 3)
                                            .map(([lang, count]) => ((0, jsx_runtime_1.jsxs)("div", { className: "flex items-center justify-between text-xs", children: [(0, jsx_runtime_1.jsxs)("span", { className: "flex items-center space-x-1", children: [(0, jsx_runtime_1.jsx)("span", { children: LANGUAGE_FLAGS[lang] || '🌍' }), (0, jsx_runtime_1.jsx)("span", { children: LANGUAGE_NAMES[lang] || lang })] }), (0, jsx_runtime_1.jsx)("span", { className: "font-medium", children: count })] }, lang))) })] }))] })), detectionHistory && detectionHistory.length > 0 && ((0, jsx_runtime_1.jsxs)("div", { className: "p-3 bg-gray-50 rounded-lg", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-center justify-between mb-2", children: [(0, jsx_runtime_1.jsx)("span", { className: "text-sm font-medium text-gray-700", children: "Recent Detections" }), (0, jsx_runtime_1.jsxs)("button", { onClick: () => setShowHistory(!showHistory), className: "text-xs text-blue-600 hover:text-blue-800", children: [showHistory ? 'Hide' : 'Show', " History"] })] }), showHistory && ((0, jsx_runtime_1.jsx)("div", { className: "space-y-1 max-h-40 overflow-y-auto", children: detectionHistory.slice(-10).reverse().map((detection, index) => ((0, jsx_runtime_1.jsxs)("div", { className: "flex items-center justify-between text-xs p-2 bg-white rounded", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-center space-x-2", children: [(0, jsx_runtime_1.jsx)("span", { children: LANGUAGE_FLAGS[detection.language] || '🌍' }), (0, jsx_runtime_1.jsx)("span", { className: "font-medium", children: LANGUAGE_NAMES[detection.language] || detection.language }), (0, jsx_runtime_1.jsx)("span", { className: `px-1 rounded text-xs ${getConfidenceBackground(detection.confidence)} ${getConfidenceColor(detection.confidence)}`, children: formatPercentage(detection.confidence) })] }), (0, jsx_runtime_1.jsx)("span", { className: "text-gray-500", children: detection.detectionMethod })] }, index))) }))] }))] }))] }));
};
exports.LanguageDetectionDisplay = LanguageDetectionDisplay;
exports.default = exports.LanguageDetectionDisplay;
