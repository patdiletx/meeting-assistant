import React, { useState } from 'react';
import StatusIndicator, { AudioStatus } from './StatusIndicator';
import AudioControls from './AudioControls';
import DeviceInfo from './DeviceInfo';
import AudioMetrics from './AudioMetrics';
import LiveMetrics from './LiveMetrics';
import EnhancementActivityLog from './EnhancementActivityLog';
import SettingsPanel from './SettingsPanel';
import AudioVisualizer from './AudioVisualizer';
import TranscriptionDisplay from './TranscriptionDisplay';
import StreamingTranscriptionDisplay from './StreamingTranscriptionDisplay';
import StreamingTranscriptionSettings from './StreamingTranscriptionSettings';
import SentimentAnalysisDisplay from './SentimentAnalysisDisplay';
import SentimentAnalysisSettings from './SentimentAnalysisSettings';
import { AudioProblem, ProblemDetectionResult, TranscriptionSegment, TranscriptionStats, TranscriptionConfig } from '../../audio/types';
import { TranscriptionMode, StreamingTranscriptionStats } from '../../audio/StreamingTranscriptionService';
import { SentimentSegment, SentimentAnalysisStats, SentimentAnalysisConfig, SentimentTrend, ConversationMood } from '../../audio/SentimentAnalysisService';

interface DashboardProps {
  // Status
  status: AudioStatus;
  statusMessage: string;
  error: string | null;

  // Device state
  isConnected: boolean;
  isStreaming: boolean;
  deviceInfo: any;
  metrics: any;

  // Audio data for visualization
  audioData: Float32Array | null;
  sampleRate: number;

  // Transcription data (AI-001 + AI-002)
  transcriptionSegments: TranscriptionSegment[];
  transcriptionStats: TranscriptionStats | null;
  transcriptionConfig: TranscriptionConfig | null;

  // Streaming transcription data (AI-002)
  streamingTranscriptionSegments: TranscriptionSegment[];
  streamingTranscriptionStats: StreamingTranscriptionStats | null;
  transcriptionMode: TranscriptionMode;
  useStreamingTranscription: boolean;

  // Sentiment analysis data (MEET-004)
  sentimentSegments: SentimentSegment[];
  sentimentStats: SentimentAnalysisStats | null;
  sentimentConfig: SentimentAnalysisConfig | null;
  sentimentTrends: SentimentTrend[];
  conversationMoods: ConversationMood[];
  useSentimentAnalysis: boolean;

  // Control handlers
  onCreateDevice: () => Promise<void>;
  onStartStreaming: () => Promise<void>;
  onStopStreaming: () => Promise<void>;
  onTestDevice: () => Promise<void>;
  onClearError: () => void;
  onResetPerformanceCounters?: () => Promise<void>;

  // Transcription handlers (AI-001 + AI-002)
  onToggleTranscription?: (enabled: boolean) => void;
  onUpdateTranscriptionConfig?: (config: Partial<TranscriptionConfig>) => void;
  onClearTranscripts?: () => void;
  onSwitchTranscriptionMode?: (mode: TranscriptionMode) => void;
  onSetLowLatencyMode?: (enabled: boolean) => void;
  onToggleStreamingTranscription?: (enabled: boolean) => void;

  // Sentiment analysis handlers (MEET-004)
  onToggleSentimentAnalysis?: (enabled: boolean) => void;
  onUpdateSentimentConfig?: (config: Partial<SentimentAnalysisConfig>) => void;
  onClearSentimentData?: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({
  status,
  statusMessage,
  error,
  isConnected,
  isStreaming,
  deviceInfo,
  metrics,
  audioData,
  sampleRate,
  transcriptionSegments,
  transcriptionStats,
  transcriptionConfig,
  streamingTranscriptionSegments,
  streamingTranscriptionStats,
  transcriptionMode,
  useStreamingTranscription,
  sentimentSegments,
  sentimentStats,
  sentimentConfig,
  sentimentTrends,
  conversationMoods,
  useSentimentAnalysis,
  onCreateDevice,
  onStartStreaming,
  onStopStreaming,
  onTestDevice,
  onClearError,
  onResetPerformanceCounters,
  onToggleTranscription,
  onUpdateTranscriptionConfig,
  onClearTranscripts,
  onSwitchTranscriptionMode,
  onSetLowLatencyMode,
  onToggleStreamingTranscription,
  onToggleSentimentAnalysis,
  onUpdateSentimentConfig,
  onClearSentimentData
}) => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [dismissedAlerts, setDismissedAlerts] = useState<Set<AudioProblem>>(new Set());

