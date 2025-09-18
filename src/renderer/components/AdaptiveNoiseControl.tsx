/**
 * Adaptive Noise Control UI Component
 * Task AI-006: UI for managing adaptive noise profiles
 * Based on AUDIO_PROCESSING.md section 2.1
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  AdaptiveNoiseProfile,
  AdaptiveNoiseReductionStats,
  ProfileTransition,
  NoiseEnvironmentDetection
} from '../../audio/adaptive/NoiseProfiler';

interface AdaptiveNoiseControlProps {
  isEnabled: boolean;
  stats: AdaptiveNoiseReductionStats;
  profiles: AdaptiveNoiseProfile[];
  currentProfile: AdaptiveNoiseProfile | null;
  onToggleEnabled: (enabled: boolean) => void;
  onSelectProfile: (profileId: string) => void;
  onDeleteProfile: (profileId: string) => void;
  onCreateProfile: (name: string, environment: string) => void;
  onClearManualOverride: () => void;
  onSetAdaptiveEnabled: (enabled: boolean) => void;
  onSetLearningEnabled: (enabled: boolean) => void;
}

export const AdaptiveNoiseControl: React.FC<AdaptiveNoiseControlProps> = ({
  isEnabled,
  stats,
  profiles,
  currentProfile,
  onToggleEnabled,
  onSelectProfile,
  onDeleteProfile,
  onCreateProfile,
  onClearManualOverride,
  onSetAdaptiveEnabled,
  onSetLearningEnabled
}) => {
  const [showProfileManager, setShowProfileManager] = useState(false);
  const [adaptiveEnabled, setAdaptiveEnabled] = useState(true);
  const [learningEnabled, setLearningEnabled] = useState(true);
  const [newProfileName, setNewProfileName] = useState('');
  const [newProfileEnvironment, setNewProfileEnvironment] = useState('custom');

  // Environment type icons
  const getEnvironmentIcon = (environment: string): string => {
    switch (environment) {
      case 'quiet': return '🔇';
      case 'home': return '🏠';
      case 'office': return '🏢';
      case 'cafe': return '☕';
      case 'outdoor': return '🌳';
      case 'custom': return '⚙️';
      default: return '📍';
    }
  };

  // Get confidence color
  const getConfidenceColor = (confidence: number): string => {
    if (confidence >= 80) return '#4caf50'; // Green
    if (confidence >= 60) return '#ff9800'; // Orange
    return '#f44336'; // Red
  };

  // Handle profile creation
  const handleCreateProfile = useCallback(() => {
    if (newProfileName.trim()) {
      onCreateProfile(newProfileName.trim(), newProfileEnvironment);
      setNewProfileName('');
      setNewProfileEnvironment('custom');
    }
  }, [newProfileName, newProfileEnvironment, onCreateProfile]);

  // Handle adaptive setting changes
  const handleAdaptiveToggle = useCallback((enabled: boolean) => {
    setAdaptiveEnabled(enabled);
    onSetAdaptiveEnabled(enabled);
  }, [onSetAdaptiveEnabled]);

  const handleLearningToggle = useCallback((enabled: boolean) => {
    setLearningEnabled(enabled);
    onSetLearningEnabled(enabled);
  }, [onSetLearningEnabled]);

  return (
    <div className="adaptive-noise-control">
      {/* Main Control Header */}
      <div className="control-header">
        <div className="header-content">
          <h3>🎯 Adaptive Noise Reduction</h3>
          <div className="toggle-container">
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={isEnabled}
                onChange={(e) => onToggleEnabled(e.target.checked)}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>
      </div>

      {isEnabled && (
        <>
          {/* Current Status */}
          <div className="status-section">
            <div className="current-profile">
              <div className="profile-info">
                <span className="profile-icon">
                  {getEnvironmentIcon(stats.environmentType)}
                </span>
                <div className="profile-details">
                  <span className="profile-name">
                    {currentProfile?.name || 'No Profile Active'}
                  </span>
                  <span className="environment-type">
                    {stats.environmentType}
                  </span>
                </div>
              </div>

              <div className="confidence-indicator">
                <div className="confidence-label">Confidence</div>
                <div
                  className="confidence-bar"
                  style={{
                    backgroundColor: getConfidenceColor(stats.profileConfidence),
                    width: `${stats.profileConfidence}%`
                  }}
                >
                  <span className="confidence-text">
                    {Math.round(stats.profileConfidence)}%
                  </span>
                </div>
              </div>
            </div>

            {/* Adaptation Progress */}
            {stats.adaptationActive && (
              <div className="adaptation-progress">
                <div className="progress-label">
                  🔄 Adapting to environment...
                </div>
                <div className="progress-bar">
                  <div
                    className="progress-fill"
                    style={{ width: `${stats.adaptationProgress}%` }}
                  ></div>
                </div>
              </div>
            )}

            {/* Learning Progress */}
            {stats.learningProgress > 0 && stats.learningProgress < 100 && (
              <div className="learning-progress">
                <div className="progress-label">
                  🧠 Learning environment... {Math.round(stats.learningProgress)}%
                </div>
                <div className="progress-bar">
                  <div
                    className="progress-fill learning"
                    style={{ width: `${stats.learningProgress}%` }}
                  ></div>
                </div>
              </div>
            )}
          </div>

          {/* Settings Section */}
          <div className="settings-section">
            <div className="setting-row">
              <label>
                <input
                  type="checkbox"
                  checked={adaptiveEnabled}
                  onChange={(e) => handleAdaptiveToggle(e.target.checked)}
                />
                🔄 Auto-switch profiles
              </label>
            </div>

            <div className="setting-row">
              <label>
                <input
                  type="checkbox"
                  checked={learningEnabled}
                  onChange={(e) => handleLearningToggle(e.target.checked)}
                />
                🧠 Continuous learning
              </label>
            </div>

            <div className="setting-row">
              <button
                className="profile-manager-btn"
                onClick={() => setShowProfileManager(!showProfileManager)}
              >
                📋 Manage Profiles ({stats.availableProfiles})
              </button>
            </div>
          </div>

          {/* Profile Manager */}
          {showProfileManager && (
            <div className="profile-manager">
              <div className="manager-header">
                <h4>Noise Profiles</h4>
                <button
                  className="close-btn"
                  onClick={() => setShowProfileManager(false)}
                >
                  ✕
                </button>
              </div>

              {/* Profile List */}
              <div className="profile-list">
                {profiles.map((profile) => (
                  <div
                    key={profile.id}
                    className={`profile-item ${profile.isActive ? 'active' : ''}`}
                  >
                    <div className="profile-header">
                      <span className="profile-icon">
                        {getEnvironmentIcon(profile.environment)}
                      </span>
                      <div className="profile-info">
                        <div className="profile-name">{profile.name}</div>
                        <div className="profile-meta">
                          <span className="environment">{profile.environment}</span>
                          <span className="usage">Used {profile.usageCount} times</span>
                          {profile.autoDetected && (
                            <span className="auto-tag">Auto</span>
                          )}
                        </div>
                      </div>
                      <div className="profile-actions">
                        {!profile.isActive && (
                          <button
                            className="select-btn"
                            onClick={() => onSelectProfile(profile.id)}
                            title="Select this profile"
                          >
                            ✓
                          </button>
                        )}
                        <button
                          className="delete-btn"
                          onClick={() => onDeleteProfile(profile.id)}
                          title="Delete this profile"
                          disabled={profile.isActive}
                        >
                          🗑️
                        </button>
                      </div>
                    </div>

                    <div className="profile-details">
                      <div className="detail-row">
                        <span>Confidence:</span>
                        <span style={{ color: getConfidenceColor(profile.confidence) }}>
                          {Math.round(profile.confidence)}%
                        </span>
                      </div>
                      <div className="detail-row">
                        <span>Noise Floor:</span>
                        <span>{Math.round(profile.noiseFloor)} dBFS</span>
                      </div>
                      <div className="detail-row">
                        <span>Stability:</span>
                        <span>{Math.round(profile.stabilityScore)}%</span>
                      </div>
                      <div className="detail-row">
                        <span>Last Used:</span>
                        <span>{new Date(profile.lastUsed).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Create New Profile */}
              <div className="create-profile">
                <h5>Create New Profile</h5>
                <div className="create-form">
                  <input
                    type="text"
                    placeholder="Profile name"
                    value={newProfileName}
                    onChange={(e) => setNewProfileName(e.target.value)}
                  />
                  <select
                    value={newProfileEnvironment}
                    onChange={(e) => setNewProfileEnvironment(e.target.value)}
                  >
                    <option value="custom">Custom</option>
                    <option value="quiet">Quiet</option>
                    <option value="home">Home</option>
                    <option value="office">Office</option>
                    <option value="cafe">Cafe</option>
                    <option value="outdoor">Outdoor</option>
                  </select>
                  <button
                    className="create-btn"
                    onClick={handleCreateProfile}
                    disabled={!newProfileName.trim()}
                  >
                    Create
                  </button>
                </div>
              </div>

              {/* Manual Override Actions */}
              <div className="override-actions">
                <button
                  className="clear-override-btn"
                  onClick={onClearManualOverride}
                >
                  🔄 Return to Auto Mode
                </button>
              </div>
            </div>
          )}

          {/* Statistics */}
          <div className="stats-section">
            <div className="stat-grid">
              <div className="stat-item">
                <span className="stat-label">Profile Switches</span>
                <span className="stat-value">{stats.totalProfileSwitches}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Noise Reduction</span>
                <span className="stat-value">{Math.round(stats.noiseReduction)} dB</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">SNR Improvement</span>
                <span className="stat-value">{Math.round(stats.snrImprovement)} dB</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Processing Latency</span>
                <span className="stat-value">{Math.round(stats.processingLatency)} ms</span>
              </div>
            </div>
          </div>
        </>
      )}

      <style jsx>{`
        .adaptive-noise-control {
          background: #f8f9fa;
          border-radius: 8px;
          padding: 16px;
          margin: 8px 0;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }

        .control-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 16px;
          padding-bottom: 12px;
          border-bottom: 1px solid #e1e5e9;
        }

        .header-content {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
        }

        .header-content h3 {
          margin: 0;
          font-size: 16px;
          color: #2c3e50;
        }

        .toggle-switch {
          position: relative;
          display: inline-block;
          width: 50px;
          height: 24px;
        }

        .toggle-switch input {
          opacity: 0;
          width: 0;
          height: 0;
        }

        .toggle-slider {
          position: absolute;
          cursor: pointer;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background-color: #ccc;
          transition: .4s;
          border-radius: 24px;
        }

        .toggle-slider:before {
          position: absolute;
          content: "";
          height: 18px;
          width: 18px;
          left: 3px;
          bottom: 3px;
          background-color: white;
          transition: .4s;
          border-radius: 50%;
        }

        input:checked + .toggle-slider {
          background-color: #4caf50;
        }

        input:checked + .toggle-slider:before {
          transform: translateX(26px);
        }

        .status-section {
          margin-bottom: 16px;
        }

        .current-profile {
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: white;
          padding: 12px;
          border-radius: 6px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }

        .profile-info {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .profile-icon {
          font-size: 20px;
        }

        .profile-details {
          display: flex;
          flex-direction: column;
        }

        .profile-name {
          font-weight: 600;
          color: #2c3e50;
        }

        .environment-type {
          font-size: 12px;
          color: #7f8c8d;
          text-transform: capitalize;
        }

        .confidence-indicator {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 4px;
        }

        .confidence-label {
          font-size: 12px;
          color: #7f8c8d;
        }

        .confidence-bar {
          position: relative;
          height: 20px;
          min-width: 60px;
          background: #ecf0f1;
          border-radius: 10px;
          overflow: hidden;
        }

        .confidence-text {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          font-size: 11px;
          font-weight: 600;
          color: white;
          text-shadow: 0 1px 2px rgba(0,0,0,0.3);
        }

        .adaptation-progress, .learning-progress {
          margin-top: 12px;
          padding: 8px;
          background: #e8f4f8;
          border-radius: 4px;
        }

        .progress-label {
          font-size: 12px;
          color: #2c3e50;
          margin-bottom: 4px;
        }

        .progress-bar {
          height: 8px;
          background: #ecf0f1;
          border-radius: 4px;
          overflow: hidden;
        }

        .progress-fill {
          height: 100%;
          background: #3498db;
          transition: width 0.3s ease;
        }

        .progress-fill.learning {
          background: #9b59b6;
        }

        .settings-section {
          margin-bottom: 16px;
        }

        .setting-row {
          display: flex;
          align-items: center;
          margin-bottom: 8px;
        }

        .setting-row label {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 14px;
          color: #2c3e50;
          cursor: pointer;
        }

        .profile-manager-btn {
          background: #3498db;
          color: white;
          border: none;
          padding: 8px 16px;
          border-radius: 4px;
          cursor: pointer;
          font-size: 14px;
          transition: background 0.2s;
        }

        .profile-manager-btn:hover {
          background: #2980b9;
        }

        .profile-manager {
          background: white;
          border-radius: 6px;
          padding: 16px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          margin-bottom: 16px;
        }

        .manager-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
          padding-bottom: 8px;
          border-bottom: 1px solid #e1e5e9;
        }

        .manager-header h4 {
          margin: 0;
          color: #2c3e50;
        }

        .close-btn {
          background: none;
          border: none;
          font-size: 16px;
          cursor: pointer;
          color: #7f8c8d;
        }

        .profile-list {
          max-height: 300px;
          overflow-y: auto;
          margin-bottom: 16px;
        }

        .profile-item {
          border: 1px solid #e1e5e9;
          border-radius: 4px;
          margin-bottom: 8px;
          transition: box-shadow 0.2s;
        }

        .profile-item.active {
          border-color: #4caf50;
          box-shadow: 0 0 0 2px rgba(76, 175, 80, 0.2);
        }

        .profile-item:hover {
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }

        .profile-header {
          display: flex;
          align-items: center;
          padding: 12px;
          gap: 12px;
        }

        .profile-actions {
          margin-left: auto;
          display: flex;
          gap: 4px;
        }

        .select-btn, .delete-btn {
          background: none;
          border: 1px solid #e1e5e9;
          border-radius: 4px;
          padding: 4px 8px;
          cursor: pointer;
          font-size: 12px;
          transition: all 0.2s;
        }

        .select-btn:hover {
          background: #4caf50;
          color: white;
          border-color: #4caf50;
        }

        .delete-btn:hover:not(:disabled) {
          background: #f44336;
          color: white;
          border-color: #f44336;
        }

        .delete-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .profile-meta {
          display: flex;
          gap: 8px;
          align-items: center;
          font-size: 11px;
          color: #7f8c8d;
        }

        .auto-tag {
          background: #3498db;
          color: white;
          padding: 2px 6px;
          border-radius: 10px;
          font-size: 10px;
        }

        .profile-details {
          padding: 8px 12px 12px;
          border-top: 1px solid #f8f9fa;
          background: #fdfdfd;
        }

        .detail-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 4px;
          font-size: 12px;
        }

        .detail-row span:first-child {
          color: #7f8c8d;
        }

        .detail-row span:last-child {
          font-weight: 500;
          color: #2c3e50;
        }

        .create-profile {
          padding: 12px;
          background: #f8f9fa;
          border-radius: 4px;
          margin-bottom: 12px;
        }

        .create-profile h5 {
          margin: 0 0 8px 0;
          color: #2c3e50;
        }

        .create-form {
          display: flex;
          gap: 8px;
          align-items: center;
        }

        .create-form input, .create-form select {
          padding: 6px 8px;
          border: 1px solid #e1e5e9;
          border-radius: 4px;
          font-size: 12px;
        }

        .create-form input {
          flex: 1;
        }

        .create-btn {
          background: #27ae60;
          color: white;
          border: none;
          padding: 6px 12px;
          border-radius: 4px;
          cursor: pointer;
          font-size: 12px;
        }

        .create-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .override-actions {
          text-align: center;
        }

        .clear-override-btn {
          background: #f39c12;
          color: white;
          border: none;
          padding: 8px 16px;
          border-radius: 4px;
          cursor: pointer;
          font-size: 12px;
        }

        .stats-section {
          background: white;
          padding: 12px;
          border-radius: 6px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }

        .stat-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
          gap: 12px;
        }

        .stat-item {
          text-align: center;
        }

        .stat-label {
          display: block;
          font-size: 11px;
          color: #7f8c8d;
          margin-bottom: 4px;
        }

        .stat-value {
          display: block;
          font-size: 16px;
          font-weight: 600;
          color: #2c3e50;
        }
      `}</style>
    </div>
  );
};