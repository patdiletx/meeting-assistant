import React, { useState } from 'react';
import StatusIndicator, { AudioStatus } from './StatusIndicator';
import AudioControls from './AudioControls';
import DeviceInfo from './DeviceInfo';
import AudioMetrics from './AudioMetrics';
import LiveMetrics from './LiveMetrics';
import SettingsPanel from './SettingsPanel';
import AudioVisualizer from './AudioVisualizer';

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

  // Control handlers
  onCreateDevice: () => Promise<void>;
  onStartStreaming: () => Promise<void>;
  onStopStreaming: () => Promise<void>;
  onTestDevice: () => Promise<void>;
  onClearError: () => void;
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
  onCreateDevice,
  onStartStreaming,
  onStopStreaming,
  onTestDevice,
  onClearError
}) => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const handleSaveSettings = async (settings: any) => {
    try {
      // For now, just log the settings
      console.log('Settings saved:', settings);
    } catch (error) {
      console.error('Failed to save settings:', error);
    }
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
      }
    };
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
          />
        </div>

        {/* Performance Metrics */}
        {metrics && (
          <div className="dashboard-section metrics">
            <AudioMetrics metrics={metrics} />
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