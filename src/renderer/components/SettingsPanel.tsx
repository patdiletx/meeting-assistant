import React, { useState, useEffect } from 'react';

interface AudioDevice {
  id: string;
  name: string;
  isDefault: boolean;
  isVirtual: boolean;
}

interface EnhancementSettings {
  noiseReduction: {
    enabled: boolean;
    intensity: 'light' | 'medium' | 'aggressive';
    adaptiveMode: boolean;
  };
  volumeNormalization: {
    enabled: boolean;
    targetLevel: number;
    compressionRatio: number;
    attackTime: number;
    releaseTime: number;
  };
  echoCancellation: {
    enabled: boolean;
    filterLength: number;
    stepSize: number;
    doubletalkDetection: boolean;
    residualEchoSuppression: boolean;
  };
  packetLossRecovery: {
    enabled: boolean;
    detectionThreshold: number;
    maxGapFill: number;
    predictionModel: 'simple' | 'neural' | 'adaptive';
    mlConfig: {
      modelType: 'lstm' | 'gru' | 'transformer' | 'rnn';
      enableVoiceAdaptation: boolean;
      maxInferenceLatency: number;
      fallbackToSimple: boolean;
      enableContinuousLearning: boolean;
      confidenceThreshold: number;
    };
  };
}

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (settings: EnhancementSettings) => void;
  currentSettings?: EnhancementSettings;
}

const defaultSettings: EnhancementSettings = {
  noiseReduction: {
    enabled: true,
    intensity: 'medium',
    adaptiveMode: true,
  },
  volumeNormalization: {
    enabled: true,
    targetLevel: -12,
    compressionRatio: 3,
    attackTime: 10,
    releaseTime: 100,
  },
  echoCancellation: {
    enabled: true,
    filterLength: 2048,
    stepSize: 0.1,
    doubletalkDetection: true,
    residualEchoSuppression: true,
  },
  packetLossRecovery: {
    enabled: true,
    detectionThreshold: 50,
    maxGapFill: 500,
    predictionModel: 'adaptive',
    mlConfig: {
      modelType: 'gru',
      enableVoiceAdaptation: true,
      maxInferenceLatency: 3,
      fallbackToSimple: true,
      enableContinuousLearning: true,
      confidenceThreshold: 0.7,
    },
  },
};

