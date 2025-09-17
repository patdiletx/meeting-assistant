"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const react_1 = __importStar(require("react"));
require("./App.css");
const App = () => {
    const [isConnected, setIsConnected] = (0, react_1.useState)(false);
    const [isStreaming, setIsStreaming] = (0, react_1.useState)(false);
    const [deviceInfo, setDeviceInfo] = (0, react_1.useState)(null);
    const [metrics, setMetrics] = (0, react_1.useState)(null);
    const [error, setError] = (0, react_1.useState)(null);
    const [status, setStatus] = (0, react_1.useState)('Initializing...');
    (0, react_1.useEffect)(() => {
        // Set up event listeners
        window.electronAPI.audio.onStreamingStarted(() => {
            setIsStreaming(true);
            setStatus('Streaming active - Audio enhancement enabled');
        });
        window.electronAPI.audio.onStreamingStopped(() => {
            setIsStreaming(false);
            setStatus('Streaming stopped');
        });
        window.electronAPI.audio.onPerformanceUpdate((newMetrics) => {
            setMetrics(newMetrics);
        });
        window.electronAPI.audio.onError((errorMessage) => {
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
        }
        catch (err) {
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
        }
        catch (err) {
            setError(`Failed to create device: ${err}`);
            setStatus('Failed to create virtual device');
        }
    };
    const handleStartStreaming = async () => {
        try {
            setStatus('Starting audio streaming...');
            await window.electronAPI.audio.startStreaming();
        }
        catch (err) {
            setError(`Failed to start streaming: ${err}`);
            setStatus('Failed to start streaming');
        }
    };
    const handleStopStreaming = async () => {
        try {
            setStatus('Stopping audio streaming...');
            await window.electronAPI.audio.stopStreaming();
        }
        catch (err) {
            setError(`Failed to stop streaming: ${err}`);
            setStatus('Failed to stop streaming');
        }
    };
    const handleTestDevice = async () => {
        try {
            setStatus('Testing audio device...');
            const result = await window.electronAPI.audio.testDevice();
            setStatus(`Device test completed: ${result ? 'PASSED' : 'FAILED'}`);
        }
        catch (err) {
            setError(`Device test failed: ${err}`);
            setStatus('Device test failed');
        }
    };
    const getStatusColor = () => {
        if (error)
            return '#e74c3c';
        if (isStreaming)
            return '#27ae60';
        if (isConnected)
            return '#f39c12';
        return '#95a5a6';
    };
    return (<div className="app">
      <header className="app-header">
        <h1>OyemeBien</h1>
        <p>Real-time Audio Enhancement</p>
      </header>

      <main className="app-main">
        {/* Status Section */}
        <section className="status-section">
          <div className="status-indicator">
            <div className="status-light" style={{ backgroundColor: getStatusColor() }}></div>
            <span className="status-text">{status}</span>
          </div>
          {error && (<div className="error-message">
              <strong>Error:</strong> {error}
              <button onClick={() => setError(null)}>×</button>
            </div>)}
        </section>

        {/* Control Section */}
        <section className="control-section">
          <h2>Audio Device Control</h2>
          <div className="button-group">
            <button onClick={handleCreateDevice} disabled={!isConnected || deviceInfo?.virtualDevice} className="btn btn-primary">
              Create Virtual Device
            </button>
            <button onClick={handleStartStreaming} disabled={!deviceInfo?.virtualDevice || isStreaming} className="btn btn-success">
              Start Enhancement
            </button>
            <button onClick={handleStopStreaming} disabled={!isStreaming} className="btn btn-warning">
              Stop Enhancement
            </button>
            <button onClick={handleTestDevice} disabled={!deviceInfo?.virtualDevice} className="btn btn-info">
              Test Device
            </button>
          </div>
        </section>

        {/* Device Info Section */}
        {deviceInfo && (<section className="device-section">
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
          </section>)}

        {/* Performance Metrics Section */}
        {metrics && (<section className="metrics-section">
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
          </section>)}
      </main>
    </div>);
};
exports.default = App;
