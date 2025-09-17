import React from 'react';
import { AudioMetrics, VolumeStats, NoiseReductionStats, EchoCancellationStats, DynamicRangeStats, ProblemDetectionResult } from '../../audio/types';
import ProblemAlerts from './ProblemAlerts';

interface LiveMetricsData {
  // Volume levels
  volumeStats?: VolumeStats;

  // Audio quality from ENH-004
  qualityMetrics?: AudioMetrics;

  // Enhancement status
  enhancements: {
    noiseReduction?: {
      enabled: boolean;
      stats?: NoiseReductionStats;
    };
    echoCancellation?: {
      enabled: boolean;
      stats?: EchoCancellationStats;
    };
    volumeNormalization?: {
      enabled: boolean;
      stats?: VolumeStats;
    };
    dynamicRangeCompression?: {
      enabled: boolean;
      stats?: DynamicRangeStats;
    };
    packetLossRecovery?: {
      enabled: boolean;
      recoveredPackets?: number;
      totalPackets?: number;
    };
  };

  // Real-time levels
  currentInputLevel?: number; // dBFS
  currentOutputLevel?: number; // dBFS
  peakLevel?: number; // dBFS
  rmsLevel?: number; // dBFS

  // Problem detection
  problems?: ProblemDetectionResult[];
}

interface LiveMetricsProps {
  data: LiveMetricsData | null;
  isStreaming: boolean;
  onDismissAlert?: (problem: string) => void;
  onAutoFix?: (problem: string) => void;
}