const SettingsPanel: React.FC<SettingsPanelProps> = ({
  isOpen,
  onClose,
  onSave,
  currentSettings
}) => {
  const [settings, setSettings] = useState<EnhancementSettings>(currentSettings || defaultSettings);
  const [devices, setDevices] = useState<AudioDevice[]>([]);
  const [selectedInputDevice, setSelectedInputDevice] = useState<string>('');
  const [selectedOutputDevice, setSelectedOutputDevice] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      loadAudioDevices();
    }
  }, [isOpen]);

  const loadAudioDevices = async () => {
    try {
      // For now, use mock data until the API is implemented
      const mockDevices: AudioDevice[] = [
        { id: 'default-input', name: 'Default Microphone', isDefault: true, isVirtual: false },
        { id: 'usb-mic', name: 'USB Microphone', isDefault: false, isVirtual: false },
        { id: 'oyemebien-virtual', name: 'OyemeBien Virtual Microphone', isDefault: false, isVirtual: true }
      ];
      setDevices(mockDevices);

      // Set defaults
      setSelectedInputDevice('default-input');
      setSelectedOutputDevice('oyemebien-virtual');
    } catch (error) {
      console.error('Failed to load audio devices:', error);
    }
  };

  const handleSave = () => {
    onSave(settings);
    onClose();
  };

  const handleReset = () => {
    setSettings(defaultSettings);
  };

  const updateSetting = (category: keyof EnhancementSettings, setting: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [setting]: value
      }
    }));
  };

  const updateMLSetting = (setting: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      packetLossRecovery: {
        ...prev.packetLossRecovery,
        mlConfig: {
          ...prev.packetLossRecovery.mlConfig,
          [setting]: value
        }
      }
    }));
  };

  const handleDeviceChange = async (deviceId: string, type: 'input' | 'output') => {
    try {
      // For now, just update the UI state
      if (type === 'input') {
        setSelectedInputDevice(deviceId);
      } else {
        setSelectedOutputDevice(deviceId);
      }
      console.log(`${type} device changed to:`, deviceId);
    } catch (error) {
      console.error(`Failed to set ${type} device:`, error);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="settings-overlay">
      <div className="settings-panel">
        <div className="settings-header">
          <h2>Audio Settings</h2>
          <button className="close-button" onClick={onClose}>×</button>
        </div>

        <div className="settings-content">
          {/* Audio Devices Section */}
          <section className="settings-section">
            <h3>Audio Devices</h3>

            <div className="device-selection">
              <div className="device-group">
                <label>Input Device (Microphone)</label>
                <select
                  value={selectedInputDevice}
                  onChange={(e) => handleDeviceChange(e.target.value, 'input')}
                >
                  <option value="">Select input device...</option>
                  {devices.filter(d => !d.isVirtual).map(device => (
                    <option key={device.id} value={device.id}>
                      {device.name} {device.isDefault ? '(Default)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="device-group">
                <label>Output Device (Virtual Microphone)</label>
                <select
                  value={selectedOutputDevice}
                  onChange={(e) => handleDeviceChange(e.target.value, 'output')}
                >
                  <option value="">Select output device...</option>
                  {devices.filter(d => d.isVirtual).map(device => (
                    <option key={device.id} value={device.id}>
                      {device.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Audio Enhancement Settings */}
          <section className="settings-section">
            <h3>Audio Enhancement</h3>

            {/* Noise Reduction */}
            <div className="enhancement-group">
              <h4>Noise Reduction</h4>
              <div className="setting-row">
                <label className="toggle-label">
                  <input
                    type="checkbox"
                    checked={settings.noiseReduction.enabled}
                    onChange={(e) => updateSetting('noiseReduction', 'enabled', e.target.checked)}
                  />
                  Enable Noise Reduction
                </label>
              </div>

              {settings.noiseReduction.enabled && (
                <>
                  <div className="setting-row">
                    <label>Intensity</label>
                    <select
                      value={settings.noiseReduction.intensity}
                      onChange={(e) => updateSetting('noiseReduction', 'intensity', e.target.value)}
                    >
                      <option value="light">Light</option>
                      <option value="medium">Medium</option>
                      <option value="aggressive">Aggressive</option>
                    </select>
                  </div>

                  <div className="setting-row">
                    <label className="toggle-label">
                      <input
                        type="checkbox"
                        checked={settings.noiseReduction.adaptiveMode}
                        onChange={(e) => updateSetting('noiseReduction', 'adaptiveMode', e.target.checked)}
                      />
                      Adaptive Mode
                    </label>
                  </div>
                </>
              )}
            </div>

            {/* Volume Normalization */}
            <div className="enhancement-group">
              <h4>Volume Normalization</h4>
              <div className="setting-row">
                <label className="toggle-label">
                  <input
                    type="checkbox"
                    checked={settings.volumeNormalization.enabled}
                    onChange={(e) => updateSetting('volumeNormalization', 'enabled', e.target.checked)}
                  />
                  Enable Volume Normalization
                </label>
              </div>

              {settings.volumeNormalization.enabled && (
                <>
                  <div className="setting-row">
                    <label>Target Level (dBFS)</label>
                    <input
                      type="range"
                      min="-18"
                      max="-6"
                      step="1"
                      value={settings.volumeNormalization.targetLevel}
                      onChange={(e) => updateSetting('volumeNormalization', 'targetLevel', parseInt(e.target.value))}
                    />
                    <span>{settings.volumeNormalization.targetLevel} dBFS</span>
                  </div>

                  <div className="setting-row">
                    <label>Compression Ratio</label>
                    <input
                      type="range"
                      min="1"
                      max="6"
                      step="0.5"
                      value={settings.volumeNormalization.compressionRatio}
                      onChange={(e) => updateSetting('volumeNormalization', 'compressionRatio', parseFloat(e.target.value))}
                    />
                    <span>{settings.volumeNormalization.compressionRatio}:1</span>
                  </div>
                </>
              )}
            </div>

            {/* Echo Cancellation */}
            <div className="enhancement-group">
              <h4>Echo Cancellation</h4>
              <div className="setting-row">
                <label className="toggle-label">
                  <input
                    type="checkbox"
                    checked={settings.echoCancellation.enabled}
                    onChange={(e) => updateSetting('echoCancellation', 'enabled', e.target.checked)}
                  />
                  Enable Echo Cancellation
                </label>
              </div>

              {settings.echoCancellation.enabled && (
                <>
                  <div className="setting-row">
                    <label className="toggle-label">
                      <input
                        type="checkbox"
                        checked={settings.echoCancellation.doubletalkDetection}
                        onChange={(e) => updateSetting('echoCancellation', 'doubletalkDetection', e.target.checked)}
                      />
                      Double-talk Detection
                    </label>
                  </div>

                  <div className="setting-row">
                    <label className="toggle-label">
                      <input
                        type="checkbox"
                        checked={settings.echoCancellation.residualEchoSuppression}
                        onChange={(e) => updateSetting('echoCancellation', 'residualEchoSuppression', e.target.checked)}
                      />
                      Residual Echo Suppression
                    </label>
                  </div>
                </>
              )}
            </div>

            {/* Packet Loss Recovery */}
            <div className="enhancement-group">
              <h4>Packet Loss Recovery</h4>
              <div className="setting-row">
                <label className="toggle-label">
                  <input
                    type="checkbox"
                    checked={settings.packetLossRecovery.enabled}
                    onChange={(e) => updateSetting('packetLossRecovery', 'enabled', e.target.checked)}
                  />
                  Enable Packet Loss Recovery
                </label>
              </div>

              {settings.packetLossRecovery.enabled && (
                <>
                  <div className="setting-row">
                    <label>Prediction Model</label>
                    <select
                      value={settings.packetLossRecovery.predictionModel}
                      onChange={(e) => updateSetting('packetLossRecovery', 'predictionModel', e.target.value)}
                    >
                      <option value="simple">Simple (Fast)</option>
                      <option value="neural">Neural Network (High Quality)</option>
                      <option value="adaptive">Adaptive (Balanced)</option>
                    </select>
                  </div>

                  <div className="setting-row">
                    <label>Detection Threshold (ms)</label>
                    <input
                      type="range"
                      min="25"
                      max="100"
                      step="5"
                      value={settings.packetLossRecovery.detectionThreshold}
                      onChange={(e) => updateSetting('packetLossRecovery', 'detectionThreshold', parseInt(e.target.value))}
                    />
                    <span>{settings.packetLossRecovery.detectionThreshold} ms</span>
                  </div>

                  <div className="setting-row">
                    <label>Maximum Gap Fill (ms)</label>
                    <input
                      type="range"
                      min="100"
                      max="1000"
                      step="50"
                      value={settings.packetLossRecovery.maxGapFill}
                      onChange={(e) => updateSetting('packetLossRecovery', 'maxGapFill', parseInt(e.target.value))}
                    />
                    <span>{settings.packetLossRecovery.maxGapFill} ms</span>
                  </div>

                  {/* ML Configuration - Show when neural or adaptive is selected */}
                  {(settings.packetLossRecovery.predictionModel === 'neural' ||
                    settings.packetLossRecovery.predictionModel === 'adaptive') && (
                    <div className="ml-config-section">
                      <h5>Machine Learning Configuration</h5>

                      <div className="setting-row">
                        <label>Neural Network Type</label>
                        <select
                          value={settings.packetLossRecovery.mlConfig.modelType}
                          onChange={(e) => updateMLSetting('modelType', e.target.value)}
                        >
                          <option value="gru">GRU (Recommended)</option>
                          <option value="lstm">LSTM (High Accuracy)</option>
                          <option value="rnn">RNN (Fast)</option>
                          <option value="transformer">Transformer (Experimental)</option>
                        </select>
                      </div>

                      <div className="setting-row">
                        <label className="toggle-label">
                          <input
                            type="checkbox"
                            checked={settings.packetLossRecovery.mlConfig.enableVoiceAdaptation}
                            onChange={(e) => updateMLSetting('enableVoiceAdaptation', e.target.checked)}
                          />
                          Enable Voice Adaptation
                        </label>
                        <small>Learn and adapt to your voice characteristics for better predictions</small>
                      </div>

                      <div className="setting-row">
                        <label className="toggle-label">
                          <input
                            type="checkbox"
                            checked={settings.packetLossRecovery.mlConfig.enableContinuousLearning}
                            onChange={(e) => updateMLSetting('enableContinuousLearning', e.target.checked)}
                          />
                          Enable Continuous Learning
                        </label>
                        <small>Continuously improve predictions from your audio patterns</small>
                      </div>

                      <div className="setting-row">
                        <label className="toggle-label">
                          <input
                            type="checkbox"
                            checked={settings.packetLossRecovery.mlConfig.fallbackToSimple}
                            onChange={(e) => updateMLSetting('fallbackToSimple', e.target.checked)}
                          />
                          Fallback to Simple Model
                        </label>
                        <small>Use simple prediction if ML model fails or is too slow</small>
                      </div>

                      <div className="setting-row">
                        <label>Maximum Inference Latency (ms)</label>
                        <input
                          type="range"
                          min="1"
                          max="10"
                          step="0.5"
                          value={settings.packetLossRecovery.mlConfig.maxInferenceLatency}
                          onChange={(e) => updateMLSetting('maxInferenceLatency', parseFloat(e.target.value))}
                        />
                        <span>{settings.packetLossRecovery.mlConfig.maxInferenceLatency} ms</span>
                        <small>Higher values allow more complex predictions but add latency</small>
                      </div>

                      <div className="setting-row">
                        <label>Confidence Threshold</label>
                        <input
                          type="range"
                          min="0.1"
                          max="1.0"
                          step="0.05"
                          value={settings.packetLossRecovery.mlConfig.confidenceThreshold}
                          onChange={(e) => updateMLSetting('confidenceThreshold', parseFloat(e.target.value))}
                        />
                        <span>{(settings.packetLossRecovery.mlConfig.confidenceThreshold * 100).toFixed(0)}%</span>
                        <small>Minimum confidence required for ML predictions</small>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        </div>

        <div className="settings-footer">
          <button className="reset-button" onClick={handleReset}>Reset to Defaults</button>
          <div className="action-buttons">
            <button className="cancel-button" onClick={onClose}>Cancel</button>
            <button className="save-button" onClick={handleSave}>Save Settings</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPanel;