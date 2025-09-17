/**
 * Streaming Transcription Settings Component (AI-002)
 * Advanced configuration panel for streaming transcription features
 */

import React, { useState, useEffect } from 'react';
import { TranscriptionMode } from '../../audio/StreamingTranscriptionService';
import { TranscriptionConfig } from '../../audio/types';

interface StreamingTranscriptionConfig extends TranscriptionConfig {
  // Streaming-specific configurations
  streamingBufferDuration: number;
  overlapDuration: number;
  enableVoiceActivityDetection: boolean;
  voiceActivityThreshold: number;
  adaptiveBuffering: boolean;
  minBufferDuration: number;
  maxBufferDuration: number;
  enableWordBoundaryDetection: boolean;
  speakerAdaptation: boolean;
  lowLatencyMode: boolean;
}

interface StreamingTranscriptionSettingsProps {
  config: StreamingTranscriptionConfig;
  mode: TranscriptionMode;
  onConfigChange: (config: Partial<StreamingTranscriptionConfig>) => void;
  onModeChange: (mode: TranscriptionMode) => void;
  onReset: () => void;
  onExportConfig: () => void;
  onImportConfig: (config: StreamingTranscriptionConfig) => void;
}

const StreamingTranscriptionSettings: React.FC<StreamingTranscriptionSettingsProps> = ({
  config,
  mode,
  onConfigChange,
  onModeChange,
  onReset,
  onExportConfig,
  onImportConfig
}) => {
  const [activeTab, setActiveTab] = useState<'basic' | 'streaming' | 'advanced'>('basic');
  const [isExpanded, setIsExpanded] = useState(false);

  const handleInputChange = (key: keyof StreamingTranscriptionConfig, value: any) => {
    onConfigChange({ [key]: value });
  };

  const getPresetConfig = (preset: string): Partial<StreamingTranscriptionConfig> => {
    switch (preset) {
      case 'ultra-low-latency':
        return {
          model: 'tiny',
          streamingBufferDuration: 500,
          overlapDuration: 100,
          lowLatencyMode: true,
          minBufferDuration: 250,
          maxBufferDuration: 1000,
          confidence: 0.4,
          adaptiveBuffering: true,
          enableVoiceActivityDetection: true,
          voiceActivityThreshold: -35
        };
      case 'balanced':
        return {
          model: 'base',
          streamingBufferDuration: 1000,
          overlapDuration: 200,
          lowLatencyMode: false,
          minBufferDuration: 500,
          maxBufferDuration: 2000,
          confidence: 0.5,
          adaptiveBuffering: true,
          enableVoiceActivityDetection: true,
          voiceActivityThreshold: -40
        };
      case 'high-accuracy':
        return {
          model: 'small',
          streamingBufferDuration: 1500,
          overlapDuration: 300,
          lowLatencyMode: false,
          minBufferDuration: 750,
          maxBufferDuration: 3000,
          confidence: 0.7,
          adaptiveBuffering: false,
          enableVoiceActivityDetection: true,
          voiceActivityThreshold: -45
        };
      case 'hybrid-optimal':
        return {
          model: 'base',
          streamingBufferDuration: 800,
          overlapDuration: 150,
          lowLatencyMode: false,
          minBufferDuration: 400,
          maxBufferDuration: 1500,
          confidence: 0.6,
          adaptiveBuffering: true,
          enableVoiceActivityDetection: true,
          voiceActivityThreshold: -38,
          speakerAdaptation: true,
          enableWordBoundaryDetection: true
        };
      default:
        return {};
    }
  };

  const applyPreset = (preset: string) => {
    const presetConfig = getPresetConfig(preset);
    onConfigChange(presetConfig);
  };

  const exportConfig = () => {
    const configData = {
      config,
      mode,
      timestamp: new Date().toISOString(),
      version: '1.0'
    };

    const blob = new Blob([JSON.stringify(configData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `streaming-transcription-config-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importConfig = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        if (data.config) {
          onImportConfig(data.config);
          if (data.mode) {
            onModeChange(data.mode);
          }
        }
      } catch (error) {
        console.error('Failed to import config:', error);
        alert('Failed to import configuration file');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="streaming-transcription-settings">
      <div className="settings-header">
        <h3 className="settings-title">🎙️ Streaming Transcription Settings</h3>
        <div className="settings-actions">
          <select
            className="preset-selector"
            onChange={(e) => e.target.value && applyPreset(e.target.value)}
            value=""
          >
            <option value="">Load Preset...</option>
            <option value="ultra-low-latency">⚡ Ultra Low Latency</option>
            <option value="balanced">⚖️ Balanced</option>
            <option value="high-accuracy">🎯 High Accuracy</option>
            <option value="hybrid-optimal">🔄 Hybrid Optimal</option>
          </select>
          <button className="action-button" onClick={exportConfig}>📤 Export</button>
          <label className="action-button file-input-label">
            📥 Import
            <input
              type="file"
              accept=".json"
              onChange={importConfig}
              className="file-input"
              style={{ display: 'none' }}
            />
          </label>
          <button className="action-button reset" onClick={onReset}>🔄 Reset</button>
          <button
            className="expand-button"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? '🗜️' : '🔍'}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="settings-content">
          {/* Tab Navigation */}
          <div className="tab-navigation">
            <button
              className={`tab ${activeTab === 'basic' ? 'active' : ''}`}
              onClick={() => setActiveTab('basic')}
            >
              📋 Basic
            </button>
            <button
              className={`tab ${activeTab === 'streaming' ? 'active' : ''}`}
              onClick={() => setActiveTab('streaming')}
            >
              ⚡ Streaming
            </button>
            <button
              className={`tab ${activeTab === 'advanced' ? 'active' : ''}`}
              onClick={() => setActiveTab('advanced')}
            >
              ⚙️ Advanced
            </button>
          </div>

          {/* Basic Settings */}
          {activeTab === 'basic' && (
            <div className="tab-content">
              <div className="setting-group">
                <h4>Mode & Model</h4>
                <div className="setting-row">
                  <label className="setting-label">
                    Transcription Mode:
                    <select
                      value={mode}
                      onChange={(e) => onModeChange(e.target.value as TranscriptionMode)}
                      className="setting-select"
                    >
                      <option value="streaming">⚡ Streaming (Real-time)</option>
                      <option value="batch">📝 Batch (High accuracy)</option>
                      <option value="hybrid">🔄 Hybrid (Best of both)</option>
                    </select>
                  </label>
                  <span className="setting-description">
                    {mode === 'streaming' && 'Optimized for minimal latency and real-time response'}
                    {mode === 'batch' && 'Optimized for accuracy with larger processing chunks'}
                    {mode === 'hybrid' && 'Combines streaming speed with batch accuracy validation'}
                  </span>
                </div>

                <div className="setting-row">
                  <label className="setting-label">
                    Whisper Model:
                    <select
                      value={config.model}
                      onChange={(e) => handleInputChange('model', e.target.value)}
                      className="setting-select"
                    >
                      <option value="tiny">Tiny (~39MB) - Fastest</option>
                      <option value="base">Base (~74MB) - Recommended</option>
                      <option value="small">Small (~244MB) - Better quality</option>
                      <option value="medium">Medium (~769MB) - High quality</option>
                      <option value="large">Large (~1550MB) - Best quality</option>
                    </select>
                  </label>
                  <span className="setting-description">
                    Larger models provide better accuracy but slower processing
                  </span>
                </div>

                <div className="setting-row">
                  <label className="setting-label">
                    Language:
                    <select
                      value={config.language || 'auto'}
                      onChange={(e) => handleInputChange('language', e.target.value === 'auto' ? undefined : e.target.value)}
                      className="setting-select"
                    >
                      <option value="auto">Auto-detect</option>
                      <option value="en">English</option>
                      <option value="es">Spanish</option>
                      <option value="fr">French</option>
                      <option value="de">German</option>
                      <option value="it">Italian</option>
                      <option value="pt">Portuguese</option>
                      <option value="ru">Russian</option>
                      <option value="ja">Japanese</option>
                      <option value="ko">Korean</option>
                      <option value="zh">Chinese</option>
                      <option value="ar">Arabic</option>
                      <option value="hi">Hindi</option>
                    </select>
                  </label>
                </div>
              </div>

              <div className="setting-group">
                <h4>Quality & Confidence</h4>
                <div className="setting-row">
                  <label className="setting-label">
                    Confidence Threshold: {(config.confidence * 100).toFixed(0)}%
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={config.confidence}
                      onChange={(e) => handleInputChange('confidence', parseFloat(e.target.value))}
                      className="setting-range"
                    />
                  </label>
                  <span className="setting-description">
                    Minimum confidence required to display transcription results
                  </span>
                </div>

                <div className="setting-row">
                  <div className="checkbox-group">
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={config.punctuation}
                        onChange={(e) => handleInputChange('punctuation', e.target.checked)}
                      />
                      <span>Automatic punctuation</span>
                    </label>
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={config.timestamps}
                        onChange={(e) => handleInputChange('timestamps', e.target.checked)}
                      />
                      <span>Word-level timestamps</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Streaming Settings */}
          {activeTab === 'streaming' && (
            <div className="tab-content">
              <div className="setting-group">
                <h4>Buffer Management</h4>
                <div className="setting-row">
                  <label className="setting-label">
                    Streaming Buffer Duration: {config.streamingBufferDuration}ms
                    <input
                      type="range"
                      min="250"
                      max="3000"
                      step="50"
                      value={config.streamingBufferDuration}
                      onChange={(e) => handleInputChange('streamingBufferDuration', parseInt(e.target.value))}
                      className="setting-range"
                    />
                  </label>
                  <span className="setting-description">
                    Audio buffer size for streaming processing. Smaller = lower latency, larger = better accuracy
                  </span>
                </div>

                <div className="setting-row">
                  <label className="setting-label">
                    Overlap Duration: {config.overlapDuration}ms
                    <input
                      type="range"
                      min="0"
                      max="500"
                      step="25"
                      value={config.overlapDuration}
                      onChange={(e) => handleInputChange('overlapDuration', parseInt(e.target.value))}
                      className="setting-range"
                    />
                  </label>
                  <span className="setting-description">
                    Overlap between buffers to maintain context continuity
                  </span>
                </div>

                <div className="setting-row">
                  <div className="range-group">
                    <label className="setting-label">
                      Min Buffer Duration: {config.minBufferDuration}ms
                      <input
                        type="range"
                        min="100"
                        max="1000"
                        step="25"
                        value={config.minBufferDuration}
                        onChange={(e) => handleInputChange('minBufferDuration', parseInt(e.target.value))}
                        className="setting-range"
                      />
                    </label>
                    <label className="setting-label">
                      Max Buffer Duration: {config.maxBufferDuration}ms
                      <input
                        type="range"
                        min="500"
                        max="5000"
                        step="100"
                        value={config.maxBufferDuration}
                        onChange={(e) => handleInputChange('maxBufferDuration', parseInt(e.target.value))}
                        className="setting-range"
                      />
                    </label>
                  </div>
                </div>

                <div className="setting-row">
                  <div className="checkbox-group">
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={config.adaptiveBuffering}
                        onChange={(e) => handleInputChange('adaptiveBuffering', e.target.checked)}
                      />
                      <span>Adaptive buffering</span>
                    </label>
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={config.lowLatencyMode}
                        onChange={(e) => handleInputChange('lowLatencyMode', e.target.checked)}
                      />
                      <span>Low latency mode</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="setting-group">
                <h4>Voice Activity Detection</h4>
                <div className="setting-row">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={config.enableVoiceActivityDetection}
                      onChange={(e) => handleInputChange('enableVoiceActivityDetection', e.target.checked)}
                    />
                    <span>Enable Voice Activity Detection (VAD)</span>
                  </label>
                  <span className="setting-description">
                    Automatically detect when speech is present to optimize processing
                  </span>
                </div>

                {config.enableVoiceActivityDetection && (
                  <div className="setting-row">
                    <label className="setting-label">
                      Voice Activity Threshold: {config.voiceActivityThreshold}dBFS
                      <input
                        type="range"
                        min="-60"
                        max="-20"
                        step="1"
                        value={config.voiceActivityThreshold}
                        onChange={(e) => handleInputChange('voiceActivityThreshold', parseInt(e.target.value))}
                        className="setting-range"
                      />
                    </label>
                    <span className="setting-description">
                      Audio level threshold for voice detection. Lower = more sensitive
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Advanced Settings */}
          {activeTab === 'advanced' && (
            <div className="tab-content">
              <div className="setting-group">
                <h4>Processing Options</h4>
                <div className="setting-row">
                  <div className="checkbox-group">
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={config.enableWordBoundaryDetection}
                        onChange={(e) => handleInputChange('enableWordBoundaryDetection', e.target.checked)}
                      />
                      <span>Word boundary detection</span>
                    </label>
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={config.speakerAdaptation}
                        onChange={(e) => handleInputChange('speakerAdaptation', e.target.checked)}
                      />
                      <span>Speaker adaptation</span>
                    </label>
                  </div>
                  <span className="setting-description">
                    Advanced features for improved transcription quality
                  </span>
                </div>

                <div className="setting-row">
                  <label className="setting-label">
                    Real-time Processing:
                    <select
                      value={config.realTimeTranscription ? 'enabled' : 'disabled'}
                      onChange={(e) => handleInputChange('realTimeTranscription', e.target.value === 'enabled')}
                      className="setting-select"
                    >
                      <option value="enabled">Enabled</option>
                      <option value="disabled">Disabled</option>
                    </select>
                  </label>
                </div>

                <div className="setting-row">
                  <label className="setting-label">
                    Buffer Duration (Batch): {config.bufferDuration}ms
                    <input
                      type="range"
                      min="1000"
                      max="10000"
                      step="500"
                      value={config.bufferDuration}
                      onChange={(e) => handleInputChange('bufferDuration', parseInt(e.target.value))}
                      className="setting-range"
                    />
                  </label>
                  <span className="setting-description">
                    Buffer duration for batch processing mode
                  </span>
                </div>
              </div>

              <div className="setting-group">
                <h4>Performance Tuning</h4>
                <div className="performance-indicators">
                  <div className="indicator">
                    <span className="indicator-label">Expected Latency:</span>
                    <span className="indicator-value">
                      {config.lowLatencyMode ? '50-200ms' : '100-500ms'}
                    </span>
                  </div>
                  <div className="indicator">
                    <span className="indicator-label">Memory Usage:</span>
                    <span className="indicator-value">
                      {config.model === 'tiny' ? 'Low' : config.model === 'base' ? 'Medium' : 'High'}
                    </span>
                  </div>
                  <div className="indicator">
                    <span className="indicator-label">CPU Usage:</span>
                    <span className="indicator-value">
                      {config.adaptiveBuffering ? 'Dynamic' : 'Constant'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <style>{`
        .streaming-transcription-settings {
          border: 1px solid #333;
          border-radius: 8px;
          background: #1a1a1a;
          margin-bottom: 16px;
        }

        .settings-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 16px;
          border-bottom: 1px solid #333;
          background: #222;
        }

        .settings-title {
          margin: 0;
          font-size: 16px;
          font-weight: 600;
          color: #fff;
        }

        .settings-actions {
          display: flex;
          gap: 8px;
          align-items: center;
        }

        .preset-selector, .action-button, .expand-button {
          padding: 4px 8px;
          border: 1px solid #444;
          border-radius: 4px;
          background: #333;
          color: #fff;
          cursor: pointer;
          font-size: 12px;
        }

        .action-button:hover, .expand-button:hover, .preset-selector:hover {
          background: #444;
        }

        .action-button.reset {
          background: #dc2626;
          border-color: #dc2626;
        }

        .file-input-label {
          position: relative;
          overflow: hidden;
        }

        .settings-content {
          padding: 16px;
        }

        .tab-navigation {
          display: flex;
          gap: 4px;
          margin-bottom: 16px;
          border-bottom: 1px solid #333;
        }

        .tab {
          padding: 8px 16px;
          border: none;
          background: transparent;
          color: #888;
          cursor: pointer;
          border-bottom: 2px solid transparent;
          font-size: 14px;
        }

        .tab:hover {
          color: #fff;
        }

        .tab.active {
          color: #3b82f6;
          border-bottom-color: #3b82f6;
        }

        .tab-content {
          min-height: 300px;
        }

        .setting-group {
          margin-bottom: 24px;
        }

        .setting-group h4 {
          margin: 0 0 12px 0;
          font-size: 14px;
          font-weight: 600;
          color: #fff;
          border-bottom: 1px solid #333;
          padding-bottom: 8px;
        }

        .setting-row {
          margin-bottom: 16px;
        }

        .setting-label {
          display: block;
          font-size: 12px;
          color: #ccc;
          margin-bottom: 4px;
        }

        .setting-select, .setting-range {
          width: 100%;
          padding: 6px 8px;
          border: 1px solid #444;
          border-radius: 4px;
          background: #333;
          color: #fff;
          font-size: 12px;
          margin-top: 4px;
        }

        .setting-range {
          padding: 4px 0;
        }

        .setting-description {
          display: block;
          font-size: 11px;
          color: #666;
          margin-top: 4px;
          font-style: italic;
        }

        .checkbox-group {
          display: flex;
          gap: 16px;
          flex-wrap: wrap;
        }

        .checkbox-label {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          color: #ccc;
          cursor: pointer;
        }

        .range-group {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }

        .performance-indicators {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
          gap: 12px;
          padding: 12px;
          background: #222;
          border-radius: 4px;
        }

        .indicator {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .indicator-label {
          font-size: 11px;
          color: #888;
        }

        .indicator-value {
          font-size: 11px;
          color: #fff;
          font-weight: 500;
        }
      `}</style>
    </div>
  );
};

export default StreamingTranscriptionSettings;