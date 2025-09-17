import React from 'react';

interface AudioControlsProps {
  isConnected: boolean;
  isStreaming: boolean;
  hasVirtualDevice: boolean;
  onCreateDevice: () => Promise<void>;
  onStartStreaming: () => Promise<void>;
  onStopStreaming: () => Promise<void>;
  onTestDevice: () => Promise<void>;
  disabled?: boolean;
}

const AudioControls: React.FC<AudioControlsProps> = ({
  isConnected,
  isStreaming,
  hasVirtualDevice,
  onCreateDevice,
  onStartStreaming,
  onStopStreaming,
  onTestDevice,
  disabled = false
}) => {
  return (
    <section className="control-section">
      <h2>Audio Device Control</h2>
      <div className="button-group">
        <button
          onClick={onCreateDevice}
          disabled={disabled || !isConnected || hasVirtualDevice}
          className="btn btn-primary"
          title={hasVirtualDevice ? 'Virtual device already created' : 'Create virtual audio device'}
        >
          Create Virtual Device
        </button>
        <button
          onClick={onStartStreaming}
          disabled={disabled || !hasVirtualDevice || isStreaming}
          className="btn btn-success"
          title={!hasVirtualDevice ? 'Create virtual device first' : 'Start audio enhancement'}
        >
          Start Enhancement
        </button>
        <button
          onClick={onStopStreaming}
          disabled={disabled || !isStreaming}
          className="btn btn-warning"
          title="Stop audio enhancement"
        >
          Stop Enhancement
        </button>
        <button
          onClick={onTestDevice}
          disabled={disabled || !hasVirtualDevice}
          className="btn btn-info"
          title={!hasVirtualDevice ? 'Create virtual device first' : 'Test audio device functionality'}
        >
          Test Device
        </button>
      </div>
    </section>
  );
};

export default AudioControls;