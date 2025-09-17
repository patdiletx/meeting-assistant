"use strict";
/**
 * Dynamic Range Compression Configuration Manager
 * Manages configuration for ENH-005 dynamic range compression
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DynamicRangeCompressionConfigManager = void 0;
const events_1 = require("events");
class DynamicRangeCompressionConfigManager extends events_1.EventEmitter {
    constructor() {
        super();
        // Default configuration
        this.config = {
            enabled: true,
            mode: 'auto',
            targetLevel: -12,
            maxCompressionRatio: 8.0,
            adaptiveThreshold: true,
            spectralAwareness: true,
            voiceOptimization: true,
            musicOptimization: true,
            dynamicAttackRelease: true,
            intelligentLookahead: 20,
            crossoverAdaptation: true,
            ducking: {
                enabled: true,
                threshold: -6,
                ratio: 0.3,
                speed: 0.7
            },
            automakeupGain: true
        };
        this.presets = new Map();
        this.initializePresets();
    }
    /**
     * Initialize built-in presets
     */
    initializePresets() {
        // Podcast/Streaming preset
        this.presets.set('podcast', {
            name: 'Podcast/Streaming',
            description: 'Optimized for consistent voice levels in streaming and podcasting',
            config: {
                enabled: true,
                mode: 'standard',
                targetLevel: -12,
                maxCompressionRatio: 6.0,
                adaptiveThreshold: true,
                spectralAwareness: true,
                voiceOptimization: true,
                musicOptimization: false,
                dynamicAttackRelease: true,
                intelligentLookahead: 15,
                crossoverAdaptation: true,
                ducking: {
                    enabled: true,
                    threshold: -6,
                    ratio: 0.4,
                    speed: 0.8
                },
                automakeupGain: true
            }
        });
        // Meeting/Conference preset
        this.presets.set('meeting', {
            name: 'Meeting/Conference',
            description: 'Gentle compression for professional meetings and conferences',
            config: {
                enabled: true,
                mode: 'gentle',
                targetLevel: -9,
                maxCompressionRatio: 4.0,
                adaptiveThreshold: true,
                spectralAwareness: true,
                voiceOptimization: true,
                musicOptimization: false,
                dynamicAttackRelease: true,
                intelligentLookahead: 25,
                crossoverAdaptation: false,
                ducking: {
                    enabled: false,
                    threshold: -3,
                    ratio: 0.2,
                    speed: 0.5
                },
                automakeupGain: true
            }
        });
        // Gaming/Streaming preset
        this.presets.set('gaming', {
            name: 'Gaming/Streaming',
            description: 'Aggressive compression for gaming and live streaming',
            config: {
                enabled: true,
                mode: 'aggressive',
                targetLevel: -9,
                maxCompressionRatio: 10.0,
                adaptiveThreshold: true,
                spectralAwareness: true,
                voiceOptimization: true,
                musicOptimization: true,
                dynamicAttackRelease: true,
                intelligentLookahead: 10,
                crossoverAdaptation: true,
                ducking: {
                    enabled: true,
                    threshold: -3,
                    ratio: 0.5,
                    speed: 0.9
                },
                automakeupGain: true
            }
        });
        // Music/Content Creation preset
        this.presets.set('music', {
            name: 'Music/Content',
            description: 'Transparent compression for music and content creation',
            config: {
                enabled: true,
                mode: 'gentle',
                targetLevel: -15,
                maxCompressionRatio: 3.0,
                adaptiveThreshold: true,
                spectralAwareness: true,
                voiceOptimization: false,
                musicOptimization: true,
                dynamicAttackRelease: true,
                intelligentLookahead: 30,
                crossoverAdaptation: true,
                ducking: {
                    enabled: false,
                    threshold: -6,
                    ratio: 0.1,
                    speed: 0.3
                },
                automakeupGain: true
            }
        });
        // Broadcast/Radio preset
        this.presets.set('broadcast', {
            name: 'Broadcast/Radio',
            description: 'Professional broadcast-style compression',
            config: {
                enabled: true,
                mode: 'standard',
                targetLevel: -6,
                maxCompressionRatio: 8.0,
                adaptiveThreshold: true,
                spectralAwareness: true,
                voiceOptimization: true,
                musicOptimization: true,
                dynamicAttackRelease: true,
                intelligentLookahead: 20,
                crossoverAdaptation: true,
                ducking: {
                    enabled: true,
                    threshold: -3,
                    ratio: 0.6,
                    speed: 0.8
                },
                automakeupGain: true
            }
        });
        // Minimal/Transparent preset
        this.presets.set('minimal', {
            name: 'Minimal/Transparent',
            description: 'Light compression that preserves natural dynamics',
            config: {
                enabled: true,
                mode: 'gentle',
                targetLevel: -18,
                maxCompressionRatio: 2.0,
                adaptiveThreshold: false,
                spectralAwareness: false,
                voiceOptimization: false,
                musicOptimization: false,
                dynamicAttackRelease: false,
                intelligentLookahead: 50,
                crossoverAdaptation: false,
                ducking: {
                    enabled: false,
                    threshold: -6,
                    ratio: 0.1,
                    speed: 0.3
                },
                automakeupGain: false
            }
        });
    }
    /**
     * Get current configuration
     */
    getConfig() {
        return { ...this.config };
    }
    /**
     * Update configuration
     */
    updateConfig(newConfig) {
        const oldConfig = { ...this.config };
        this.config = { ...this.config, ...newConfig };
        // Validate configuration
        this.validateConfig();
        this.emit('config-changed', {
            oldConfig,
            newConfig: this.config,
            changes: newConfig
        });
    }
    /**
     * Reset to default configuration
     */
    resetToDefaults() {
        const defaultConfig = {
            enabled: true,
            mode: 'auto',
            targetLevel: -12,
            maxCompressionRatio: 8.0,
            adaptiveThreshold: true,
            spectralAwareness: true,
            voiceOptimization: true,
            musicOptimization: true,
            dynamicAttackRelease: true,
            intelligentLookahead: 20,
            crossoverAdaptation: true,
            ducking: {
                enabled: true,
                threshold: -6,
                ratio: 0.3,
                speed: 0.7
            },
            automakeupGain: true
        };
        this.updateConfig(defaultConfig);
    }
    /**
     * Load a preset by name
     */
    loadPreset(presetName) {
        const preset = this.presets.get(presetName);
        if (!preset) {
            this.emit('error', new Error(`Preset "${presetName}" not found`));
            return false;
        }
        this.updateConfig(preset.config);
        this.emit('preset-loaded', {
            presetName,
            preset
        });
        return true;
    }
    /**
     * Get available presets
     */
    getAvailablePresets() {
        return Array.from(this.presets.values());
    }
    /**
     * Save current configuration as a custom preset
     */
    saveAsPreset(name, description) {
        const preset = {
            name,
            description,
            config: { ...this.config }
        };
        this.presets.set(name, preset);
        this.emit('preset-saved', {
            presetName: name,
            preset
        });
    }
    /**
     * Delete a custom preset
     */
    deletePreset(presetName) {
        // Don't allow deletion of built-in presets
        const builtInPresets = ['podcast', 'meeting', 'gaming', 'music', 'broadcast', 'minimal'];
        if (builtInPresets.includes(presetName)) {
            this.emit('error', new Error(`Cannot delete built-in preset "${presetName}"`));
            return false;
        }
        const deleted = this.presets.delete(presetName);
        if (deleted) {
            this.emit('preset-deleted', { presetName });
        }
        return deleted;
    }
    /**
     * Validate configuration values
     */
    validateConfig() {
        // Validate target level
        if (this.config.targetLevel < -18 || this.config.targetLevel > -6) {
            this.config.targetLevel = Math.max(-18, Math.min(-6, this.config.targetLevel));
            this.emit('warning', 'Target level was adjusted to valid range (-18 to -6 dBFS)');
        }
        // Validate compression ratio
        if (this.config.maxCompressionRatio < 1 || this.config.maxCompressionRatio > 20) {
            this.config.maxCompressionRatio = Math.max(1, Math.min(20, this.config.maxCompressionRatio));
            this.emit('warning', 'Max compression ratio was adjusted to valid range (1:1 to 20:1)');
        }
        // Validate lookahead time
        if (this.config.intelligentLookahead < 5 || this.config.intelligentLookahead > 50) {
            this.config.intelligentLookahead = Math.max(5, Math.min(50, this.config.intelligentLookahead));
            this.emit('warning', 'Intelligent lookahead was adjusted to valid range (5-50 ms)');
        }
        // Validate ducking parameters
        if (this.config.ducking.threshold < -20 || this.config.ducking.threshold > 0) {
            this.config.ducking.threshold = Math.max(-20, Math.min(0, this.config.ducking.threshold));
            this.emit('warning', 'Ducking threshold was adjusted to valid range (-20 to 0 dBFS)');
        }
        if (this.config.ducking.ratio < 0 || this.config.ducking.ratio > 1) {
            this.config.ducking.ratio = Math.max(0, Math.min(1, this.config.ducking.ratio));
            this.emit('warning', 'Ducking ratio was adjusted to valid range (0.0 to 1.0)');
        }
        if (this.config.ducking.speed < 0.1 || this.config.ducking.speed > 1) {
            this.config.ducking.speed = Math.max(0.1, Math.min(1, this.config.ducking.speed));
            this.emit('warning', 'Ducking speed was adjusted to valid range (0.1 to 1.0)');
        }
    }
    /**
     * Get configuration optimized for a specific use case
     */
    getOptimizedConfig(useCase) {
        switch (useCase) {
            case 'speech':
                return {
                    ...this.config,
                    mode: 'standard',
                    voiceOptimization: true,
                    musicOptimization: false,
                    maxCompressionRatio: 4.0,
                    targetLevel: -12
                };
            case 'music':
                return {
                    ...this.config,
                    mode: 'gentle',
                    voiceOptimization: false,
                    musicOptimization: true,
                    maxCompressionRatio: 3.0,
                    targetLevel: -15
                };
            case 'streaming':
                return {
                    ...this.config,
                    mode: 'aggressive',
                    maxCompressionRatio: 8.0,
                    targetLevel: -9,
                    ducking: {
                        ...this.config.ducking,
                        enabled: true,
                        ratio: 0.5
                    }
                };
            case 'meeting':
                return {
                    ...this.config,
                    mode: 'gentle',
                    maxCompressionRatio: 3.0,
                    targetLevel: -9,
                    ducking: {
                        ...this.config.ducking,
                        enabled: false
                    }
                };
            default:
                return this.config;
        }
    }
    /**
     * Export configuration to JSON
     */
    exportConfig() {
        return JSON.stringify({
            config: this.config,
            presets: Object.fromEntries(this.presets),
            exportedAt: new Date().toISOString(),
            version: '1.0'
        }, null, 2);
    }
    /**
     * Import configuration from JSON
     */
    importConfig(jsonData) {
        try {
            const data = JSON.parse(jsonData);
            if (data.config) {
                this.updateConfig(data.config);
            }
            if (data.presets) {
                // Import custom presets (skip built-in ones)
                Object.entries(data.presets).forEach(([name, preset]) => {
                    if (!['podcast', 'meeting', 'gaming', 'music', 'broadcast', 'minimal'].includes(name)) {
                        this.presets.set(name, preset);
                    }
                });
            }
            this.emit('config-imported', data);
            return true;
        }
        catch (error) {
            this.emit('error', new Error(`Failed to import configuration: ${error}`));
            return false;
        }
    }
}
exports.DynamicRangeCompressionConfigManager = DynamicRangeCompressionConfigManager;
