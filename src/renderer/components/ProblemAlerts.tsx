import React from 'react';
import { ProblemDetectionResult, AudioProblem } from '../../audio/types';

interface ProblemAlertsProps {
  problems: ProblemDetectionResult[];
  onDismissAlert?: (problem: AudioProblem) => void;
  onAutoFix?: (problem: AudioProblem) => void;
}

const ProblemAlerts: React.FC<ProblemAlertsProps> = ({
  problems,
  onDismissAlert,
  onAutoFix
}) => {
  if (!problems || problems.length === 0) {
    return null;
  }

  const getSeverityIcon = (severity: string): string => {
    switch (severity) {
      case 'critical': return '🔴';
      case 'high': return '🟠';
      case 'medium': return '🟡';
      case 'low': return '🟢';
      default: return 'ℹ️';
    }
  };

  const getProblemIcon = (problem: AudioProblem): string => {
    switch (problem) {
      case AudioProblem.MUTED_MICROPHONE: return '🔇';
      case AudioProblem.LOW_VOLUME: return '🔉';
      case AudioProblem.CLIPPING: return '📢';
      case AudioProblem.EXCESSIVE_NOISE: return '🌪️';
      case AudioProblem.PACKET_LOSS: return '📡';
      case AudioProblem.ECHO_DETECTED: return '🔄';
      case AudioProblem.DISTORTION: return '📻';
      case AudioProblem.DEVICE_DISCONNECTED: return '🔌';
      case AudioProblem.AUDIO_ANOMALY: return '🚨';
      default: return '⚠️';
    }
  };

  const getProblemTitle = (problem: AudioProblem): string => {
    switch (problem) {
      case AudioProblem.MUTED_MICROPHONE: return 'Microphone Muted';
      case AudioProblem.LOW_VOLUME: return 'Low Volume Detected';
      case AudioProblem.CLIPPING: return 'Audio Clipping';
      case AudioProblem.EXCESSIVE_NOISE: return 'Excessive Background Noise';
      case AudioProblem.PACKET_LOSS: return 'Packet Loss Detected';
      case AudioProblem.ECHO_DETECTED: return 'Echo Detected';
      case AudioProblem.DISTORTION: return 'Audio Distortion';
      case AudioProblem.DEVICE_DISCONNECTED: return 'Device Disconnected';
      case AudioProblem.AUDIO_ANOMALY: return 'Audio Anomaly Detected';
      default: return 'Audio Issue';
    }
  };

  const getSeverityColorClass = (severity: string): string => {
    switch (severity) {
      case 'critical': return 'alert-critical';
      case 'high': return 'alert-high';
      case 'medium': return 'alert-medium';
      case 'low': return 'alert-low';
      default: return 'alert-info';
    }
  };

  const sortedProblems = [...problems].sort((a, b) => {
    const severityOrder = { 'critical': 4, 'high': 3, 'medium': 2, 'low': 1 };
    return severityOrder[b.severity] - severityOrder[a.severity];
  });

  return (
    <div className="problem-alerts">
      <div className="alerts-header">
        <h3>Audio Issues Detected</h3>
        <span className="alert-count">{problems.length} issue{problems.length > 1 ? 's' : ''}</span>
      </div>

      <div className="alerts-list">
        {sortedProblems.map((problemResult, index) => (
          <div
            key={`${problemResult.problem}-${index}`}
            className={`alert-item ${getSeverityColorClass(problemResult.severity)}`}
          >
            <div className="alert-header">
              <div className="alert-icons">
                <span className="severity-icon">{getSeverityIcon(problemResult.severity)}</span>
                <span className="problem-icon">{getProblemIcon(problemResult.problem)}</span>
              </div>
              <div className="alert-title">
                <h4>{getProblemTitle(problemResult.problem)}</h4>
                <span className="severity-badge">{problemResult.severity.toUpperCase()}</span>
              </div>
              <div className="alert-actions">
                {problemResult.autoFixAvailable && onAutoFix && (
                  <button
                    className="auto-fix-btn"
                    onClick={() => onAutoFix(problemResult.problem)}
                    title="Auto-fix this issue"
                  >
                    🔧 Fix
                  </button>
                )}
                {onDismissAlert && (
                  <button
                    className="dismiss-btn"
                    onClick={() => onDismissAlert(problemResult.problem)}
                    title="Dismiss this alert"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            <div className="alert-content">
              <p className="suggested-action">{problemResult.suggestedAction}</p>
              <div className="alert-meta">
                <span className="confidence">
                  Confidence: {problemResult.confidence}%
                </span>
                {problemResult.autoFixAvailable && (
                  <span className="auto-fix-available">
                    🔧 Auto-fix available
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProblemAlerts;