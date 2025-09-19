/**
 * Engagement Metrics Manager Component
 * Manages the integration between EngagementMetricsService and UI components
 */

import React, { useState, useEffect, useCallback } from 'react';
import { EngagementMetricsDisplay } from './EngagementMetricsDisplay';
import {
  MeetingEngagementAnalysis,
  SpeakerEngagementMetrics,
  EngagementAlert,
  TurnTakingPattern,
  EngagementMetricsConfig,
  EngagementStats
} from '../../audio/EngagementMetricsService';

interface EngagementMetricsManagerProps {
  className?: string;
  isMinimized?: boolean;
  showSettings?: boolean;
  onSpeakerSelect?: (speakerId: string) => void;
}

export const EngagementMetricsManager: React.FC<EngagementMetricsManagerProps> = ({
  className = '',
  isMinimized = false,
  showSettings = false,
  onSpeakerSelect
}) => {
  // State for engagement data
  const [currentAnalysis, setCurrentAnalysis] = useState<MeetingEngagementAnalysis | null>(null);
  const [speakerMetrics, setSpeakerMetrics] = useState<SpeakerEngagementMetrics[]>([]);
  const [alerts, setAlerts] = useState<EngagementAlert[]>([]);
  const [turnTakingPatterns, setTurnTakingPatterns] = useState<TurnTakingPattern[]>([]);
  const [stats, setStats] = useState<EngagementStats | null>(null);
  const [config, setConfig] = useState<EngagementMetricsConfig | null>(null);

  // State for UI control
  const [isEnabled, setIsEnabled] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [isInMeeting, setIsInMeeting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSettingsPanel, setShowSettingsPanel] = useState(false);

  // Initialize engagement metrics service integration
  useEffect(() => {
    let mounted = true;

    const initializeService = async () => {
      try {
        console.log('Initializing engagement metrics service integration...');

        // Request initial state from main process
        const initialData = await window.electronAPI?.engagementMetrics?.getState();
        if (!mounted) return;

        if (initialData) {
          setCurrentAnalysis(initialData.currentAnalysis || null);
          setSpeakerMetrics(initialData.speakerMetrics || []);
          setAlerts(initialData.alerts || []);
          setTurnTakingPatterns(initialData.turnTakingPatterns || []);
          setStats(initialData.stats || null);
          setConfig(initialData.config || null);
          setIsEnabled(initialData.isEnabled || false);
          setIsInMeeting(initialData.isInMeeting || false);
        }

        setIsConnected(true);
        setError(null);

      } catch (err) {
        if (!mounted) return;
        console.error('Failed to initialize engagement metrics service:', err);
        setError('Failed to connect to engagement metrics service');
        setIsConnected(false);
      }
    };

    initializeService();

    return () => {
      mounted = false;
    };
  }, []);

  // Set up event listeners for real-time updates
  useEffect(() => {
    if (!window.electronAPI?.engagementMetrics) return;

    const handleMeetingTrackingStarted = (data: any) => {
      console.log('Meeting tracking started:', data);
      setIsInMeeting(true);
      setCurrentAnalysis(null);
      setSpeakerMetrics([]);
      setAlerts([]);
      setTurnTakingPatterns([]);
    };

    const handleRealTimeUpdate = (data: any) => {
      console.log('Real-time engagement update:', data);
      if (data.speakingDistribution) {
        setSpeakerMetrics(data.speakingDistribution);
      }
    };

    const handleEngagementAlert = (alert: EngagementAlert) => {
      console.log('Engagement alert:', alert);
      setAlerts(prev => [...prev, alert]);
    };

    const handleMeetingAnalysisCompleted = (analysis: MeetingEngagementAnalysis) => {
      console.log('Meeting analysis completed:', analysis);
      setCurrentAnalysis(analysis);
      setIsInMeeting(false);
    };

    const handleStatsUpdated = (newStats: EngagementStats) => {
      setStats(newStats);
    };

    const handleConfigUpdated = (newConfig: EngagementMetricsConfig) => {
      setConfig(newConfig);
    };

    const handleEnabledChanged = (enabled: boolean) => {
      setIsEnabled(enabled);
    };

    const handleError = (error: string) => {
      console.error('Engagement metrics error:', error);
      setError(error);
    };

    // Register event listeners
    window.electronAPI.engagementMetrics.onMeetingTrackingStarted(handleMeetingTrackingStarted);
    window.electronAPI.engagementMetrics.onRealTimeUpdate(handleRealTimeUpdate);
    window.electronAPI.engagementMetrics.onEngagementAlert(handleEngagementAlert);
    window.electronAPI.engagementMetrics.onMeetingAnalysisCompleted(handleMeetingAnalysisCompleted);
    window.electronAPI.engagementMetrics.onStatsUpdated(handleStatsUpdated);
    window.electronAPI.engagementMetrics.onConfigUpdated(handleConfigUpdated);
    window.electronAPI.engagementMetrics.onEnabledChanged(handleEnabledChanged);
    window.electronAPI.engagementMetrics.onError(handleError);

    return () => {
      // Cleanup listeners if needed
    };
  }, []);

  // Handle configuration updates
  const handleUpdateConfig = useCallback(async (newConfig: Partial<EngagementMetricsConfig>) => {
    try {
      await window.electronAPI?.engagementMetrics?.updateConfig(newConfig);
      console.log('Engagement metrics config updated');
    } catch (err) {
      console.error('Failed to update engagement metrics config:', err);
      setError('Failed to update configuration');
    }
  }, []);

  // Handle enable/disable
  const handleToggleEnabled = useCallback(async () => {
    try {
      await window.electronAPI?.engagementMetrics?.setEnabled(!isEnabled);
      console.log(`Engagement metrics ${!isEnabled ? 'enabled' : 'disabled'}`);
    } catch (err) {
      console.error('Failed to toggle engagement metrics:', err);
      setError('Failed to toggle engagement metrics');
    }
  }, [isEnabled]);

  // Handle data clearing
  const handleClearData = useCallback(async () => {
    try {
      await window.electronAPI?.engagementMetrics?.clearData();
      setCurrentAnalysis(null);
      setSpeakerMetrics([]);
      setAlerts([]);
      setTurnTakingPatterns([]);
      console.log('Engagement metrics data cleared');
    } catch (err) {
      console.error('Failed to clear engagement metrics data:', err);
      setError('Failed to clear data');
    }
  }, []);

  // Handle speaker selection
  const handleSpeakerClick = useCallback((speakerId: string) => {
    console.log('Speaker selected:', speakerId);
    onSpeakerSelect?.(speakerId);
  }, [onSpeakerSelect]);

  // Render settings panel
  const renderSettingsPanel = () => (
    <div className="settings-panel">
      <div className="settings-header">
        <h4>Engagement Metrics Settings</h4>
        <button
          className="close-button"
          onClick={() => setShowSettingsPanel(false)}
        >
          ×
        </button>
      </div>

      <div className="settings-content">
        <div className="setting-group">
          <label className="setting-label">
            <input
              type="checkbox"
              checked={isEnabled}
              onChange={handleToggleEnabled}
            />
            Enable engagement tracking
          </label>
        </div>

        {config && (
          <>
            <div className="setting-group">
              <label className="setting-label">
                Update Interval (seconds)
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={config.updateInterval / 1000}
                  onChange={(e) => handleUpdateConfig({
                    updateInterval: parseInt(e.target.value) * 1000
                  })}
                />
              </label>
            </div>

            <div className="setting-group">
              <label className="setting-label">
                Participation Threshold (seconds)
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={config.participationThreshold}
                  onChange={(e) => handleUpdateConfig({
                    participationThreshold: parseInt(e.target.value)
                  })}
                />
              </label>
            </div>

            <div className="setting-group">
              <label className="setting-label">
                Dominance Threshold (0-1)
                <input
                  type="number"
                  min="0.1"
                  max="1"
                  step="0.1"
                  value={config.dominanceThreshold}
                  onChange={(e) => handleUpdateConfig({
                    dominanceThreshold: parseFloat(e.target.value)
                  })}
                />
              </label>
            </div>

            <div className="setting-group">
              <label className="setting-label">
                <input
                  type="checkbox"
                  checked={config.enableRealTimeTracking}
                  onChange={(e) => handleUpdateConfig({
                    enableRealTimeTracking: e.target.checked
                  })}
                />
                Enable real-time tracking
              </label>
            </div>

            <div className="setting-group">
              <label className="setting-label">
                <input
                  type="checkbox"
                  checked={config.trackSentiment}
                  onChange={(e) => handleUpdateConfig({
                    trackSentiment: e.target.checked
                  })}
                />
                Track sentiment changes
              </label>
            </div>
          </>
        )}

        <div className="setting-actions">
          <button
            className="clear-button"
            onClick={handleClearData}
          >
            Clear All Data
          </button>
        </div>

        {stats && (
          <div className="stats-display">
            <h5>Statistics</h5>
            <div className="stats-grid">
              <div className="stat-item">
                <span className="stat-label">Meetings Analyzed:</span>
                <span className="stat-value">{stats.totalMeetingsAnalyzed}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Avg Engagement:</span>
                <span className="stat-value">{stats.averageMeetingEngagement.toFixed(1)}%</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Avg Participants:</span>
                <span className="stat-value">{stats.averageParticipants.toFixed(1)}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Processing Latency:</span>
                <span className="stat-value">{stats.processingLatency}ms</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (!isConnected) {
    return (
      <div className={`engagement-metrics-manager ${className}`}>
        <div className="connection-status">
          <div className="status-icon">⚠️</div>
          <div className="status-text">
            {error || 'Connecting to engagement metrics service...'}
          </div>
        </div>
      </div>
    );
  }

  if (isMinimized) {
    return (
      <div className={`engagement-metrics-manager minimized ${className}`}>
        <div className="minimized-header">
          <span className="minimized-title">📊 Engagement</span>
          {isInMeeting && <span className="live-dot" />}
          {currentAnalysis && (
            <span className="engagement-score">
              {currentAnalysis.overallEngagement.toFixed(0)}%
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`engagement-metrics-manager ${className}`}>
      {showSettingsPanel && (
        <div className="settings-overlay">
          {renderSettingsPanel()}
        </div>
      )}

      <div className="manager-header">
        <div className="status-indicator">
          <div className={`status-dot ${isEnabled ? 'enabled' : 'disabled'}`} />
          <span className="status-text">
            {isEnabled ? (isInMeeting ? 'Tracking' : 'Ready') : 'Disabled'}
          </span>
        </div>

        <div className="manager-controls">
          {showSettings && (
            <button
              className="settings-button"
              onClick={() => setShowSettingsPanel(true)}
              title="Engagement Settings"
            >
              ⚙️
            </button>
          )}
        </div>
      </div>

      <EngagementMetricsDisplay
        analysis={currentAnalysis}
        speakerMetrics={speakerMetrics}
        alerts={alerts}
        turnTakingPatterns={turnTakingPatterns}
        isRealTime={isInMeeting}
        onSpeakerClick={handleSpeakerClick}
      />

      <style jsx>{`
        .engagement-metrics-manager {
          background: white;
          border-radius: 8px;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          overflow: hidden;
        }

        .engagement-metrics-manager.minimized {
          padding: 12px 16px;
        }

        .minimized-header {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .minimized-title {
          font-weight: bold;
          color: #333;
        }

        .live-dot {
          width: 8px;
          height: 8px;
          background: #ff4757;
          border-radius: 50%;
          animation: pulse 2s infinite;
        }

        .engagement-score {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 2px 8px;
          border-radius: 12px;
          font-size: 12px;
          font-weight: bold;
        }

        .connection-status {
          padding: 40px 20px;
          text-align: center;
          color: #666;
        }

        .status-icon {
          font-size: 24px;
          margin-bottom: 8px;
        }

        .manager-header {
          background: #f8f9fa;
          border-bottom: 1px solid #e9ecef;
          padding: 12px 16px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .status-indicator {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .status-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
        }

        .status-dot.enabled {
          background: #28a745;
        }

        .status-dot.disabled {
          background: #6c757d;
        }

        .status-text {
          font-size: 14px;
          font-weight: 500;
          color: #333;
        }

        .manager-controls {
          display: flex;
          gap: 8px;
        }

        .settings-button {
          background: none;
          border: none;
          font-size: 16px;
          cursor: pointer;
          padding: 4px;
          border-radius: 4px;
          transition: background-color 0.2s;
        }

        .settings-button:hover {
          background: rgba(0,0,0,0.1);
        }

        .settings-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0,0,0,0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }

        .settings-panel {
          background: white;
          border-radius: 8px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.15);
          max-width: 500px;
          width: 90%;
          max-height: 80vh;
          overflow-y: auto;
        }

        .settings-header {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 16px 20px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .settings-header h4 {
          margin: 0;
        }

        .close-button {
          background: none;
          border: none;
          color: white;
          font-size: 24px;
          cursor: pointer;
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 4px;
        }

        .close-button:hover {
          background: rgba(255,255,255,0.2);
        }

        .settings-content {
          padding: 20px;
        }

        .setting-group {
          margin-bottom: 16px;
        }

        .setting-label {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 14px;
          color: #333;
          cursor: pointer;
        }

        .setting-label input {
          margin: 0;
        }

        .setting-label input[type="number"] {
          margin-left: auto;
          width: 80px;
          padding: 4px 8px;
          border: 1px solid #ccc;
          border-radius: 4px;
          cursor: auto;
        }

        .setting-actions {
          margin-top: 20px;
          padding-top: 16px;
          border-top: 1px solid #e9ecef;
        }

        .clear-button {
          background: #dc3545;
          color: white;
          border: none;
          padding: 8px 16px;
          border-radius: 4px;
          cursor: pointer;
          font-size: 14px;
        }

        .clear-button:hover {
          background: #c82333;
        }

        .stats-display {
          margin-top: 20px;
          padding-top: 16px;
          border-top: 1px solid #e9ecef;
        }

        .stats-display h5 {
          margin: 0 0 12px 0;
          color: #333;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
        }

        .stat-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 12px;
          padding: 4px 0;
        }

        .stat-label {
          color: #666;
        }

        .stat-value {
          font-weight: bold;
          color: #333;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }

        @media (max-width: 768px) {
          .settings-panel {
            width: 95%;
            margin: 20px;
          }

          .stats-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};