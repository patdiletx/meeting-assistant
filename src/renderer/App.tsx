import React, { useState, useEffect } from 'react';
import './App.css';
import Dashboard from './components/Dashboard';
import OnboardingWizard from './components/OnboardingWizard';
import { AudioStatus } from './components/StatusIndicator';

interface AudioMetrics {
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

const App: React.FC = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [deviceInfo, setDeviceInfo] = useState<any>(null);
  const [metrics, setMetrics] = useState<AudioMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string>('Initializing...');
  const [audioData, setAudioData] = useState<Float32Array | null>(null);
  const [sampleRate, setSampleRate] = useState<number>(48000);

  // Onboarding state
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [isCheckingFirstRun, setIsCheckingFirstRun] = useState(true);

  useEffect(() => {
    // Check if this is the first run
    checkFirstRun();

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

    // Initialize device info only if not showing onboarding
    if (!isCheckingFirstRun) {
      loadDeviceInfo();
    }

    return () => {
      // Cleanup listeners
      window.electronAPI.audio.removeAllListeners('audio:streaming-started');
      window.electronAPI.audio.removeAllListeners('audio:streaming-stopped');
      window.electronAPI.audio.removeAllListeners('audio:performance-update');
      window.electronAPI.audio.removeAllListeners('audio:error');
      window.electronAPI.audio.removeAllListeners('audio:data-update');
    };
  }, [isCheckingFirstRun]);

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

  const handleResetPerformanceCounters = async () => {
    try {
      setStatus('Resetting performance counters...');
      await window.electronAPI.audio.resetPerformanceCounters();
      setStatus('Performance counters reset successfully');
    } catch (err) {
      setError(`Failed to reset performance counters: ${err}`);
      setStatus('Failed to reset performance counters');
    }
  };

  const getAudioStatus = (): AudioStatus => {
    if (error) return 'error';
    if (isStreaming) return 'streaming';
    if (isConnected) return 'active';
    return 'inactive';
  };

  const checkFirstRun = async () => {
    try {
      const hasCompletedOnboarding = await window.electronAPI.settings.has('onboarding.completed');
      if (!hasCompletedOnboarding) {
        setShowOnboarding(true);
      }
      setIsCheckingFirstRun(false);
    } catch (error) {
      console.error('Failed to check first run:', error);
      setIsCheckingFirstRun(false);
    }
  };

  const handleOnboardingComplete = async (onboardingData: any) => {
    try {
      // Save onboarding completion flag
      await window.electronAPI.settings.set('onboarding.completed', true);

      // Save user preferences from onboarding
      await window.electronAPI.settings.set('audio.selectedInputDevice', onboardingData.selectedInputDevice);
      await window.electronAPI.settings.set('audio.selectedOutputDevice', onboardingData.selectedOutputDevice);
      await window.electronAPI.settings.set('audio.microphonePermission', onboardingData.microphonePermission);
      await window.electronAPI.settings.set('audio.enhancementsEnabled', onboardingData.enhancementsEnabled);

      // Hide onboarding and initialize the app
      setShowOnboarding(false);
      loadDeviceInfo();
      setStatus('Onboarding completed - Welcome to OyemeBien!');
    } catch (error) {
      console.error('Failed to save onboarding data:', error);
      setError('Failed to save configuration');
    }
  };

  const handleOnboardingSkip = async () => {
    try {
      // Save onboarding completion flag even when skipped
      await window.electronAPI.settings.set('onboarding.completed', true);

      // Set default preferences
      await window.electronAPI.settings.set('audio.enhancementsEnabled', {
        noiseReduction: true,
        volumeNormalization: true,
        echoCancellation: false,
        packetLossRecovery: false
      });

      setShowOnboarding(false);
      loadDeviceInfo();
      setStatus('Setup skipped - Using default configuration');
    } catch (error) {
      console.error('Failed to skip onboarding:', error);
      setError('Failed to save configuration');
    }
  };

  // Show loading state while checking first run
  if (isCheckingFirstRun) {
    return (
      <div className="app">
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Inicializando OyemeBien...</p>
          </div>
        </div>
      </div>
    );
  }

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
          onResetPerformanceCounters={handleResetPerformanceCounters}
        />
      </main>

      {/* Onboarding Wizard */}
      <OnboardingWizard
        isOpen={showOnboarding}
        onComplete={handleOnboardingComplete}
        onSkip={handleOnboardingSkip}
      />
    </div>
  );
};

export default App;