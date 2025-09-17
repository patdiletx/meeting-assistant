import React from 'react';

export type AudioStatus = 'inactive' | 'active' | 'error' | 'streaming';

interface AudioQualityMetrics {
  overallScore?: number; // 0-100
  signalToNoiseRatio?: number; // dB
  spectralClarity?: number; // 0-100
  temporalStability?: number; // 0-100
  distortionLevel?: number; // %THD
  dynamicRange?: number; // dB
  voiceActivity?: number; // % of time speaking
}

interface StatusIndicatorProps {
  status: AudioStatus;
  message: string;
  error?: string | null;
  qualityMetrics?: AudioQualityMetrics;
  onClearError?: () => void;
}

const StatusIndicator: React.FC<StatusIndicatorProps> = ({
  status,
  message,
  error,
  qualityMetrics,
  onClearError
}) => {
  const getQualityStatus = (): 'good' | 'fair' | 'poor' | 'unknown' => {
    if (!qualityMetrics?.overallScore) return 'unknown';
    const score = qualityMetrics.overallScore;
    if (score >= 80) return 'good';
    if (score >= 60) return 'fair';
    return 'poor';
  };

  const getStatusColor = (): string => {
    if (status === 'error') return '#e74c3c'; // Red
    if (status === 'inactive') return '#95a5a6'; // Gray

    // For active/streaming states, use quality-based colors
    if (status === 'streaming' || status === 'active') {
      const qualityStatus = getQualityStatus();
      switch (qualityStatus) {
        case 'good':
          return '#27ae60'; // Green
        case 'fair':
          return '#f39c12'; // Yellow/Orange
        case 'poor':
          return '#e74c3c'; // Red
        case 'unknown':
        default:
          return status === 'streaming' ? '#27ae60' : '#f39c12'; // Default colors
      }
    }

    return '#95a5a6'; // Default gray
  };

  const getStatusLabel = (): string => {
    switch (status) {
      case 'error':
        return 'Error';
      case 'streaming':
        const qualityStatus = getQualityStatus();
        if (qualityStatus === 'good') return 'Excellent';
        if (qualityStatus === 'fair') return 'Good';
        if (qualityStatus === 'poor') return 'Poor Quality';
        return 'Active';
      case 'active':
        return 'Ready';
      case 'inactive':
      default:
        return 'Inactive';
    }
  };

  return (
    <div className="status-section">
      <div className="status-indicator">
        <div className="status-light-container">
          <div
            className="status-light"
            style={{ backgroundColor: getStatusColor() }}
            title={getStatusLabel()}
          />
          <span className="status-label">{getStatusLabel()}</span>
        </div>
        <span className="status-text">{message}</span>
      </div>

      {/* Quality Metrics Display */}
      {qualityMetrics && qualityMetrics.overallScore !== undefined && (
        <div className="quality-metrics">
          <div className="quality-score">
            <label>Audio Quality:</label>
            <div className="quality-bar">
              <div
                className={`quality-fill ${getQualityStatus()}`}
                style={{ width: `${qualityMetrics.overallScore}%` }}
              />
            </div>
            <span className="quality-value">{qualityMetrics.overallScore}/100</span>
          </div>

          {qualityMetrics.signalToNoiseRatio !== undefined && (
            <div className="metric-detail">
              <label>SNR:</label>
              <span>{qualityMetrics.signalToNoiseRatio.toFixed(1)} dB</span>
            </div>
          )}

          {qualityMetrics.distortionLevel !== undefined && (
            <div className="metric-detail">
              <label>Distortion:</label>
              <span>{qualityMetrics.distortionLevel.toFixed(2)}%</span>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="error-message">
          <span>
            <strong>Error:</strong> {error}
          </span>
          {onClearError && (
            <button onClick={onClearError} aria-label="Clear error">
              ×
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default StatusIndicator;