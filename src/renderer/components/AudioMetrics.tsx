import React, { useState, useEffect } from 'react';

interface AudioMetricsData {
  cpuUsage: number;
  memoryUsage: number;
  latency: number;
  isStreaming: boolean;
  qualityScore?: number;
  signalToNoiseRatio?: number;
  bufferUnderruns?: number;
  bufferOverruns?: number;
  droppedFrames?: number;
  processingStability?: number;
  powerConsumption?: number;
  audioProcessingLoad?: number;
  cpuTrend?: 'rising' | 'stable' | 'falling';
  memoryTrend?: 'rising' | 'stable' | 'falling';
  latencyTrend?: 'rising' | 'stable' | 'falling';
  uptime?: number;
}

interface PerformanceAlert {
  type: 'cpu' | 'memory' | 'latency' | 'stability';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  currentValue: number;
  threshold: number;
  suggestion: string;
  timestamp: number;
}

interface AudioMetricsProps {
  metrics: AudioMetricsData | null;
  showDetailedView?: boolean;
  onResetCounters?: () => void;
}

const AudioMetrics: React.FC<AudioMetricsProps> = ({
  metrics,
  showDetailedView = false,
  onResetCounters
}) => {
  const [alerts, setAlerts] = useState<PerformanceAlert[]>([]);
  const [showDetailed, setShowDetailed] = useState(showDetailedView);

  useEffect(() => {
    // Listen for performance alerts from main process
    if (window.electronAPI) {
      const handleAlert = (alert: PerformanceAlert) => {
        setAlerts(prev => {
          // Keep only recent alerts (last 10)
          const filtered = prev.filter(a => Date.now() - a.timestamp < 300000); // 5 minutes
          return [...filtered, alert].slice(-10);
        });
      };

      window.electronAPI.on('audio:performance-alert', handleAlert);

      return () => {
        window.electronAPI.off('audio:performance-alert', handleAlert);
      };
    }
  }, []);

  if (!metrics) {
    return null;
  }

  const getPerformanceStatus = (value: number, thresholds: { good: number; fair: number }) => {
    if (value <= thresholds.good) return 'good';
    if (value <= thresholds.fair) return 'fair';
    return 'poor';
  };

  const getCpuStatus = () => getPerformanceStatus(metrics.cpuUsage, { good: 10, fair: 25 });
  const getLatencyStatus = () => getPerformanceStatus(metrics.latency, { good: 20, fair: 50 });
  const getMemoryStatus = () => getPerformanceStatus(metrics.memoryUsage, { good: 200, fair: 500 });

  const getTrendIcon = (trend?: 'rising' | 'stable' | 'falling') => {
    switch (trend) {
      case 'rising': return '↗️';
      case 'falling': return '↘️';
      case 'stable': return '→';
      default: return '';
    }
  };

  const formatUptime = (seconds?: number) => {
    if (!seconds) return '0s';

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  };

  const dismissAlert = (timestamp: number) => {
    setAlerts(prev => prev.filter(alert => alert.timestamp !== timestamp));
  };

  return (
    <section className="metrics-section">
      <div className="metrics-header">
        <h2>Performance Metrics</h2>
        <div className="metrics-controls">
          <button
            className="btn-secondary"
            onClick={() => setShowDetailed(!showDetailed)}
          >
            {showDetailed ? 'Basic View' : 'Detailed View'}
          </button>
          {onResetCounters && (
            <button
              className="btn-secondary"
              onClick={onResetCounters}
              title="Reset performance counters"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Performance Alerts */}
      {alerts.length > 0 && (
        <div className="performance-alerts">
          {alerts.map((alert) => (
            <div
              key={alert.timestamp}
              className={`alert alert-${alert.severity}`}
            >
              <div className="alert-content">
                <strong>{alert.message}</strong>
                <p>{alert.suggestion}</p>
              </div>
              <button
                className="alert-dismiss"
                onClick={() => dismissAlert(alert.timestamp)}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Core Metrics */}
      <div className="metrics-grid">
        <div className={`metric-item ${getCpuStatus()}`}>
          <label>CPU Usage {getTrendIcon(metrics.cpuTrend)}</label>
          <span>{metrics.cpuUsage.toFixed(1)}%</span>
          <div className="metric-bar">
            <div
              className="metric-fill"
              style={{ width: `${Math.min(metrics.cpuUsage, 100)}%` }}
            />
          </div>
        </div>

        <div className={`metric-item ${getMemoryStatus()}`}>
          <label>Memory {getTrendIcon(metrics.memoryTrend)}</label>
          <span>{metrics.memoryUsage.toFixed(1)} MB</span>
          <div className="metric-bar">
            <div
              className="metric-fill"
              style={{ width: `${Math.min(metrics.memoryUsage / 1000 * 100, 100)}%` }}
            />
          </div>
        </div>

        <div className={`metric-item ${getLatencyStatus()}`}>
          <label>Latency {getTrendIcon(metrics.latencyTrend)}</label>
          <span>{metrics.latency.toFixed(1)} ms</span>
          <div className="metric-bar">
            <div
              className="metric-fill"
              style={{ width: `${Math.min(metrics.latency / 100 * 100, 100)}%` }}
            />
          </div>
        </div>

        <div className="metric-item">
          <label>Streaming</label>
          <span className={metrics.isStreaming ? 'status-active' : 'status-inactive'}>
            {metrics.isStreaming ? 'Active' : 'Inactive'}
          </span>
        </div>

        {/* Processing Stability */}
        {metrics.processingStability !== undefined && (
          <div className={`metric-item ${metrics.processingStability >= 95 ? 'good' : metrics.processingStability >= 90 ? 'fair' : 'poor'}`}>
            <label>Stability</label>
            <span>{metrics.processingStability.toFixed(1)}%</span>
            <div className="metric-bar">
              <div
                className="metric-fill stability"
                style={{ width: `${metrics.processingStability}%` }}
              />
            </div>
          </div>
        )}

        {/* Uptime */}
        {metrics.uptime !== undefined && (
          <div className="metric-item">
            <label>Uptime</label>
            <span>{formatUptime(metrics.uptime)}</span>
          </div>
        )}
      </div>

      {/* Detailed Metrics */}
      {showDetailed && (
        <>
          <h3>Audio Processing</h3>
          <div className="metrics-grid">
            {metrics.audioProcessingLoad !== undefined && (
              <div className={`metric-item ${getPerformanceStatus(metrics.audioProcessingLoad, { good: 30, fair: 60 })}`}>
                <label>Audio Processing Load</label>
                <span>{metrics.audioProcessingLoad.toFixed(1)}%</span>
                <div className="metric-bar">
                  <div
                    className="metric-fill processing"
                    style={{ width: `${Math.min(metrics.audioProcessingLoad, 100)}%` }}
                  />
                </div>
              </div>
            )}

            {metrics.powerConsumption !== undefined && (
              <div className="metric-item">
                <label>Power Consumption</label>
                <span>{metrics.powerConsumption.toFixed(0)} mW</span>
              </div>
            )}

            {metrics.qualityScore !== undefined && (
              <div className="metric-item">
                <label>Quality Score</label>
                <span>{metrics.qualityScore.toFixed(0)}/100</span>
                <div className="metric-bar">
                  <div
                    className="metric-fill quality"
                    style={{ width: `${metrics.qualityScore}%` }}
                  />
                </div>
              </div>
            )}

            {metrics.signalToNoiseRatio !== undefined && (
              <div className="metric-item">
                <label>SNR</label>
                <span>{metrics.signalToNoiseRatio.toFixed(1)} dB</span>
              </div>
            )}
          </div>

          <h3>Buffer Statistics</h3>
          <div className="metrics-grid">
            {metrics.bufferUnderruns !== undefined && (
              <div className={`metric-item ${metrics.bufferUnderruns > 0 ? 'poor' : 'good'}`}>
                <label>Buffer Underruns</label>
                <span>{metrics.bufferUnderruns}</span>
              </div>
            )}

            {metrics.bufferOverruns !== undefined && (
              <div className={`metric-item ${metrics.bufferOverruns > 0 ? 'poor' : 'good'}`}>
                <label>Buffer Overruns</label>
                <span>{metrics.bufferOverruns}</span>
              </div>
            )}

            {metrics.droppedFrames !== undefined && (
              <div className={`metric-item ${metrics.droppedFrames > 0 ? 'poor' : 'good'}`}>
                <label>Dropped Frames</label>
                <span>{metrics.droppedFrames}</span>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
};

export default AudioMetrics;