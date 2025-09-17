import React from 'react';

interface AudioMetricsData {
  cpuUsage: number;
  memoryUsage: number;
  latency: number;
  isStreaming: boolean;
  qualityScore?: number;
  signalToNoiseRatio?: number;
  bufferUnderruns?: number;
}

interface AudioMetricsProps {
  metrics: AudioMetricsData | null;
}

const AudioMetrics: React.FC<AudioMetricsProps> = ({ metrics }) => {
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

  return (
    <section className="metrics-section">
      <h2>Performance Metrics</h2>
      <div className="metrics-grid">
        <div className={`metric-item ${getCpuStatus()}`}>
          <label>CPU Usage</label>
          <span>{metrics.cpuUsage.toFixed(1)}%</span>
          <div className="metric-bar">
            <div
              className="metric-fill"
              style={{ width: `${Math.min(metrics.cpuUsage, 100)}%` }}
            />
          </div>
        </div>

        <div className="metric-item">
          <label>Memory</label>
          <span>{metrics.memoryUsage.toFixed(1)} MB</span>
          <div className="metric-bar">
            <div
              className="metric-fill"
              style={{ width: `${Math.min(metrics.memoryUsage / 100 * 100, 100)}%` }}
            />
          </div>
        </div>

        <div className={`metric-item ${getLatencyStatus()}`}>
          <label>Latency</label>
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

        {metrics.bufferUnderruns !== undefined && (
          <div className="metric-item">
            <label>Buffer Issues</label>
            <span>{metrics.bufferUnderruns}</span>
          </div>
        )}
      </div>
    </section>
  );
};

export default AudioMetrics;