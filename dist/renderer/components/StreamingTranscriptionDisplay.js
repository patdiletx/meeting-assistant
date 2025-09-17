"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const jsx_runtime_1 = require("react/jsx-runtime");
/**
 * Streaming Transcription Display Component (AI-002)
 * Enhanced real-time transcription display with streaming capabilities
 * Shows live transcription results with minimal latency
 */
const react_1 = require("react");
const StreamingTranscriptionDisplay = ({ segments, stats, config, isActive, mode, onToggleTranscription, onUpdateConfig, onClearTranscripts, onSwitchMode, onSetLowLatencyMode }) => {
    const [isExpanded, setIsExpanded] = (0, react_1.useState)(false);
    const [autoScroll, setAutoScroll] = (0, react_1.useState)(true);
    const [showWordTimings, setShowWordTimings] = (0, react_1.useState)(false);
    const [highlightRecent, setHighlightRecent] = (0, react_1.useState)(true);
    const [latencyWarning, setLatencyWarning] = (0, react_1.useState)(false);
    const transcriptRef = (0, react_1.useRef)(null);
    // Auto-scroll to bottom when new segments arrive
    (0, react_1.useEffect)(() => {
        if (autoScroll && transcriptRef.current) {
            transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
        }
    }, [segments, autoScroll]);
    // Monitor latency and show warnings
    (0, react_1.useEffect)(() => {
        if (stats && 'streamingLatency' in stats) {
            const threshold = mode === 'streaming' ? 500 : 1000; // ms
            setLatencyWarning(stats.streamingLatency > threshold);
        }
    }, [stats, mode]);
    const formatTime = (timestamp) => {
        const date = new Date(timestamp);
        return date.toLocaleTimeString('en-US', {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            fractionalSecondDigits: 1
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
    const getModeColor = (currentMode) => {
        switch (currentMode) {
            case 'streaming': return 'text-blue-400';
            case 'batch': return 'text-purple-400';
            case 'hybrid': return 'text-cyan-400';
            default: return 'text-gray-400';
        }
    };
    const getModeIcon = (currentMode) => {
        switch (currentMode) {
            case 'streaming': return '⚡';
            case 'batch': return '📝';
            case 'hybrid': return '🔄';
            default: return '❓';
        }
    };
    const isRecentSegment = (segment) => {
        return segments.length > 0 && segments.indexOf(segment) >= segments.length - 3;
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
    const handleModeSwitch = (newMode) => {
        if (onSwitchMode) {
            onSwitchMode(newMode);
        }
    };
    const getLatencyStatus = () => {
        if (!stats || !('streamingLatency' in stats)) {
            return { color: 'text-gray-400', icon: '⚫', text: 'No data' };
        }
        const latency = stats.streamingLatency;
        if (latency < 100) {
            return { color: 'text-green-400', icon: '🟢', text: `${latency}ms (Excellent)` };
        }
        else if (latency < 300) {
            return { color: 'text-yellow-400', icon: '🟡', text: `${latency}ms (Good)` };
        }
        else if (latency < 500) {
            return { color: 'text-orange-400', icon: '🟠', text: `${latency}ms (Fair)` };
        }
        else {
            return { color: 'text-red-400', icon: '🔴', text: `${latency}ms (Poor)` };
        }
    };
    const latencyStatus = getLatencyStatus();
    return ((0, jsx_runtime_1.jsxs)("div", { className: "streaming-transcription-display", children: [(0, jsx_runtime_1.jsxs)("div", { className: "transcription-header", children: [(0, jsx_runtime_1.jsxs)("div", { className: "header-left", children: [(0, jsx_runtime_1.jsxs)("h3", { className: "component-title", children: [getModeIcon(mode), " Live Transcription", stats?.modelLoaded && ((0, jsx_runtime_1.jsxs)("span", { className: "model-indicator", children: ["(Whisper ", config?.model || 'base', " - ", mode, ")"] }))] }), (0, jsx_runtime_1.jsxs)("div", { className: "transcription-status", children: [stats?.modelLoaded ? ((0, jsx_runtime_1.jsx)("span", { className: `status-indicator ${isActive && config?.enabled ? 'active' : 'inactive'}`, children: isActive && config?.enabled ? '🟢 Active' : '⚫ Inactive' })) : ((0, jsx_runtime_1.jsx)("span", { className: "status-indicator loading", children: "\uD83D\uDFE1 Loading Model..." })), latencyWarning && ((0, jsx_runtime_1.jsx)("span", { className: "status-indicator warning", children: "\u26A0\uFE0F High Latency" }))] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "header-controls", children: [(0, jsx_runtime_1.jsx)("button", { className: `toggle-button ${config?.enabled ? 'enabled' : 'disabled'}`, onClick: () => onToggleTranscription?.(!config?.enabled), disabled: !stats?.modelLoaded, title: config?.enabled ? 'Disable transcription' : 'Enable transcription', children: config?.enabled ? '⏸️' : '▶️' }), (0, jsx_runtime_1.jsxs)("select", { className: "mode-selector", value: mode, onChange: (e) => handleModeSwitch(e.target.value), title: "Transcription mode", children: [(0, jsx_runtime_1.jsx)("option", { value: "streaming", children: "\u26A1 Streaming" }), (0, jsx_runtime_1.jsx)("option", { value: "batch", children: "\uD83D\uDCDD Batch" }), (0, jsx_runtime_1.jsx)("option", { value: "hybrid", children: "\uD83D\uDD04 Hybrid" })] }), (0, jsx_runtime_1.jsx)("button", { className: "expand-button", onClick: () => setIsExpanded(!isExpanded), title: isExpanded ? 'Collapse' : 'Expand', children: isExpanded ? '🗜️' : '🔍' })] })] }), stats && ((0, jsx_runtime_1.jsxs)("div", { className: "transcription-stats enhanced", children: [(0, jsx_runtime_1.jsxs)("div", { className: "stat-item", children: [(0, jsx_runtime_1.jsx)("span", { className: "stat-label", children: "Segments:" }), (0, jsx_runtime_1.jsx)("span", { className: "stat-value", children: stats.totalSegments })] }), (0, jsx_runtime_1.jsxs)("div", { className: "stat-item", children: [(0, jsx_runtime_1.jsx)("span", { className: "stat-label", children: "Confidence:" }), (0, jsx_runtime_1.jsxs)("span", { className: `stat-value ${getConfidenceColor(stats.averageConfidence)}`, children: [(stats.averageConfidence * 100).toFixed(1), "%"] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "stat-item", children: [(0, jsx_runtime_1.jsx)("span", { className: "stat-label", children: "Processing:" }), (0, jsx_runtime_1.jsxs)("span", { className: "stat-value", children: [stats.processingLatency, "ms"] })] }), 'streamingLatency' in stats && ((0, jsx_runtime_1.jsxs)("div", { className: "stat-item", children: [(0, jsx_runtime_1.jsx)("span", { className: "stat-label", children: "Latency:" }), (0, jsx_runtime_1.jsxs)("span", { className: `stat-value ${latencyStatus.color}`, children: [latencyStatus.icon, " ", latencyStatus.text] })] })), (0, jsx_runtime_1.jsxs)("div", { className: "stat-item", children: [(0, jsx_runtime_1.jsx)("span", { className: "stat-label", children: "WPM:" }), (0, jsx_runtime_1.jsx)("span", { className: "stat-value", children: stats.wordsPerMinute })] }), 'bufferUtilization' in stats && ((0, jsx_runtime_1.jsxs)("div", { className: "stat-item", children: [(0, jsx_runtime_1.jsx)("span", { className: "stat-label", children: "Buffer:" }), (0, jsx_runtime_1.jsxs)("span", { className: "stat-value", children: [stats.bufferUtilization.toFixed(1), "%"] })] })), (0, jsx_runtime_1.jsxs)("div", { className: "stat-item", children: [(0, jsx_runtime_1.jsx)("span", { className: "stat-label", children: "Mode:" }), (0, jsx_runtime_1.jsxs)("span", { className: `stat-value ${getModeColor(mode)}`, children: [getModeIcon(mode), " ", mode] })] })] })), isExpanded && config && ((0, jsx_runtime_1.jsx)("div", { className: "transcription-config enhanced", children: (0, jsx_runtime_1.jsxs)("div", { className: "config-section", children: [(0, jsx_runtime_1.jsxs)("label", { className: "config-label", children: ["Model:", (0, jsx_runtime_1.jsxs)("select", { value: config.model, onChange: (e) => handleModelChange(e.target.value), disabled: !stats?.modelLoaded, className: "config-select", children: [(0, jsx_runtime_1.jsx)("option", { value: "tiny", children: "Tiny (fastest)" }), (0, jsx_runtime_1.jsx)("option", { value: "base", children: "Base (recommended)" }), (0, jsx_runtime_1.jsx)("option", { value: "small", children: "Small (better quality)" }), (0, jsx_runtime_1.jsx)("option", { value: "medium", children: "Medium (high quality)" }), (0, jsx_runtime_1.jsx)("option", { value: "large", children: "Large (best quality)" })] })] }), (0, jsx_runtime_1.jsxs)("label", { className: "config-label", children: ["Language:", (0, jsx_runtime_1.jsxs)("select", { value: config.language || 'auto', onChange: (e) => handleLanguageChange(e.target.value), className: "config-select", children: [(0, jsx_runtime_1.jsx)("option", { value: "auto", children: "Auto-detect" }), (0, jsx_runtime_1.jsx)("option", { value: "en", children: "English" }), (0, jsx_runtime_1.jsx)("option", { value: "es", children: "Spanish" }), (0, jsx_runtime_1.jsx)("option", { value: "fr", children: "French" }), (0, jsx_runtime_1.jsx)("option", { value: "de", children: "German" }), (0, jsx_runtime_1.jsx)("option", { value: "it", children: "Italian" }), (0, jsx_runtime_1.jsx)("option", { value: "pt", children: "Portuguese" }), (0, jsx_runtime_1.jsx)("option", { value: "ru", children: "Russian" }), (0, jsx_runtime_1.jsx)("option", { value: "ja", children: "Japanese" }), (0, jsx_runtime_1.jsx)("option", { value: "ko", children: "Korean" }), (0, jsx_runtime_1.jsx)("option", { value: "zh", children: "Chinese" })] })] }), (0, jsx_runtime_1.jsxs)("label", { className: "config-label", children: ["Confidence Threshold:", (0, jsx_runtime_1.jsx)("input", { type: "range", min: "0", max: "1", step: "0.1", value: config.confidence, onChange: (e) => onUpdateConfig?.({ confidence: parseFloat(e.target.value) }), className: "config-slider" }), (0, jsx_runtime_1.jsxs)("span", { className: "slider-value", children: [(config.confidence * 100).toFixed(0), "%"] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "config-toggles", children: [(0, jsx_runtime_1.jsxs)("label", { className: "config-toggle", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: config?.timestamps, onChange: (e) => onUpdateConfig?.({ timestamps: e.target.checked }) }), (0, jsx_runtime_1.jsx)("span", { children: "Show timestamps" })] }), (0, jsx_runtime_1.jsxs)("label", { className: "config-toggle", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: config.punctuation, onChange: (e) => onUpdateConfig?.({ punctuation: e.target.checked }) }), (0, jsx_runtime_1.jsx)("span", { children: "Auto punctuation" })] }), (0, jsx_runtime_1.jsxs)("label", { className: "config-toggle", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: autoScroll, onChange: (e) => setAutoScroll(e.target.checked) }), (0, jsx_runtime_1.jsx)("span", { children: "Auto-scroll" })] }), (0, jsx_runtime_1.jsxs)("label", { className: "config-toggle", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: showWordTimings, onChange: (e) => setShowWordTimings(e.target.checked) }), (0, jsx_runtime_1.jsx)("span", { children: "Word timings" })] }), (0, jsx_runtime_1.jsxs)("label", { className: "config-toggle", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: highlightRecent, onChange: (e) => setHighlightRecent(e.target.checked) }), (0, jsx_runtime_1.jsx)("span", { children: "Highlight recent" })] }), mode === 'streaming' && ((0, jsx_runtime_1.jsxs)("label", { className: "config-toggle", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", onChange: (e) => onSetLowLatencyMode?.(e.target.checked) }), (0, jsx_runtime_1.jsx)("span", { children: "Low latency mode" })] }))] })] }) })), (0, jsx_runtime_1.jsxs)("div", { className: "transcript-container enhanced", children: [(0, jsx_runtime_1.jsxs)("div", { className: "transcript-controls", children: [(0, jsx_runtime_1.jsxs)("span", { className: "transcript-title", children: ["Transcript (", segments.length, " segments):"] }), (0, jsx_runtime_1.jsxs)("div", { className: "transcript-control-buttons", children: [(0, jsx_runtime_1.jsx)("button", { className: "control-button", onClick: () => setShowWordTimings(!showWordTimings), title: "Toggle word timings", children: "\uD83D\uDD50 Words" }), (0, jsx_runtime_1.jsx)("button", { className: "control-button", onClick: () => setHighlightRecent(!highlightRecent), title: "Toggle recent highlighting", children: "\u2728 Recent" }), (0, jsx_runtime_1.jsx)("button", { className: "clear-button", onClick: onClearTranscripts, disabled: segments.length === 0, title: "Clear all transcripts", children: "\uD83D\uDDD1\uFE0F Clear" })] })] }), (0, jsx_runtime_1.jsx)("div", { ref: transcriptRef, className: `transcript-content enhanced ${segments.length === 0 ? 'empty' : ''}`, children: segments.length === 0 ? ((0, jsx_runtime_1.jsx)("div", { className: "empty-message", children: !config?.enabled ? ("Enable transcription to see live speech-to-text") : !isActive ? ("Start audio streaming to begin transcription") : !stats?.modelLoaded ? ("Loading Whisper model...") : ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("div", { className: "mode-explanation", children: [(0, jsx_runtime_1.jsxs)("h4", { children: [getModeIcon(mode), " ", mode.charAt(0).toUpperCase() + mode.slice(1), " Mode"] }), (0, jsx_runtime_1.jsxs)("p", { children: [mode === 'streaming' && "Real-time transcription with minimal latency. Perfect for live conversations.", mode === 'batch' && "High-accuracy transcription processing in chunks. Best for recorded audio.", mode === 'hybrid' && "Combines streaming speed with batch accuracy. Best of both worlds."] })] }), "\"Waiting for speech...\""] })) })) : (segments.map((segment) => ((0, jsx_runtime_1.jsxs)("div", { className: `transcript-segment enhanced ${highlightRecent && isRecentSegment(segment) ? 'recent' : ''}`, children: [(0, jsx_runtime_1.jsxs)("div", { className: "segment-meta enhanced", children: [config?.timestamps && ((0, jsx_runtime_1.jsx)("span", { className: "segment-time", children: formatTime(Date.now() - (segment.end - segment.start) * 1000) })), (0, jsx_runtime_1.jsxs)("span", { className: `segment-confidence ${getConfidenceColor(segment.confidence)}`, children: [getConfidenceLabel(segment.confidence), " (", (segment.confidence * 100).toFixed(1), "%)"] }), config?.timestamps && ((0, jsx_runtime_1.jsxs)("span", { className: "segment-duration", children: ["(", formatDuration(segment.start, segment.end), ")"] })), segment.id.includes('streaming') && ((0, jsx_runtime_1.jsx)("span", { className: "segment-type streaming", children: "\u26A1 Stream" }))] }), (0, jsx_runtime_1.jsx)("div", { className: "segment-text enhanced", children: segment.text }), showWordTimings && config?.timestamps && segment.words && ((0, jsx_runtime_1.jsx)("div", { className: "segment-words enhanced", children: segment.words.map((word, index) => ((0, jsx_runtime_1.jsx)("span", { className: `word enhanced ${getConfidenceColor(word.confidence)}`, title: `${word.word} (${(word.confidence * 100).toFixed(1)}%) ${word.start.toFixed(1)}-${word.end.toFixed(1)}s`, children: word.word }, index))) }))] }, segment.id)))) })] }), (0, jsx_runtime_1.jsx)("style", { children: `
        .streaming-transcription-display {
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

        .transcription-status {
          display: flex;
          gap: 8px;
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

        .status-indicator.warning {
          background: #ef4444;
          color: white;
        }

        .header-controls {
          display: flex;
          gap: 8px;
          align-items: center;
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

        .mode-selector {
          padding: 4px 8px;
          border: 1px solid #444;
          border-radius: 4px;
          background: #333;
          color: #fff;
          font-size: 12px;
        }

        .toggle-button:hover, .expand-button:hover, .mode-selector:hover {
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

        .transcription-stats.enhanced {
          display: flex;
          gap: 12px;
          padding: 8px 16px;
          background: #1e1e1e;
          border-bottom: 1px solid #333;
          font-size: 11px;
          flex-wrap: wrap;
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

        .transcription-config.enhanced {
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

        .transcript-container.enhanced {
          height: 400px;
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

        .transcript-control-buttons {
          display: flex;
          gap: 8px;
        }

        .control-button, .clear-button {
          padding: 4px 8px;
          border: 1px solid #444;
          border-radius: 4px;
          background: #333;
          color: #fff;
          cursor: pointer;
          font-size: 11px;
        }

        .control-button:hover:not(:disabled), .clear-button:hover:not(:disabled) {
          background: #444;
        }

        .clear-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .transcript-content.enhanced {
          flex: 1;
          overflow-y: auto;
          padding: 16px;
          background: #1a1a1a;
        }

        .transcript-content.enhanced.empty {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
        }

        .empty-message {
          color: #666;
          font-style: italic;
          text-align: center;
        }

        .mode-explanation {
          margin-bottom: 16px;
          padding: 12px;
          background: #222;
          border-radius: 8px;
          border-left: 4px solid #3b82f6;
        }

        .mode-explanation h4 {
          margin: 0 0 8px 0;
          color: #fff;
          font-size: 14px;
        }

        .mode-explanation p {
          margin: 0;
          color: #ccc;
          font-size: 12px;
        }

        .transcript-segment.enhanced {
          margin-bottom: 16px;
          padding: 12px;
          border-left: 3px solid #333;
          background: #222;
          border-radius: 4px;
          transition: all 0.3s ease;
        }

        .transcript-segment.enhanced.recent {
          border-left-color: #10b981;
          background: #1a2e25;
          animation: fadeIn 0.5s ease-in-out;
        }

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .segment-meta.enhanced {
          display: flex;
          gap: 8px;
          margin-bottom: 8px;
          font-size: 11px;
          flex-wrap: wrap;
          align-items: center;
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

        .segment-type.streaming {
          background: #1e40af;
          color: white;
          padding: 1px 4px;
          border-radius: 2px;
          font-size: 10px;
        }

        .segment-text.enhanced {
          color: #fff;
          font-size: 14px;
          line-height: 1.5;
          margin-bottom: 8px;
        }

        .segment-words.enhanced {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
          font-size: 11px;
        }

        .word.enhanced {
          padding: 2px 4px;
          border-radius: 3px;
          background: #333;
          cursor: pointer;
          transition: background 0.2s ease;
        }

        .word.enhanced:hover {
          background: #444;
        }

        .text-green-400 { color: #10b981; }
        .text-yellow-400 { color: #f59e0b; }
        .text-red-400 { color: #ef4444; }
        .text-blue-400 { color: #3b82f6; }
        .text-purple-400 { color: #8b5cf6; }
        .text-cyan-400 { color: #06b6d4; }
        .text-orange-400 { color: #f97316; }
        .text-gray-400 { color: #9ca3af; }
      ` })] }));
};
exports.default = StreamingTranscriptionDisplay;
