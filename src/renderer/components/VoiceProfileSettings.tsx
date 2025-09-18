/**
 * Voice Profile Settings Component
 * Detailed profile configuration and customization
 */

import React, { useState, useEffect } from 'react';
import { PersonalizedEnhancementProfile } from '../../audio/learning/VoiceCharacteristicsLearner';

interface VoiceProfileSettingsProps {
  profile: PersonalizedEnhancementProfile;
  onClose: () => void;
  onSave: (updatedProfile: PersonalizedEnhancementProfile) => void;
}

export const VoiceProfileSettings: React.FC<VoiceProfileSettingsProps> = ({
  profile,
  onClose,
  onSave
}) => {
  const [editedProfile, setEditedProfile] = useState<PersonalizedEnhancementProfile>({ ...profile });
  const [activeSection, setActiveSection] = useState<string>('general');
  const [hasChanges, setHasChanges] = useState(false);

  // Sections configuration
  const sections = [
    { id: 'general', label: 'General', icon: '📋' },
    { id: 'noise-reduction', label: 'Noise Reduction', icon: '🔇' },
    { id: 'volume', label: 'Volume Control', icon: '🔊' },
    { id: 'echo', label: 'Echo Cancellation', icon: '🔄' },
    { id: 'dynamic-range', label: 'Dynamic Range', icon: '📊' },
    { id: 'voice-characteristics', label: 'Voice Characteristics', icon: '🎵' },
    { id: 'environments', label: 'Environments', icon: '🌍' }
  ];

  // Track changes
  useEffect(() => {
    const profileChanged = JSON.stringify(profile) !== JSON.stringify(editedProfile);
    setHasChanges(profileChanged);
  }, [profile, editedProfile]);

  // Handle form updates
  const updateProfile = (path: string, value: any) => {
    const pathParts = path.split('.');
    const updatedProfile = { ...editedProfile };

    let current: any = updatedProfile;
    for (let i = 0; i < pathParts.length - 1; i++) {
      current = current[pathParts[i]];
    }
    current[pathParts[pathParts.length - 1]] = value;

    setEditedProfile(updatedProfile);
  };

  // Save changes
  const handleSave = async () => {
    try {
      await window.electronAPI.invoke('voice-learning:update-profile', editedProfile.id, editedProfile);
      onSave(editedProfile);
    } catch (error) {
      console.error('Failed to save profile:', error);
      alert('Failed to save profile changes');
    }
  };

  // Reset changes
  const handleReset = () => {
    setEditedProfile({ ...profile });
  };

  // Render section content
  const renderSectionContent = () => {
    switch (activeSection) {
      case 'general':
        return renderGeneralSection();
      case 'noise-reduction':
        return renderNoiseReductionSection();
      case 'volume':
        return renderVolumeSection();
      case 'echo':
        return renderEchoSection();
      case 'dynamic-range':
        return renderDynamicRangeSection();
      case 'voice-characteristics':
        return renderVoiceCharacteristicsSection();
      case 'environments':
        return renderEnvironmentsSection();
      default:
        return <div>Section not found</div>;
    }
  };

  const renderGeneralSection = () => (
    <div className="settings-section">
      <h4>General Settings</h4>

      <div className="setting-group">
        <label>Profile Name</label>
        <input
          type="text"
          value={editedProfile.name || ''}
          onChange={(e) => updateProfile('name', e.target.value)}
          placeholder="Enter profile name"
        />
      </div>

      <div className="setting-group">
        <label>Speaker ID</label>
        <input
          type="text"
          value={editedProfile.speakerId}
          onChange={(e) => updateProfile('speakerId', e.target.value)}
          placeholder="Speaker identifier"
        />
      </div>

      <div className="setting-group">
        <label>Confidence Level</label>
        <div className="confidence-display">
          <div className="confidence-bar">
            <div
              className="confidence-fill"
              style={{ width: `${editedProfile.confidence}%` }}
            ></div>
          </div>
          <span>{editedProfile.confidence.toFixed(0)}%</span>
        </div>
      </div>

      <div className="profile-stats">
        <div className="stat-item">
          <span className="stat-label">Total Learning Time:</span>
          <span className="stat-value">{formatDuration(editedProfile.totalLearningTime)}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Samples Analyzed:</span>
          <span className="stat-value">{editedProfile.samplesAnalyzed.toLocaleString()}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Learning Sessions:</span>
          <span className="stat-value">{editedProfile.learningSessions.length}</span>
        </div>
      </div>
    </div>
  );

  const renderNoiseReductionSection = () => (
    <div className="settings-section">
      <h4>Noise Reduction Settings</h4>

      <div className="setting-group">
        <label>Intensity</label>
        <select
          value={editedProfile.enhancements.noiseReduction.intensity}
          onChange={(e) => updateProfile('enhancements.noiseReduction.intensity', e.target.value)}
        >
          <option value="light">Light</option>
          <option value="medium">Medium</option>
          <option value="aggressive">Aggressive</option>
          <option value="adaptive">Adaptive</option>
        </select>
      </div>

      <div className="setting-group">
        <label>Adaptation Rate</label>
        <input
          type="range"
          min="0.01"
          max="0.3"
          step="0.01"
          value={editedProfile.enhancements.noiseReduction.adaptationRate}
          onChange={(e) => updateProfile('enhancements.noiseReduction.adaptationRate', parseFloat(e.target.value))}
        />
        <span>{editedProfile.enhancements.noiseReduction.adaptationRate.toFixed(2)}</span>
      </div>

      <div className="setting-group">
        <label>Breath Noise Handling</label>
        <select
          value={editedProfile.enhancements.noiseReduction.breathNoiseHandling}
          onChange={(e) => updateProfile('enhancements.noiseReduction.breathNoiseHandling', e.target.value)}
        >
          <option value="preserve">Preserve</option>
          <option value="reduce">Reduce</option>
          <option value="eliminate">Eliminate</option>
        </select>
      </div>

      <div className="setting-group">
        <label>Click Reduction</label>
        <input
          type="range"
          min="0"
          max="1"
          step="0.1"
          value={editedProfile.enhancements.noiseReduction.clickReduction}
          onChange={(e) => updateProfile('enhancements.noiseReduction.clickReduction', parseFloat(e.target.value))}
        />
        <span>{(editedProfile.enhancements.noiseReduction.clickReduction * 100).toFixed(0)}%</span>
      </div>

      <div className="formant-protection">
        <h5>Formant Protection (Hz)</h5>
        {editedProfile.enhancements.noiseReduction.formantProtection.map((freq, index) => (
          <div key={index} className="formant-input">
            <label>F{index + 1}:</label>
            <input
              type="number"
              value={freq}
              onChange={(e) => {
                const newFormants = [...editedProfile.enhancements.noiseReduction.formantProtection];
                newFormants[index] = parseInt(e.target.value);
                updateProfile('enhancements.noiseReduction.formantProtection', newFormants);
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );

  const renderVolumeSection = () => (
    <div className="settings-section">
      <h4>Volume Normalization Settings</h4>

      <div className="setting-group">
        <label>Target Level (dBFS)</label>
        <input
          type="range"
          min="-18"
          max="-6"
          step="1"
          value={editedProfile.enhancements.volumeNormalization.targetLevel}
          onChange={(e) => updateProfile('enhancements.volumeNormalization.targetLevel', parseInt(e.target.value))}
        />
        <span>{editedProfile.enhancements.volumeNormalization.targetLevel}dBFS</span>
      </div>

      <div className="setting-group">
        <label>Dynamic Range (dB)</label>
        <input
          type="range"
          min="12"
          max="36"
          step="1"
          value={editedProfile.enhancements.volumeNormalization.dynamicRange}
          onChange={(e) => updateProfile('enhancements.volumeNormalization.dynamicRange', parseInt(e.target.value))}
        />
        <span>{editedProfile.enhancements.volumeNormalization.dynamicRange}dB</span>
      </div>

      <div className="setting-group">
        <label>Compression Ratio</label>
        <input
          type="range"
          min="1"
          max="8"
          step="0.1"
          value={editedProfile.enhancements.volumeNormalization.compressionRatio}
          onChange={(e) => updateProfile('enhancements.volumeNormalization.compressionRatio', parseFloat(e.target.value))}
        />
        <span>{editedProfile.enhancements.volumeNormalization.compressionRatio.toFixed(1)}:1</span>
      </div>

      <div className="setting-group">
        <label>Attack Time (ms)</label>
        <input
          type="range"
          min="1"
          max="50"
          step="1"
          value={editedProfile.enhancements.volumeNormalization.attackTime}
          onChange={(e) => updateProfile('enhancements.volumeNormalization.attackTime', parseInt(e.target.value))}
        />
        <span>{editedProfile.enhancements.volumeNormalization.attackTime}ms</span>
      </div>

      <div className="setting-group">
        <label>Release Time (ms)</label>
        <input
          type="range"
          min="10"
          max="500"
          step="10"
          value={editedProfile.enhancements.volumeNormalization.releaseTime}
          onChange={(e) => updateProfile('enhancements.volumeNormalization.releaseTime', parseInt(e.target.value))}
        />
        <span>{editedProfile.enhancements.volumeNormalization.releaseTime}ms</span>
      </div>

      <div className="setting-group">
        <label>Peak Limiting (dBFS)</label>
        <input
          type="range"
          min="-12"
          max="-3"
          step="0.5"
          value={editedProfile.enhancements.volumeNormalization.peakLimiting}
          onChange={(e) => updateProfile('enhancements.volumeNormalization.peakLimiting', parseFloat(e.target.value))}
        />
        <span>{editedProfile.enhancements.volumeNormalization.peakLimiting}dBFS</span>
      </div>
    </div>
  );

  const renderEchoSection = () => (
    <div className="settings-section">
      <h4>Echo Cancellation Settings</h4>

      <div className="setting-group">
        <label>Filter Length (samples)</label>
        <select
          value={editedProfile.enhancements.echoCancellation.filterLength}
          onChange={(e) => updateProfile('enhancements.echoCancellation.filterLength', parseInt(e.target.value))}
        >
          <option value="1024">1024</option>
          <option value="2048">2048</option>
          <option value="4096">4096</option>
        </select>
      </div>

      <div className="setting-group">
        <label>Adaptation Speed</label>
        <input
          type="range"
          min="0.01"
          max="0.3"
          step="0.01"
          value={editedProfile.enhancements.echoCancellation.adaptationSpeed}
          onChange={(e) => updateProfile('enhancements.echoCancellation.adaptationSpeed', parseFloat(e.target.value))}
        />
        <span>{editedProfile.enhancements.echoCancellation.adaptationSpeed.toFixed(2)}</span>
      </div>

      <div className="setting-group">
        <label>Voice Activity Threshold (dBFS)</label>
        <input
          type="range"
          min="-50"
          max="-10"
          step="1"
          value={editedProfile.enhancements.echoCancellation.voiceActivityThreshold}
          onChange={(e) => updateProfile('enhancements.echoCancellation.voiceActivityThreshold', parseInt(e.target.value))}
        />
        <span>{editedProfile.enhancements.echoCancellation.voiceActivityThreshold}dBFS</span>
      </div>

      <div className="setting-group">
        <label>Doubletalk Sensitivity</label>
        <input
          type="range"
          min="0.1"
          max="1.0"
          step="0.1"
          value={editedProfile.enhancements.echoCancellation.doubletalkSensitivity}
          onChange={(e) => updateProfile('enhancements.echoCancellation.doubletalkSensitivity', parseFloat(e.target.value))}
        />
        <span>{editedProfile.enhancements.echoCancellation.doubletalkSensitivity.toFixed(1)}</span>
      </div>

      <div className="setting-group">
        <label>Residual Suppression Strength</label>
        <input
          type="range"
          min="0"
          max="1"
          step="0.1"
          value={editedProfile.enhancements.echoCancellation.residualSuppressionStrength}
          onChange={(e) => updateProfile('enhancements.echoCancellation.residualSuppressionStrength', parseFloat(e.target.value))}
        />
        <span>{(editedProfile.enhancements.echoCancellation.residualSuppressionStrength * 100).toFixed(0)}%</span>
      </div>

      <div className="setting-group">
        <label>
          <input
            type="checkbox"
            checked={editedProfile.enhancements.echoCancellation.formantPreservation}
            onChange={(e) => updateProfile('enhancements.echoCancellation.formantPreservation', e.target.checked)}
          />
          Formant Preservation
        </label>
      </div>
    </div>
  );

  const renderDynamicRangeSection = () => (
    <div className="settings-section">
      <h4>Dynamic Range Settings</h4>

      <div className="setting-group">
        <label>Compression Mode</label>
        <select
          value={editedProfile.enhancements.dynamicRange.compressionMode}
          onChange={(e) => updateProfile('enhancements.dynamicRange.compressionMode', e.target.value)}
        >
          <option value="voice-optimized">Voice Optimized</option>
          <option value="presentation">Presentation</option>
          <option value="conversation">Conversation</option>
          <option value="adaptive">Adaptive</option>
        </select>
      </div>

      <div className="setting-group">
        <label>Spectral Balance</label>
        <input
          type="range"
          min="0"
          max="1"
          step="0.1"
          value={editedProfile.enhancements.dynamicRange.spectralBalance}
          onChange={(e) => updateProfile('enhancements.dynamicRange.spectralBalance', parseFloat(e.target.value))}
        />
        <span>{editedProfile.enhancements.dynamicRange.spectralBalance.toFixed(1)}</span>
      </div>

      <div className="setting-group">
        <label>Voice Clarity</label>
        <input
          type="range"
          min="0.5"
          max="3"
          step="0.1"
          value={editedProfile.enhancements.dynamicRange.voiceClarity}
          onChange={(e) => updateProfile('enhancements.dynamicRange.voiceClarity', parseFloat(e.target.value))}
        />
        <span>{editedProfile.enhancements.dynamicRange.voiceClarity.toFixed(1)}</span>
      </div>

      <div className="setting-group">
        <label>Presence Boost (dB)</label>
        <input
          type="range"
          min="0"
          max="6"
          step="0.5"
          value={editedProfile.enhancements.dynamicRange.presenceBoost}
          onChange={(e) => updateProfile('enhancements.dynamicRange.presenceBoost', parseFloat(e.target.value))}
        />
        <span>{editedProfile.enhancements.dynamicRange.presenceBoost.toFixed(1)}dB</span>
      </div>

      <div className="setting-group">
        <label>Warmth Adjustment (dB)</label>
        <input
          type="range"
          min="-3"
          max="3"
          step="0.5"
          value={editedProfile.enhancements.dynamicRange.warmthAdjustment}
          onChange={(e) => updateProfile('enhancements.dynamicRange.warmthAdjustment', parseFloat(e.target.value))}
        />
        <span>{editedProfile.enhancements.dynamicRange.warmthAdjustment.toFixed(1)}dB</span>
      </div>

      <div className="setting-group">
        <label>Brilliance Control</label>
        <input
          type="range"
          min="0.5"
          max="2"
          step="0.1"
          value={editedProfile.enhancements.dynamicRange.brillianceControl}
          onChange={(e) => updateProfile('enhancements.dynamicRange.brillianceControl', parseFloat(e.target.value))}
        />
        <span>{editedProfile.enhancements.dynamicRange.brillianceControl.toFixed(1)}</span>
      </div>

      <div className="setting-group">
        <label>Intelligibility Enhancement</label>
        <input
          type="range"
          min="0.8"
          max="2"
          step="0.1"
          value={editedProfile.enhancements.dynamicRange.intelligibilityEnhancement}
          onChange={(e) => updateProfile('enhancements.dynamicRange.intelligibilityEnhancement', parseFloat(e.target.value))}
        />
        <span>{editedProfile.enhancements.dynamicRange.intelligibilityEnhancement.toFixed(1)}</span>
      </div>
    </div>
  );

  const renderVoiceCharacteristicsSection = () => (
    <div className="settings-section">
      <h4>Voice Characteristics</h4>

      <div className="characteristic-display">
        <div className="char-item">
          <label>Fundamental Frequency</label>
          <span>{editedProfile.voiceProfile.fundamentalFreq.toFixed(1)} Hz</span>
        </div>

        <div className="char-item">
          <label>Energy Profile</label>
          <span>{(editedProfile.voiceProfile.energyProfile * 100).toFixed(0)}%</span>
        </div>

        <div className="char-item">
          <label>Last Updated</label>
          <span>{new Date(editedProfile.voiceProfile.lastUpdated).toLocaleString()}</span>
        </div>
      </div>

      <div className="formant-display">
        <h5>Formant Frequencies</h5>
        {editedProfile.voiceProfile.formantFrequencies.map((freq, index) => (
          <div key={index} className="formant-item">
            <span>F{index + 1}:</span>
            <span>{freq.toFixed(1)} Hz</span>
          </div>
        ))}
      </div>

      <div className="spectral-envelope">
        <h5>Spectral Envelope</h5>
        <div className="envelope-visualization">
          {Array.from(editedProfile.voiceProfile.spectralEnvelope).map((value, index) => (
            <div
              key={index}
              className="envelope-bar"
              style={{ height: `${value * 100}%` }}
            ></div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderEnvironmentsSection = () => (
    <div className="settings-section">
      <h4>Environment Adaptations</h4>

      {editedProfile.environmentProfiles.size === 0 ? (
        <div className="empty-environments">
          <p>No environment-specific adaptations yet.</p>
          <p>Use your profile in different environments to build adaptive settings.</p>
        </div>
      ) : (
        <div className="environments-list">
          {Array.from(editedProfile.environmentProfiles.entries()).map(([envId, envProfile]) => (
            <div key={envId} className="environment-card">
              <div className="env-header">
                <h5>{envProfile.environmentType}</h5>
                <span className="env-confidence">{envProfile.confidence.toFixed(0)}% confidence</span>
              </div>

              <div className="env-stats">
                <div className="env-stat">
                  <span>Usage Count:</span>
                  <span>{envProfile.usageCount}</span>
                </div>
                <div className="env-stat">
                  <span>Last Used:</span>
                  <span>{new Date(envProfile.lastUsed).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="env-adjustments">
                <h6>Enhancement Adjustments</h6>
                <div className="adjustment-list">
                  <div className="adjustment-item">
                    <span>Noise Reduction:</span>
                    <span>{(envProfile.enhancementAdjustments.noiseReductionAdjustment * 100).toFixed(0)}%</span>
                  </div>
                  <div className="adjustment-item">
                    <span>Volume:</span>
                    <span>{envProfile.enhancementAdjustments.volumeAdjustment.toFixed(1)}dB</span>
                  </div>
                  <div className="adjustment-item">
                    <span>Clarity Boost:</span>
                    <span>{envProfile.enhancementAdjustments.clarityBoost.toFixed(1)}dB</span>
                  </div>
                  <div className="adjustment-item">
                    <span>Compression:</span>
                    <span>{(envProfile.enhancementAdjustments.compressionAdjustment * 100).toFixed(0)}%</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // Utility functions
  const formatDuration = (seconds: number): string => {
    if (seconds < 60) return `${seconds.toFixed(0)}s`;
    if (seconds < 3600) return `${(seconds / 60).toFixed(1)}m`;
    return `${(seconds / 3600).toFixed(1)}h`;
  };

  return (
    <div className="modal-overlay">
      <div className="voice-profile-settings">
        <div className="settings-header">
          <h3>Profile Settings: {editedProfile.name || `Profile ${editedProfile.id.slice(-6)}`}</h3>
          <button className="close-button" onClick={onClose}>×</button>
        </div>

        <div className="settings-body">
          {/* Section Navigation */}
          <div className="settings-navigation">
            {sections.map(section => (
              <button
                key={section.id}
                className={`nav-button ${activeSection === section.id ? 'active' : ''}`}
                onClick={() => setActiveSection(section.id)}
              >
                <span className="nav-icon">{section.icon}</span>
                <span className="nav-label">{section.label}</span>
              </button>
            ))}
          </div>

          {/* Section Content */}
          <div className="settings-content">
            {renderSectionContent()}
          </div>
        </div>

        {/* Settings Footer */}
        <div className="settings-footer">
          <div className="footer-left">
            {hasChanges && (
              <span className="changes-indicator">● Unsaved changes</span>
            )}
          </div>
          <div className="footer-right">
            <button
              className="cancel-button"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              className="reset-button"
              onClick={handleReset}
              disabled={!hasChanges}
            >
              Reset
            </button>
            <button
              className="save-button"
              onClick={handleSave}
              disabled={!hasChanges}
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};