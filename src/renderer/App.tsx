import React, { useState, useEffect } from 'react';
import './App.css';

interface AudioMetrics {
  cpuUsage: number;
  memoryUsage: number;
  latency: number;
  isStreaming: boolean;
}

const App: React.FC = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [deviceInfo, setDeviceInfo] = useState<any>(null);
  const [metrics, setMetrics] = useState<AudioMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string>('Initializing...');

  useEffect(() => {
    // Set up event listeners
    window.electronAPI.audio.onStreamingStarted(() => {
      setIsStreaming(true);
      setStatus('Streaming active - Audio enhancement enabled');
    });

    window.electronAPI.audio.onStreamingStopped(() => {
      setIsStreaming(false);
      setStatus('Streaming stopped');
    });

    window.electronAPI.audio.onPerformanceUpdate((newMetrics: AudioMetrics) => {
      setMetrics(newMetrics);
    });

    window.electronAPI.audio.onError((errorMessage: string) => {
      setError(errorMessage);
      setStatus(`Error: ${errorMessage}`);
    });

    // Initialize device info
    loadDeviceInfo();

    return () => {
      // Cleanup listeners
      window.electronAPI.audio.removeAllListeners('audio:streaming-started');
      window.electronAPI.audio.removeAllListeners('audio:streaming-stopped');
      window.electronAPI.audio.removeAllListeners('audio:performance-update');
      window.electronAPI.audio.removeAllListeners('audio:error');
    };
  }, []);

  const loadDeviceInfo = async () => {
    try {
      const info = await window.electronAPI.audio.getDeviceInfo();
      setDeviceInfo(info);
      setIsConnected(true);
      setStatus('Audio system ready');
    } catch (err) {
      setError(`Failed to load device info: ${err}`);
      setStatus('Failed to initialize audio system');
    }
  };

  const handleCreateDevice = async () => {
    try {
      setStatus('Creating virtual audio device...');
      await window.electronAPI.audio.createDevice({
        name: 'OyemeBien Microphone',
        sampleRate: 48000,
        channels: 1,
        bufferSize: 256
      });
      setStatus('Virtual device created successfully');
      await loadDeviceInfo();
    } catch (err) {
      setError(`Failed to create device: ${err}`);
      setStatus('Failed to create virtual device');
    }
  };

  const handleStartStreaming = async () => {
    try {
      setStatus('Starting audio streaming...');
      await window.electronAPI.audio.startStreaming();
    } catch (err) {
      setError(`Failed to start streaming: ${err}`);
      setStatus('Failed to start streaming');
    }
  };

  const handleStopStreaming = async () => {
    try {
      setStatus('Stopping audio streaming...');
      await window.electronAPI.audio.stopStreaming();
    } catch (err) {
      setError(`Failed to stop streaming: ${err}`);
      setStatus('Failed to stop streaming');
    }
  };

  const handleTestDevice = async () => {
    try {
      setStatus('Testing audio device...');
      const result = await window.electronAPI.audio.testDevice();
      setStatus(`Device test completed: ${result ? 'PASSED' : 'FAILED'}`);
    } catch (err) {
      setError(`Device test failed: ${err}`);
      setStatus('Device test failed');
    }
  };

  const getStatusColor = () => {
    if (error) return '#e74c3c';
    if (isStreaming) return '#27ae60';
    if (isConnected) return '#f39c12';
    return '#95a5a6';
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>OyemeBien</h1>
        <p>Real-time Audio Enhancement</p>
      </header>

      <main className="app-main">
        {/* Status Section */}
        <section className="status-section">
          <div className="status-indicator">
            <div
              className="status-light"
              style={{ backgroundColor: getStatusColor() }}
            ></div>
            <span className="status-text">{status}</span>
          </div>
          {error && (
            <div className="error-message">
              <strong>Error:</strong> {error}
              <button onClick={() => setError(null)}>×</button>
            </div>
          )}
        </section>

        {/* Control Section */}
        <section className="control-section">
          <h2>Audio Device Control</h2>
          <div className="button-group">
            <button
              onClick={handleCreateDevice}
              disabled={!isConnected || deviceInfo?.virtualDevice}
              className="btn btn-primary"
            >
              Create Virtual Device
            </button>
            <button
              onClick={handleStartStreaming}
              disabled={!deviceInfo?.virtualDevice || isStreaming}
              className="btn btn-success"
            >
              Start Enhancement
            </button>
            <button
              onClick={handleStopStreaming}
              disabled={!isStreaming}
              className="btn btn-warning"
            >
              Stop Enhancement
            </button>
            <button
              onClick={handleTestDevice}
              disabled={!deviceInfo?.virtualDevice}
              className="btn btn-info"
            >
              Test Device
            </button>
          </div>
        </section>

        {/* Device Info Section */}
        {deviceInfo && (
          <section className="device-section">
            <h2>Device Information</h2>
            <div className="device-info">
              <div className="info-item">
                <label>Virtual Device:</label>
                <span>{deviceInfo.virtualDevice ? 'Created' : 'Not Created'}</span>
              </div>
              <div className="info-item">
                <label>Sample Rate:</label>
                <span>{deviceInfo.sampleRate || 'N/A'} Hz</span>
              </div>
              <div className="info-item">
                <label>Channels:</label>
                <span>{deviceInfo.channels || 'N/A'}</span>
              </div>
              <div className="info-item">
                <label>Buffer Size:</label>
                <span>{deviceInfo.bufferSize || 'N/A'} samples</span>
              </div>
            </div>
          </section>
        )}

        {/* Performance Metrics Section */}
        {metrics && (
          <section className="metrics-section">
            <h2>Performance Metrics</h2>
            <div className="metrics-grid">
              <div className="metric-item">
                <label>CPU Usage:</label>
                <span>{metrics.cpuUsage.toFixed(1)}%</span>
              </div>
              <div className="metric-item">
                <label>Memory:</label>
                <span>{metrics.memoryUsage.toFixed(1)} MB</span>
              </div>
              <div className="metric-item">
                <label>Latency:</label>
                <span>{metrics.latency.toFixed(1)} ms</span>
              </div>
              <div className="metric-item">
                <label>Streaming:</label>
                <span>{metrics.isStreaming ? 'Active' : 'Inactive'}</span>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
};

export default App;