/**
 * Streaming Transcription Display Component (AI-002)
 * Enhanced real-time transcription display with streaming capabilities
 * Shows live transcription results with minimal latency
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  TranscriptionSegment,
  TranscriptionStats,
  TranscriptionConfig
} from '../../audio/types';
import { StreamingTranscriptionStats, TranscriptionMode } from '../../audio/StreamingTranscriptionService';

interface StreamingTranscriptionDisplayProps {
  segments: TranscriptionSegment[];
  stats: StreamingTranscriptionStats | null;
  config: TranscriptionConfig | null;
  isActive: boolean;
  mode: TranscriptionMode;
  onToggleTranscription?: (enabled: boolean) => void;
  onUpdateConfig?: (config: Partial<TranscriptionConfig>) => void;
  onClearTranscripts?: () => void;
  onSwitchMode?: (mode: TranscriptionMode) => void;
  onSetLowLatencyMode?: (enabled: boolean) => void;
}

const StreamingTranscriptionDisplay: React.FC<StreamingTranscriptionDisplayProps> = ({
  segments,
  stats,
  config,
  isActive,
  mode,
  onToggleTranscription,
  onUpdateConfig,
  onClearTranscripts,
  onSwitchMode,
  onSetLowLatencyMode
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);
  const [showWordTimings, setShowWordTimings] = useState(false);
  const [highlightRecent, setHighlightRecent] = useState(true);
  const [latencyWarning, setLatencyWarning] = useState(false);
  const transcriptRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new segments arrive
  useEffect(() => {
    if (autoScroll && transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
    }
  }, [segments, autoScroll]);

  // Monitor latency and show warnings
  useEffect(() => {
    if (stats && 'streamingLatency' in stats) {
      const threshold = mode === 'streaming' ? 500 : 1000; // ms
      setLatencyWarning(stats.streamingLatency > threshold);
    }
  }, [stats, mode]);

  const formatTime = (timestamp: number): string => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 1
    });
  };

  const formatDuration = (start: number, end: number): string => {
    const duration = end - start;
    return `${duration.toFixed(1)}s`;
  };

  const getConfidenceColor = (confidence: number): string => {
    if (confidence >= 0.8) return 'text-green-400';
    if (confidence >= 0.6) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getConfidenceLabel = (confidence: number): string => {
    if (confidence >= 0.8) return 'High';
    if (confidence >= 0.6) return 'Medium';
    return 'Low';
  };

  const getModeColor = (currentMode: TranscriptionMode): string => {
    switch (currentMode) {
      case 'streaming': return 'text-blue-400';
      case 'batch': return 'text-purple-400';
      case 'hybrid': return 'text-cyan-400';
      default: return 'text-gray-400';
    }
  };

  const getModeIcon = (currentMode: TranscriptionMode): string => {
    switch (currentMode) {
      case 'streaming': return '⚡';
      case 'batch': return '📝';
      case 'hybrid': return '🔄';
      default: return '❓';
    }
  };

  const isRecentSegment = (segment: TranscriptionSegment): boolean => {
    return segments.length > 0 && segments.indexOf(segment) >= segments.length - 3;
  };

  const handleModelChange = (model: string) => {
    if (onUpdateConfig) {
      onUpdateConfig({ model: model as any });
    }
  };

  const handleLanguageChange = (language: string) => {
    if (onUpdateConfig) {
      onUpdateConfig({ language: language === 'auto' ? undefined : language });
    }
  };

  const handleModeSwitch = (newMode: TranscriptionMode) => {
    if (onSwitchMode) {
      onSwitchMode(newMode);
    }
  };

  const getLatencyStatus = (): { color: string; icon: string; text: string } => {
    if (!stats || !('streamingLatency' in stats)) {
      return { color: 'text-gray-400', icon: '⚫', text: 'No data' };
    }

    const latency = stats.streamingLatency;
    if (latency < 100) {
      return { color: 'text-green-400', icon: '🟢', text: `${latency}ms (Excellent)` };
    } else if (latency < 300) {
      return { color: 'text-yellow-400', icon: '🟡', text: `${latency}ms (Good)` };
    } else if (latency < 500) {
      return { color: 'text-orange-400', icon: '🟠', text: `${latency}ms (Fair)` };
    } else {
      return { color: 'text-red-400', icon: '🔴', text: `${latency}ms (Poor)` };
    }
  };

  const latencyStatus = getLatencyStatus();

  return (
    <div className="streaming-transcription-display">
      {/* Header */}
      <div className="transcription-header">
        <div className="header-left">
          <h3 className="component-title">
            {getModeIcon(mode)} Live Transcription
            {stats?.modelLoaded && (
              <span className="model-indicator">
                (Whisper {config?.model || 'base'} - {mode})
              </span>
            )}
          </h3>
          <div className="transcription-status">
            {stats?.modelLoaded ? (
              <span className={`status-indicator ${isActive && config?.enabled ? 'active' : 'inactive'}`}>
                {isActive && config?.enabled ? '🟢 Active' : '⚫ Inactive'}
              </span>
            ) : (
              <span className="status-indicator loading">🟡 Loading Model...</span>
            )}
            {latencyWarning && (
              <span className="status-indicator warning">⚠️ High Latency</span>
            )}
          </div>
        </div>

        <div className="header-controls">
          <button
            className={`toggle-button ${config?.enabled ? 'enabled' : 'disabled'}`}
            onClick={() => onToggleTranscription?.(!config?.enabled)}
            disabled={!stats?.modelLoaded}
            title={config?.enabled ? 'Disable transcription' : 'Enable transcription'}
          >
            {config?.enabled ? '⏸️' : '▶️'}
          </button>

          <select
            className="mode-selector"
            value={mode}
            onChange={(e) => handleModeSwitch(e.target.value as TranscriptionMode)}
            title="Transcription mode"
          >
            <option value="streaming">⚡ Streaming</option>
            <option value="batch">📝 Batch</option>
            <option value="hybrid">🔄 Hybrid</option>
          </select>

          <button
            className="expand-button"
            onClick={() => setIsExpanded(!isExpanded)}
            title={isExpanded ? 'Collapse' : 'Expand'}
          >
            {isExpanded ? '🗜️' : '🔍'}
          </button>
        </div>
      </div>

      {/* Enhanced Stats Bar */}
      {stats && (
        <div className="transcription-stats enhanced">
          <div className="stat-item">
            <span className="stat-label">Segments:</span>
            <span className="stat-value">{stats.totalSegments}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Confidence:</span>
            <span className={`stat-value ${getConfidenceColor(stats.averageConfidence)}`}>
              {(stats.averageConfidence * 100).toFixed(1)}%
            </span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Processing:</span>
            <span className="stat-value">{stats.processingLatency}ms</span>
          </div>
          {'streamingLatency' in stats && (
            <div className="stat-item">
              <span className="stat-label">Latency:</span>
              <span className={`stat-value ${latencyStatus.color}`}>
                {latencyStatus.icon} {latencyStatus.text}
              </span>
            </div>
          )}
          <div className="stat-item">
            <span className="stat-label">WPM:</span>
            <span className="stat-value">{stats.wordsPerMinute}</span>
          </div>
          {'bufferUtilization' in stats && (
            <div className="stat-item">
              <span className="stat-label">Buffer:</span>
              <span className="stat-value">{stats.bufferUtilization.toFixed(1)}%</span>
            </div>
          )}
          <div className="stat-item">
            <span className="stat-label">Mode:</span>
            <span className={`stat-value ${getModeColor(mode)}`}>
              {getModeIcon(mode)} {mode}
            </span>
          </div>
        </div>
      )}

      {/* Configuration Panel (when expanded) */}
      {isExpanded && config && (
        <div className="transcription-config enhanced">
          <div className="config-section">
            <label className="config-label">
              Model:
              <select
                value={config.model}
                onChange={(e) => handleModelChange(e.target.value)}
                disabled={!stats?.modelLoaded}
                className="config-select"
              >
                <option value="tiny">Tiny (fastest)</option>
                <option value="base">Base (recommended)</option>
                <option value="small">Small (better quality)</option>
                <option value="medium">Medium (high quality)</option>
                <option value="large">Large (best quality)</option>
              </select>
            </label>

            <label className="config-label">
              Language:
              <select
                value={config.language || 'auto'}
                onChange={(e) => handleLanguageChange(e.target.value)}
                className="config-select"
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
              </select>
            </label>

            <label className="config-label">
              Confidence Threshold:
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={config.confidence}
                onChange={(e) => onUpdateConfig?.({ confidence: parseFloat(e.target.value) })}
                className="config-slider"
              />
              <span className="slider-value">{(config.confidence * 100).toFixed(0)}%</span>
            </label>

            <div className="config-toggles">
              <label className="config-toggle">
                <input
                  type="checkbox"
                  checked={config?.timestamps}
                  onChange={(e) => onUpdateConfig?.({ timestamps: e.target.checked })}
                />
                <span>Show timestamps</span>
              </label>

              <label className="config-toggle">
                <input
                  type="checkbox"
                  checked={config.punctuation}
                  onChange={(e) => onUpdateConfig?.({ punctuation: e.target.checked })}
                />
                <span>Auto punctuation</span>
              </label>

              <label className="config-toggle">
                <input
                  type="checkbox"
                  checked={autoScroll}
                  onChange={(e) => setAutoScroll(e.target.checked)}
                />
                <span>Auto-scroll</span>
              </label>

              <label className="config-toggle">
                <input
                  type="checkbox"
                  checked={showWordTimings}
                  onChange={(e) => setShowWordTimings(e.target.checked)}
                />
                <span>Word timings</span>
              </label>

              <label className="config-toggle">
                <input
                  type="checkbox"
                  checked={highlightRecent}
                  onChange={(e) => setHighlightRecent(e.target.checked)}
                />
                <span>Highlight recent</span>
              </label>

              {mode === 'streaming' && (
                <label className="config-toggle">
                  <input
                    type="checkbox"
                    onChange={(e) => onSetLowLatencyMode?.(e.target.checked)}
                  />
                  <span>Low latency mode</span>
                </label>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Transcript Display */}
      <div className="transcript-container enhanced">
        <div className="transcript-controls">
          <span className="transcript-title">
            Transcript ({segments.length} segments):
          </span>
          <div className="transcript-control-buttons">
            <button
              className="control-button"
              onClick={() => setShowWordTimings(!showWordTimings)}
              title="Toggle word timings"
            >
              🕐 Words
            </button>
            <button
              className="control-button"
              onClick={() => setHighlightRecent(!highlightRecent)}
              title="Toggle recent highlighting"
            >
              ✨ Recent
            </button>
            <button
              className="clear-button"
              onClick={onClearTranscripts}
              disabled={segments.length === 0}
              title="Clear all transcripts"
            >
              🗑️ Clear
            </button>
          </div>
        </div>

        <div
          ref={transcriptRef}
          className={`transcript-content enhanced ${segments.length === 0 ? 'empty' : ''}`}
        >
          {segments.length === 0 ? (
            <div className="empty-message">
              {!config?.enabled ? (
                "Enable transcription to see live speech-to-text"
              ) : !isActive ? (
                "Start audio streaming to begin transcription"
              ) : !stats?.modelLoaded ? (
                "Loading Whisper model..."
              ) : (
                <>
                  <div className="mode-explanation">
                    <h4>
                      {getModeIcon(mode)} {mode.charAt(0).toUpperCase() + mode.slice(1)} Mode
                    </h4>
                    <p>
                      {mode === 'streaming' && "Real-time transcription with minimal latency. Perfect for live conversations."}
                      {mode === 'batch' && "High-accuracy transcription processing in chunks. Best for recorded audio."}
                      {mode === 'hybrid' && "Combines streaming speed with batch accuracy. Best of both worlds."}
                    </p>
                  </div>
                  "Waiting for speech..."
                </>
              )}
            </div>
          ) : (
            segments.map((segment) => (
              <div
                key={segment.id}
                className={`transcript-segment enhanced ${
                  highlightRecent && isRecentSegment(segment) ? 'recent' : ''
                }`}
              >
                <div className="segment-meta enhanced">
                  {config?.timestamps && (
                    <span className="segment-time">
                      {formatTime(Date.now() - (segment.end - segment.start) * 1000)}
                    </span>
                  )}
                  <span className={`segment-confidence ${getConfidenceColor(segment.confidence)}`}>
                    {getConfidenceLabel(segment.confidence)} ({(segment.confidence * 100).toFixed(1)}%)
                  </span>
                  {config?.timestamps && (
                    <span className="segment-duration">
                      ({formatDuration(segment.start, segment.end)})
                    </span>
                  )}
                  {segment.id.includes('streaming') && (
                    <span className="segment-type streaming">⚡ Stream</span>
                  )}
                </div>
                <div className="segment-text enhanced">
                  {segment.text}
                </div>
                {showWordTimings && config?.timestamps && segment.words && (
                  <div className="segment-words enhanced">
                    {segment.words.map((word, index) => (
                      <span
                        key={index}
                        className={`word enhanced ${getConfidenceColor(word.confidence)}`}
                        title={`${word.word} (${(word.confidence * 100).toFixed(1)}%) ${word.start.toFixed(1)}-${word.end.toFixed(1)}s`}
                      >
                        {word.word}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      <style>{`
        .streaming-transcription-display {
          border: 1px solid #333;
          border-radius: 8px;
          background: #1a1a1a;
          overflow: hidden;
        }

        .transcription-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 16px;
          border-bottom: 1px solid #333;
          background: #222;
        }

        .header-left {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .component-title {
          margin: 0;
          font-size: 16px;
          font-weight: 600;
          color: #fff;
        }

        .model-indicator {
          font-size: 12px;
          color: #888;
          font-weight: normal;
        }

        .transcription-status {
          display: flex;
          gap: 8px;
        }

        .transcription-status .status-indicator {
          font-size: 12px;
          padding: 2px 6px;
          border-radius: 12px;
          font-weight: 500;
        }

        .status-indicator.active {
          background: #10b981;
          color: white;
        }

        .status-indicator.inactive {
          background: #6b7280;
          color: white;
        }

        .status-indicator.loading {
          background: #f59e0b;
          color: white;
        }

        .status-indicator.warning {
          background: #ef4444;
          color: white;
        }

        .header-controls {
          display: flex;
          gap: 8px;
          align-items: center;
        }

        .toggle-button, .expand-button {
          padding: 6px 12px;
          border: 1px solid #444;
          border-radius: 4px;
          background: #333;
          color: #fff;
          cursor: pointer;
          font-size: 14px;
        }

        .mode-selector {
          padding: 4px 8px;
          border: 1px solid #444;
          border-radius: 4px;
          background: #333;
          color: #fff;
          font-size: 12px;
        }

        .toggle-button:hover, .expand-button:hover, .mode-selector:hover {
          background: #444;
        }

        .toggle-button.enabled {
          background: #10b981;
          border-color: #10b981;
        }

        .toggle-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .transcription-stats.enhanced {
          display: flex;
          gap: 12px;
          padding: 8px 16px;
          background: #1e1e1e;
          border-bottom: 1px solid #333;
          font-size: 11px;
          flex-wrap: wrap;
        }

        .stat-item {
          display: flex;
          gap: 4px;
        }

        .stat-label {
          color: #888;
        }

        .stat-value {
          color: #fff;
          font-weight: 500;
        }

        .transcription-config.enhanced {
          padding: 16px;
          background: #1e1e1e;
          border-bottom: 1px solid #333;
        }

        .config-section {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
          align-items: start;
        }

        .config-label {
          display: flex;
          flex-direction: column;
          gap: 4px;
          font-size: 12px;
          color: #ccc;
        }

        .config-select, .config-slider {
          padding: 4px 8px;
          border: 1px solid #444;
          border-radius: 4px;
          background: #333;
          color: #fff;
          font-size: 12px;
        }

        .config-slider {
          width: 100%;
        }

        .slider-value {
          font-size: 10px;
          color: #888;
          margin-left: 8px;
        }

        .config-toggles {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .config-toggle {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          color: #ccc;
          cursor: pointer;
        }

        .transcript-container.enhanced {
          height: 400px;
          display: flex;
          flex-direction: column;
        }

        .transcript-controls {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 8px 16px;
          background: #222;
          border-bottom: 1px solid #333;
        }

        .transcript-title {
          font-size: 12px;
          font-weight: 600;
          color: #ccc;
        }

        .transcript-control-buttons {
          display: flex;
          gap: 8px;
        }

        .control-button, .clear-button {
          padding: 4px 8px;
          border: 1px solid #444;
          border-radius: 4px;
          background: #333;
          color: #fff;
          cursor: pointer;
          font-size: 11px;
        }

        .control-button:hover:not(:disabled), .clear-button:hover:not(:disabled) {
          background: #444;
        }

        .clear-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .transcript-content.enhanced {
          flex: 1;
          overflow-y: auto;
          padding: 16px;
          background: #1a1a1a;
        }

        .transcript-content.enhanced.empty {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
        }

        .empty-message {
          color: #666;
          font-style: italic;
          text-align: center;
        }

        .mode-explanation {
          margin-bottom: 16px;
          padding: 12px;
          background: #222;
          border-radius: 8px;
          border-left: 4px solid #3b82f6;
        }

        .mode-explanation h4 {
          margin: 0 0 8px 0;
          color: #fff;
          font-size: 14px;
        }

        .mode-explanation p {
          margin: 0;
          color: #ccc;
          font-size: 12px;
        }

        .transcript-segment.enhanced {
          margin-bottom: 16px;
          padding: 12px;
          border-left: 3px solid #333;
          background: #222;
          border-radius: 4px;
          transition: all 0.3s ease;
        }

        .transcript-segment.enhanced.recent {
          border-left-color: #10b981;
          background: #1a2e25;
          animation: fadeIn 0.5s ease-in-out;
        }

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .segment-meta.enhanced {
          display: flex;
          gap: 8px;
          margin-bottom: 8px;
          font-size: 11px;
          flex-wrap: wrap;
          align-items: center;
        }

        .segment-time {
          color: #888;
        }

        .segment-confidence {
          font-weight: 500;
        }

        .segment-duration {
          color: #666;
        }

        .segment-type.streaming {
          background: #1e40af;
          color: white;
          padding: 1px 4px;
          border-radius: 2px;
          font-size: 10px;
        }

        .segment-text.enhanced {
          color: #fff;
          font-size: 14px;
          line-height: 1.5;
          margin-bottom: 8px;
        }

        .segment-words.enhanced {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
          font-size: 11px;
        }

        .word.enhanced {
          padding: 2px 4px;
          border-radius: 3px;
          background: #333;
          cursor: pointer;
          transition: background 0.2s ease;
        }

        .word.enhanced:hover {
          background: #444;
        }

        .text-green-400 { color: #10b981; }
        .text-yellow-400 { color: #f59e0b; }
        .text-red-400 { color: #ef4444; }
        .text-blue-400 { color: #3b82f6; }
        .text-purple-400 { color: #8b5cf6; }
        .text-cyan-400 { color: #06b6d4; }
        .text-orange-400 { color: #f97316; }
        .text-gray-400 { color: #9ca3af; }
      `}</style>
    </div>
  );
};

export default StreamingTranscriptionDisplay;