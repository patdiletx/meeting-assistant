"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const defaultSettings = {
    noiseReduction: {
        enabled: true,
        intensity: 'medium',
        adaptiveMode: true,
    },
    volumeNormalization: {
        enabled: true,
        targetLevel: -12,
        compressionRatio: 3,
        attackTime: 10,
        releaseTime: 100,
    },
    echoCancellation: {
        enabled: true,
        filterLength: 2048,
        stepSize: 0.1,
        doubletalkDetection: true,
        residualEchoSuppression: true,
    },
    packetLossRecovery: {
        enabled: true,
        detectionThreshold: 50,
        maxGapFill: 500,
        predictionModel: 'adaptive',
        mlConfig: {
            modelType: 'gru',
            enableVoiceAdaptation: true,
            maxInferenceLatency: 3,
            fallbackToSimple: true,
            enableContinuousLearning: true,
            confidenceThreshold: 0.7,
        },
    },
};
const SettingsPanel = ({ isOpen, onClose, onSave, currentSettings }) => {
    const [settings, setSettings] = (0, react_1.useState)(currentSettings || defaultSettings);
    const [devices, setDevices] = (0, react_1.useState)([]);
    const [selectedInputDevice, setSelectedInputDevice] = (0, react_1.useState)('');
    const [selectedOutputDevice, setSelectedOutputDevice] = (0, react_1.useState)('');
    (0, react_1.useEffect)(() => {
        if (isOpen) {
            loadAudioDevices();
        }
    }, [isOpen]);
    const loadAudioDevices = async () => {
        try {
            // For now, use mock data until the API is implemented
            const mockDevices = [
                { id: 'default-input', name: 'Default Microphone', isDefault: true, isVirtual: false },
                { id: 'usb-mic', name: 'USB Microphone', isDefault: false, isVirtual: false },
                { id: 'oyemebien-virtual', name: 'OyemeBien Virtual Microphone', isDefault: false, isVirtual: true }
            ];
            setDevices(mockDevices);
            // Set defaults
            setSelectedInputDevice('default-input');
            setSelectedOutputDevice('oyemebien-virtual');
        }
        catch (error) {
            console.error('Failed to load audio devices:', error);
        }
    };
    const handleSave = () => {
        onSave(settings);
        onClose();
    };
    const handleReset = () => {
        setSettings(defaultSettings);
    };
    const updateSetting = (category, setting, value) => {
        setSettings(prev => ({
            ...prev,
            [category]: {
                ...prev[category],
                [setting]: value
            }
        }));
    };
    const updateMLSetting = (setting, value) => {
        setSettings(prev => ({
            ...prev,
            packetLossRecovery: {
                ...prev.packetLossRecovery,
                mlConfig: {
                    ...prev.packetLossRecovery.mlConfig,
                    [setting]: value
                }
            }
        }));
    };
    const handleDeviceChange = async (deviceId, type) => {
        try {
            // For now, just update the UI state
            if (type === 'input') {
                setSelectedInputDevice(deviceId);
            }
            else {
                setSelectedOutputDevice(deviceId);
            }
            console.log(`${type} device changed to:`, deviceId);
        }
        catch (error) {
            console.error(`Failed to set ${type} device:`, error);
        }
    };
    if (!isOpen)
        return null;
    return ((0, jsx_runtime_1.jsx)("div", { className: "settings-overlay", children: (0, jsx_runtime_1.jsxs)("div", { className: "settings-panel", children: [(0, jsx_runtime_1.jsxs)("div", { className: "settings-header", children: [(0, jsx_runtime_1.jsx)("h2", { children: "Audio Settings" }), (0, jsx_runtime_1.jsx)("button", { className: "close-button", onClick: onClose, children: "\u00D7" })] }), (0, jsx_runtime_1.jsxs)("div", { className: "settings-content", children: [(0, jsx_runtime_1.jsxs)("section", { className: "settings-section", children: [(0, jsx_runtime_1.jsx)("h3", { children: "Audio Devices" }), (0, jsx_runtime_1.jsxs)("div", { className: "device-selection", children: [(0, jsx_runtime_1.jsxs)("div", { className: "device-group", children: [(0, jsx_runtime_1.jsx)("label", { children: "Input Device (Microphone)" }), (0, jsx_runtime_1.jsxs)("select", { value: selectedInputDevice, onChange: (e) => handleDeviceChange(e.target.value, 'input'), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Select input device..." }), devices.filter(d => !d.isVirtual).map(device => ((0, jsx_runtime_1.jsxs)("option", { value: device.id, children: [device.name, " ", device.isDefault ? '(Default)' : ''] }, device.id)))] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "device-group", children: [(0, jsx_runtime_1.jsx)("label", { children: "Output Device (Virtual Microphone)" }), (0, jsx_runtime_1.jsxs)("select", { value: selectedOutputDevice, onChange: (e) => handleDeviceChange(e.target.value, 'output'), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Select output device..." }), devices.filter(d => d.isVirtual).map(device => ((0, jsx_runtime_1.jsx)("option", { value: device.id, children: device.name }, device.id)))] })] })] })] }), (0, jsx_runtime_1.jsxs)("section", { className: "settings-section", children: [(0, jsx_runtime_1.jsx)("h3", { children: "Audio Enhancement" }), (0, jsx_runtime_1.jsxs)("div", { className: "enhancement-group", children: [(0, jsx_runtime_1.jsx)("h4", { children: "Noise Reduction" }), (0, jsx_runtime_1.jsx)("div", { className: "setting-row", children: (0, jsx_runtime_1.jsxs)("label", { className: "toggle-label", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: settings.noiseReduction.enabled, onChange: (e) => updateSetting('noiseReduction', 'enabled', e.target.checked) }), "Enable Noise Reduction"] }) }), settings.noiseReduction.enabled && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("div", { className: "setting-row", children: [(0, jsx_runtime_1.jsx)("label", { children: "Intensity" }), (0, jsx_runtime_1.jsxs)("select", { value: settings.noiseReduction.intensity, onChange: (e) => updateSetting('noiseReduction', 'intensity', e.target.value), children: [(0, jsx_runtime_1.jsx)("option", { value: "light", children: "Light" }), (0, jsx_runtime_1.jsx)("option", { value: "medium", children: "Medium" }), (0, jsx_runtime_1.jsx)("option", { value: "aggressive", children: "Aggressive" })] })] }), (0, jsx_runtime_1.jsx)("div", { className: "setting-row", children: (0, jsx_runtime_1.jsxs)("label", { className: "toggle-label", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: settings.noiseReduction.adaptiveMode, onChange: (e) => updateSetting('noiseReduction', 'adaptiveMode', e.target.checked) }), "Adaptive Mode"] }) })] }))] }), (0, jsx_runtime_1.jsxs)("div", { className: "enhancement-group", children: [(0, jsx_runtime_1.jsx)("h4", { children: "Volume Normalization" }), (0, jsx_runtime_1.jsx)("div", { className: "setting-row", children: (0, jsx_runtime_1.jsxs)("label", { className: "toggle-label", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: settings.volumeNormalization.enabled, onChange: (e) => updateSetting('volumeNormalization', 'enabled', e.target.checked) }), "Enable Volume Normalization"] }) }), settings.volumeNormalization.enabled && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("div", { className: "setting-row", children: [(0, jsx_runtime_1.jsx)("label", { children: "Target Level (dBFS)" }), (0, jsx_runtime_1.jsx)("input", { type: "range", min: "-18", max: "-6", step: "1", value: settings.volumeNormalization.targetLevel, onChange: (e) => updateSetting('volumeNormalization', 'targetLevel', parseInt(e.target.value)) }), (0, jsx_runtime_1.jsxs)("span", { children: [settings.volumeNormalization.targetLevel, " dBFS"] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "setting-row", children: [(0, jsx_runtime_1.jsx)("label", { children: "Compression Ratio" }), (0, jsx_runtime_1.jsx)("input", { type: "range", min: "1", max: "6", step: "0.5", value: settings.volumeNormalization.compressionRatio, onChange: (e) => updateSetting('volumeNormalization', 'compressionRatio', parseFloat(e.target.value)) }), (0, jsx_runtime_1.jsxs)("span", { children: [settings.volumeNormalization.compressionRatio, ":1"] })] })] }))] }), (0, jsx_runtime_1.jsxs)("div", { className: "enhancement-group", children: [(0, jsx_runtime_1.jsx)("h4", { children: "Echo Cancellation" }), (0, jsx_runtime_1.jsx)("div", { className: "setting-row", children: (0, jsx_runtime_1.jsxs)("label", { className: "toggle-label", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: settings.echoCancellation.enabled, onChange: (e) => updateSetting('echoCancellation', 'enabled', e.target.checked) }), "Enable Echo Cancellation"] }) }), settings.echoCancellation.enabled && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("div", { className: "setting-row", children: (0, jsx_runtime_1.jsxs)("label", { className: "toggle-label", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: settings.echoCancellation.doubletalkDetection, onChange: (e) => updateSetting('echoCancellation', 'doubletalkDetection', e.target.checked) }), "Double-talk Detection"] }) }), (0, jsx_runtime_1.jsx)("div", { className: "setting-row", children: (0, jsx_runtime_1.jsxs)("label", { className: "toggle-label", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: settings.echoCancellation.residualEchoSuppression, onChange: (e) => updateSetting('echoCancellation', 'residualEchoSuppression', e.target.checked) }), "Residual Echo Suppression"] }) })] }))] }), (0, jsx_runtime_1.jsxs)("div", { className: "enhancement-group", children: [(0, jsx_runtime_1.jsx)("h4", { children: "Packet Loss Recovery" }), (0, jsx_runtime_1.jsx)("div", { className: "setting-row", children: (0, jsx_runtime_1.jsxs)("label", { className: "toggle-label", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: settings.packetLossRecovery.enabled, onChange: (e) => updateSetting('packetLossRecovery', 'enabled', e.target.checked) }), "Enable Packet Loss Recovery"] }) }), settings.packetLossRecovery.enabled && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("div", { className: "setting-row", children: [(0, jsx_runtime_1.jsx)("label", { children: "Prediction Model" }), (0, jsx_runtime_1.jsxs)("select", { value: settings.packetLossRecovery.predictionModel, onChange: (e) => updateSetting('packetLossRecovery', 'predictionModel', e.target.value), children: [(0, jsx_runtime_1.jsx)("option", { value: "simple", children: "Simple (Fast)" }), (0, jsx_runtime_1.jsx)("option", { value: "neural", children: "Neural Network (High Quality)" }), (0, jsx_runtime_1.jsx)("option", { value: "adaptive", children: "Adaptive (Balanced)" })] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "setting-row", children: [(0, jsx_runtime_1.jsx)("label", { children: "Detection Threshold (ms)" }), (0, jsx_runtime_1.jsx)("input", { type: "range", min: "25", max: "100", step: "5", value: settings.packetLossRecovery.detectionThreshold, onChange: (e) => updateSetting('packetLossRecovery', 'detectionThreshold', parseInt(e.target.value)) }), (0, jsx_runtime_1.jsxs)("span", { children: [settings.packetLossRecovery.detectionThreshold, " ms"] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "setting-row", children: [(0, jsx_runtime_1.jsx)("label", { children: "Maximum Gap Fill (ms)" }), (0, jsx_runtime_1.jsx)("input", { type: "range", min: "100", max: "1000", step: "50", value: settings.packetLossRecovery.maxGapFill, onChange: (e) => updateSetting('packetLossRecovery', 'maxGapFill', parseInt(e.target.value)) }), (0, jsx_runtime_1.jsxs)("span", { children: [settings.packetLossRecovery.maxGapFill, " ms"] })] }), (settings.packetLossRecovery.predictionModel === 'neural' ||
                                                    settings.packetLossRecovery.predictionModel === 'adaptive') && ((0, jsx_runtime_1.jsxs)("div", { className: "ml-config-section", children: [(0, jsx_runtime_1.jsx)("h5", { children: "Machine Learning Configuration" }), (0, jsx_runtime_1.jsxs)("div", { className: "setting-row", children: [(0, jsx_runtime_1.jsx)("label", { children: "Neural Network Type" }), (0, jsx_runtime_1.jsxs)("select", { value: settings.packetLossRecovery.mlConfig.modelType, onChange: (e) => updateMLSetting('modelType', e.target.value), children: [(0, jsx_runtime_1.jsx)("option", { value: "gru", children: "GRU (Recommended)" }), (0, jsx_runtime_1.jsx)("option", { value: "lstm", children: "LSTM (High Accuracy)" }), (0, jsx_runtime_1.jsx)("option", { value: "rnn", children: "RNN (Fast)" }), (0, jsx_runtime_1.jsx)("option", { value: "transformer", children: "Transformer (Experimental)" })] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "setting-row", children: [(0, jsx_runtime_1.jsxs)("label", { className: "toggle-label", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: settings.packetLossRecovery.mlConfig.enableVoiceAdaptation, onChange: (e) => updateMLSetting('enableVoiceAdaptation', e.target.checked) }), "Enable Voice Adaptation"] }), (0, jsx_runtime_1.jsx)("small", { children: "Learn and adapt to your voice characteristics for better predictions" })] }), (0, jsx_runtime_1.jsxs)("div", { className: "setting-row", children: [(0, jsx_runtime_1.jsxs)("label", { className: "toggle-label", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: settings.packetLossRecovery.mlConfig.enableContinuousLearning, onChange: (e) => updateMLSetting('enableContinuousLearning', e.target.checked) }), "Enable Continuous Learning"] }), (0, jsx_runtime_1.jsx)("small", { children: "Continuously improve predictions from your audio patterns" })] }), (0, jsx_runtime_1.jsxs)("div", { className: "setting-row", children: [(0, jsx_runtime_1.jsxs)("label", { className: "toggle-label", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: settings.packetLossRecovery.mlConfig.fallbackToSimple, onChange: (e) => updateMLSetting('fallbackToSimple', e.target.checked) }), "Fallback to Simple Model"] }), (0, jsx_runtime_1.jsx)("small", { children: "Use simple prediction if ML model fails or is too slow" })] }), (0, jsx_runtime_1.jsxs)("div", { className: "setting-row", children: [(0, jsx_runtime_1.jsx)("label", { children: "Maximum Inference Latency (ms)" }), (0, jsx_runtime_1.jsx)("input", { type: "range", min: "1", max: "10", step: "0.5", value: settings.packetLossRecovery.mlConfig.maxInferenceLatency, onChange: (e) => updateMLSetting('maxInferenceLatency', parseFloat(e.target.value)) }), (0, jsx_runtime_1.jsxs)("span", { children: [settings.packetLossRecovery.mlConfig.maxInferenceLatency, " ms"] }), (0, jsx_runtime_1.jsx)("small", { children: "Higher values allow more complex predictions but add latency" })] }), (0, jsx_runtime_1.jsxs)("div", { className: "setting-row", children: [(0, jsx_runtime_1.jsx)("label", { children: "Confidence Threshold" }), (0, jsx_runtime_1.jsx)("input", { type: "range", min: "0.1", max: "1.0", step: "0.05", value: settings.packetLossRecovery.mlConfig.confidenceThreshold, onChange: (e) => updateMLSetting('confidenceThreshold', parseFloat(e.target.value)) }), (0, jsx_runtime_1.jsxs)("span", { children: [(settings.packetLossRecovery.mlConfig.confidenceThreshold * 100).toFixed(0), "%"] }), (0, jsx_runtime_1.jsx)("small", { children: "Minimum confidence required for ML predictions" })] })] }))] }))] })] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "settings-footer", children: [(0, jsx_runtime_1.jsx)("button", { className: "reset-button", onClick: handleReset, children: "Reset to Defaults" }), (0, jsx_runtime_1.jsxs)("div", { className: "action-buttons", children: [(0, jsx_runtime_1.jsx)("button", { className: "cancel-button", onClick: onClose, children: "Cancel" }), (0, jsx_runtime_1.jsx)("button", { className: "save-button", onClick: handleSave, children: "Save Settings" })] })] })] }) }));
};
exports.default = SettingsPanel;
