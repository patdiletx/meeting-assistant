"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const StatusIndicator_1 = __importDefault(require("./StatusIndicator"));
const AudioControls_1 = __importDefault(require("./AudioControls"));
const DeviceInfo_1 = __importDefault(require("./DeviceInfo"));
const AudioMetrics_1 = __importDefault(require("./AudioMetrics"));
const LiveMetrics_1 = __importDefault(require("./LiveMetrics"));
const EnhancementActivityLog_1 = __importDefault(require("./EnhancementActivityLog"));
const SettingsPanel_1 = __importDefault(require("./SettingsPanel"));
const AudioVisualizer_1 = __importDefault(require("./AudioVisualizer"));
const TranscriptionDisplay_1 = __importDefault(require("./TranscriptionDisplay"));
const StreamingTranscriptionDisplay_1 = __importDefault(require("./StreamingTranscriptionDisplay"));
const StreamingTranscriptionSettings_1 = __importDefault(require("./StreamingTranscriptionSettings"));
const types_1 = require("../../audio/types");
const Dashboard = ({ status, statusMessage, error, isConnected, isStreaming, deviceInfo, metrics, audioData, sampleRate, transcriptionSegments, transcriptionStats, transcriptionConfig, streamingTranscriptionSegments, streamingTranscriptionStats, transcriptionMode, useStreamingTranscription, onCreateDevice, onStartStreaming, onStopStreaming, onTestDevice, onClearError, onResetPerformanceCounters, onToggleTranscription, onUpdateTranscriptionConfig, onClearTranscripts, onSwitchTranscriptionMode, onSetLowLatencyMode, onToggleStreamingTranscription }) => {
    const [isSettingsOpen, setIsSettingsOpen] = (0, react_1.useState)(false);
    const [dismissedAlerts, setDismissedAlerts] = (0, react_1.useState)(new Set());
    const handleSaveSettings = async (settings) => {
        try {
            // For now, just log the settings
            console.log('Settings saved:', settings);
        }
        catch (error) {
            console.error('Failed to save settings:', error);
        }
    };
    const handleDismissAlert = (problem) => {
        setDismissedAlerts(prev => new Set([...prev, problem]));
    };
    const handleAutoFix = (problem) => {
        // Implement auto-fix logic here
        switch (problem) {
            case types_1.AudioProblem.LOW_VOLUME:
                console.log('Auto-fixing low volume: enabling volume normalization');
                // Would call IPC to enable volume normalization
                break;
            case types_1.AudioProblem.EXCESSIVE_NOISE:
                console.log('Auto-fixing excessive noise: enabling noise reduction');
                // Would call IPC to enable noise reduction
                break;
            case types_1.AudioProblem.CLIPPING:
                console.log('Auto-fixing clipping: reducing input gain');
                // Would call IPC to reduce input gain
                break;
            default:
                console.log(`No auto-fix available for ${problem}`);
        }
        // Dismiss the alert after attempting auto-fix
        handleDismissAlert(problem);
    };
    // Transform existing metrics into LiveMetrics format
    const getLiveMetricsData = () => {
        if (!metrics)
            return null;
        return {
            qualityMetrics: {
                overallScore: metrics.qualityScore || 0,
                signalToNoiseRatio: metrics.signalToNoiseRatio || 0,
                spectralClarity: 80, // Default value - would come from quality scoring
                temporalStability: 85, // Default value - would come from quality scoring
                distortionLevel: 0.5, // Default value - would come from quality scoring
                dynamicRange: 35, // Default value - would come from quality scoring
                voiceActivity: isStreaming ? 60 : 0 // Estimate based on streaming status
            },
            currentInputLevel: -18, // Default value - would come from real-time level monitoring
            currentOutputLevel: -12, // Default value - would come from real-time level monitoring
            peakLevel: -6, // Default value - would come from real-time level monitoring
            rmsLevel: -15, // Default value - would come from real-time level monitoring
            enhancements: {
                noiseReduction: {
                    enabled: true, // Would come from settings/status
                    stats: {
                        inputLevel: -18,
                        outputLevel: -15,
                        noiseReduction: 12.5,
                        snrImprovement: 8.3,
                        processingLatency: 2.1,
                        adaptationProgress: 85,
                        isAdapting: false
                    }
                },
                echoCancellation: {
                    enabled: false, // Would come from settings/status
                },
                volumeNormalization: {
                    enabled: true, // Would come from settings/status
                    stats: {
                        inputLevel: -18,
                        outputLevel: -12,
                        gainReduction: 0,
                        makeupGain: 6,
                        compressionRatio: 3.2,
                        peakLevel: -6,
                        rmsLevel: -12,
                        dynamicRange: 35
                    }
                },
                dynamicRangeCompression: {
                    enabled: true, // Would come from settings/status
                    stats: {
                        inputLevel: -18,
                        outputLevel: -12,
                        gainReduction: 2.5,
                        makeupGain: 6,
                        compressionRatio: 3.2,
                        peakLevel: -6,
                        rmsLevel: -12,
                        dynamicRange: 35,
                        compressionMode: 'standard',
                        spectralBalance: 75,
                        contentType: 'speech',
                        adaptationLevel: 80,
                        duckingActive: false,
                        duckingReduction: 0,
                        intelligentGainReduction: 1.2,
                        crossoverFrequencies: [250, 2000, 6000],
                        bandEnergies: [0.3, 0.6, 0.1]
                    }
                },
                packetLossRecovery: {
                    enabled: false, // Would come from settings/status
                    recoveredPackets: 0,
                    totalPackets: 1000
                }
            },
            // Mock problem detection for demonstration
            problems: generateMockProblems().filter(problem => !dismissedAlerts.has(problem.problem))
        };
    };
    // Generate mock problems for demonstration (would come from AudioQualityScoring in real implementation)
    const generateMockProblems = () => {
        const problems = [];
        // Only show problems when streaming for realism
        if (!isStreaming)
            return problems;
        // Simulate some common problems
        if (metrics?.signalToNoiseRatio && metrics.signalToNoiseRatio < 15) {
            problems.push({
                problem: types_1.AudioProblem.EXCESSIVE_NOISE,
                severity: 'medium',
                confidence: 78,
                suggestedAction: 'Enable noise reduction or move to a quieter location',
                autoFixAvailable: true
            });
        }
        if (metrics?.qualityScore && metrics.qualityScore < 50) {
            problems.push({
                problem: types_1.AudioProblem.LOW_VOLUME,
                severity: 'medium',
                confidence: 85,
                suggestedAction: 'Increase microphone gain or move closer to microphone',
                autoFixAvailable: true
            });
        }
        // Simulate occasional distortion
        if (Math.random() < 0.3) {
            problems.push({
                problem: types_1.AudioProblem.DISTORTION,
                severity: 'high',
                confidence: 82,
                suggestedAction: 'Check microphone connection and reduce input gain',
                autoFixAvailable: false
            });
        }
        return problems;
    };
    return ((0, jsx_runtime_1.jsxs)("div", { className: "dashboard", children: [(0, jsx_runtime_1.jsxs)("div", { className: "dashboard-grid", children: [(0, jsx_runtime_1.jsx)("div", { className: "dashboard-section status-overview", children: (0, jsx_runtime_1.jsx)(StatusIndicator_1.default, { status: status, message: statusMessage, error: error, qualityMetrics: metrics ? {
                                overallScore: metrics.qualityScore,
                                signalToNoiseRatio: metrics.signalToNoiseRatio,
                                distortionLevel: metrics.distortionLevel || 0,
                                spectralClarity: metrics.spectralClarity,
                                temporalStability: metrics.temporalStability,
                                dynamicRange: metrics.dynamicRange,
                                voiceActivity: metrics.voiceActivity
                            } : undefined, onClearError: onClearError }) }), (0, jsx_runtime_1.jsxs)("div", { className: "dashboard-section controls", children: [(0, jsx_runtime_1.jsx)("div", { className: "controls-header", children: (0, jsx_runtime_1.jsx)("button", { className: "settings-button", onClick: () => setIsSettingsOpen(true), title: "Audio Settings", children: "\u2699\uFE0F Settings" }) }), (0, jsx_runtime_1.jsx)(AudioControls_1.default, { isConnected: isConnected, isStreaming: isStreaming, hasVirtualDevice: deviceInfo?.virtualDevice || false, onCreateDevice: onCreateDevice, onStartStreaming: onStartStreaming, onStopStreaming: onStopStreaming, onTestDevice: onTestDevice })] }), (0, jsx_runtime_1.jsx)("div", { className: "dashboard-section device-info", children: (0, jsx_runtime_1.jsx)(DeviceInfo_1.default, { deviceInfo: deviceInfo }) }), (0, jsx_runtime_1.jsx)("div", { className: "dashboard-section live-metrics", children: (0, jsx_runtime_1.jsx)(LiveMetrics_1.default, { data: getLiveMetricsData(), isStreaming: isStreaming, onDismissAlert: handleDismissAlert, onAutoFix: handleAutoFix }) }), (0, jsx_runtime_1.jsx)("div", { className: "dashboard-section activity-log", children: (0, jsx_runtime_1.jsx)(EnhancementActivityLog_1.default, { isStreaming: isStreaming, enhancements: getLiveMetricsData()?.enhancements || {}, problems: getLiveMetricsData()?.problems }) }), metrics && ((0, jsx_runtime_1.jsx)("div", { className: "dashboard-section metrics", children: (0, jsx_runtime_1.jsx)(AudioMetrics_1.default, { metrics: metrics, onResetCounters: onResetPerformanceCounters }) })), (0, jsx_runtime_1.jsx)("div", { className: "dashboard-section visualizer", children: (0, jsx_runtime_1.jsx)(AudioVisualizer_1.default, { audioData: audioData, sampleRate: sampleRate, isActive: isStreaming, width: 800, height: 300, showWaveform: true, showSpectrum: true, backgroundColor: "#1a1a1a", waveformColor: "#00ff88", spectrumColor: "#0088ff" }) }), (0, jsx_runtime_1.jsx)("div", { className: "dashboard-section transcription-settings", children: (0, jsx_runtime_1.jsx)(StreamingTranscriptionSettings_1.default, { config: {
                                ...transcriptionConfig,
                                streamingBufferDuration: 1000,
                                overlapDuration: 200,
                                enableVoiceActivityDetection: true,
                                voiceActivityThreshold: -40,
                                adaptiveBuffering: true,
                                minBufferDuration: 500,
                                maxBufferDuration: 2000,
                                enableWordBoundaryDetection: true,
                                speakerAdaptation: true,
                                lowLatencyMode: false
                            }, mode: transcriptionMode, onConfigChange: onUpdateTranscriptionConfig, onModeChange: onSwitchTranscriptionMode || (() => { }), onReset: () => {
                                // Reset to default config
                                onUpdateTranscriptionConfig?.({
                                    model: 'base',
                                    confidence: 0.5,
                                    punctuation: true,
                                    timestamps: true
                                });
                            }, onExportConfig: () => {
                                // Export config functionality
                                console.log('Export config clicked');
                            }, onImportConfig: (config) => {
                                onUpdateTranscriptionConfig?.(config);
                            } }) }), (0, jsx_runtime_1.jsx)("div", { className: "dashboard-section transcription", children: useStreamingTranscription ? ((0, jsx_runtime_1.jsx)(StreamingTranscriptionDisplay_1.default, { segments: streamingTranscriptionSegments, stats: streamingTranscriptionStats, config: transcriptionConfig, isActive: isStreaming, mode: transcriptionMode, onToggleTranscription: onToggleStreamingTranscription, onUpdateConfig: onUpdateTranscriptionConfig, onClearTranscripts: onClearTranscripts, onSwitchMode: onSwitchTranscriptionMode, onSetLowLatencyMode: onSetLowLatencyMode })) : ((0, jsx_runtime_1.jsx)(TranscriptionDisplay_1.default, { segments: transcriptionSegments, stats: transcriptionStats, config: transcriptionConfig, isActive: isStreaming, onToggleTranscription: onToggleTranscription, onUpdateConfig: onUpdateTranscriptionConfig, onClearTranscripts: onClearTranscripts })) })] }), (0, jsx_runtime_1.jsx)(SettingsPanel_1.default, { isOpen: isSettingsOpen, onClose: () => setIsSettingsOpen(false), onSave: handleSaveSettings })] }));
};
exports.default = Dashboard;