const LiveMetrics: React.FC<LiveMetricsProps> = ({ data, isStreaming, onDismissAlert, onAutoFix }) => {
  if (!data) {
    return (
      <section className="live-metrics-section">
        <h2>Live Audio Metrics</h2>
        <div className="metrics-unavailable">
          <span>No audio data available</span>
        </div>
      </section>
    );
  }

  const getVolumeBarLevel = (level: number): number => {
    // Convert dBFS (-60 to 0) to percentage (0 to 100)
    return Math.max(0, Math.min(100, (level + 60) * (100 / 60)));
  };

  const getVolumeColorClass = (level: number): string => {
    if (level > -6) return 'volume-critical'; // Red - clipping risk
    if (level > -12) return 'volume-good'; // Green - good level
    if (level > -24) return 'volume-fair'; // Yellow - acceptable
    return 'volume-low'; // Gray - too low
  };

  const getQualityColorClass = (score: number): string => {
    if (score >= 90) return 'quality-excellent';
    if (score >= 70) return 'quality-good';
    if (score >= 50) return 'quality-fair';
    return 'quality-poor';
  };

  const renderVolumeLevel = (label: string, level: number | undefined, showPeak: boolean = false) => {
    if (level === undefined) return null;

    const barLevel = getVolumeBarLevel(level);
    const colorClass = getVolumeColorClass(level);

    return (
      <div className={`volume-meter ${colorClass}`}>
        <div className="volume-header">
          <label>{label}</label>
          <span className="volume-value">{level.toFixed(1)} dBFS</span>
        </div>
        <div className="volume-bar-container">
          <div className="volume-bar">
            <div
              className="volume-fill"
              style={{ width: `${barLevel}%` }}
            />
            {showPeak && data.peakLevel !== undefined && (
              <div
                className="volume-peak-indicator"
                style={{ left: `${getVolumeBarLevel(data.peakLevel)}%` }}
              />
            )}
          </div>
          <div className="volume-scale">
            <span>-60</span>
            <span>-30</span>
            <span>0</span>
          </div>
        </div>
      </div>
    );
  };

  const renderQualityScore = () => {
    if (!data.qualityMetrics) return null;

    const score = data.qualityMetrics.overallScore;
    const colorClass = getQualityColorClass(score);

    return (
      <div className={`quality-score ${colorClass}`}>
        <div className="quality-header">
          <label>Audio Quality</label>
          <span className="quality-value">{score.toFixed(0)}/100</span>
        </div>
        <div className="quality-bar-container">
          <div className="quality-bar">
            <div
              className="quality-fill"
              style={{ width: `${score}%` }}
            />
          </div>
        </div>
        <div className="quality-details">
          <div className="quality-detail">
            <span>SNR: {data.qualityMetrics.signalToNoiseRatio.toFixed(1)} dB</span>
          </div>
          <div className="quality-detail">
            <span>Clarity: {data.qualityMetrics.spectralClarity.toFixed(0)}%</span>
          </div>
          <div className="quality-detail">
            <span>Distortion: {data.qualityMetrics.distortionLevel.toFixed(2)}%</span>
          </div>
        </div>
      </div>
    );
  };

  const renderEnhancementStatus = () => {
    const { enhancements } = data;

    return (
      <div className="enhancements-status">
        <h3>Active Enhancements</h3>
        <div className="enhancement-list">
          <div className={`enhancement-item ${enhancements.noiseReduction?.enabled ? 'active' : 'inactive'}`}>
            <div className="enhancement-header">
              <span className="enhancement-icon">🔇</span>
              <span className="enhancement-name">Noise Reduction</span>
              <span className={`enhancement-status ${enhancements.noiseReduction?.enabled ? 'on' : 'off'}`}>
                {enhancements.noiseReduction?.enabled ? 'ON' : 'OFF'}
              </span>
            </div>
            {enhancements.noiseReduction?.enabled && enhancements.noiseReduction.stats && (
              <div className="enhancement-stats">
                <span>Reduction: {enhancements.noiseReduction.stats.noiseReduction.toFixed(1)} dB</span>
              </div>
            )}
          </div>

          <div className={`enhancement-item ${enhancements.echoCancellation?.enabled ? 'active' : 'inactive'}`}>
            <div className="enhancement-header">
              <span className="enhancement-icon">🔄</span>
              <span className="enhancement-name">Echo Cancellation</span>
              <span className={`enhancement-status ${enhancements.echoCancellation?.enabled ? 'on' : 'off'}`}>
                {enhancements.echoCancellation?.enabled ? 'ON' : 'OFF'}
              </span>
            </div>
            {enhancements.echoCancellation?.enabled && enhancements.echoCancellation.stats && (
              <div className="enhancement-stats">
                <span>ERLE: {enhancements.echoCancellation.stats.erleLevel.toFixed(1)} dB</span>
              </div>
            )}
          </div>

          <div className={`enhancement-item ${enhancements.volumeNormalization?.enabled ? 'active' : 'inactive'}`}>
            <div className="enhancement-header">
              <span className="enhancement-icon">📊</span>
              <span className="enhancement-name">Volume Normalization</span>
              <span className={`enhancement-status ${enhancements.volumeNormalization?.enabled ? 'on' : 'off'}`}>
                {enhancements.volumeNormalization?.enabled ? 'ON' : 'OFF'}
              </span>
            </div>
            {enhancements.volumeNormalization?.enabled && enhancements.volumeNormalization.stats && (
              <div className="enhancement-stats">
                <span>Gain: {enhancements.volumeNormalization.stats.makeupGain.toFixed(1)} dB</span>
              </div>
            )}
          </div>

          <div className={`enhancement-item ${enhancements.dynamicRangeCompression?.enabled ? 'active' : 'inactive'}`}>
            <div className="enhancement-header">
              <span className="enhancement-icon">📈</span>
              <span className="enhancement-name">Dynamic Range Compression</span>
              <span className={`enhancement-status ${enhancements.dynamicRangeCompression?.enabled ? 'on' : 'off'}`}>
                {enhancements.dynamicRangeCompression?.enabled ? 'ON' : 'OFF'}
              </span>
            </div>
            {enhancements.dynamicRangeCompression?.enabled && enhancements.dynamicRangeCompression.stats && (
              <div className="enhancement-stats">
                <span>Ratio: {enhancements.dynamicRangeCompression.stats.compressionRatio.toFixed(1)}:1</span>
              </div>
            )}
          </div>

          <div className={`enhancement-item ${enhancements.packetLossRecovery?.enabled ? 'active' : 'inactive'}`}>
            <div className="enhancement-header">
              <span className="enhancement-icon">🩹</span>
              <span className="enhancement-name">Packet Loss Recovery</span>
              <span className={`enhancement-status ${enhancements.packetLossRecovery?.enabled ? 'on' : 'off'}`}>
                {enhancements.packetLossRecovery?.enabled ? 'ON' : 'OFF'}
              </span>
            </div>
            {enhancements.packetLossRecovery?.enabled && enhancements.packetLossRecovery.recoveredPackets !== undefined && (
              <div className="enhancement-stats">
                <span>Recovered: {enhancements.packetLossRecovery.recoveredPackets}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <section className="live-metrics-section">
      <div className="live-metrics-header">
        <h2>Live Audio Metrics</h2>
        <div className={`streaming-status ${isStreaming ? 'active' : 'inactive'}`}>
          <span className="status-dot" />
          <span>{isStreaming ? 'Streaming' : 'Not Streaming'}</span>
        </div>
      </div>

      <div className="live-metrics-grid">
        {/* Volume Levels */}
        <div className="metrics-group volume-levels">
          <h3>Volume Levels</h3>
          <div className="volume-meters">
            {renderVolumeLevel('Input Level', data.currentInputLevel)}
            {renderVolumeLevel('Output Level', data.currentOutputLevel, true)}
            {data.rmsLevel !== undefined && (
              <div className="volume-text-metric">
                <label>RMS Level:</label>
                <span>{data.rmsLevel.toFixed(1)} dBFS</span>
              </div>
            )}
          </div>
        </div>

        {/* Quality Score */}
        <div className="metrics-group quality-metrics">
          <h3>Quality Score</h3>
          {renderQualityScore()}
        </div>

        {/* Active Enhancements */}
        <div className="metrics-group enhancements-group">
          {renderEnhancementStatus()}
        </div>

        {/* Problem Alerts */}
        {data.problems && data.problems.length > 0 && (
          <div className="metrics-group problems-group">
            <ProblemAlerts
              problems={data.problems}
              onDismissAlert={onDismissAlert}
              onAutoFix={onAutoFix}
            />
          </div>
        )}
      </div>
    </section>
  );
};

export default LiveMetrics;