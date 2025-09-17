import React, { useState } from 'react';
import StatusIndicator, { AudioStatus } from './StatusIndicator';
import AudioControls from './AudioControls';
import DeviceInfo from './DeviceInfo';
import AudioMetrics from './AudioMetrics';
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