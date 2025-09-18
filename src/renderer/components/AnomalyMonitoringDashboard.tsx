import React, { useState, useEffect } from 'react';
import { AnomalyDetectionStats, AnomalyBaseline, AudioAnomalyType } from '../../audio/types';

interface AnomalyMonitoringDashboardProps {
  stats: AnomalyDetectionStats;
  baseline: AnomalyBaseline;
  onResetBaseline?: () => void;
  onToggleDetection?: (enabled: boolean) => void;
  isDetectionEnabled?: boolean;
}

const AnomalyMonitoringDashboard: React.FC<AnomalyMonitoringDashboardProps> = ({
  stats,
  baseline,
  onResetBaseline,
  onToggleDetection,
  isDetectionEnabled = true
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'baseline' | 'history'>('overview');

  const formatNumber = (num: number, decimals: number = 1): string => {
    return num.toFixed(decimals);
  };

  const formatTimestamp = (timestamp: number): string => {
    if (timestamp === 0) return 'Never';
    return new Date(timestamp).toLocaleString();
  };

  const getBaselineStabilityColor = (stability: number): string => {
    if (stability >= 90) return '#28a745';
    if (stability >= 70) return '#ffc107';
    if (stability >= 50) return '#fd7e14';
    return '#dc3545';
  };

  const getAnomalyTypeLabel = (type: AudioAnomalyType): string => {
    const labels = {
      [AudioAnomalyType.SUDDEN_VOLUME_CHANGE]: 'Volume Changes',
      [AudioAnomalyType.FREQUENCY_ANOMALY]: 'Frequency Anomalies',
      [AudioAnomalyType.TEMPORAL_DISRUPTION]: 'Temporal Disruptions',
      [AudioAnomalyType.SPECTRAL_ABNORMALITY]: 'Spectral Anomalies',
      [AudioAnomalyType.PATTERN_BREAK]: 'Pattern Breaks',
      [AudioAnomalyType.DEVICE_MALFUNCTION]: 'Device Issues',
      [AudioAnomalyType.INTERFERENCE_DETECTED]: 'Interference',
      [AudioAnomalyType.FEEDBACK_LOOP]: 'Feedback Loops',
      [AudioAnomalyType.AUDIO_DROPOUT]: 'Audio Dropouts',
      [AudioAnomalyType.UNUSUAL_NOISE]: 'Unusual Noise'
    };
    return labels[type] || type;
  };

  const renderOverviewTab = () => (
    <div className="overview-tab">
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">🎯</div>
          <div className="stat-content">
            <div className="stat-value">{stats.totalAnomaliesDetected}</div>
            <div className="stat-label">Total Anomalies</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">📊</div>
          <div className="stat-content">
            <div className="stat-value">{formatNumber(stats.averageConfidence * 100)}%</div>
            <div className="stat-label">Avg Confidence</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">⚡</div>
          <div className="stat-content">
            <div className="stat-value">{formatNumber(stats.detectionLatency)}ms</div>
            <div className="stat-label">Detection Latency</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">🎚️</div>
          <div className="stat-content">
            <div className="stat-value">{formatNumber(stats.baselineStability)}%</div>
            <div className="stat-label">Baseline Stability</div>
            <div
              className="stability-indicator"
              style={{
                background: getBaselineStabilityColor(stats.baselineStability),
                width: `${stats.baselineStability}%`
              }}
            />
          </div>
        </div>
      </div>

      <div className="learning-status">
        <div className="learning-indicator">
          <div className={`learning-dot ${stats.isLearning ? 'active' : 'stable'}`} />
          <span className="learning-text">
            {stats.isLearning ? 'Learning baseline patterns...' : 'Baseline stable, monitoring active'}
          </span>
        </div>

        {stats.isLearning && (
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${stats.adaptationProgress}%` }}
            />
            <span className="progress-text">{formatNumber(stats.adaptationProgress)}%</span>
          </div>
        )}
      </div>

      <div className="anomaly-breakdown">
        <h4>Anomaly Types Detected</h4>
        {stats.anomaliesByType.size > 0 ? (
          <div className="anomaly-types-list">
            {Array.from(stats.anomaliesByType.entries())
              .sort(([,a], [,b]) => b - a)
              .map(([type, count]) => (
                <div key={type} className="anomaly-type-item">
                  <span className="type-label">{getAnomalyTypeLabel(type)}</span>
                  <span className="type-count">{count}</span>
                  <div
                    className="type-bar"
                    style={{
                      width: `${(count / stats.totalAnomaliesDetected) * 100}%`
                    }}
                  />
                </div>
              ))}
          </div>
        ) : (
          <div className="no-anomalies">
            <span>No anomalies detected yet</span>
          </div>
        )}
      </div>
    </div>
  );

  const renderBaselineTab = () => (
    <div className="baseline-tab">
      <div className="baseline-info">
        <div className="baseline-header">
          <h4>Baseline Information</h4>
          <div className="baseline-actions">
            <span className={`baseline-status ${baseline.isStable ? 'stable' : 'learning'}`}>
              {baseline.isStable ? '✅ Stable' : '🔄 Learning'}
            </span>
            {onResetBaseline && (
              <button onClick={onResetBaseline} className="reset-baseline-btn">
                🔄 Reset Baseline
              </button>
            )}
          </div>
        </div>

        <div className="baseline-stats">
          <div className="baseline-stat">
            <span className="stat-name">Sample Count:</span>
            <span className="stat-value">{baseline.sampleCount}</span>
          </div>
          <div className="baseline-stat">
            <span className="stat-name">Last Updated:</span>
            <span className="stat-value">{formatTimestamp(baseline.lastUpdated)}</span>
          </div>
        </div>
      </div>

      <div className="baseline-details">
        <div className="baseline-section">
          <h5>🔊 RMS Level Baseline</h5>
          <div className="baseline-metrics">
            <div className="metric">
              <span>Mean:</span>
              <span>{formatNumber(baseline.rmsLevelBaseline.mean, 2)} dBFS</span>
            </div>
            <div className="metric">
              <span>Std Dev:</span>
              <span>{formatNumber(baseline.rmsLevelBaseline.standardDeviation, 2)} dB</span>
            </div>
            <div className="metric">
              <span>Range:</span>
              <span>
                {formatNumber(baseline.rmsLevelBaseline.range[0], 1)} to{' '}
                {formatNumber(baseline.rmsLevelBaseline.range[1], 1)} dBFS
              </span>
            </div>
          </div>
        </div>

        <div className="baseline-section">
          <h5>🌈 Spectral Baseline</h5>
          <div className="baseline-metrics">
            <div className="metric">
              <span>Centroid Mean:</span>
              <span>{formatNumber(baseline.spectralBaseline.centroidMean, 0)} Hz</span>
            </div>
            <div className="metric">
              <span>Centroid Std Dev:</span>
              <span>{formatNumber(baseline.spectralBaseline.centroidStdDev, 0)} Hz</span>
            </div>
            <div className="metric">
              <span>Spread Mean:</span>
              <span>{formatNumber(baseline.spectralBaseline.spreadMean, 0)} Hz</span>
            </div>
            <div className="metric">
              <span>Entropy Mean:</span>
              <span>{formatNumber(baseline.spectralBaseline.entropyMean, 2)}</span>
            </div>
          </div>
        </div>

        <div className="baseline-section">
          <h5>⚡ Temporal Baseline</h5>
          <div className="baseline-metrics">
            <div className="metric">
              <span>Zero Crossing Rate:</span>
              <span>{formatNumber(baseline.temporalBaseline.zcr, 3)}</span>
            </div>
            <div className="metric">
              <span>ZCR Std Dev:</span>
              <span>{formatNumber(baseline.temporalBaseline.zcrStdDev, 3)}</span>
            </div>
            <div className="metric">
              <span>Energy Variation:</span>
              <span>{formatNumber(baseline.temporalBaseline.energyVariation, 4)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderHistoryTab = () => (
    <div className="history-tab">
      <div className="history-summary">
        <h4>Detection History</h4>
        <div className="history-stats">
          <div className="history-stat">
            <span>Last Detection:</span>
            <span>{formatTimestamp(stats.lastAnomalyDetected)}</span>
          </div>
          <div className="history-stat">
            <span>False Positive Rate:</span>
            <span>{formatNumber(stats.falsePositiveRate * 100)}%</span>
          </div>
          <div className="history-stat">
            <span>Resolution Success:</span>
            <span>{formatNumber(stats.resolutionSuccessRate)}%</span>
          </div>
        </div>
      </div>

      <div className="detection-metrics">
        <div className="metric-card">
          <h5>Detection Performance</h5>
          <div className="performance-indicators">
            <div className="indicator">
              <span className="indicator-label">Detection Speed</span>
              <div className="indicator-bar">
                <div
                  className="indicator-fill speed"
                  style={{ width: `${Math.max(0, 100 - stats.detectionLatency / 10)}%` }}
                />
              </div>
              <span className="indicator-value">{formatNumber(stats.detectionLatency)}ms</span>
            </div>

            <div className="indicator">
              <span className="indicator-label">Accuracy</span>
              <div className="indicator-bar">
                <div
                  className="indicator-fill accuracy"
                  style={{ width: `${(1 - stats.falsePositiveRate) * 100}%` }}
                />
              </div>
              <span className="indicator-value">
                {formatNumber((1 - stats.falsePositiveRate) * 100)}%
              </span>
            </div>

            <div className="indicator">
              <span className="indicator-label">Confidence</span>
              <div className="indicator-bar">
                <div
                  className="indicator-fill confidence"
                  style={{ width: `${stats.averageConfidence * 100}%` }}
                />
              </div>
              <span className="indicator-value">
                {formatNumber(stats.averageConfidence * 100)}%
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="anomaly-monitoring-dashboard">
      <div className="dashboard-header">
        <div className="dashboard-title">
          <h3>Anomaly Detection Monitor</h3>
          <div className="detection-toggle">
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={isDetectionEnabled}
                onChange={(e) => onToggleDetection?.(e.target.checked)}
              />
              <span className="toggle-slider" />
            </label>
            <span className="toggle-label">
              {isDetectionEnabled ? 'Detection Active' : 'Detection Disabled'}
            </span>
          </div>
        </div>

        <div className="dashboard-tabs">
          <button
            className={`tab-button ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button
            className={`tab-button ${activeTab === 'baseline' ? 'active' : ''}`}
            onClick={() => setActiveTab('baseline')}
          >
            Baseline
          </button>
          <button
            className={`tab-button ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => setActiveTab('history')}
          >
            History
          </button>
        </div>
      </div>

      <div className="dashboard-content">
        {activeTab === 'overview' && renderOverviewTab()}
        {activeTab === 'baseline' && renderBaselineTab()}
        {activeTab === 'history' && renderHistoryTab()}
      </div>

      <style jsx>{`
        .anomaly-monitoring-dashboard {
          background: white;
          border-radius: 8px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          overflow: hidden;
        }

        .dashboard-header {
          background: #f8f9fa;
          padding: 16px;
          border-bottom: 1px solid #e9ecef;
        }

        .dashboard-title {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }

        .dashboard-title h3 {
          margin: 0;
          color: #495057;
          font-size: 18px;
          font-weight: 600;
        }

        .detection-toggle {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .toggle-switch {
          position: relative;
          display: inline-block;
          width: 44px;
          height: 24px;
        }

        .toggle-switch input {
          opacity: 0;
          width: 0;
          height: 0;
        }

        .toggle-slider {
          position: absolute;
          cursor: pointer;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background-color: #ccc;
          transition: 0.3s;
          border-radius: 24px;
        }

        .toggle-slider:before {
          position: absolute;
          content: "";
          height: 18px;
          width: 18px;
          left: 3px;
          bottom: 3px;
          background-color: white;
          transition: 0.3s;
          border-radius: 50%;
        }

        input:checked + .toggle-slider {
          background-color: #28a745;
        }

        input:checked + .toggle-slider:before {
          transform: translateX(20px);
        }

        .toggle-label {
          font-size: 14px;
          color: #495057;
          font-weight: 500;
        }

        .dashboard-tabs {
          display: flex;
          gap: 8px;
        }

        .tab-button {
          background: none;
          border: none;
          padding: 8px 16px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 14px;
          font-weight: 500;
          color: #6c757d;
          transition: all 0.2s ease;
        }

        .tab-button.active {
          background: #007bff;
          color: white;
        }

        .tab-button:hover:not(.active) {
          background: #e9ecef;
          color: #495057;
        }

        .dashboard-content {
          padding: 20px;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
          margin-bottom: 24px;
        }

        .stat-card {
          background: #f8f9fa;
          border-radius: 8px;
          padding: 16px;
          display: flex;
          align-items: center;
          gap: 12px;
          border: 1px solid #e9ecef;
        }

        .stat-icon {
          font-size: 24px;
          width: 40px;
          height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: white;
          border-radius: 50%;
        }

        .stat-content {
          flex: 1;
        }

        .stat-value {
          font-size: 20px;
          font-weight: bold;
          color: #495057;
          line-height: 1;
        }

        .stat-label {
          font-size: 12px;
          color: #6c757d;
          margin-top: 4px;
        }

        .stability-indicator {
          height: 4px;
          background: #e9ecef;
          border-radius: 2px;
          margin-top: 8px;
          position: relative;
          overflow: hidden;
        }

        .learning-status {
          background: #f8f9fa;
          border-radius: 8px;
          padding: 16px;
          margin-bottom: 24px;
        }

        .learning-indicator {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 12px;
        }

        .learning-dot {
          width: 12px;
          height: 12px;
          border-radius: 50%;
          animation: pulse 2s infinite;
        }

        .learning-dot.active {
          background: #ffc107;
        }

        .learning-dot.stable {
          background: #28a745;
          animation: none;
        }

        @keyframes pulse {
          0% { opacity: 1; }
          50% { opacity: 0.5; }
          100% { opacity: 1; }
        }

        .learning-text {
          font-size: 14px;
          color: #495057;
          font-weight: 500;
        }

        .progress-bar {
          background: #e9ecef;
          border-radius: 4px;
          height: 8px;
          position: relative;
          overflow: hidden;
        }

        .progress-fill {
          background: linear-gradient(90deg, #ffc107, #28a745);
          height: 100%;
          transition: width 0.3s ease;
        }

        .progress-text {
          position: absolute;
          right: 8px;
          top: 50%;
          transform: translateY(-50%);
          font-size: 10px;
          color: #495057;
          font-weight: bold;
        }

        .anomaly-breakdown h4 {
          margin: 0 0 12px 0;
          color: #495057;
          font-size: 16px;
        }

        .anomaly-types-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .anomaly-type-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 8px;
          background: #f8f9fa;
          border-radius: 4px;
          position: relative;
        }

        .type-label {
          flex: 1;
          font-size: 13px;
          color: #495057;
        }

        .type-count {
          font-weight: bold;
          color: #007bff;
          min-width: 30px;
          text-align: right;
        }

        .type-bar {
          position: absolute;
          left: 0;
          top: 0;
          height: 100%;
          background: linear-gradient(90deg, rgba(0,123,255,0.1), rgba(0,123,255,0.2));
          border-radius: 4px;
          z-index: 0;
        }

        .no-anomalies {
          text-align: center;
          color: #6c757d;
          font-style: italic;
          padding: 20px;
        }

        .baseline-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }

        .baseline-header h4 {
          margin: 0;
          color: #495057;
        }

        .baseline-actions {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .baseline-status {
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 12px;
          font-weight: bold;
        }

        .baseline-status.stable {
          background: #d4edda;
          color: #155724;
        }

        .baseline-status.learning {
          background: #fff3cd;
          color: #856404;
        }

        .reset-baseline-btn {
          background: #6c757d;
          color: white;
          border: none;
          padding: 6px 12px;
          border-radius: 4px;
          font-size: 12px;
          cursor: pointer;
          transition: background-color 0.2s ease;
        }

        .reset-baseline-btn:hover {
          background: #5a6268;
        }

        .baseline-stats {
          display: flex;
          gap: 24px;
          margin-bottom: 20px;
          padding: 12px;
          background: #f8f9fa;
          border-radius: 6px;
        }

        .baseline-stat {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .baseline-stat .stat-name {
          font-size: 12px;
          color: #6c757d;
          font-weight: 500;
        }

        .baseline-stat .stat-value {
          font-size: 14px;
          color: #495057;
          font-weight: bold;
        }

        .baseline-details {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .baseline-section {
          border: 1px solid #e9ecef;
          border-radius: 6px;
          padding: 16px;
        }

        .baseline-section h5 {
          margin: 0 0 12px 0;
          color: #495057;
          font-size: 14px;
          font-weight: 600;
        }

        .baseline-metrics {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 12px;
        }

        .metric {
          display: flex;
          justify-content: space-between;
          padding: 8px;
          background: #f8f9fa;
          border-radius: 4px;
        }

        .metric span:first-child {
          color: #6c757d;
          font-size: 12px;
        }

        .metric span:last-child {
          color: #495057;
          font-weight: 500;
          font-size: 12px;
          font-family: monospace;
        }

        .history-summary h4 {
          margin: 0 0 12px 0;
          color: #495057;
        }

        .history-stats {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
          margin-bottom: 24px;
        }

        .history-stat {
          display: flex;
          justify-content: space-between;
          padding: 12px;
          background: #f8f9fa;
          border-radius: 6px;
          border: 1px solid #e9ecef;
        }

        .history-stat span:first-child {
          color: #6c757d;
          font-weight: 500;
        }

        .history-stat span:last-child {
          color: #495057;
          font-weight: bold;
        }

        .metric-card {
          border: 1px solid #e9ecef;
          border-radius: 8px;
          padding: 16px;
        }

        .metric-card h5 {
          margin: 0 0 16px 0;
          color: #495057;
        }

        .performance-indicators {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .indicator {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .indicator-label {
          min-width: 100px;
          font-size: 12px;
          color: #6c757d;
          font-weight: 500;
        }

        .indicator-bar {
          flex: 1;
          height: 8px;
          background: #e9ecef;
          border-radius: 4px;
          overflow: hidden;
        }

        .indicator-fill {
          height: 100%;
          border-radius: 4px;
          transition: width 0.3s ease;
        }

        .indicator-fill.speed {
          background: linear-gradient(90deg, #dc3545, #28a745);
        }

        .indicator-fill.accuracy {
          background: linear-gradient(90deg, #ffc107, #28a745);
        }

        .indicator-fill.confidence {
          background: linear-gradient(90deg, #17a2b8, #007bff);
        }

        .indicator-value {
          min-width: 60px;
          text-align: right;
          font-size: 12px;
          color: #495057;
          font-weight: bold;
          font-family: monospace;
        }

        @media (max-width: 768px) {
          .dashboard-title {
            flex-direction: column;
            gap: 12px;
            align-items: flex-start;
          }

          .stats-grid {
            grid-template-columns: 1fr;
          }

          .baseline-stats {
            flex-direction: column;
            gap: 12px;
          }

          .baseline-metrics {
            grid-template-columns: 1fr;
          }

          .history-stats {
            grid-template-columns: 1fr;
          }

          .indicator {
            flex-direction: column;
            align-items: flex-start;
            gap: 8px;
          }

          .indicator-bar {
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
};

export default AnomalyMonitoringDashboard;