  const handleSaveSettings = async (settings: any) => {
    try {
      // For now, just log the settings
      console.log('Settings saved:', settings);
    } catch (error) {
      console.error('Failed to save settings:', error);
    }
  };

  const handleDismissAlert = (problem: AudioProblem) => {
    setDismissedAlerts(prev => new Set([...prev, problem]));
  };

  const handleAutoFix = (problem: AudioProblem) => {
    // Implement auto-fix logic here
    switch (problem) {
      case AudioProblem.LOW_VOLUME:
        console.log('Auto-fixing low volume: enabling volume normalization');
        // Would call IPC to enable volume normalization
        break;
      case AudioProblem.EXCESSIVE_NOISE:
        console.log('Auto-fixing excessive noise: enabling noise reduction');
        // Would call IPC to enable noise reduction
        break;
      case AudioProblem.CLIPPING:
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
    if (!metrics) return null;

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
            contentType: 'speech' as const,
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
  const generateMockProblems = (): ProblemDetectionResult[] => {
    const problems: ProblemDetectionResult[] = [];

    // Only show problems when streaming for realism
    if (!isStreaming) return problems;

    // Simulate some common problems
    if (metrics?.signalToNoiseRatio && metrics.signalToNoiseRatio < 15) {
      problems.push({
        problem: AudioProblem.EXCESSIVE_NOISE,
        severity: 'medium',
        confidence: 78,
        suggestedAction: 'Enable noise reduction or move to a quieter location',
        autoFixAvailable: true
      });
    }

    if (metrics?.qualityScore && metrics.qualityScore < 50) {
      problems.push({
        problem: AudioProblem.LOW_VOLUME,
        severity: 'medium',
        confidence: 85,
        suggestedAction: 'Increase microphone gain or move closer to microphone',
        autoFixAvailable: true
      });
    }

    // Simulate occasional distortion
    if (Math.random() < 0.3) {
      problems.push({
        problem: AudioProblem.DISTORTION,
        severity: 'high',
        confidence: 82,
        suggestedAction: 'Check microphone connection and reduce input gain',
        autoFixAvailable: false
      });
    }

    return problems;
  };
  return (
    <div className="dashboard">
      <div className="dashboard-grid">
        {/* Status Overview - Full width at top */}
        <div className="dashboard-section status-overview">
          <StatusIndicator
            status={status}
            message={statusMessage}
            error={error}
            qualityMetrics={metrics ? {
              overallScore: metrics.qualityScore,
              signalToNoiseRatio: metrics.signalToNoiseRatio,
              distortionLevel: metrics.distortionLevel || 0,
              spectralClarity: metrics.spectralClarity,
              temporalStability: metrics.temporalStability,
              dynamicRange: metrics.dynamicRange,
              voiceActivity: metrics.voiceActivity
            } : undefined}
            onClearError={onClearError}
          />
        </div>

        {/* Main Control Panel */}
        <div className="dashboard-section controls">
          <div className="controls-header">
            <button
              className="settings-button"
              onClick={() => setIsSettingsOpen(true)}
              title="Audio Settings"
            >
              ⚙️ Settings
            </button>
          </div>
          <AudioControls
            isConnected={isConnected}
            isStreaming={isStreaming}
            hasVirtualDevice={deviceInfo?.virtualDevice || false}
            onCreateDevice={onCreateDevice}
            onStartStreaming={onStartStreaming}
            onStopStreaming={onStopStreaming}
            onTestDevice={onTestDevice}
          />
        </div>

        {/* Device Information */}
        <div className="dashboard-section device-info">
          <DeviceInfo deviceInfo={deviceInfo} />
        </div>

        {/* Live Audio Metrics - MON-001 */}
        <div className="dashboard-section live-metrics">
          <LiveMetrics
            data={getLiveMetricsData()}
            isStreaming={isStreaming}
            onDismissAlert={handleDismissAlert}
            onAutoFix={handleAutoFix}
          />
        </div>

        {/* Enhancement Activity Log - MON-003 */}
        <div className="dashboard-section activity-log">
          <EnhancementActivityLog
            isStreaming={isStreaming}
            enhancements={getLiveMetricsData()?.enhancements || {}}
            problems={getLiveMetricsData()?.problems}
          />
        </div>

        {/* Performance Metrics */}
        {metrics && (
          <div className="dashboard-section metrics">
            <AudioMetrics
              metrics={metrics}
              onResetCounters={onResetPerformanceCounters}
            />
          </div>
        )}

        {/* Audio Visualizer */}
        <div className="dashboard-section visualizer">
          <AudioVisualizer
            audioData={audioData}
            sampleRate={sampleRate}
            isActive={isStreaming}
            width={800}
            height={300}
            showWaveform={true}
            showSpectrum={true}
            backgroundColor="#1a1a1a"
            waveformColor="#00ff88"
            spectrumColor="#0088ff"
          />
        </div>

        {/* Streaming Transcription Settings - AI-002 */}
        <div className="dashboard-section transcription-settings">
          <StreamingTranscriptionSettings
            config={{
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
            } as any}
            mode={transcriptionMode}
            onConfigChange={onUpdateTranscriptionConfig}
            onModeChange={onSwitchTranscriptionMode || (() => {})}
            onReset={() => {
              // Reset to default config
              onUpdateTranscriptionConfig?.({
                model: 'base',
                confidence: 0.5,
                punctuation: true,
                timestamps: true
              });
            }}
            onExportConfig={() => {
              // Export config functionality
              console.log('Export config clicked');
            }}
            onImportConfig={(config) => {
              onUpdateTranscriptionConfig?.(config);
            }}
          />
        </div>

        {/* Transcription Display - AI-001 + AI-002 */}
        <div className="dashboard-section transcription">
          {useStreamingTranscription ? (
            <StreamingTranscriptionDisplay
              segments={streamingTranscriptionSegments}
              stats={streamingTranscriptionStats}
              config={transcriptionConfig}
              isActive={isStreaming}
              mode={transcriptionMode}
              onToggleTranscription={onToggleStreamingTranscription}
              onUpdateConfig={onUpdateTranscriptionConfig}
              onClearTranscripts={onClearTranscripts}
              onSwitchMode={onSwitchTranscriptionMode}
              onSetLowLatencyMode={onSetLowLatencyMode}
            />
          ) : (
            <TranscriptionDisplay
              segments={transcriptionSegments}
              stats={transcriptionStats}
              config={transcriptionConfig}
              isActive={isStreaming}
              onToggleTranscription={onToggleTranscription}
              onUpdateConfig={onUpdateTranscriptionConfig}
              onClearTranscripts={onClearTranscripts}
            />
          )}
        </div>

        {/* Sentiment Analysis Section */}
        <div className="space-y-6">
          <SentimentAnalysisDisplay
            segments={sentimentSegments}
            stats={sentimentStats}
            config={sentimentConfig}
            trends={sentimentTrends}
            conversationMoods={conversationMoods}
            isActive={useSentimentAnalysis && isStreaming}
            onToggleSentimentAnalysis={onToggleSentimentAnalysis}
            onUpdateConfig={onUpdateSentimentConfig}
            onClearSentimentData={onClearSentimentData}
          />
        </div>
      </div>

      {/* Settings Panel */}
      <SettingsPanel
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSave={handleSaveSettings}
      />
    </div>
  );
};

export default Dashboard;