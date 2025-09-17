import React, { useState, useEffect } from 'react';
import './App.css';
import Dashboard from './components/Dashboard';
import { AudioStatus } from './components/StatusIndicator';

interface AudioMetrics {
  cpuUsage: number;
  memoryUsage: number;
  latency: number;
  isStreaming: boolean;
  qualityScore?: number;
  signalToNoiseRatio?: number;
  bufferUnderruns?: number;
}

const App: React.FC = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [deviceInfo, setDeviceInfo] = useState<any>(null);
  const [metrics, setMetrics] = useState<AudioMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string>('Initializing...');
  const [audioData, setAudioData] = useState<Float32Array | null>(null);
  const [sampleRate, setSampleRate] = useState<number>(48000);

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

    window.electronAPI.audio.onAudioDataUpdate((data: any) => {
      setAudioData(new Float32Array(data.data));
      setSampleRate(data.sampleRate);
    });

    // Initialize device info
    loadDeviceInfo();

    return () => {
      // Cleanup listeners
      window.electronAPI.audio.removeAllListeners('audio:streaming-started');
      window.electronAPI.audio.removeAllListeners('audio:streaming-stopped');
      window.electronAPI.audio.removeAllListeners('audio:performance-update');
      window.electronAPI.audio.removeAllListeners('audio:error');
      window.electronAPI.audio.removeAllListeners('audio:data-update');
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

  const getAudioStatus = (): AudioStatus => {
    if (error) return 'error';
    if (isStreaming) return 'streaming';
    if (isConnected) return 'active';
    return 'inactive';
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>OyemeBien</h1>
        <p>Real-time Audio Enhancement</p>
      </header>

      <main className="app-main">
        <Dashboard
          status={getAudioStatus()}
          statusMessage={status}
          error={error}
          isConnected={isConnected}
          isStreaming={isStreaming}
          deviceInfo={deviceInfo}
          metrics={metrics}
          audioData={audioData}
          sampleRate={sampleRate}
          onCreateDevice={handleCreateDevice}
          onStartStreaming={handleStartStreaming}
          onStopStreaming={handleStopStreaming}
          onTestDevice={handleTestDevice}
          onClearError={() => setError(null)}
        />
      </main>
    </div>
  );
};

export default App;