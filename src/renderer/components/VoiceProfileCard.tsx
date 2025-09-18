/**
 * Voice Profile Card Component
 * Individual voice profile display and management
 */

import React from 'react';
import { PersonalizedEnhancementProfile } from '../../audio/learning/VoiceCharacteristicsLearner';

interface VoiceProfileCardProps {
  profile: PersonalizedEnhancementProfile;
  isActive: boolean;
  onActivate: () => void;
  onDelete: () => void;
  onExport: () => void;
  onViewDetails: () => void;
}

export const VoiceProfileCard: React.FC<VoiceProfileCardProps> = ({
  profile,
  isActive,
  onActivate,
  onDelete,
  onExport,
  onViewDetails
}) => {
  const formatDuration = (seconds: number): string => {
    if (seconds < 60) return `${seconds.toFixed(0)}s`;
    if (seconds < 3600) return `${(seconds / 60).toFixed(1)}m`;
    return `${(seconds / 3600).toFixed(1)}h`;
  };

  const formatDate = (timestamp: number): string => {
    return new Date(timestamp).toLocaleDateString();
  };

  const getQualityColor = (score: number): string => {
    if (score >= 80) return 'excellent';
    if (score >= 60) return 'good';
    if (score >= 40) return 'fair';
    return 'poor';
  };

  const getConfidenceLevel = (confidence: number): string => {
    if (confidence >= 90) return 'Very High';
    if (confidence >= 75) return 'High';
    if (confidence >= 50) return 'Medium';
    if (confidence >= 25) return 'Low';
    return 'Very Low';
  };

  return (
    <div className={`voice-profile-card ${isActive ? 'active' : ''}`}>
      {/* Header */}
      <div className="profile-header">
        <div className="profile-identity">
          <div className="profile-avatar">
            <span className="avatar-icon">
              {profile.name ? profile.name.charAt(0).toUpperCase() : '👤'}
            </span>
            {isActive && <div className="active-indicator">●</div>}
          </div>
          <div className="profile-info">
            <h4 className="profile-name">
              {profile.name || `Profile ${profile.id.slice(-6)}`}
            </h4>
            <p className="profile-speaker">
              Speaker: {profile.speakerId}
            </p>
          </div>
        </div>

        <div className="profile-actions">
          <button
            className="action-btn details"
            onClick={onViewDetails}
            title="View Details"
          >
            📋
          </button>
          <button
            className="action-btn export"
            onClick={onExport}
            title="Export Profile"
          >
            📤
          </button>
          <button
            className="action-btn delete"
            onClick={onDelete}
            title="Delete Profile"
          >
            🗑️
          </button>
        </div>
      </div>

      {/* Quality Metrics */}
      <div className="profile-metrics">
        <div className="metric-item">
          <span className="metric-label">Quality Score</span>
          <div className="metric-value">
            <span className={`score ${getQualityColor(profile.qualityImprovement.overallScore)}`}>
              {profile.qualityImprovement.overallScore.toFixed(0)}%
            </span>
          </div>
        </div>

        <div className="metric-item">
          <span className="metric-label">Confidence</span>
          <div className="metric-value">
            <span className="confidence">{profile.confidence.toFixed(0)}%</span>
            <span className="confidence-level">
              ({getConfidenceLevel(profile.confidence)})
            </span>
          </div>
        </div>

        <div className="metric-item">
          <span className="metric-label">Learning Time</span>
          <div className="metric-value">
            <span className="duration">
              {formatDuration(profile.totalLearningTime)}
            </span>
          </div>
        </div>
      </div>

      {/* Improvement Breakdown */}
      <div className="improvement-breakdown">
        <h5>Enhancement Improvements</h5>
        <div className="improvement-grid">
          <div className="improvement-item">
            <span className="improvement-label">SNR</span>
            <span className="improvement-value">
              +{profile.qualityImprovement.snrImprovement.toFixed(1)}dB
            </span>
          </div>
          <div className="improvement-item">
            <span className="improvement-label">Clarity</span>
            <span className="improvement-value">
              +{profile.qualityImprovement.clarityImprovement.toFixed(0)}%
            </span>
          </div>
          <div className="improvement-item">
            <span className="improvement-label">Stability</span>
            <span className="improvement-value">
              +{profile.qualityImprovement.stabilityImprovement.toFixed(0)}%
            </span>
          </div>
        </div>
      </div>

      {/* Environment Adaptations */}
      {profile.environmentProfiles.size > 0 && (
        <div className="environment-info">
          <span className="env-label">Environments:</span>
          <span className="env-count">{profile.environmentProfiles.size}</span>
        </div>
      )}

      {/* Learning Sessions */}
      <div className="session-info">
        <span className="session-label">Sessions:</span>
        <span className="session-count">{profile.learningSessions.length}</span>
        <span className="last-updated">
          Updated: {formatDate(profile.lastUpdated)}
        </span>
      </div>

      {/* Voice Characteristics Preview */}
      <div className="voice-characteristics">
        <h5>Voice Characteristics</h5>
        <div className="characteristics-grid">
          <div className="char-item">
            <span className="char-label">Pitch</span>
            <span className="char-value">
              {profile.voiceProfile.fundamentalFreq.toFixed(0)}Hz
            </span>
          </div>
          <div className="char-item">
            <span className="char-label">Formants</span>
            <span className="char-value">
              {profile.voiceProfile.formantFrequencies.length}
            </span>
          </div>
          <div className="char-item">
            <span className="char-label">Energy</span>
            <span className="char-value">
              {(profile.voiceProfile.energyProfile * 100).toFixed(0)}%
            </span>
          </div>
        </div>
      </div>

      {/* Action Button */}
      <div className="profile-footer">
        {isActive ? (
          <div className="active-status">
            <span className="status-icon">✓</span>
            <span className="status-text">Active Profile</span>
          </div>
        ) : (
          <button
            className="activate-button"
            onClick={onActivate}
          >
            Activate Profile
          </button>
        )}
      </div>
    </div>
  );
};