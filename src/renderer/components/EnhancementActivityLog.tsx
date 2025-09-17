import React, { useState, useEffect } from 'react';

interface EnhancementLogEntry {
  id: string;
  timestamp: Date;
  enhancement: string;
  action: string;
  details: string;
  inputLevel?: number;
  outputLevel?: number;
  improvement?: number;
  severity: 'info' | 'warning' | 'success' | 'error';
}

interface EnhancementActivityLogProps {
  isStreaming: boolean;
  enhancements: {
    noiseReduction?: {
      enabled: boolean;
      stats?: {
        noiseReduction: number;
        snrImprovement: number;
        adaptationProgress: number;
        isAdapting: boolean;
      };
    };
    echoCancellation?: {
      enabled: boolean;
      stats?: {
        erleLevel: number;
        doubletalkDetected: boolean;
        filterConverged: boolean;
      };
    };
    volumeNormalization?: {
      enabled: boolean;
      stats?: {
        inputLevel: number;
        outputLevel: number;
        gainReduction: number;
        makeupGain: number;
      };
    };
    dynamicRangeCompression?: {
      enabled: boolean;
      stats?: {
        inputLevel: number;
        outputLevel: number;
        gainReduction: number;
        compressionRatio: number;
        compressionMode: string;
      };
    };
    packetLossRecovery?: {
      enabled: boolean;
      recoveredPackets?: number;
      totalPackets?: number;
    };
  };
  problems?: Array<{
    problem: string;
    severity: string;
    confidence: number;
    suggestedAction: string;
  }>;
}

