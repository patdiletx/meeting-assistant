import React from 'react';
import { AnomalyDetectionResult, AudioAnomalyType } from '../../audio/types';

interface AnomalyAlertsDisplayProps {
  anomalies: AnomalyDetectionResult[];
  onDismissAnomaly?: (anomaly: AnomalyDetectionResult) => void;
  onResolveAnomaly?: (anomaly: AnomalyDetectionResult) => void;
  maxDisplayCount?: number;
}

const AnomalyAlertsDisplay: React.FC<AnomalyAlertsDisplayProps> = ({
  anomalies,
  onDismissAnomaly,
  onResolveAnomaly,
  maxDisplayCount = 5
}) => {
  if (!anomalies || anomalies.length === 0) {
    return null;
  }

  const getAnomalyIcon = (type: AudioAnomalyType): string => {
    switch (type) {
      case AudioAnomalyType.SUDDEN_VOLUME_CHANGE: return '📢';
      case AudioAnomalyType.FREQUENCY_ANOMALY: return '📊';
      case AudioAnomalyType.TEMPORAL_DISRUPTION: return '⚡';
      case AudioAnomalyType.SPECTRAL_ABNORMALITY: return '🌈';
      case AudioAnomalyType.PATTERN_BREAK: return '🔄';
      case AudioAnomalyType.DEVICE_MALFUNCTION: return '🔧';
      case AudioAnomalyType.INTERFERENCE_DETECTED: return '📡';
      case AudioAnomalyType.FEEDBACK_LOOP: return '🔁';
      case AudioAnomalyType.AUDIO_DROPOUT: return '📉';
      case AudioAnomalyType.UNUSUAL_NOISE: return '🌪️';
      default: return '⚠️';
    }
  };

  const getAnomalyTitle = (type: AudioAnomalyType): string => {
    switch (type) {
      case AudioAnomalyType.SUDDEN_VOLUME_CHANGE: return 'Volume Change';
      case AudioAnomalyType.FREQUENCY_ANOMALY: return 'Frequency Anomaly';
      case AudioAnomalyType.TEMPORAL_DISRUPTION: return 'Temporal Disruption';
      case AudioAnomalyType.SPECTRAL_ABNORMALITY: return 'Spectral Anomaly';
      case AudioAnomalyType.PATTERN_BREAK: return 'Pattern Break';
      case AudioAnomalyType.DEVICE_MALFUNCTION: return 'Device Issue';
      case AudioAnomalyType.INTERFERENCE_DETECTED: return 'Interference';
      case AudioAnomalyType.FEEDBACK_LOOP: return 'Feedback Loop';
      case AudioAnomalyType.AUDIO_DROPOUT: return 'Audio Dropout';
      case AudioAnomalyType.UNUSUAL_NOISE: return 'Unusual Noise';
      default: return 'Audio Anomaly';
    }
  };

  const getSeverityColor = (severity: string): string => {
    switch (severity) {
      case 'critical': return '#ff4444';
      case 'high': return '#ff8800';
      case 'medium': return '#ffaa00';
      case 'low': return '#88cc00';
      default: return '#666666';
    }
  };

  const getSeverityIcon = (severity: string): string => {
    switch (severity) {
      case 'critical': return '🔴';
      case 'high': return '🟠';
      case 'medium': return '🟡';
      case 'low': return '🟢';
      default: return 'ℹ️';
    }
  };

  const formatTimestamp = (timestamp: number): string => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString();
  };

  const formatDuration = (duration?: number): string => {
    if (!duration) return '';
    if (duration < 1000) return `${duration.toFixed(0)}ms`;
    return `${(duration / 1000).toFixed(1)}s`;
  };

  const getFrequencyRangeText = (range?: [number, number]): string => {
    if (!range) return '';
    return `${range[0].toFixed(0)}-${range[1].toFixed(0)} Hz`;
  };

  // Sort anomalies by severity and timestamp
  const sortedAnomalies = [...anomalies]
    .sort((a, b) => {
      const severityOrder = { 'critical': 4, 'high': 3, 'medium': 2, 'low': 1 };
      const severityDiff = severityOrder[b.severity] - severityOrder[a.severity];
      if (severityDiff !== 0) return severityDiff;
      return b.timestamp - a.timestamp; // Most recent first
    })
    .slice(0, maxDisplayCount);

  return (
    <div className="anomaly-alerts">
      <div className="anomaly-alerts-header">
        <h3>Audio Anomalies</h3>
        <div className="anomaly-count">
          <span className="count-badge">{anomalies.length}</span>
          {anomalies.length > maxDisplayCount && (
            <span className="overflow-indicator">
              +{anomalies.length - maxDisplayCount} more
            </span>
          )}
        </div>
      </div>

      <div className="anomaly-alerts-list">
        {sortedAnomalies.map((anomaly, index) => (
          <div
            key={`${anomaly.anomalyType}-${anomaly.timestamp}-${index}`}
            className={`anomaly-alert anomaly-${anomaly.severity}`}
            style={{
              borderLeftColor: getSeverityColor(anomaly.severity)
            }}
          >
            <div className="anomaly-alert-header">
              <div className="anomaly-icons">
                <span className="severity-icon">
                  {getSeverityIcon(anomaly.severity)}
                </span>
                <span className="anomaly-icon">
                  {getAnomalyIcon(anomaly.anomalyType)}
                </span>
              </div>

              <div className="anomaly-title">
                <h4>{getAnomalyTitle(anomaly.anomalyType)}</h4>
                <div className="anomaly-meta">
                  <span className="severity-badge">{anomaly.severity.toUpperCase()}</span>
                  <span className="confidence">
                    {(anomaly.confidence * 100).toFixed(0)}%
                  </span>
                  <span className="timestamp">
                    {formatTimestamp(anomaly.timestamp)}
                  </span>
                </div>
              </div>

              <div className="anomaly-actions">
                {anomaly.canAutoResolve && onResolveAnomaly && (
                  <button
                    className="resolve-btn"
                    onClick={() => onResolveAnomaly(anomaly)}
                    title="Auto-resolve this anomaly"
                  >
                    🔧
                  </button>
                )}
                {onDismissAnomaly && (
                  <button
                    className="dismiss-btn"
                    onClick={() => onDismissAnomaly(anomaly)}
                    title="Dismiss this anomaly"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            <div className="anomaly-alert-content">
              <p className="anomaly-description">{anomaly.description}</p>

              {anomaly.suggestedAction && (
                <div className="suggested-action">
                  <strong>Suggestion:</strong> {anomaly.suggestedAction}
                </div>
              )}

              <div className="anomaly-details">
                {anomaly.duration && (
                  <span className="detail-item">
                    Duration: {formatDuration(anomaly.duration)}
                  </span>
                )}

                {anomaly.affectedFrequencyRange && (
                  <span className="detail-item">
                    Frequency: {getFrequencyRangeText(anomaly.affectedFrequencyRange)}
                  </span>
                )}

                <span className="detail-item">
                  Method: {anomaly.metadata.detectionMethod}
                </span>

                <span className="detail-item">
                  Deviation: {anomaly.metadata.baselineDeviation.toFixed(2)}σ
                </span>
              </div>

              {anomaly.metadata.contextualFactors.length > 0 && (
                <div className="contextual-factors">
                  <strong>Context:</strong>
                  <div className="factors-list">
                    {anomaly.metadata.contextualFactors.map((factor, idx) => (
                      <span key={idx} className="factor-tag">{factor}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <style jsx>{`
        .anomaly-alerts {
          background: #f8f9fa;
          border-radius: 8px;
          padding: 16px;
          margin: 16px 0;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }

        .anomaly-alerts-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
          padding-bottom: 8px;
          border-bottom: 1px solid #e0e0e0;
        }

        .anomaly-alerts-header h3 {
          margin: 0;
          color: #333;
          font-size: 18px;
          font-weight: 600;
        }

        .anomaly-count {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .count-badge {
          background: #dc3545;
          color: white;
          padding: 2px 8px;
          border-radius: 12px;
          font-size: 12px;
          font-weight: bold;
          min-width: 20px;
          text-align: center;
        }

        .overflow-indicator {
          font-size: 12px;
          color: #666;
        }

        .anomaly-alerts-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .anomaly-alert {
          background: white;
          border-radius: 6px;
          border-left: 4px solid;
          padding: 12px;
          transition: all 0.2s ease;
        }

        .anomaly-alert:hover {
          box-shadow: 0 2px 8px rgba(0,0,0,0.15);
          transform: translateY(-1px);
        }

        .anomaly-alert-header {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          margin-bottom: 8px;
        }

        .anomaly-icons {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 16px;
        }

        .anomaly-title {
          flex: 1;
        }

        .anomaly-title h4 {
          margin: 0 0 4px 0;
          color: #333;
          font-size: 14px;
          font-weight: 600;
        }

        .anomaly-meta {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 11px;
          color: #666;
        }

        .severity-badge {
          background: #e9ecef;
          padding: 1px 6px;
          border-radius: 3px;
          font-weight: bold;
          text-transform: uppercase;
        }

        .anomaly-critical .severity-badge {
          background: #ffebee;
          color: #c62828;
        }

        .anomaly-high .severity-badge {
          background: #fff3e0;
          color: #ef6c00;
        }

        .anomaly-medium .severity-badge {
          background: #fffde7;
          color: #f57f17;
        }

        .anomaly-low .severity-badge {
          background: #f1f8e9;
          color: #558b2f;
        }

        .confidence {
          background: #e3f2fd;
          color: #1565c0;
          padding: 1px 6px;
          border-radius: 3px;
          font-weight: 500;
        }

        .timestamp {
          font-family: monospace;
        }

        .anomaly-actions {
          display: flex;
          gap: 4px;
        }

        .resolve-btn, .dismiss-btn {
          background: none;
          border: none;
          cursor: pointer;
          padding: 4px;
          border-radius: 3px;
          font-size: 14px;
          transition: background-color 0.2s ease;
        }

        .resolve-btn:hover {
          background: #e8f5e8;
        }

        .dismiss-btn:hover {
          background: #ffeaea;
        }

        .anomaly-alert-content {
          margin-left: 40px;
        }

        .anomaly-description {
          margin: 0 0 8px 0;
          color: #555;
          font-size: 13px;
          line-height: 1.4;
        }

        .suggested-action {
          background: #f8f9fa;
          padding: 8px;
          border-radius: 4px;
          margin-bottom: 8px;
          font-size: 12px;
          border-left: 3px solid #17a2b8;
        }

        .suggested-action strong {
          color: #17a2b8;
        }

        .anomaly-details {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          font-size: 11px;
          color: #666;
          margin-bottom: 8px;
        }

        .detail-item {
          background: #f8f9fa;
          padding: 2px 6px;
          border-radius: 3px;
          font-family: monospace;
        }

        .contextual-factors {
          font-size: 11px;
          margin-top: 8px;
        }

        .contextual-factors strong {
          color: #495057;
        }

        .factors-list {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
          margin-top: 4px;
        }

        .factor-tag {
          background: #e9ecef;
          color: #495057;
          padding: 2px 6px;
          border-radius: 3px;
          font-size: 10px;
        }

        @media (max-width: 768px) {
          .anomaly-alert-header {
            flex-direction: column;
            gap: 8px;
          }

          .anomaly-actions {
            align-self: flex-end;
          }

          .anomaly-details {
            flex-direction: column;
            gap: 4px;
          }
        }
      `}</style>
    </div>
  );
};

export default AnomalyAlertsDisplay;