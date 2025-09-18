/**
 * Voice Analytics Component
 * Displays comprehensive analytics for voice learning system
 */

import React, { useState, useEffect } from 'react';
import { PersonalizedEnhancementProfile, VoiceLearningStats } from '../../audio/learning/VoiceCharacteristicsLearner';

interface VoiceAnalyticsProps {
  profiles: PersonalizedEnhancementProfile[];
  stats: VoiceLearningStats | null;
}

interface AnalyticsData {
  profileAnalytics: any[];
  adaptationHistory: any[];
  qualityTrends: any[];
  performanceMetrics: any;
}

export const VoiceAnalytics: React.FC<VoiceAnalyticsProps> = ({
  profiles,
  stats
}) => {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [selectedTimeRange, setSelectedTimeRange] = useState<string>('7d');
  const [selectedProfile, setSelectedProfile] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);

  // Load analytics data
  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        setIsLoading(true);

        // Load comprehensive analytics
        const [profileAnalytics, adaptationHistory, qualityTrends, performanceMetrics] = await Promise.all([
          window.electronAPI.invoke('voice-learning:get-profile-analytics', selectedProfile === 'all' ? null : selectedProfile),
          window.electronAPI.invoke('voice-learning:get-adaptation-history', selectedTimeRange),
          window.electronAPI.invoke('voice-learning:get-quality-trends', selectedTimeRange),
          window.electronAPI.invoke('voice-learning:get-performance-metrics')
        ]);

        setAnalyticsData({
          profileAnalytics,
          adaptationHistory,
          qualityTrends,
          performanceMetrics
        });
      } catch (error) {
        console.error('Failed to load analytics:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadAnalytics();
  }, [selectedTimeRange, selectedProfile]);

  // Calculate aggregate statistics
  const calculateAggregateStats = () => {
    if (!analyticsData || profiles.length === 0) return null;

    const totalLearningTime = profiles.reduce((sum, p) => sum + p.totalLearningTime, 0);
    const averageQuality = profiles.reduce((sum, p) => sum + p.qualityImprovement.overallScore, 0) / profiles.length;
    const totalSessions = profiles.reduce((sum, p) => sum + p.learningSessions.length, 0);
    const averageConfidence = profiles.reduce((sum, p) => sum + p.confidence, 0) / profiles.length;

    return {
      totalLearningTime,
      averageQuality,
      totalSessions,
      averageConfidence,
      profileCount: profiles.length
    };
  };

  const aggregateStats = calculateAggregateStats();

  // Format time duration
  const formatDuration = (seconds: number): string => {
    if (seconds < 60) return `${seconds.toFixed(0)}s`;
    if (seconds < 3600) return `${(seconds / 60).toFixed(1)}m`;
    return `${(seconds / 3600).toFixed(1)}h`;
  };

  // Get quality improvement trend
  const getQualityTrend = (profile: PersonalizedEnhancementProfile): 'up' | 'down' | 'stable' => {
    if (profile.learningSessions.length < 2) return 'stable';

    const recent = profile.learningSessions.slice(-3);
    const older = profile.learningSessions.slice(-6, -3);

    if (recent.length === 0 || older.length === 0) return 'stable';

    const recentAvg = recent.reduce((sum, s) => sum + s.improvements.after.overall, 0) / recent.length;
    const olderAvg = older.reduce((sum, s) => sum + s.improvements.after.overall, 0) / older.length;

    const diff = recentAvg - olderAvg;
    if (Math.abs(diff) < 2) return 'stable';
    return diff > 0 ? 'up' : 'down';
  };

  if (isLoading) {
    return (
      <div className="voice-analytics loading">
        <div className="loading-spinner"></div>
        <p>Loading analytics...</p>
      </div>
    );
  }

  return (
    <div className="voice-analytics">
      {/* Analytics Controls */}
      <div className="analytics-controls">
        <div className="control-group">
          <label>Time Range:</label>
          <select
            value={selectedTimeRange}
            onChange={(e) => setSelectedTimeRange(e.target.value)}
          >
            <option value="24h">Last 24 Hours</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="all">All Time</option>
          </select>
        </div>

        <div className="control-group">
          <label>Profile:</label>
          <select
            value={selectedProfile}
            onChange={(e) => setSelectedProfile(e.target.value)}
          >
            <option value="all">All Profiles</option>
            {profiles.map(profile => (
              <option key={profile.id} value={profile.id}>
                {profile.name || `Profile ${profile.id.slice(-6)}`}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary Statistics */}
      {aggregateStats && (
        <div className="analytics-summary">
          <h4>Summary Statistics</h4>
          <div className="summary-grid">
            <div className="summary-card">
              <div className="summary-icon">👥</div>
              <div className="summary-content">
                <span className="summary-value">{aggregateStats.profileCount}</span>
                <span className="summary-label">Voice Profiles</span>
              </div>
            </div>

            <div className="summary-card">
              <div className="summary-icon">⏱️</div>
              <div className="summary-content">
                <span className="summary-value">{formatDuration(aggregateStats.totalLearningTime)}</span>
                <span className="summary-label">Total Learning Time</span>
              </div>
            </div>

            <div className="summary-card">
              <div className="summary-icon">📈</div>
              <div className="summary-content">
                <span className="summary-value">{aggregateStats.averageQuality.toFixed(1)}%</span>
                <span className="summary-label">Average Quality</span>
              </div>
            </div>

            <div className="summary-card">
              <div className="summary-icon">🎯</div>
              <div className="summary-content">
                <span className="summary-value">{aggregateStats.averageConfidence.toFixed(0)}%</span>
                <span className="summary-label">Average Confidence</span>
              </div>
            </div>

            <div className="summary-card">
              <div className="summary-icon">🔄</div>
              <div className="summary-content">
                <span className="summary-value">{aggregateStats.totalSessions}</span>
                <span className="summary-label">Learning Sessions</span>
              </div>
            </div>

            {stats && (
              <div className="summary-card">
                <div className="summary-icon">⚡</div>
                <div className="summary-content">
                  <span className="summary-value">{stats.adaptationsToday}</span>
                  <span className="summary-label">Adaptations Today</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Profile Performance */}
      <div className="profile-performance">
        <h4>Profile Performance</h4>
        <div className="performance-table">
          <div className="table-header">
            <span>Profile</span>
            <span>Quality Score</span>
            <span>Confidence</span>
            <span>Learning Time</span>
            <span>Sessions</span>
            <span>Trend</span>
          </div>

          {profiles.map(profile => {
            const trend = getQualityTrend(profile);
            return (
              <div key={profile.id} className="table-row">
                <div className="profile-cell">
                  <span className="profile-name">
                    {profile.name || `Profile ${profile.id.slice(-6)}`}
                  </span>
                  <span className="profile-speaker">{profile.speakerId}</span>
                </div>

                <div className="quality-cell">
                  <div className="quality-bar">
                    <div
                      className="quality-fill"
                      style={{ width: `${profile.qualityImprovement.overallScore}%` }}
                    ></div>
                  </div>
                  <span>{profile.qualityImprovement.overallScore.toFixed(0)}%</span>
                </div>

                <div className="confidence-cell">
                  <span className={`confidence ${profile.confidence >= 80 ? 'high' : profile.confidence >= 50 ? 'medium' : 'low'}`}>
                    {profile.confidence.toFixed(0)}%
                  </span>
                </div>

                <div className="time-cell">
                  {formatDuration(profile.totalLearningTime)}
                </div>

                <div className="sessions-cell">
                  {profile.learningSessions.length}
                </div>

                <div className="trend-cell">
                  <span className={`trend ${trend}`}>
                    {trend === 'up' ? '📈' : trend === 'down' ? '📉' : '➡️'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quality Improvements Breakdown */}
      <div className="quality-breakdown">
        <h4>Quality Improvements Breakdown</h4>
        <div className="breakdown-grid">
          {profiles.map(profile => (
            <div key={profile.id} className="breakdown-card">
              <h5>{profile.name || `Profile ${profile.id.slice(-6)}`}</h5>

              <div className="improvement-metrics">
                <div className="metric-row">
                  <span className="metric-label">SNR Improvement</span>
                  <span className="metric-value">
                    +{profile.qualityImprovement.snrImprovement.toFixed(1)}dB
                  </span>
                  <div className="metric-bar">
                    <div
                      className="metric-fill snr"
                      style={{ width: `${Math.min(100, (profile.qualityImprovement.snrImprovement / 10) * 100)}%` }}
                    ></div>
                  </div>
                </div>

                <div className="metric-row">
                  <span className="metric-label">Clarity</span>
                  <span className="metric-value">
                    +{profile.qualityImprovement.clarityImprovement.toFixed(0)}%
                  </span>
                  <div className="metric-bar">
                    <div
                      className="metric-fill clarity"
                      style={{ width: `${profile.qualityImprovement.clarityImprovement}%` }}
                    ></div>
                  </div>
                </div>

                <div className="metric-row">
                  <span className="metric-label">Stability</span>
                  <span className="metric-value">
                    +{profile.qualityImprovement.stabilityImprovement.toFixed(0)}%
                  </span>
                  <div className="metric-bar">
                    <div
                      className="metric-fill stability"
                      style={{ width: `${profile.qualityImprovement.stabilityImprovement}%` }}
                    ></div>
                  </div>
                </div>
              </div>

              <div className="environment-count">
                <span>Environments: {profile.environmentProfiles.size}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Environment Analysis */}
      <div className="environment-analysis">
        <h4>Environment Adaptation</h4>
        <div className="environment-stats">
          {profiles.map(profile => {
            if (profile.environmentProfiles.size === 0) return null;

            return (
              <div key={profile.id} className="profile-environments">
                <h5>{profile.name || `Profile ${profile.id.slice(-6)}`}</h5>
                <div className="environment-list">
                  {Array.from(profile.environmentProfiles.entries()).map(([envId, envProfile]) => (
                    <div key={envId} className="environment-item">
                      <span className="env-type">{envProfile.environmentType}</span>
                      <span className="env-confidence">{envProfile.confidence.toFixed(0)}%</span>
                      <span className="env-usage">{envProfile.usageCount} uses</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* System Performance */}
      {stats && (
        <div className="system-performance">
          <h4>System Performance</h4>
          <div className="performance-grid">
            <div className="performance-card">
              <h5>Learning Progress</h5>
              <div className="progress-circle">
                <div
                  className="progress-circle-fill"
                  style={{
                    background: `conic-gradient(#4CAF50 ${stats.learningProgress * 3.6}deg, #f0f0f0 0deg)`
                  }}
                >
                  <span className="progress-text">{stats.learningProgress.toFixed(0)}%</span>
                </div>
              </div>
            </div>

            <div className="performance-card">
              <h5>Processing Metrics</h5>
              <div className="metrics-list">
                <div className="metric-item">
                  <span>Pipeline Latency:</span>
                  <span>{stats.pipelineLatency.toFixed(1)}ms</span>
                </div>
                <div className="metric-item">
                  <span>Processing Load:</span>
                  <span>{stats.processingLoad.toFixed(0)}%</span>
                </div>
                <div className="metric-item">
                  <span>Adaptation Accuracy:</span>
                  <span>{stats.adaptationAccuracy.toFixed(0)}%</span>
                </div>
              </div>
            </div>

            <div className="performance-card">
              <h5>Today's Activity</h5>
              <div className="activity-stats">
                <div className="activity-item">
                  <span className="activity-icon">🔄</span>
                  <div className="activity-content">
                    <span className="activity-value">{stats.adaptationsToday}</span>
                    <span className="activity-label">Adaptations</span>
                  </div>
                </div>
                <div className="activity-item">
                  <span className="activity-icon">🔀</span>
                  <div className="activity-content">
                    <span className="activity-value">{stats.profileSwitches}</span>
                    <span className="activity-label">Profile Switches</span>
                  </div>
                </div>
                <div className="activity-item">
                  <span className="activity-icon">🌍</span>
                  <div className="activity-content">
                    <span className="activity-value">{stats.environmentsLearned}</span>
                    <span className="activity-label">Environments</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Insights and Recommendations */}
      <div className="insights">
        <h4>💡 Insights & Recommendations</h4>
        <div className="insights-list">
          {profiles.length === 0 && (
            <div className="insight-item">
              <span className="insight-icon">🎤</span>
              <div className="insight-content">
                <span className="insight-title">Start Voice Training</span>
                <span className="insight-description">
                  Create your first voice profile by speaking naturally during calls or training sessions.
                </span>
              </div>
            </div>
          )}

          {profiles.some(p => p.confidence < 50) && (
            <div className="insight-item">
              <span className="insight-icon">🎯</span>
              <div className="insight-content">
                <span className="insight-title">Improve Profile Confidence</span>
                <span className="insight-description">
                  Some profiles have low confidence. Try additional training sessions to improve accuracy.
                </span>
              </div>
            </div>
          )}

          {profiles.some(p => p.learningSessions.length < 3) && (
            <div className="insight-item">
              <span className="insight-icon">📚</span>
              <div className="insight-content">
                <span className="insight-title">More Training Recommended</span>
                <span className="insight-description">
                  Profiles with few learning sessions benefit from additional training for better adaptation.
                </span>
              </div>
            </div>
          )}

          {stats && stats.qualityImprovement > 10 && (
            <div className="insight-item">
              <span className="insight-icon">🎉</span>
              <div className="insight-content">
                <span className="insight-title">Excellent Progress!</span>
                <span className="insight-description">
                  Voice learning is providing significant quality improvements. Keep up the great work!
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};