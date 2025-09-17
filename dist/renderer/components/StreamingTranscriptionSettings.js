"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const jsx_runtime_1 = require("react/jsx-runtime");
/**
 * Streaming Transcription Settings Component (AI-002)
 * Advanced configuration panel for streaming transcription features
 */
const react_1 = require("react");
const StreamingTranscriptionSettings = ({ config, mode, onConfigChange, onModeChange, onReset, onExportConfig, onImportConfig }) => {
    const [activeTab, setActiveTab] = (0, react_1.useState)('basic');
    const [isExpanded, setIsExpanded] = (0, react_1.useState)(false);
    const handleInputChange = (key, value) => {
        onConfigChange({ [key]: value });
    };
    const getPresetConfig = (preset) => {
        switch (preset) {
            case 'ultra-low-latency':
                return {
                    model: 'tiny',
                    streamingBufferDuration: 500,
                    overlapDuration: 100,
                    lowLatencyMode: true,
                    minBufferDuration: 250,
                    maxBufferDuration: 1000,
                    confidence: 0.4,
                    adaptiveBuffering: true,
                    enableVoiceActivityDetection: true,
                    voiceActivityThreshold: -35
                };
            case 'balanced':
                return {
                    model: 'base',
                    streamingBufferDuration: 1000,
                    overlapDuration: 200,
                    lowLatencyMode: false,
                    minBufferDuration: 500,
                    maxBufferDuration: 2000,
                    confidence: 0.5,
                    adaptiveBuffering: true,
                    enableVoiceActivityDetection: true,
                    voiceActivityThreshold: -40
                };
            case 'high-accuracy':
                return {
                    model: 'small',
                    streamingBufferDuration: 1500,
                    overlapDuration: 300,
                    lowLatencyMode: false,
                    minBufferDuration: 750,
                    maxBufferDuration: 3000,
                    confidence: 0.7,
                    adaptiveBuffering: false,
                    enableVoiceActivityDetection: true,
                    voiceActivityThreshold: -45
                };
            case 'hybrid-optimal':
                return {
                    model: 'base',
                    streamingBufferDuration: 800,
                    overlapDuration: 150,
                    lowLatencyMode: false,
                    minBufferDuration: 400,
                    maxBufferDuration: 1500,
                    confidence: 0.6,
                    adaptiveBuffering: true,
                    enableVoiceActivityDetection: true,
                    voiceActivityThreshold: -38,
                    speakerAdaptation: true,
                    enableWordBoundaryDetection: true
                };
            default:
                return {};
        }
    };
    const applyPreset = (preset) => {
        const presetConfig = getPresetConfig(preset);
        onConfigChange(presetConfig);
    };
    const exportConfig = () => {
        const configData = {
            config,
            mode,
            timestamp: new Date().toISOString(),
            version: '1.0'
        };
        const blob = new Blob([JSON.stringify(configData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `streaming-transcription-config-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    };
    const importConfig = (event) => {
        const file = event.target.files?.[0];
        if (!file)
            return;
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target?.result);
                if (data.config) {
                    onImportConfig(data.config);
                    if (data.mode) {
                        onModeChange(data.mode);
                    }
                }
            }
            catch (error) {
                console.error('Failed to import config:', error);
                alert('Failed to import configuration file');
            }
        };
        reader.readAsText(file);
    };
    return ((0, jsx_runtime_1.jsxs)("div", { className: "streaming-transcription-settings", children: [(0, jsx_runtime_1.jsxs)("div", { className: "settings-header", children: [(0, jsx_runtime_1.jsx)("h3", { className: "settings-title", children: "\uD83C\uDF99\uFE0F Streaming Transcription Settings" }), (0, jsx_runtime_1.jsxs)("div", { className: "settings-actions", children: [(0, jsx_runtime_1.jsxs)("select", { className: "preset-selector", onChange: (e) => e.target.value && applyPreset(e.target.value), value: "", children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Load Preset..." }), (0, jsx_runtime_1.jsx)("option", { value: "ultra-low-latency", children: "\u26A1 Ultra Low Latency" }), (0, jsx_runtime_1.jsx)("option", { value: "balanced", children: "\u2696\uFE0F Balanced" }), (0, jsx_runtime_1.jsx)("option", { value: "high-accuracy", children: "\uD83C\uDFAF High Accuracy" }), (0, jsx_runtime_1.jsx)("option", { value: "hybrid-optimal", children: "\uD83D\uDD04 Hybrid Optimal" })] }), (0, jsx_runtime_1.jsx)("button", { className: "action-button", onClick: exportConfig, children: "\uD83D\uDCE4 Export" }), (0, jsx_runtime_1.jsxs)("label", { className: "action-button file-input-label", children: ["\uD83D\uDCE5 Import", (0, jsx_runtime_1.jsx)("input", { type: "file", accept: ".json", onChange: importConfig, className: "file-input", style: { display: 'none' } })] }), (0, jsx_runtime_1.jsx)("button", { className: "action-button reset", onClick: onReset, children: "\uD83D\uDD04 Reset" }), (0, jsx_runtime_1.jsx)("button", { className: "expand-button", onClick: () => setIsExpanded(!isExpanded), children: isExpanded ? '🗜️' : '🔍' })] })] }), isExpanded && ((0, jsx_runtime_1.jsxs)("div", { className: "settings-content", children: [(0, jsx_runtime_1.jsxs)("div", { className: "tab-navigation", children: [(0, jsx_runtime_1.jsx)("button", { className: `tab ${activeTab === 'basic' ? 'active' : ''}`, onClick: () => setActiveTab('basic'), children: "\uD83D\uDCCB Basic" }), (0, jsx_runtime_1.jsx)("button", { className: `tab ${activeTab === 'streaming' ? 'active' : ''}`, onClick: () => setActiveTab('streaming'), children: "\u26A1 Streaming" }), (0, jsx_runtime_1.jsx)("button", { className: `tab ${activeTab === 'advanced' ? 'active' : ''}`, onClick: () => setActiveTab('advanced'), children: "\u2699\uFE0F Advanced" })] }), activeTab === 'basic' && ((0, jsx_runtime_1.jsxs)("div", { className: "tab-content", children: [(0, jsx_runtime_1.jsxs)("div", { className: "setting-group", children: [(0, jsx_runtime_1.jsx)("h4", { children: "Mode & Model" }), (0, jsx_runtime_1.jsxs)("div", { className: "setting-row", children: [(0, jsx_runtime_1.jsxs)("label", { className: "setting-label", children: ["Transcription Mode:", (0, jsx_runtime_1.jsxs)("select", { value: mode, onChange: (e) => onModeChange(e.target.value), className: "setting-select", children: [(0, jsx_runtime_1.jsx)("option", { value: "streaming", children: "\u26A1 Streaming (Real-time)" }), (0, jsx_runtime_1.jsx)("option", { value: "batch", children: "\uD83D\uDCDD Batch (High accuracy)" }), (0, jsx_runtime_1.jsx)("option", { value: "hybrid", children: "\uD83D\uDD04 Hybrid (Best of both)" })] })] }), (0, jsx_runtime_1.jsxs)("span", { className: "setting-description", children: [mode === 'streaming' && 'Optimized for minimal latency and real-time response', mode === 'batch' && 'Optimized for accuracy with larger processing chunks', mode === 'hybrid' && 'Combines streaming speed with batch accuracy validation'] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "setting-row", children: [(0, jsx_runtime_1.jsxs)("label", { className: "setting-label", children: ["Whisper Model:", (0, jsx_runtime_1.jsxs)("select", { value: config.model, onChange: (e) => handleInputChange('model', e.target.value), className: "setting-select", children: [(0, jsx_runtime_1.jsx)("option", { value: "tiny", children: "Tiny (~39MB) - Fastest" }), (0, jsx_runtime_1.jsx)("option", { value: "base", children: "Base (~74MB) - Recommended" }), (0, jsx_runtime_1.jsx)("option", { value: "small", children: "Small (~244MB) - Better quality" }), (0, jsx_runtime_1.jsx)("option", { value: "medium", children: "Medium (~769MB) - High quality" }), (0, jsx_runtime_1.jsx)("option", { value: "large", children: "Large (~1550MB) - Best quality" })] })] }), (0, jsx_runtime_1.jsx)("span", { className: "setting-description", children: "Larger models provide better accuracy but slower processing" })] }), (0, jsx_runtime_1.jsx)("div", { className: "setting-row", children: (0, jsx_runtime_1.jsxs)("label", { className: "setting-label", children: ["Language:", (0, jsx_runtime_1.jsxs)("select", { value: config.language || 'auto', onChange: (e) => handleInputChange('language', e.target.value === 'auto' ? undefined : e.target.value), className: "setting-select", children: [(0, jsx_runtime_1.jsx)("option", { value: "auto", children: "Auto-detect" }), (0, jsx_runtime_1.jsx)("option", { value: "en", children: "English" }), (0, jsx_runtime_1.jsx)("option", { value: "es", children: "Spanish" }), (0, jsx_runtime_1.jsx)("option", { value: "fr", children: "French" }), (0, jsx_runtime_1.jsx)("option", { value: "de", children: "German" }), (0, jsx_runtime_1.jsx)("option", { value: "it", children: "Italian" }), (0, jsx_runtime_1.jsx)("option", { value: "pt", children: "Portuguese" }), (0, jsx_runtime_1.jsx)("option", { value: "ru", children: "Russian" }), (0, jsx_runtime_1.jsx)("option", { value: "ja", children: "Japanese" }), (0, jsx_runtime_1.jsx)("option", { value: "ko", children: "Korean" }), (0, jsx_runtime_1.jsx)("option", { value: "zh", children: "Chinese" }), (0, jsx_runtime_1.jsx)("option", { value: "ar", children: "Arabic" }), (0, jsx_runtime_1.jsx)("option", { value: "hi", children: "Hindi" })] })] }) })] }), (0, jsx_runtime_1.jsxs)("div", { className: "setting-group", children: [(0, jsx_runtime_1.jsx)("h4", { children: "Quality & Confidence" }), (0, jsx_runtime_1.jsxs)("div", { className: "setting-row", children: [(0, jsx_runtime_1.jsxs)("label", { className: "setting-label", children: ["Confidence Threshold: ", (config.confidence * 100).toFixed(0), "%", (0, jsx_runtime_1.jsx)("input", { type: "range", min: "0", max: "1", step: "0.05", value: config.confidence, onChange: (e) => handleInputChange('confidence', parseFloat(e.target.value)), className: "setting-range" })] }), (0, jsx_runtime_1.jsx)("span", { className: "setting-description", children: "Minimum confidence required to display transcription results" })] }), (0, jsx_runtime_1.jsx)("div", { className: "setting-row", children: (0, jsx_runtime_1.jsxs)("div", { className: "checkbox-group", children: [(0, jsx_runtime_1.jsxs)("label", { className: "checkbox-label", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: config.punctuation, onChange: (e) => handleInputChange('punctuation', e.target.checked) }), (0, jsx_runtime_1.jsx)("span", { children: "Automatic punctuation" })] }), (0, jsx_runtime_1.jsxs)("label", { className: "checkbox-label", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: config.timestamps, onChange: (e) => handleInputChange('timestamps', e.target.checked) }), (0, jsx_runtime_1.jsx)("span", { children: "Word-level timestamps" })] })] }) })] })] })), activeTab === 'streaming' && ((0, jsx_runtime_1.jsxs)("div", { className: "tab-content", children: [(0, jsx_runtime_1.jsxs)("div", { className: "setting-group", children: [(0, jsx_runtime_1.jsx)("h4", { children: "Buffer Management" }), (0, jsx_runtime_1.jsxs)("div", { className: "setting-row", children: [(0, jsx_runtime_1.jsxs)("label", { className: "setting-label", children: ["Streaming Buffer Duration: ", config.streamingBufferDuration, "ms", (0, jsx_runtime_1.jsx)("input", { type: "range", min: "250", max: "3000", step: "50", value: config.streamingBufferDuration, onChange: (e) => handleInputChange('streamingBufferDuration', parseInt(e.target.value)), className: "setting-range" })] }), (0, jsx_runtime_1.jsx)("span", { className: "setting-description", children: "Audio buffer size for streaming processing. Smaller = lower latency, larger = better accuracy" })] }), (0, jsx_runtime_1.jsxs)("div", { className: "setting-row", children: [(0, jsx_runtime_1.jsxs)("label", { className: "setting-label", children: ["Overlap Duration: ", config.overlapDuration, "ms", (0, jsx_runtime_1.jsx)("input", { type: "range", min: "0", max: "500", step: "25", value: config.overlapDuration, onChange: (e) => handleInputChange('overlapDuration', parseInt(e.target.value)), className: "setting-range" })] }), (0, jsx_runtime_1.jsx)("span", { className: "setting-description", children: "Overlap between buffers to maintain context continuity" })] }), (0, jsx_runtime_1.jsx)("div", { className: "setting-row", children: (0, jsx_runtime_1.jsxs)("div", { className: "range-group", children: [(0, jsx_runtime_1.jsxs)("label", { className: "setting-label", children: ["Min Buffer Duration: ", config.minBufferDuration, "ms", (0, jsx_runtime_1.jsx)("input", { type: "range", min: "100", max: "1000", step: "25", value: config.minBufferDuration, onChange: (e) => handleInputChange('minBufferDuration', parseInt(e.target.value)), className: "setting-range" })] }), (0, jsx_runtime_1.jsxs)("label", { className: "setting-label", children: ["Max Buffer Duration: ", config.maxBufferDuration, "ms", (0, jsx_runtime_1.jsx)("input", { type: "range", min: "500", max: "5000", step: "100", value: config.maxBufferDuration, onChange: (e) => handleInputChange('maxBufferDuration', parseInt(e.target.value)), className: "setting-range" })] })] }) }), (0, jsx_runtime_1.jsx)("div", { className: "setting-row", children: (0, jsx_runtime_1.jsxs)("div", { className: "checkbox-group", children: [(0, jsx_runtime_1.jsxs)("label", { className: "checkbox-label", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: config.adaptiveBuffering, onChange: (e) => handleInputChange('adaptiveBuffering', e.target.checked) }), (0, jsx_runtime_1.jsx)("span", { children: "Adaptive buffering" })] }), (0, jsx_runtime_1.jsxs)("label", { className: "checkbox-label", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: config.lowLatencyMode, onChange: (e) => handleInputChange('lowLatencyMode', e.target.checked) }), (0, jsx_runtime_1.jsx)("span", { children: "Low latency mode" })] })] }) })] }), (0, jsx_runtime_1.jsxs)("div", { className: "setting-group", children: [(0, jsx_runtime_1.jsx)("h4", { children: "Voice Activity Detection" }), (0, jsx_runtime_1.jsxs)("div", { className: "setting-row", children: [(0, jsx_runtime_1.jsxs)("label", { className: "checkbox-label", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: config.enableVoiceActivityDetection, onChange: (e) => handleInputChange('enableVoiceActivityDetection', e.target.checked) }), (0, jsx_runtime_1.jsx)("span", { children: "Enable Voice Activity Detection (VAD)" })] }), (0, jsx_runtime_1.jsx)("span", { className: "setting-description", children: "Automatically detect when speech is present to optimize processing" })] }), config.enableVoiceActivityDetection && ((0, jsx_runtime_1.jsxs)("div", { className: "setting-row", children: [(0, jsx_runtime_1.jsxs)("label", { className: "setting-label", children: ["Voice Activity Threshold: ", config.voiceActivityThreshold, "dBFS", (0, jsx_runtime_1.jsx)("input", { type: "range", min: "-60", max: "-20", step: "1", value: config.voiceActivityThreshold, onChange: (e) => handleInputChange('voiceActivityThreshold', parseInt(e.target.value)), className: "setting-range" })] }), (0, jsx_runtime_1.jsx)("span", { className: "setting-description", children: "Audio level threshold for voice detection. Lower = more sensitive" })] }))] })] })), activeTab === 'advanced' && ((0, jsx_runtime_1.jsxs)("div", { className: "tab-content", children: [(0, jsx_runtime_1.jsxs)("div", { className: "setting-group", children: [(0, jsx_runtime_1.jsx)("h4", { children: "Processing Options" }), (0, jsx_runtime_1.jsxs)("div", { className: "setting-row", children: [(0, jsx_runtime_1.jsxs)("div", { className: "checkbox-group", children: [(0, jsx_runtime_1.jsxs)("label", { className: "checkbox-label", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: config.enableWordBoundaryDetection, onChange: (e) => handleInputChange('enableWordBoundaryDetection', e.target.checked) }), (0, jsx_runtime_1.jsx)("span", { children: "Word boundary detection" })] }), (0, jsx_runtime_1.jsxs)("label", { className: "checkbox-label", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: config.speakerAdaptation, onChange: (e) => handleInputChange('speakerAdaptation', e.target.checked) }), (0, jsx_runtime_1.jsx)("span", { children: "Speaker adaptation" })] })] }), (0, jsx_runtime_1.jsx)("span", { className: "setting-description", children: "Advanced features for improved transcription quality" })] }), (0, jsx_runtime_1.jsx)("div", { className: "setting-row", children: (0, jsx_runtime_1.jsxs)("label", { className: "setting-label", children: ["Real-time Processing:", (0, jsx_runtime_1.jsxs)("select", { value: config.realTimeTranscription ? 'enabled' : 'disabled', onChange: (e) => handleInputChange('realTimeTranscription', e.target.value === 'enabled'), className: "setting-select", children: [(0, jsx_runtime_1.jsx)("option", { value: "enabled", children: "Enabled" }), (0, jsx_runtime_1.jsx)("option", { value: "disabled", children: "Disabled" })] })] }) }), (0, jsx_runtime_1.jsxs)("div", { className: "setting-row", children: [(0, jsx_runtime_1.jsxs)("label", { className: "setting-label", children: ["Buffer Duration (Batch): ", config.bufferDuration, "ms", (0, jsx_runtime_1.jsx)("input", { type: "range", min: "1000", max: "10000", step: "500", value: config.bufferDuration, onChange: (e) => handleInputChange('bufferDuration', parseInt(e.target.value)), className: "setting-range" })] }), (0, jsx_runtime_1.jsx)("span", { className: "setting-description", children: "Buffer duration for batch processing mode" })] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "setting-group", children: [(0, jsx_runtime_1.jsx)("h4", { children: "Performance Tuning" }), (0, jsx_runtime_1.jsxs)("div", { className: "performance-indicators", children: [(0, jsx_runtime_1.jsxs)("div", { className: "indicator", children: [(0, jsx_runtime_1.jsx)("span", { className: "indicator-label", children: "Expected Latency:" }), (0, jsx_runtime_1.jsx)("span", { className: "indicator-value", children: config.lowLatencyMode ? '50-200ms' : '100-500ms' })] }), (0, jsx_runtime_1.jsxs)("div", { className: "indicator", children: [(0, jsx_runtime_1.jsx)("span", { className: "indicator-label", children: "Memory Usage:" }), (0, jsx_runtime_1.jsx)("span", { className: "indicator-value", children: config.model === 'tiny' ? 'Low' : config.model === 'base' ? 'Medium' : 'High' })] }), (0, jsx_runtime_1.jsxs)("div", { className: "indicator", children: [(0, jsx_runtime_1.jsx)("span", { className: "indicator-label", children: "CPU Usage:" }), (0, jsx_runtime_1.jsx)("span", { className: "indicator-value", children: config.adaptiveBuffering ? 'Dynamic' : 'Constant' })] })] })] })] }))] })), (0, jsx_runtime_1.jsx)("style", { children: `
        .streaming-transcription-settings {
          border: 1px solid #333;
          border-radius: 8px;
          background: #1a1a1a;
          margin-bottom: 16px;
        }

        .settings-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 16px;
          border-bottom: 1px solid #333;
          background: #222;
        }

        .settings-title {
          margin: 0;
          font-size: 16px;
          font-weight: 600;
          color: #fff;
        }

        .settings-actions {
          display: flex;
          gap: 8px;
          align-items: center;
        }

        .preset-selector, .action-button, .expand-button {
          padding: 4px 8px;
          border: 1px solid #444;
          border-radius: 4px;
          background: #333;
          color: #fff;
          cursor: pointer;
          font-size: 12px;
        }

        .action-button:hover, .expand-button:hover, .preset-selector:hover {
          background: #444;
        }

        .action-button.reset {
          background: #dc2626;
          border-color: #dc2626;
        }

        .file-input-label {
          position: relative;
          overflow: hidden;
        }

        .settings-content {
          padding: 16px;
        }

        .tab-navigation {
          display: flex;
          gap: 4px;
          margin-bottom: 16px;
          border-bottom: 1px solid #333;
        }

        .tab {
          padding: 8px 16px;
          border: none;
          background: transparent;
          color: #888;
          cursor: pointer;
          border-bottom: 2px solid transparent;
          font-size: 14px;
        }

        .tab:hover {
          color: #fff;
        }

        .tab.active {
          color: #3b82f6;
          border-bottom-color: #3b82f6;
        }

        .tab-content {
          min-height: 300px;
        }

        .setting-group {
          margin-bottom: 24px;
        }

        .setting-group h4 {
          margin: 0 0 12px 0;
          font-size: 14px;
          font-weight: 600;
          color: #fff;
          border-bottom: 1px solid #333;
          padding-bottom: 8px;
        }

        .setting-row {
          margin-bottom: 16px;
        }

        .setting-label {
          display: block;
          font-size: 12px;
          color: #ccc;
          margin-bottom: 4px;
        }

        .setting-select, .setting-range {
          width: 100%;
          padding: 6px 8px;
          border: 1px solid #444;
          border-radius: 4px;
          background: #333;
          color: #fff;
          font-size: 12px;
          margin-top: 4px;
        }

        .setting-range {
          padding: 4px 0;
        }

        .setting-description {
          display: block;
          font-size: 11px;
          color: #666;
          margin-top: 4px;
          font-style: italic;
        }

        .checkbox-group {
          display: flex;
          gap: 16px;
          flex-wrap: wrap;
        }

        .checkbox-label {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          color: #ccc;
          cursor: pointer;
        }

        .range-group {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }

        .performance-indicators {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
          gap: 12px;
          padding: 12px;
          background: #222;
          border-radius: 4px;
        }

        .indicator {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .indicator-label {
          font-size: 11px;
          color: #888;
        }

        .indicator-value {
          font-size: 11px;
          color: #fff;
          font-weight: 500;
        }
      ` })] }));
};
exports.default = StreamingTranscriptionSettings;
