"use strict";
/**
 * Transcription Configuration Manager
 * Manages persistent settings for the Whisper transcription service
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.TranscriptionConfigManager = void 0;
class TranscriptionConfigManager {
    constructor() {
        this.listeners = new Set();
        this.config = this.loadConfig();
    }
    /**
     * Get current transcription configuration
     */
    getConfig() {
        return { ...this.config };
    }
    /**
     * Update transcription configuration
     */
    updateConfig(updates) {
        const oldConfig = { ...this.config };
        this.config = { ...this.config, ...updates };
        // Validate configuration
        this.validateConfig();
        // Save to storage
        this.saveConfig();
        // Notify listeners if config actually changed
        if (this.hasConfigChanged(oldConfig, this.config)) {
            this.notifyListeners();
        }
    }
    /**
     * Reset configuration to defaults
     */
    resetToDefaults() {
        this.config = this.getDefaultConfig();
        this.saveConfig();
        this.notifyListeners();
    }
    /**
     * Add a configuration change listener
     */
    addListener(listener) {
        this.listeners.add(listener);
    }
    /**
     * Remove a configuration change listener
     */
    removeListener(listener) {
        this.listeners.delete(listener);
    }
    /**
     * Get available model options
     */
    getAvailableModels() {
        return [
            { value: 'tiny', label: 'Tiny (fastest)', size: '~39 MB' },
            { value: 'base', label: 'Base (recommended)', size: '~74 MB' },
            { value: 'small', label: 'Small (better quality)', size: '~244 MB' },
            { value: 'medium', label: 'Medium (high quality)', size: '~769 MB' },
            { value: 'large', label: 'Large (best quality)', size: '~1550 MB' }
        ];
    }
    /**
     * Get supported languages
     */
    getSupportedLanguages() {
        return [
            { value: 'auto', label: 'Auto-detect' },
            { value: 'en', label: 'English' },
            { value: 'es', label: 'Spanish' },
            { value: 'fr', label: 'French' },
            { value: 'de', label: 'German' },
            { value: 'it', label: 'Italian' },
            { value: 'pt', label: 'Portuguese' },
            { value: 'ru', label: 'Russian' },
            { value: 'ja', label: 'Japanese' },
            { value: 'ko', label: 'Korean' },
            { value: 'zh', label: 'Chinese' },
            { value: 'ar', label: 'Arabic' },
            { value: 'hi', label: 'Hindi' }
        ];
    }
    /**
     * Get model performance characteristics
     */
    getModelPerformance(model) {
        const performance = {
            tiny: { speed: 95, quality: 60, memory: 20 },
            base: { speed: 85, quality: 75, memory: 35 },
            small: { speed: 70, quality: 85, memory: 60 },
            medium: { speed: 50, quality: 92, memory: 100 },
            large: { speed: 30, quality: 98, memory: 150 }
        };
        return performance[model] || performance.base;
    }
    /**
     * Load configuration from storage
     */
    loadConfig() {
        try {
            const stored = localStorage.getItem(TranscriptionConfigManager.CONFIG_KEY);
            if (stored) {
                const parsed = JSON.parse(stored);
                return { ...this.getDefaultConfig(), ...parsed };
            }
        }
        catch (error) {
            console.warn('Failed to load transcription config from storage:', error);
        }
        return this.getDefaultConfig();
    }
    /**
     * Save configuration to storage
     */
    saveConfig() {
        try {
            localStorage.setItem(TranscriptionConfigManager.CONFIG_KEY, JSON.stringify(this.config));
        }
        catch (error) {
            console.warn('Failed to save transcription config to storage:', error);
        }
    }
    /**
     * Get default configuration
     */
    getDefaultConfig() {
        return {
            enabled: true,
            model: 'base',
            language: 'auto',
            bufferDuration: 3000, // 3 seconds
            realTimeTranscription: true,
            confidence: 0.5,
            punctuation: true,
            timestamps: true
        };
    }
    /**
     * Validate configuration values
     */
    validateConfig() {
        // Validate model
        const validModels = ['tiny', 'base', 'small', 'medium', 'large'];
        if (!validModels.includes(this.config.model)) {
            console.warn(`Invalid model: ${this.config.model}, using base`);
            this.config.model = 'base';
        }
        // Validate buffer duration
        if (this.config.bufferDuration < 1000 || this.config.bufferDuration > 10000) {
            console.warn(`Invalid buffer duration: ${this.config.bufferDuration}ms, using 3000ms`);
            this.config.bufferDuration = 3000;
        }
        // Validate confidence threshold
        if (this.config.confidence < 0 || this.config.confidence > 1) {
            console.warn(`Invalid confidence threshold: ${this.config.confidence}, using 0.5`);
            this.config.confidence = 0.5;
        }
        // Validate language
        const supportedLanguages = this.getSupportedLanguages().map(l => l.value);
        if (this.config.language && !supportedLanguages.includes(this.config.language)) {
            console.warn(`Unsupported language: ${this.config.language}, using auto-detect`);
            this.config.language = 'auto';
        }
    }
    /**
     * Check if configuration has changed
     */
    hasConfigChanged(oldConfig, newConfig) {
        return JSON.stringify(oldConfig) !== JSON.stringify(newConfig);
    }
    /**
     * Notify all listeners of configuration changes
     */
    notifyListeners() {
        this.listeners.forEach(listener => {
            try {
                listener({ ...this.config });
            }
            catch (error) {
                console.error('Error in transcription config listener:', error);
            }
        });
    }
    /**
     * Get recommended settings for different use cases
     */
    getPresets() {
        return {
            fast: {
                name: 'Fast (Low Latency)',
                config: {
                    model: 'tiny',
                    bufferDuration: 2000,
                    confidence: 0.4,
                    realTimeTranscription: true
                },
                description: 'Optimized for speed and low latency. Good for real-time chat applications.'
            },
            balanced: {
                name: 'Balanced (Recommended)',
                config: {
                    model: 'base',
                    bufferDuration: 3000,
                    confidence: 0.5,
                    realTimeTranscription: true,
                    punctuation: true,
                    timestamps: true
                },
                description: 'Good balance of speed and accuracy. Recommended for most users.'
            },
            quality: {
                name: 'High Quality',
                config: {
                    model: 'small',
                    bufferDuration: 5000,
                    confidence: 0.6,
                    realTimeTranscription: true,
                    punctuation: true,
                    timestamps: true
                },
                description: 'Higher accuracy with slightly more processing time. Best for meetings and interviews.'
            },
            offline: {
                name: 'Offline Transcription',
                config: {
                    model: 'medium',
                    bufferDuration: 10000,
                    confidence: 0.7,
                    realTimeTranscription: false,
                    punctuation: true,
                    timestamps: true
                },
                description: 'Highest quality for batch processing of recorded audio.'
            }
        };
    }
    /**
     * Apply a preset configuration
     */
    applyPreset(presetName) {
        const presets = this.getPresets();
        const preset = presets[presetName];
        if (!preset) {
            console.warn(`Unknown preset: ${presetName}`);
            return;
        }
        this.updateConfig(preset.config);
        console.log(`Applied transcription preset: ${preset.name}`);
    }
}
exports.TranscriptionConfigManager = TranscriptionConfigManager;
TranscriptionConfigManager.CONFIG_KEY = 'transcription_config';
