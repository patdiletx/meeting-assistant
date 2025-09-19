/**
 * Engagement Metrics Display Component
 * Shows real-time and historical engagement metrics for meeting participants
 */

import React, { useState, useEffect } from 'react';
import {
  MeetingEngagementAnalysis,
  SpeakerEngagementMetrics,
  EngagementAlert,
  TurnTakingPattern
} from '../../audio/EngagementMetricsService';

interface EngagementMetricsDisplayProps {
  analysis: MeetingEngagementAnalysis | null;
  speakerMetrics: SpeakerEngagementMetrics[];
  alerts: EngagementAlert[];
  turnTakingPatterns: TurnTakingPattern[];
  isRealTime?: boolean;
  onSpeakerClick?: (speakerId: string) => void;
}

export const EngagementMetricsDisplay: React.FC<EngagementMetricsDisplayProps> = ({
  analysis,
  speakerMetrics,
  alerts,
  turnTakingPatterns,
  isRealTime = false,
  onSpeakerClick
}) => {
  const [selectedView, setSelectedView] = useState<'overview' | 'speakers' | 'patterns' | 'alerts'>('overview');
  const [showOnlyActive, setShowOnlyActive] = useState(false);

  if (!analysis && speakerMetrics.length === 0) {
    return (
      <div className="engagement-metrics-empty">
        <div className="empty-state">
          <div className="empty-icon">📊</div>
          <h3>No Engagement Data</h3>
          <p>
            {isRealTime
              ? 'Start a meeting to see real-time engagement metrics'
              : 'No meeting analysis available'}
          </p>
        </div>
      </div>
    );
  }

  const filteredSpeakers = showOnlyActive
    ? speakerMetrics.filter(s => s.engagementLevel !== 'low')
    : speakerMetrics;

  const formatDuration = (ms: number): string => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const getEngagementColor = (level: SpeakerEngagementMetrics['engagementLevel']): string => {
    switch (level) {
      case 'dominant': return '#ff6b6b';
      case 'high': return '#51cf66';
      case 'moderate': return '#ffd43b';
      case 'low': return '#868e96';
      default: return '#868e96';
    }
  };

  const getEngagementIcon = (level: SpeakerEngagementMetrics['engagementLevel']): string => {
    switch (level) {
      case 'dominant': return '🔥';
      case 'high': return '⭐';
      case 'moderate': return '💬';
      case 'low': return '🔇';
      default: return '❓';
    }
  };

  const renderOverview = () => (
    <div className="engagement-overview">
      {analysis && (
        <div className="overview-stats">
          <div className="stat-grid">
            <div className="stat-card">
              <div className="stat-icon">🎯</div>
              <div className="stat-content">
                <div className="stat-label">Overall Engagement</div>
                <div className="stat-value">{analysis.overallEngagement.toFixed(1)}%</div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">👥</div>
              <div className="stat-content">
                <div className="stat-label">Active Participants</div>
                <div className="stat-value">{analysis.activeParticipants}/{analysis.totalParticipants}</div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">⚖️</div>
              <div className="stat-content">
                <div className="stat-label">Participation Balance</div>
                <div className="stat-value">{(analysis.participationBalance * 100).toFixed(1)}%</div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">🔄</div>
              <div className="stat-content">
                <div className="stat-label">Conversation Flow</div>
                <div className="stat-value">{(analysis.conversationFlow * 100).toFixed(1)}%</div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">📈</div>
              <div className="stat-content">
                <div className="stat-label">Interaction Density</div>
                <div className="stat-value">{analysis.interactionDensity.toFixed(1)}/min</div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">👑</div>
              <div className="stat-content">
                <div className="stat-label">Dominance Index</div>
                <div className="stat-value">{(analysis.dominanceIndex * 100).toFixed(1)}%</div>
              </div>
            </div>
          </div>

          {analysis.recommendations.length > 0 && (
            <div className="recommendations">
              <h4>💡 Recommendations for Better Engagement</h4>
              <ul>
                {analysis.recommendations.map((rec, index) => (
                  <li key={index}>{rec}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="engagement-distribution">
        <h4>Engagement Distribution</h4>
        <div className="distribution-bars">
          {(['dominant', 'high', 'moderate', 'low'] as const).map(level => {
            const count = speakerMetrics.filter(s => s.engagementLevel === level).length;
            const percentage = speakerMetrics.length > 0 ? (count / speakerMetrics.length) * 100 : 0;

            return (
              <div key={level} className="distribution-bar">
                <div className="bar-label">
                  {getEngagementIcon(level)} {level.charAt(0).toUpperCase() + level.slice(1)}
                </div>
                <div className="bar-container">
                  <div
                    className="bar-fill"
                    style={{
                      width: `${percentage}%`,
                      backgroundColor: getEngagementColor(level)
                    }}
                  />
                </div>
                <div className="bar-value">{count}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  const renderSpeakerDetails = () => (
    <div className="speaker-details">
      <div className="speaker-controls">
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={showOnlyActive}
            onChange={(e) => setShowOnlyActive(e.target.checked)}
          />
          Show only active speakers
        </label>
      </div>

      <div className="speaker-list">
        {filteredSpeakers.map((speaker) => (
          <div
            key={speaker.speakerId}
            className="speaker-card"
            onClick={() => onSpeakerClick?.(speaker.speakerId)}
            style={{ cursor: onSpeakerClick ? 'pointer' : 'default' }}
          >
            <div className="speaker-header">
              <div className="speaker-name">
                {getEngagementIcon(speaker.engagementLevel)} {speaker.speakerName}
              </div>
              <div
                className="engagement-badge"
                style={{ backgroundColor: getEngagementColor(speaker.engagementLevel) }}
              >
                {speaker.engagementLevel}
              </div>
            </div>

            <div className="speaker-metrics">
              <div className="metric-row">
                <div className="metric">
                  <span className="metric-label">Speaking Time:</span>
                  <span className="metric-value">{formatDuration(speaker.totalSpeakingTime)}</span>
                </div>
                <div className="metric">
                  <span className="metric-label">Percentage:</span>
                  <span className="metric-value">{speaker.speakingPercentage.toFixed(1)}%</span>
                </div>
              </div>

              <div className="metric-row">
                <div className="metric">
                  <span className="metric-label">Turns:</span>
                  <span className="metric-value">{speaker.turnCount}</span>
                </div>
                <div className="metric">
                  <span className="metric-label">Avg Turn:</span>
                  <span className="metric-value">{formatDuration(speaker.averageTurnDuration)}</span>
                </div>
              </div>

              <div className="metric-row">
                <div className="metric">
                  <span className="metric-label">Words:</span>
                  <span className="metric-value">{speaker.wordsSpoken.toLocaleString()}</span>
                </div>
                <div className="metric">
                  <span className="metric-label">WPM:</span>
                  <span className="metric-value">{speaker.averageWordsPerMinute.toFixed(0)}</span>
                </div>
              </div>

              <div className="metric-row">
                <div className="metric">
                  <span className="metric-label">Interrupted:</span>
                  <span className="metric-value">{speaker.interruptionCount}</span>
                </div>
                <div className="metric">
                  <span className="metric-label">Interruptions Made:</span>
                  <span className="metric-value">{speaker.interruptionsMade}</span>
                </div>
              </div>

              {/* Speaking time visualization */}
              <div className="speaking-time-bar">
                <div
                  className="time-fill"
                  style={{
                    width: `${speaker.speakingPercentage}%`,
                    backgroundColor: getEngagementColor(speaker.engagementLevel)
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderTurnTakingPatterns = () => (
    <div className="turn-taking-patterns">
      <h4>Turn-Taking Analysis</h4>

      {turnTakingPatterns.length === 0 ? (
        <div className="no-patterns">
          <p>No turn-taking data available yet.</p>
        </div>
      ) : (
        <>
          <div className="pattern-stats">
            <div className="pattern-summary">
              <div className="summary-item">
                <span className="summary-label">Total Transitions:</span>
                <span className="summary-value">{turnTakingPatterns.length}</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Smooth:</span>
                <span className="summary-value">
                  {turnTakingPatterns.filter(p => p.interruptionType === 'smooth').length}
                </span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Interruptions:</span>
                <span className="summary-value">
                  {turnTakingPatterns.filter(p => p.interruptionType === 'interruption').length}
                </span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Overlaps:</span>
                <span className="summary-value">
                  {turnTakingPatterns.filter(p => p.interruptionType === 'overlap').length}
                </span>
              </div>
            </div>
          </div>

          <div className="recent-patterns">
            <h5>Recent Transitions</h5>
            <div className="pattern-list">
              {turnTakingPatterns.slice(-10).reverse().map((pattern, index) => (
                <div key={index} className="pattern-item">
                  <div className="pattern-speakers">
                    <span className="from-speaker">Speaker {pattern.fromSpeaker.split('_')[1]}</span>
                    <span className="arrow">→</span>
                    <span className="to-speaker">Speaker {pattern.toSpeaker.split('_')[1]}</span>
                  </div>
                  <div className="pattern-details">
                    <span className={`pattern-type ${pattern.interruptionType}`}>
                      {pattern.interruptionType.replace('_', ' ')}
                    </span>
                    <span className="pattern-gap">
                      {pattern.gapDuration > 0
                        ? `${(pattern.gapDuration / 1000).toFixed(1)}s gap`
                        : 'No gap'
                      }
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );

  const renderAlerts = () => (
    <div className="engagement-alerts">
      <h4>Engagement Alerts</h4>

      {alerts.length === 0 ? (
        <div className="no-alerts">
          <div className="no-alerts-icon">✅</div>
          <p>No engagement issues detected</p>
        </div>
      ) : (
        <div className="alert-list">
          {alerts.slice().reverse().map((alert, index) => (
            <div key={index} className={`alert-item ${alert.severity}`}>
              <div className="alert-header">
                <div className="alert-type">
                  {alert.type === 'dominance' && '👑'}
                  {alert.type === 'silence' && '🔇'}
                  {alert.type === 'disengagement' && '😴'}
                  {alert.type === 'imbalance' && '⚖️'}
                  {alert.type === 'low_participation' && '📉'}
                  <span className="alert-type-text">
                    {alert.type.replace('_', ' ').toUpperCase()}
                  </span>
                </div>
                <div className={`alert-severity ${alert.severity}`}>
                  {alert.severity}
                </div>
              </div>

              <div className="alert-message">{alert.message}</div>

              <div className="alert-recommendation">
                💡 {alert.recommendation}
              </div>

              <div className="alert-timestamp">
                {new Date(alert.timestamp).toLocaleTimeString()}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="engagement-metrics-display">
      <div className="metrics-header">
        <h3>
          📊 Engagement Metrics
          {isRealTime && <span className="live-indicator">LIVE</span>}
        </h3>

        <div className="view-tabs">
          {(['overview', 'speakers', 'patterns', 'alerts'] as const).map(view => (
            <button
              key={view}
              className={`tab ${selectedView === view ? 'active' : ''}`}
              onClick={() => setSelectedView(view)}
            >
              {view === 'overview' && '📈'}
              {view === 'speakers' && '👥'}
              {view === 'patterns' && '🔄'}
              {view === 'alerts' && '⚠️'}
              {view.charAt(0).toUpperCase() + view.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="metrics-content">
        {selectedView === 'overview' && renderOverview()}
        {selectedView === 'speakers' && renderSpeakerDetails()}
        {selectedView === 'patterns' && renderTurnTakingPatterns()}
        {selectedView === 'alerts' && renderAlerts()}
      </div>

      <style jsx>{`
        .engagement-metrics-display {
          background: white;
          border-radius: 8px;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          overflow: hidden;
        }

        .engagement-metrics-empty {
          padding: 40px 20px;
          text-align: center;
        }

        .empty-state {
          color: #666;
        }

        .empty-icon {
          font-size: 48px;
          margin-bottom: 16px;
        }

        .empty-state h3 {
          margin: 0 0 8px 0;
          color: #333;
        }

        .metrics-header {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 20px;
        }

        .metrics-header h3 {
          margin: 0 0 16px 0;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .live-indicator {
          background: #ff4757;
          color: white;
          padding: 2px 8px;
          border-radius: 12px;
          font-size: 12px;
          font-weight: bold;
          animation: pulse 2s infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }

        .view-tabs {
          display: flex;
          gap: 4px;
        }

        .tab {
          background: rgba(255,255,255,0.2);
          border: none;
          color: white;
          padding: 8px 16px;
          border-radius: 4px;
          cursor: pointer;
          transition: background-color 0.2s;
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .tab:hover {
          background: rgba(255,255,255,0.3);
        }

        .tab.active {
          background: rgba(255,255,255,0.4);
        }

        .metrics-content {
          padding: 20px;
        }

        /* Overview Styles */
        .stat-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
          margin-bottom: 20px;
        }

        .stat-card {
          background: #f8f9fa;
          border: 1px solid #e9ecef;
          border-radius: 8px;
          padding: 16px;
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .stat-icon {
          font-size: 24px;
        }

        .stat-content {
          flex: 1;
        }

        .stat-label {
          font-size: 12px;
          color: #666;
          margin-bottom: 4px;
        }

        .stat-value {
          font-size: 20px;
          font-weight: bold;
          color: #333;
        }

        .recommendations {
          background: #e8f4fd;
          border: 1px solid #b3d9ff;
          border-radius: 8px;
          padding: 16px;
          margin-top: 16px;
        }

        .recommendations h4 {
          margin: 0 0 12px 0;
          color: #1a73e8;
        }

        .recommendations ul {
          margin: 0;
          padding-left: 20px;
        }

        .recommendations li {
          margin-bottom: 8px;
          color: #333;
        }

        .distribution-bars {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .distribution-bar {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .bar-label {
          min-width: 120px;
          font-size: 14px;
        }

        .bar-container {
          flex: 1;
          height: 20px;
          background: #e9ecef;
          border-radius: 10px;
          overflow: hidden;
        }

        .bar-fill {
          height: 100%;
          border-radius: 10px;
          transition: width 0.3s ease;
        }

        .bar-value {
          min-width: 30px;
          text-align: center;
          font-weight: bold;
        }

        /* Speaker Details Styles */
        .speaker-controls {
          margin-bottom: 16px;
        }

        .checkbox-label {
          display: flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          font-size: 14px;
        }

        .speaker-list {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .speaker-card {
          border: 1px solid #e9ecef;
          border-radius: 8px;
          padding: 16px;
          transition: all 0.2s;
        }

        .speaker-card:hover {
          box-shadow: 0 4px 8px rgba(0,0,0,0.1);
          transform: translateY(-2px);
        }

        .speaker-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }

        .speaker-name {
          font-weight: bold;
          font-size: 16px;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .engagement-badge {
          color: white;
          padding: 4px 12px;
          border-radius: 12px;
          font-size: 12px;
          font-weight: bold;
          text-transform: uppercase;
        }

        .speaker-metrics {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .metric-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }

        .metric {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 14px;
        }

        .metric-label {
          color: #666;
        }

        .metric-value {
          font-weight: bold;
          color: #333;
        }

        .speaking-time-bar {
          height: 4px;
          background: #e9ecef;
          border-radius: 2px;
          overflow: hidden;
          margin-top: 8px;
        }

        .time-fill {
          height: 100%;
          border-radius: 2px;
          transition: width 0.3s ease;
        }

        /* Turn-Taking Patterns Styles */
        .pattern-stats {
          margin-bottom: 20px;
        }

        .pattern-summary {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
          gap: 16px;
          margin-bottom: 16px;
        }

        .summary-item {
          background: #f8f9fa;
          border: 1px solid #e9ecef;
          border-radius: 8px;
          padding: 12px;
          text-align: center;
        }

        .summary-label {
          display: block;
          font-size: 12px;
          color: #666;
          margin-bottom: 4px;
        }

        .summary-value {
          font-size: 18px;
          font-weight: bold;
          color: #333;
        }

        .pattern-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .pattern-item {
          border: 1px solid #e9ecef;
          border-radius: 6px;
          padding: 12px;
          background: #fafafa;
        }

        .pattern-speakers {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 8px;
        }

        .from-speaker, .to-speaker {
          font-weight: bold;
          color: #333;
        }

        .arrow {
          color: #666;
        }

        .pattern-details {
          display: flex;
          gap: 16px;
          font-size: 12px;
        }

        .pattern-type {
          padding: 2px 8px;
          border-radius: 4px;
          font-weight: bold;
          text-transform: uppercase;
        }

        .pattern-type.smooth {
          background: #d4edda;
          color: #155724;
        }

        .pattern-type.interruption {
          background: #f8d7da;
          color: #721c24;
        }

        .pattern-type.overlap {
          background: #fff3cd;
          color: #856404;
        }

        .pattern-type.long_pause {
          background: #e2e3e5;
          color: #383d41;
        }

        .pattern-gap {
          color: #666;
        }

        /* Alerts Styles */
        .no-alerts {
          text-align: center;
          padding: 40px;
          color: #666;
        }

        .no-alerts-icon {
          font-size: 48px;
          margin-bottom: 16px;
        }

        .alert-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .alert-item {
          border-radius: 8px;
          padding: 16px;
          border-left: 4px solid;
        }

        .alert-item.low {
          background: #f8f9fa;
          border-left-color: #6c757d;
        }

        .alert-item.medium {
          background: #fff3cd;
          border-left-color: #ffc107;
        }

        .alert-item.high {
          background: #f8d7da;
          border-left-color: #dc3545;
        }

        .alert-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
        }

        .alert-type {
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: bold;
        }

        .alert-type-text {
          font-size: 12px;
        }

        .alert-severity {
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 12px;
          font-weight: bold;
          text-transform: uppercase;
        }

        .alert-severity.low {
          background: #6c757d;
          color: white;
        }

        .alert-severity.medium {
          background: #ffc107;
          color: #333;
        }

        .alert-severity.high {
          background: #dc3545;
          color: white;
        }

        .alert-message {
          margin-bottom: 8px;
          color: #333;
        }

        .alert-recommendation {
          font-style: italic;
          color: #666;
          margin-bottom: 8px;
        }

        .alert-timestamp {
          font-size: 12px;
          color: #999;
        }

        @media (max-width: 768px) {
          .metrics-content {
            padding: 12px;
          }

          .stat-grid {
            grid-template-columns: 1fr;
          }

          .metric-row {
            grid-template-columns: 1fr;
            gap: 8px;
          }

          .view-tabs {
            flex-wrap: wrap;
          }

          .tab {
            font-size: 12px;
            padding: 6px 12px;
          }
        }
      `}</style>
    </div>
  );
};