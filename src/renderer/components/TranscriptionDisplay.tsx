/**
 * Real-time Transcription Display Component
 * Shows live transcription results from the Whisper integration (AI-001)
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  TranscriptionSegment,
  TranscriptionStats,
  TranscriptionConfig
} from '../../audio/types';

interface TranscriptionDisplayProps {
  segments: TranscriptionSegment[];
  stats: TranscriptionStats | null;
  config: TranscriptionConfig | null;
  isActive: boolean;
  onToggleTranscription?: (enabled: boolean) => void;
  onUpdateConfig?: (config: Partial<TranscriptionConfig>) => void;
  onClearTranscripts?: () => void;
}

const TranscriptionDisplay: React.FC<TranscriptionDisplayProps> = ({
  segments,
  stats,
  config,
  isActive,
  onToggleTranscription,
  onUpdateConfig,
  onClearTranscripts
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);
  const transcriptRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new segments arrive
  useEffect(() => {
    if (autoScroll && transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
    }
  }, [segments, autoScroll]);

  const formatTime = (timestamp: number): string => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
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

  return (
    <div className="transcription-display">
      {/* Header */}
      <div className="transcription-header">
        <div className="header-left">
          <h3 className="component-title">
            🎤 Live Transcription
            {stats?.modelLoaded && (
              <span className="model-indicator">
                (Whisper {config?.model || 'base'})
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

          <button
            className="expand-button"
            onClick={() => setIsExpanded(!isExpanded)}
            title={isExpanded ? 'Collapse' : 'Expand'}
          >
            {isExpanded ? '🗜️' : '🔍'}
          </button>
        </div>
      </div>

      {/* Stats Bar */}
      {stats && (
        <div className="transcription-stats">
          <div className="stat-item">
            <span className="stat-label">Segments:</span>
            <span className="stat-value">{stats.totalSegments}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Avg Confidence:</span>
            <span className={`stat-value ${getConfidenceColor(stats.averageConfidence)}`}>
              {(stats.averageConfidence * 100).toFixed(1)}%
            </span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Processing:</span>
            <span className="stat-value">{stats.processingLatency}ms</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">WPM:</span>
            <span className="stat-value">{stats.wordsPerMinute}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Language:</span>
            <span className="stat-value">{stats.languageDetected}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Buffer:</span>
            <span className={`stat-value buffer-${stats.bufferStatus}`}>
              {stats.bufferStatus}
            </span>
          </div>
        </div>
      )}

      {/* Configuration Panel (when expanded) */}
      {isExpanded && config && (
        <div className="transcription-config">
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
            </div>
          </div>
        </div>
      )}

      {/* Transcript Display */}
      <div className="transcript-container">
        <div className="transcript-controls">
          <span className="transcript-title">Transcript:</span>
          <button
            className="clear-button"
            onClick={onClearTranscripts}
            disabled={segments.length === 0}
            title="Clear all transcripts"
          >
            🗑️ Clear
          </button>
        </div>

        <div
          ref={transcriptRef}
          className={`transcript-content ${segments.length === 0 ? 'empty' : ''}`}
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
                "Waiting for speech..."
              )}
            </div>
          ) : (
            segments.map((segment) => (
              <div key={segment.id} className="transcript-segment">
                <div className="segment-meta">
                  {config?.timestamps && (
                    <span className="segment-time">
                      {formatTime(Date.now() - (segment.end - segment.start) * 1000)}
                    </span>
                  )}
                  <span className={`segment-confidence ${getConfidenceColor(segment.confidence)}`}>
                    {getConfidenceLabel(segment.confidence)}
                  </span>
                  {config?.timestamps && (
                    <span className="segment-duration">
                      ({formatDuration(segment.start, segment.end)})
                    </span>
                  )}
                </div>
                <div className="segment-text">
                  {segment.text}
                </div>
                {config?.timestamps && segment.words && (
                  <div className="segment-words">
                    {segment.words.map((word, index) => (
                      <span
                        key={index}
                        className={`word ${getConfidenceColor(word.confidence)}`}
                        title={`${word.word} (${(word.confidence * 100).toFixed(1)}%)`}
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
        .transcription-display {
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

        .header-controls {
          display: flex;
          gap: 8px;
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

        .toggle-button:hover, .expand-button:hover {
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

        .transcription-stats {
          display: flex;
          gap: 16px;
          padding: 8px 16px;
          background: #1e1e1e;
          border-bottom: 1px solid #333;
          font-size: 12px;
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

        .stat-value.buffer-empty { color: #6b7280; }
        .stat-value.buffer-filling { color: #f59e0b; }
        .stat-value.buffer-ready { color: #10b981; }
        .stat-value.buffer-processing { color: #3b82f6; }

        .transcription-config {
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

        .transcript-container {
          height: 300px;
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

        .clear-button {
          padding: 4px 8px;
          border: 1px solid #444;
          border-radius: 4px;
          background: #333;
          color: #fff;
          cursor: pointer;
          font-size: 11px;
        }

        .clear-button:hover:not(:disabled) {
          background: #444;
        }

        .clear-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .transcript-content {
          flex: 1;
          overflow-y: auto;
          padding: 16px;
          background: #1a1a1a;
        }

        .transcript-content.empty {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .empty-message {
          color: #666;
          font-style: italic;
          text-align: center;
        }

        .transcript-segment {
          margin-bottom: 16px;
          padding: 8px;
          border-left: 3px solid #333;
          background: #222;
          border-radius: 4px;
        }

        .segment-meta {
          display: flex;
          gap: 8px;
          margin-bottom: 4px;
          font-size: 11px;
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

        .segment-text {
          color: #fff;
          font-size: 14px;
          line-height: 1.4;
          margin-bottom: 8px;
        }

        .segment-words {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
          font-size: 11px;
        }

        .word {
          padding: 1px 3px;
          border-radius: 2px;
          background: #333;
        }

        .text-green-400 { color: #10b981; }
        .text-yellow-400 { color: #f59e0b; }
        .text-red-400 { color: #ef4444; }
      `}</style>
    </div>
  );
};

export default TranscriptionDisplay;