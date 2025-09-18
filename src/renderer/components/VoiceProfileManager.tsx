/**
 * Voice Profile Manager Component
 * Task AI-007: Voice characteristic learning - UI components
 *
 * This component provides a comprehensive interface for managing
 * personalized voice enhancement profiles.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { PersonalizedEnhancementProfile, VoiceLearningStats } from '../../audio/learning/VoiceCharacteristicsLearner';
import { VoiceProfileCard } from './VoiceProfileCard';
import { VoiceLearningTrainer } from './VoiceLearningTrainer';
import { VoiceProfileSettings } from './VoiceProfileSettings';
import { VoiceAnalytics } from './VoiceAnalytics';

interface VoiceProfileManagerProps {
  isEnabled: boolean;
  onToggleEnabled: (enabled: boolean) => void;
}

interface TabType {
  id: string;
  label: string;
  icon: string;
  component: React.ComponentType<any>;
}

export const VoiceProfileManager: React.FC<VoiceProfileManagerProps> = ({
  isEnabled,
  onToggleEnabled
}) => {
  // State management
  const [profiles, setProfiles] = useState<PersonalizedEnhancementProfile[]>([]);
  const [currentProfile, setCurrentProfile] = useState<PersonalizedEnhancementProfile | null>(null);
  const [stats, setStats] = useState<VoiceLearningStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>('profiles');

  // Tab configuration
  const tabs: TabType[] = [
    {
      id: 'profiles',
      label: 'Voice Profiles',
      icon: '👤',
      component: ProfilesTab
    },
    {
      id: 'training',
      label: 'Voice Training',
      icon: '🎯',
      component: TrainingTab
    },
    {
      id: 'analytics',
      label: 'Analytics',
      icon: '📊',
      component: AnalyticsTab
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: '⚙️',
      component: SettingsTab
    }
  ];

  // Load profiles and stats
  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);

      // Load profiles
      const profilesData = await window.electronAPI.invoke('voice-learning:get-profiles');
      setProfiles(profilesData || []);

      // Load current profile
      const currentProfileData = await window.electronAPI.invoke('voice-learning:get-current-profile');
      setCurrentProfile(currentProfileData);

      // Load stats
      const statsData = await window.electronAPI.invoke('voice-learning:get-stats');
      setStats(statsData);

      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load voice profile data');
      console.error('Failed to load voice profile data:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Listen for profile updates
  useEffect(() => {
    const handleProfileUpdate = () => {
      loadData();
    };

    const handleProfileChanged = (profileData: any) => {
      setCurrentProfile(profileData.profile);
    };

    const handleStatsUpdate = (statsData: VoiceLearningStats) => {
      setStats(statsData);
    };

    // Register event listeners
    window.electronAPI.on('voice-learning:profile-updated', handleProfileUpdate);
    window.electronAPI.on('voice-learning:profile-changed', handleProfileChanged);
    window.electronAPI.on('voice-learning:stats-updated', handleStatsUpdate);

    return () => {
      window.electronAPI.off('voice-learning:profile-updated', handleProfileUpdate);
      window.electronAPI.off('voice-learning:profile-changed', handleProfileChanged);
      window.electronAPI.off('voice-learning:stats-updated', handleStatsUpdate);
    };
  }, [loadData]);

  // Handle profile actions
  const handleActivateProfile = async (profileId: string) => {
    try {
      await window.electronAPI.invoke('voice-learning:set-active-profile', profileId);
      await loadData();
    } catch (err) {
      setError('Failed to activate profile');
      console.error('Failed to activate profile:', err);
    }
  };

  const handleDeleteProfile = async (profileId: string) => {
    if (!confirm('Are you sure you want to delete this voice profile?')) {
      return;
    }

    try {
      await window.electronAPI.invoke('voice-learning:delete-profile', profileId);
      await loadData();
    } catch (err) {
      setError('Failed to delete profile');
      console.error('Failed to delete profile:', err);
    }
  };

  const handleExportProfile = async (profileId: string) => {
    try {
      const exportData = await window.electronAPI.invoke('voice-learning:export-profile', profileId);

      // Create download
      const blob = new Blob([exportData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `voice-profile-${profileId}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      setError('Failed to export profile');
      console.error('Failed to export profile:', err);
    }
  };

  const handleImportProfile = async (file: File) => {
    try {
      const fileContent = await file.text();
      await window.electronAPI.invoke('voice-learning:import-profile', fileContent);
      await loadData();
    } catch (err) {
      setError('Failed to import profile');
      console.error('Failed to import profile:', err);
    }
  };

  // Render active tab
  const renderActiveTab = () => {
    const activeTabConfig = tabs.find(tab => tab.id === activeTab);
    if (!activeTabConfig) return null;

    const TabComponent = activeTabConfig.component;

    return (
      <TabComponent
        profiles={profiles}
        currentProfile={currentProfile}
        stats={stats}
        isEnabled={isEnabled}
        onActivateProfile={handleActivateProfile}
        onDeleteProfile={handleDeleteProfile}
        onExportProfile={handleExportProfile}
        onImportProfile={handleImportProfile}
        onRefresh={loadData}
      />
    );
  };

  if (isLoading) {
    return (
      <div className="voice-profile-manager loading">
        <div className="loading-spinner"></div>
        <p>Loading voice profiles...</p>
      </div>
    );
  }

  return (
    <div className="voice-profile-manager">
      {/* Header */}
      <div className="manager-header">
        <div className="header-title">
          <h2>🎤 Voice Learning System</h2>
          <div className="header-status">
            <span className={`status-indicator ${isEnabled ? 'active' : 'inactive'}`}>
              {isEnabled ? '● Active' : '○ Inactive'}
            </span>
            <button
              className={`toggle-button ${isEnabled ? 'active' : 'inactive'}`}
              onClick={() => onToggleEnabled(!isEnabled)}
            >
              {isEnabled ? 'Disable' : 'Enable'}
            </button>
          </div>
        </div>

        {/* Quick stats */}
        {stats && (
          <div className="quick-stats">
            <div className="stat-item">
              <span className="stat-label">Profiles:</span>
              <span className="stat-value">{profiles.length}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Learning Progress:</span>
              <span className="stat-value">{stats.learningProgress.toFixed(0)}%</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Quality Improvement:</span>
              <span className="stat-value">+{stats.averageQualityImprovement.toFixed(1)}%</span>
            </div>
          </div>
        )}
      </div>

      {/* Error display */}
      {error && (
        <div className="error-banner">
          <span className="error-icon">⚠️</span>
          <span className="error-message">{error}</span>
          <button className="error-dismiss" onClick={() => setError(null)}>×</button>
        </div>
      )}

      {/* Tab navigation */}
      <div className="tab-navigation">
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={`tab-button ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <span className="tab-icon">{tab.icon}</span>
            <span className="tab-label">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="tab-content">
        {renderActiveTab()}
      </div>

      {/* Footer info */}
      <div className="manager-footer">
        <p className="footer-info">
          Voice learning adapts audio enhancement to your unique voice characteristics for optimal quality.
        </p>
      </div>
    </div>
  );
};

// Individual tab components

const ProfilesTab: React.FC<any> = ({
  profiles,
  currentProfile,
  onActivateProfile,
  onDeleteProfile,
  onExportProfile,
  onImportProfile
}) => {
  const [selectedProfile, setSelectedProfile] = useState<PersonalizedEnhancementProfile | null>(null);
  const [showImportDialog, setShowImportDialog] = useState(false);

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onImportProfile(file);
      setShowImportDialog(false);
    }
  };

  return (
    <div className="profiles-tab">
      <div className="tab-header">
        <h3>Voice Profiles ({profiles.length})</h3>
        <div className="tab-actions">
          <button
            className="action-button import"
            onClick={() => setShowImportDialog(true)}
          >
            📁 Import Profile
          </button>
        </div>
      </div>

      {profiles.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🎤</div>
          <h4>No Voice Profiles</h4>
          <p>Start speaking to automatically create your first voice profile, or import an existing one.</p>
        </div>
      ) : (
        <div className="profiles-grid">
          {profiles.map(profile => (
            <VoiceProfileCard
              key={profile.id}
              profile={profile}
              isActive={currentProfile?.id === profile.id}
              onActivate={() => onActivateProfile(profile.id)}
              onDelete={() => onDeleteProfile(profile.id)}
              onExport={() => onExportProfile(profile.id)}
              onViewDetails={() => setSelectedProfile(profile)}
            />
          ))}
        </div>
      )}

      {/* Import dialog */}
      {showImportDialog && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Import Voice Profile</h3>
              <button
                className="modal-close"
                onClick={() => setShowImportDialog(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <p>Select a voice profile file (.json) to import:</p>
              <input
                type="file"
                accept=".json"
                onChange={handleFileImport}
                className="file-input"
              />
            </div>
          </div>
        </div>
      )}

      {/* Profile details modal */}
      {selectedProfile && (
        <VoiceProfileSettings
          profile={selectedProfile}
          onClose={() => setSelectedProfile(null)}
          onSave={(updatedProfile) => {
            // Handle profile updates
            setSelectedProfile(null);
          }}
        />
      )}
    </div>
  );
};

const TrainingTab: React.FC<any> = ({ stats, isEnabled }) => {
  return (
    <div className="training-tab">
      <div className="tab-header">
        <h3>Voice Training</h3>
      </div>

      <VoiceLearningTrainer
        isEnabled={isEnabled}
        learningProgress={stats?.learningProgress || 0}
        currentProfileId={stats?.currentProfileId || null}
      />
    </div>
  );
};

const AnalyticsTab: React.FC<any> = ({ profiles, stats }) => {
  return (
    <div className="analytics-tab">
      <div className="tab-header">
        <h3>Voice Learning Analytics</h3>
      </div>

      <VoiceAnalytics
        profiles={profiles}
        stats={stats}
      />
    </div>
  );
};

const SettingsTab: React.FC<any> = ({ onRefresh }) => {
  const [config, setConfig] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadConfig = async () => {
      try {
        const configData = await window.electronAPI.invoke('voice-learning:get-config');
        setConfig(configData);
      } catch (err) {
        console.error('Failed to load config:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadConfig();
  }, []);

  const handleConfigUpdate = async (newConfig: any) => {
    try {
      await window.electronAPI.invoke('voice-learning:update-config', newConfig);
      setConfig(newConfig);
      onRefresh();
    } catch (err) {
      console.error('Failed to update config:', err);
    }
  };

  if (isLoading) {
    return <div className="loading">Loading settings...</div>;
  }

  return (
    <div className="settings-tab">
      <div className="tab-header">
        <h3>Voice Learning Settings</h3>
      </div>

      <div className="settings-grid">
        <div className="setting-group">
          <h4>Learning Behavior</h4>

          <div className="setting-item">
            <label>
              <input
                type="checkbox"
                checked={config?.realTimeAdaptation || false}
                onChange={(e) => handleConfigUpdate({
                  ...config,
                  realTimeAdaptation: e.target.checked
                })}
              />
              Real-time Adaptation
            </label>
            <p className="setting-description">
              Automatically adapt enhancement settings as voice characteristics change
            </p>
          </div>

          <div className="setting-item">
            <label>
              <input
                type="checkbox"
                checked={config?.autoProfileSwitching || false}
                onChange={(e) => handleConfigUpdate({
                  ...config,
                  autoProfileSwitching: e.target.checked
                })}
              />
              Automatic Profile Switching
            </label>
            <p className="setting-description">
              Automatically switch profiles when different speakers are detected
            </p>
          </div>

          <div className="setting-item">
            <label>Learning Mode</label>
            <select
              value={config?.learningMode || 'passive'}
              onChange={(e) => handleConfigUpdate({
                ...config,
                learningMode: e.target.value
              })}
            >
              <option value="passive">Passive</option>
              <option value="active">Active</option>
              <option value="guided">Guided</option>
            </select>
            <p className="setting-description">
              How the system learns and adapts to voice characteristics
            </p>
          </div>
        </div>

        <div className="setting-group">
          <h4>Quality & Performance</h4>

          <div className="setting-item">
            <label>Quality Threshold (%)</label>
            <input
              type="range"
              min="1"
              max="20"
              value={config?.qualityThreshold || 5}
              onChange={(e) => handleConfigUpdate({
                ...config,
                qualityThreshold: parseInt(e.target.value)
              })}
            />
            <span>{config?.qualityThreshold || 5}%</span>
            <p className="setting-description">
              Minimum quality improvement required to apply adaptations
            </p>
          </div>

          <div className="setting-item">
            <label>Max Adaptation Latency (ms)</label>
            <input
              type="range"
              min="5"
              max="50"
              value={config?.adaptationLatency || 20}
              onChange={(e) => handleConfigUpdate({
                ...config,
                adaptationLatency: parseInt(e.target.value)
              })}
            />
            <span>{config?.adaptationLatency || 20}ms</span>
            <p className="setting-description">
              Maximum additional latency allowed for voice learning processing
            </p>
          </div>
        </div>

        <div className="setting-group">
          <h4>Enhancement Integration</h4>

          {config?.enhancementIntegration && Object.entries(config.enhancementIntegration).map(([key, value]: [string, any]) => (
            <div key={key} className="setting-item">
              <label>
                <input
                  type="checkbox"
                  checked={value}
                  onChange={(e) => handleConfigUpdate({
                    ...config,
                    enhancementIntegration: {
                      ...config.enhancementIntegration,
                      [key]: e.target.checked
                    }
                  })}
                />
                {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
              </label>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default VoiceProfileManager;