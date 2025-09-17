"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const jsx_runtime_1 = require("react/jsx-runtime");
/**
 * Real-time Transcription Display Component
 * Shows live transcription results from the Whisper integration (AI-001)
 */
const react_1 = require("react");
const TranscriptionDisplay = ({ segments, stats, config, isActive, onToggleTranscription, onUpdateConfig, onClearTranscripts }) => {
    const [isExpanded, setIsExpanded] = (0, react_1.useState)(false);
    const [autoScroll, setAutoScroll] = (0, react_1.useState)(true);
    const transcriptRef = (0, react_1.useRef)(null);
    // Auto-scroll to bottom when new segments arrive
    (0, react_1.useEffect)(() => {
        if (autoScroll && transcriptRef.current) {
            transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
        }
    }, [segments, autoScroll]);
    const formatTime = (timestamp) => {
        const date = new Date(timestamp);
        return date.toLocaleTimeString('en-US', {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    };
    const formatDuration = (start, end) => {
        const duration = end - start;
        return `${duration.toFixed(1)}s`;
    };
    const getConfidenceColor = (confidence) => {
        if (confidence >= 0.8)
            return 'text-green-400';
        if (confidence >= 0.6)
            return 'text-yellow-400';
        return 'text-red-400';
    };
    const getConfidenceLabel = (confidence) => {
        if (confidence >= 0.8)
            return 'High';
        if (confidence >= 0.6)
            return 'Medium';
        return 'Low';
    };
    const handleModelChange = (model) => {
        if (onUpdateConfig) {
            onUpdateConfig({ model: model });
        }
    };
    const handleLanguageChange = (language) => {
        if (onUpdateConfig) {
            onUpdateConfig({ language: language === 'auto' ? undefined : language });
        }
    };
    return ((0, jsx_runtime_1.jsxs)("div", { className: "transcription-display", children: [(0, jsx_runtime_1.jsxs)("div", { className: "transcription-header", children: [(0, jsx_runtime_1.jsxs)("div", { className: "header-left", children: [(0, jsx_runtime_1.jsxs)("h3", { className: "component-title", children: ["\uD83C\uDFA4 Live Transcription", stats?.modelLoaded && ((0, jsx_runtime_1.jsxs)("span", { className: "model-indicator", children: ["(Whisper ", config?.model || 'base', ")"] }))] }), (0, jsx_runtime_1.jsx)("div", { className: "transcription-status", children: stats?.modelLoaded ? ((0, jsx_runtime_1.jsx)("span", { className: `status-indicator ${isActive && config?.enabled ? 'active' : 'inactive'}`, children: isActive && config?.enabled ? '🟢 Active' : '⚫ Inactive' })) : ((0, jsx_runtime_1.jsx)("span", { className: "status-indicator loading", children: "\uD83D\uDFE1 Loading Model..." })) })] }), (0, jsx_runtime_1.jsxs)("div", { className: "header-controls", children: [(0, jsx_runtime_1.jsx)("button", { className: `toggle-button ${config?.enabled ? 'enabled' : 'disabled'}`, onClick: () => onToggleTranscription?.(!config?.enabled), disabled: !stats?.modelLoaded, title: config?.enabled ? 'Disable transcription' : 'Enable transcription', children: config?.enabled ? '⏸️' : '▶️' }), (0, jsx_runtime_1.jsx)("button", { className: "expand-button", onClick: () => setIsExpanded(!isExpanded), title: isExpanded ? 'Collapse' : 'Expand', children: isExpanded ? '🗜️' : '🔍' })] })] }), stats && ((0, jsx_runtime_1.jsxs)("div", { className: "transcription-stats", children: [(0, jsx_runtime_1.jsxs)("div", { className: "stat-item", children: [(0, jsx_runtime_1.jsx)("span", { className: "stat-label", children: "Segments:" }), (0, jsx_runtime_1.jsx)("span", { className: "stat-value", children: stats.totalSegments })] }), (0, jsx_runtime_1.jsxs)("div", { className: "stat-item", children: [(0, jsx_runtime_1.jsx)("span", { className: "stat-label", children: "Avg Confidence:" }), (0, jsx_runtime_1.jsxs)("span", { className: `stat-value ${getConfidenceColor(stats.averageConfidence)}`, children: [(stats.averageConfidence * 100).toFixed(1), "%"] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "stat-item", children: [(0, jsx_runtime_1.jsx)("span", { className: "stat-label", children: "Processing:" }), (0, jsx_runtime_1.jsxs)("span", { className: "stat-value", children: [stats.processingLatency, "ms"] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "stat-item", children: [(0, jsx_runtime_1.jsx)("span", { className: "stat-label", children: "WPM:" }), (0, jsx_runtime_1.jsx)("span", { className: "stat-value", children: stats.wordsPerMinute })] }), (0, jsx_runtime_1.jsxs)("div", { className: "stat-item", children: [(0, jsx_runtime_1.jsx)("span", { className: "stat-label", children: "Language:" }), (0, jsx_runtime_1.jsx)("span", { className: "stat-value", children: stats.languageDetected })] }), (0, jsx_runtime_1.jsxs)("div", { className: "stat-item", children: [(0, jsx_runtime_1.jsx)("span", { className: "stat-label", children: "Buffer:" }), (0, jsx_runtime_1.jsx)("span", { className: `stat-value buffer-${stats.bufferStatus}`, children: stats.bufferStatus })] })] })), isExpanded && config && ((0, jsx_runtime_1.jsx)("div", { className: "transcription-config", children: (0, jsx_runtime_1.jsxs)("div", { className: "config-section", children: [(0, jsx_runtime_1.jsxs)("label", { className: "config-label", children: ["Model:", (0, jsx_runtime_1.jsxs)("select", { value: config.model, onChange: (e) => handleModelChange(e.target.value), disabled: !stats?.modelLoaded, className: "config-select", children: [(0, jsx_runtime_1.jsx)("option", { value: "tiny", children: "Tiny (fastest)" }), (0, jsx_runtime_1.jsx)("option", { value: "base", children: "Base (recommended)" }), (0, jsx_runtime_1.jsx)("option", { value: "small", children: "Small (better quality)" }), (0, jsx_runtime_1.jsx)("option", { value: "medium", children: "Medium (high quality)" }), (0, jsx_runtime_1.jsx)("option", { value: "large", children: "Large (best quality)" })] })] }), (0, jsx_runtime_1.jsxs)("label", { className: "config-label", children: ["Language:", (0, jsx_runtime_1.jsxs)("select", { value: config.language || 'auto', onChange: (e) => handleLanguageChange(e.target.value), className: "config-select", children: [(0, jsx_runtime_1.jsx)("option", { value: "auto", children: "Auto-detect" }), (0, jsx_runtime_1.jsx)("option", { value: "en", children: "English" }), (0, jsx_runtime_1.jsx)("option", { value: "es", children: "Spanish" }), (0, jsx_runtime_1.jsx)("option", { value: "fr", children: "French" }), (0, jsx_runtime_1.jsx)("option", { value: "de", children: "German" }), (0, jsx_runtime_1.jsx)("option", { value: "it", children: "Italian" }), (0, jsx_runtime_1.jsx)("option", { value: "pt", children: "Portuguese" }), (0, jsx_runtime_1.jsx)("option", { value: "ru", children: "Russian" }), (0, jsx_runtime_1.jsx)("option", { value: "ja", children: "Japanese" }), (0, jsx_runtime_1.jsx)("option", { value: "ko", children: "Korean" }), (0, jsx_runtime_1.jsx)("option", { value: "zh", children: "Chinese" })] })] }), (0, jsx_runtime_1.jsxs)("label", { className: "config-label", children: ["Confidence Threshold:", (0, jsx_runtime_1.jsx)("input", { type: "range", min: "0", max: "1", step: "0.1", value: config.confidence, onChange: (e) => onUpdateConfig?.({ confidence: parseFloat(e.target.value) }), className: "config-slider" }), (0, jsx_runtime_1.jsxs)("span", { className: "slider-value", children: [(config.confidence * 100).toFixed(0), "%"] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "config-toggles", children: [(0, jsx_runtime_1.jsxs)("label", { className: "config-toggle", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: config.timestamps, onChange: (e) => onUpdateConfig?.({ timestamps: e.target.checked }) }), (0, jsx_runtime_1.jsx)("span", { children: "Show timestamps" })] }), (0, jsx_runtime_1.jsxs)("label", { className: "config-toggle", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: config.punctuation, onChange: (e) => onUpdateConfig?.({ punctuation: e.target.checked }) }), (0, jsx_runtime_1.jsx)("span", { children: "Auto punctuation" })] }), (0, jsx_runtime_1.jsxs)("label", { className: "config-toggle", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: autoScroll, onChange: (e) => setAutoScroll(e.target.checked) }), (0, jsx_runtime_1.jsx)("span", { children: "Auto-scroll" })] })] })] }) })), (0, jsx_runtime_1.jsxs)("div", { className: "transcript-container", children: [(0, jsx_runtime_1.jsxs)("div", { className: "transcript-controls", children: [(0, jsx_runtime_1.jsx)("span", { className: "transcript-title", children: "Transcript:" }), (0, jsx_runtime_1.jsx)("button", { className: "clear-button", onClick: onClearTranscripts, disabled: segments.length === 0, title: "Clear all transcripts", children: "\uD83D\uDDD1\uFE0F Clear" })] }), (0, jsx_runtime_1.jsx)("div", { ref: transcriptRef, className: `transcript-content ${segments.length === 0 ? 'empty' : ''}`, children: segments.length === 0 ? ((0, jsx_runtime_1.jsx)("div", { className: "empty-message", children: !config?.enabled ? ("Enable transcription to see live speech-to-text") : !isActive ? ("Start audio streaming to begin transcription") : stats?.bufferStatus === 'loading' ? ("Loading Whisper model...") : ("Waiting for speech...") })) : (segments.map((segment) => ((0, jsx_runtime_1.jsxs)("div", { className: "transcript-segment", children: [(0, jsx_runtime_1.jsxs)("div", { className: "segment-meta", children: [config.timestamps && ((0, jsx_runtime_1.jsx)("span", { className: "segment-time", children: formatTime(Date.now() - (segment.end - segment.start) * 1000) })), (0, jsx_runtime_1.jsx)("span", { className: `segment-confidence ${getConfidenceColor(segment.confidence)}`, children: getConfidenceLabel(segment.confidence) }), config.timestamps && ((0, jsx_runtime_1.jsxs)("span", { className: "segment-duration", children: ["(", formatDuration(segment.start, segment.end), ")"] }))] }), (0, jsx_runtime_1.jsx)("div", { className: "segment-text", children: segment.text }), config.timestamps && segment.words && ((0, jsx_runtime_1.jsx)("div", { className: "segment-words", children: segment.words.map((word, index) => ((0, jsx_runtime_1.jsx)("span", { className: `word ${getConfidenceColor(word.confidence)}`, title: `${word.word} (${(word.confidence * 100).toFixed(1)}%)`, children: word.word }, index))) }))] }, segment.id)))) })] }), (0, jsx_runtime_1.jsx)("style", { jsx: true, children: `
        .transcription-display {
          border: 1px solid #333;
          border-radius: 8px;
          background: #1a1a1a;
          overflow: hidden;
        }

        .transcription-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 16px;
          border-bottom: 1px solid #333;
          background: #222;
        }

        .header-left {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .component-title {
          margin: 0;
          font-size: 16px;
          font-weight: 600;
          color: #fff;
        }

        .model-indicator {
          font-size: 12px;
          color: #888;
          font-weight: normal;
        }

        .transcription-status .status-indicator {
          font-size: 12px;
          padding: 2px 6px;
          border-radius: 12px;
          font-weight: 500;
        }

        .status-indicator.active {
          background: #10b981;
          color: white;
        }

        .status-indicator.inactive {
          background: #6b7280;
          color: white;
        }

        .status-indicator.loading {
          background: #f59e0b;
          color: white;
        }

        .header-controls {
          display: flex;
          gap: 8px;
        }

        .toggle-button, .expand-button {
          padding: 6px 12px;
          border: 1px solid #444;
          border-radius: 4px;
          background: #333;
          color: #fff;
          cursor: pointer;
          font-size: 14px;
        }

        .toggle-button:hover, .expand-button:hover {
          background: #444;
        }

        .toggle-button.enabled {
          background: #10b981;
          border-color: #10b981;
        }

        .toggle-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .transcription-stats {
          display: flex;
          gap: 16px;
          padding: 8px 16px;
          background: #1e1e1e;
          border-bottom: 1px solid #333;
          font-size: 12px;
        }

        .stat-item {
          display: flex;
          gap: 4px;
        }

        .stat-label {
          color: #888;
        }

        .stat-value {
          color: #fff;
          font-weight: 500;
        }

        .stat-value.buffer-empty { color: #6b7280; }
        .stat-value.buffer-filling { color: #f59e0b; }
        .stat-value.buffer-ready { color: #10b981; }
        .stat-value.buffer-processing { color: #3b82f6; }

        .transcription-config {
          padding: 16px;
          background: #1e1e1e;
          border-bottom: 1px solid #333;
        }

        .config-section {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
          align-items: start;
        }

        .config-label {
          display: flex;
          flex-direction: column;
          gap: 4px;
          font-size: 12px;
          color: #ccc;
        }

        .config-select, .config-slider {
          padding: 4px 8px;
          border: 1px solid #444;
          border-radius: 4px;
          background: #333;
          color: #fff;
          font-size: 12px;
        }

        .config-slider {
          width: 100%;
        }

        .slider-value {
          font-size: 10px;
          color: #888;
          margin-left: 8px;
        }

        .config-toggles {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .config-toggle {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          color: #ccc;
          cursor: pointer;
        }

        .transcript-container {
          height: 300px;
          display: flex;
          flex-direction: column;
        }

        .transcript-controls {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 8px 16px;
          background: #222;
          border-bottom: 1px solid #333;
        }

        .transcript-title {
          font-size: 12px;
          font-weight: 600;
          color: #ccc;
        }

        .clear-button {
          padding: 4px 8px;
          border: 1px solid #444;
          border-radius: 4px;
          background: #333;
          color: #fff;
          cursor: pointer;
          font-size: 11px;
        }

        .clear-button:hover:not(:disabled) {
          background: #444;
        }

        .clear-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .transcript-content {
          flex: 1;
          overflow-y: auto;
          padding: 16px;
          background: #1a1a1a;
        }

        .transcript-content.empty {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .empty-message {
          color: #666;
          font-style: italic;
          text-align: center;
        }

        .transcript-segment {
          margin-bottom: 16px;
          padding: 8px;
          border-left: 3px solid #333;
          background: #222;
          border-radius: 4px;
        }

        .segment-meta {
          display: flex;
          gap: 8px;
          margin-bottom: 4px;
          font-size: 11px;
        }

        .segment-time {
          color: #888;
        }

        .segment-confidence {
          font-weight: 500;
        }

        .segment-duration {
          color: #666;
        }

        .segment-text {
          color: #fff;
          font-size: 14px;
          line-height: 1.4;
          margin-bottom: 8px;
        }

        .segment-words {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
          font-size: 11px;
        }

        .word {
          padding: 1px 3px;
          border-radius: 2px;
          background: #333;
        }

        .text-green-400 { color: #10b981; }
        .text-yellow-400 { color: #f59e0b; }
        .text-red-400 { color: #ef4444; }
      ` })] }));
};
exports.default = TranscriptionDisplay;