const EnhancementActivityLog: React.FC<EnhancementActivityLogProps> = ({
  isStreaming,
  enhancements,
  problems = []
}) => {
  const [logEntries, setLogEntries] = useState<EnhancementLogEntry[]>([]);
  const [maxEntries, setMaxEntries] = useState(100);
  const [isExpanded, setIsExpanded] = useState(false);

  // Generate log entries based on enhancement activity
  useEffect(() => {
    if (!isStreaming) return;

    const newEntries: EnhancementLogEntry[] = [];
    const now = new Date();

    // Monitor noise reduction activity
    if (enhancements.noiseReduction?.enabled && enhancements.noiseReduction.stats) {
      const stats = enhancements.noiseReduction.stats;

      if (stats.isAdapting) {
        newEntries.push({
          id: `nr-adapt-${Date.now()}`,
          timestamp: now,
          enhancement: 'Noise Reduction',
          action: 'Adapting',
          details: `Learning environment noise profile (${stats.adaptationProgress}% complete)`,
          improvement: stats.snrImprovement,
          severity: 'info'
        });
      }

      if (stats.noiseReduction > 0) {
        newEntries.push({
          id: `nr-active-${Date.now()}`,
          timestamp: now,
          enhancement: 'Noise Reduction',
          action: 'Active',
          details: `Reducing noise by ${stats.noiseReduction.toFixed(1)} dB, SNR improved by ${stats.snrImprovement.toFixed(1)} dB`,
          improvement: stats.noiseReduction,
          severity: 'success'
        });
      }
    }

    // Monitor echo cancellation activity
    if (enhancements.echoCancellation?.enabled && enhancements.echoCancellation.stats) {
      const stats = enhancements.echoCancellation.stats;

      if (stats.doubletalkDetected) {
        newEntries.push({
          id: `ec-doubletalk-${Date.now()}`,
          timestamp: now,
          enhancement: 'Echo Cancellation',
          action: 'Doubletalk Detected',
          details: 'Pausing adaptation to prevent divergence during simultaneous speech',
          severity: 'warning'
        });
      }

      if (stats.erleLevel > 10) {
        newEntries.push({
          id: `ec-active-${Date.now()}`,
          timestamp: now,
          enhancement: 'Echo Cancellation',
          action: 'Active',
          details: `Echo return loss: ${stats.erleLevel.toFixed(1)} dB`,
          improvement: stats.erleLevel,
          severity: 'success'
        });
      }

      if (!stats.filterConverged) {
        newEntries.push({
          id: `ec-converging-${Date.now()}`,
          timestamp: now,
          enhancement: 'Echo Cancellation',
          action: 'Converging',
          details: 'Adaptive filter learning room acoustics',
          severity: 'info'
        });
      }
    }

    // Monitor volume normalization activity
    if (enhancements.volumeNormalization?.enabled && enhancements.volumeNormalization.stats) {
      const stats = enhancements.volumeNormalization.stats;

      if (stats.gainReduction > 0) {
        newEntries.push({
          id: `vn-reducing-${Date.now()}`,
          timestamp: now,
          enhancement: 'Volume Normalization',
          action: 'Gain Reduction',
          details: `Reducing gain by ${stats.gainReduction.toFixed(1)} dB to prevent clipping`,
          inputLevel: stats.inputLevel,
          outputLevel: stats.outputLevel,
          severity: 'warning'
        });
      }

      if (stats.makeupGain > 0) {
        newEntries.push({
          id: `vn-boosting-${Date.now()}`,
          timestamp: now,
          enhancement: 'Volume Normalization',
          action: 'Makeup Gain',
          details: `Applying ${stats.makeupGain.toFixed(1)} dB makeup gain for optimal level`,
          inputLevel: stats.inputLevel,
          outputLevel: stats.outputLevel,
          severity: 'success'
        });
      }
    }

    // Monitor dynamic range compression activity
    if (enhancements.dynamicRangeCompression?.enabled && enhancements.dynamicRangeCompression.stats) {
      const stats = enhancements.dynamicRangeCompression.stats;

      if (stats.gainReduction > 1) {
        newEntries.push({
          id: `drc-compressing-${Date.now()}`,
          timestamp: now,
          enhancement: 'Dynamic Range Compression',
          action: 'Compressing',
          details: `${stats.compressionMode} compression: ${stats.compressionRatio.toFixed(1)}:1 ratio, ${stats.gainReduction.toFixed(1)} dB reduction`,
          inputLevel: stats.inputLevel,
          outputLevel: stats.outputLevel,
          improvement: stats.gainReduction,
          severity: 'info'
        });
      }
    }

    // Monitor packet loss recovery activity
    if (enhancements.packetLossRecovery?.enabled && enhancements.packetLossRecovery.recoveredPackets) {
      const recovery = enhancements.packetLossRecovery;
      const lossRate = ((recovery.totalPackets! - recovery.recoveredPackets!) / recovery.totalPackets!) * 100;

      if (recovery.recoveredPackets > 0) {
        newEntries.push({
          id: `plr-recovery-${Date.now()}`,
          timestamp: now,
          enhancement: 'Packet Loss Recovery',
          action: 'Recovering',
          details: `Recovered ${recovery.recoveredPackets} packets using AI prediction (${lossRate.toFixed(1)}% loss rate)`,
          improvement: recovery.recoveredPackets,
          severity: lossRate > 5 ? 'warning' : 'success'
        });
      }
    }

    // Log problem detection and corrections
    problems.forEach(problem => {
      newEntries.push({
        id: `problem-${problem.problem}-${Date.now()}`,
        timestamp: now,
        enhancement: 'Problem Detection',
        action: 'Issue Detected',
        details: `${problem.problem.replace(/_/g, ' ')}: ${problem.suggestedAction} (${problem.confidence}% confidence)`,
        severity: problem.severity === 'high' || problem.severity === 'critical' ? 'error' : 'warning'
      });
    });

    // Add new entries and limit total entries
    if (newEntries.length > 0) {
      setLogEntries(prev => {
        const updated = [...newEntries, ...prev];
        return updated.slice(0, maxEntries);
      });
    }
  }, [isStreaming, enhancements, problems, maxEntries]);

  // Clear log when streaming stops
  useEffect(() => {
    if (!isStreaming) {
      setLogEntries([]);
    }
  }, [isStreaming]);

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'success': return '✅';
      case 'warning': return '⚠️';
      case 'error': return '❌';
      case 'info': default: return 'ℹ️';
    }
  };

  const getSeverityClass = (severity: string) => {
    return `log-entry-${severity}`;
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
  };

  const displayedEntries = isExpanded ? logEntries : logEntries.slice(0, 10);

  return (
    <div className="enhancement-activity-log">
      <div className="log-header">
        <h3>Enhancement Activity Log</h3>
        <div className="log-controls">
          <div className="log-status">
            <span className={`status-indicator ${isStreaming ? 'active' : 'inactive'}`} />
            <span className="entry-count">{logEntries.length} entries</span>
          </div>
          {logEntries.length > 10 && (
            <button
              className="expand-button"
              onClick={() => setIsExpanded(!isExpanded)}
            >
              {isExpanded ? 'Show Less' : `Show All (${logEntries.length})`}
            </button>
          )}
          <button
            className="clear-button"
            onClick={() => setLogEntries([])}
            disabled={logEntries.length === 0}
          >
            Clear
          </button>
        </div>
      </div>

      <div className="log-content">
        {!isStreaming && logEntries.length === 0 && (
          <div className="log-empty">
            <span>Start streaming to see enhancement activity</span>
          </div>
        )}

        {logEntries.length === 0 && isStreaming && (
          <div className="log-empty">
            <span>Monitoring enhancement activity...</span>
          </div>
        )}

        {displayedEntries.length > 0 && (
          <div className="log-entries">
            {displayedEntries.map((entry) => (
              <div
                key={entry.id}
                className={`log-entry ${getSeverityClass(entry.severity)}`}
              >
                <div className="log-entry-header">
                  <span className="log-time">{formatTime(entry.timestamp)}</span>
                  <span className="log-severity-icon">{getSeverityIcon(entry.severity)}</span>
                  <span className="log-enhancement">{entry.enhancement}</span>
                  <span className="log-action">{entry.action}</span>
                </div>
                <div className="log-entry-details">
                  <span className="log-details">{entry.details}</span>
                  {entry.inputLevel !== undefined && entry.outputLevel !== undefined && (
                    <span className="log-levels">
                      {entry.inputLevel.toFixed(1)}dB → {entry.outputLevel.toFixed(1)}dB
                    </span>
                  )}
                  {entry.improvement !== undefined && (
                    <span className="log-improvement">
                      +{entry.improvement.toFixed(1)}dB
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <style jsx>{`
        .enhancement-activity-log {
          background: var(--card-background, #f5f5f5);
          border-radius: 8px;
          padding: 1rem;
          border: 1px solid var(--border-color, #e0e0e0);
        }

        .log-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1rem;
          padding-bottom: 0.5rem;
          border-bottom: 1px solid var(--border-color, #e0e0e0);
        }

        .log-header h3 {
          margin: 0;
          color: var(--text-primary, #333);
          font-size: 1.1rem;
        }

        .log-controls {
          display: flex;
          align-items: center;
          gap: 1rem;
        }

        .log-status {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.9rem;
          color: var(--text-secondary, #666);
        }

        .status-indicator {
          width: 8px;
          height: 8px;
          border-radius: 50%;
        }

        .status-indicator.active {
          background: #4CAF50;
          box-shadow: 0 0 4px rgba(76, 175, 80, 0.5);
        }

        .status-indicator.inactive {
          background: #9E9E9E;
        }

        .expand-button, .clear-button {
          padding: 0.25rem 0.5rem;
          border: 1px solid var(--border-color, #e0e0e0);
          border-radius: 4px;
          background: var(--button-background, white);
          color: var(--text-primary, #333);
          font-size: 0.8rem;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .expand-button:hover, .clear-button:hover {
          background: var(--button-hover, #f0f0f0);
        }

        .clear-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .log-content {
          max-height: 400px;
          overflow-y: auto;
        }

        .log-empty {
          text-align: center;
          color: var(--text-secondary, #666);
          font-style: italic;
          padding: 2rem;
        }

        .log-entries {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .log-entry {
          padding: 0.75rem;
          border-radius: 6px;
          border-left: 4px solid;
          background: var(--log-entry-background, white);
          transition: all 0.2s ease;
        }

        .log-entry:hover {
          background: var(--log-entry-hover, #f8f9fa);
        }

        .log-entry-success {
          border-left-color: #4CAF50;
          background: rgba(76, 175, 80, 0.05);
        }

        .log-entry-warning {
          border-left-color: #FF9800;
          background: rgba(255, 152, 0, 0.05);
        }

        .log-entry-error {
          border-left-color: #F44336;
          background: rgba(244, 67, 54, 0.05);
        }

        .log-entry-info {
          border-left-color: #2196F3;
          background: rgba(33, 150, 243, 0.05);
        }

        .log-entry-header {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          margin-bottom: 0.25rem;
          font-size: 0.9rem;
        }

        .log-time {
          font-family: monospace;
          color: var(--text-secondary, #666);
          font-size: 0.8rem;
        }

        .log-severity-icon {
          font-size: 0.8rem;
        }

        .log-enhancement {
          font-weight: 600;
          color: var(--text-primary, #333);
        }

        .log-action {
          color: var(--text-secondary, #666);
          font-style: italic;
        }

        .log-entry-details {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 1rem;
          font-size: 0.9rem;
        }

        .log-details {
          flex: 1;
          color: var(--text-primary, #333);
          line-height: 1.4;
        }

        .log-levels {
          font-family: monospace;
          color: var(--text-secondary, #666);
          font-size: 0.8rem;
          white-space: nowrap;
        }

        .log-improvement {
          font-family: monospace;
          color: #4CAF50;
          font-weight: 600;
          font-size: 0.8rem;
          white-space: nowrap;
        }

        @media (max-width: 768px) {
          .log-header {
            flex-direction: column;
            align-items: flex-start;
            gap: 0.5rem;
          }

          .log-controls {
            align-self: stretch;
            justify-content: space-between;
          }

          .log-entry-header {
            flex-wrap: wrap;
          }

          .log-entry-details {
            flex-direction: column;
            align-items: flex-start;
            gap: 0.25rem;
          }
        }
      `}</style>
    </div>
  );
};

export default EnhancementActivityLog;