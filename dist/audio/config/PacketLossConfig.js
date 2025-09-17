"use strict";
/**
 * Packet Loss Detection Configuration Manager
 * Manages configuration for ENH-003 packet loss detection and recovery
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PacketLossConfigManager = void 0;
class PacketLossConfigManager {
    constructor(initialConfig) {
        this.presets = new Map();
        this.config = {
            enabled: true,
            detectionThreshold: 50, // ms
            maxGapFill: 500, // ms
            predictionModel: 'adaptive',
            adaptationRate: 0.1,
            confidenceThreshold: 0.7,
            ...initialConfig
        };
        this.initializePresets();
    }
    /**
     * Initialize default configuration presets
     */
    initializePresets() {
        // Conservative preset - minimal processing, high accuracy
        this.presets.set('conservative', {
            name: 'Conservative',
            description: 'Minimal processing with high accuracy detection',
            config: {
                enabled: true,
                detectionThreshold: 75, // Detect longer gaps only
                maxGapFill: 200, // Fill smaller gaps only
                predictionModel: 'simple',
                adaptationRate: 0.05, // Slow adaptation
                confidenceThreshold: 0.8 // High confidence required
            }
        });
        // Balanced preset - default settings
        this.presets.set('balanced', {
            name: 'Balanced',
            description: 'Balanced detection and recovery for most scenarios',
            config: {
                enabled: true,
                detectionThreshold: 50,
                maxGapFill: 500,
                predictionModel: 'adaptive',
                adaptationRate: 0.1,
                confidenceThreshold: 0.7
            }
        });
        // Aggressive preset - maximum recovery
        this.presets.set('aggressive', {
            name: 'Aggressive',
            description: 'Maximum gap recovery with AI prediction',
            config: {
                enabled: true,
                detectionThreshold: 25, // Detect very short gaps
                maxGapFill: 750, // Fill longer gaps
                predictionModel: 'neural',
                adaptationRate: 0.2, // Fast adaptation
                confidenceThreshold: 0.5 // Lower confidence threshold
            }
        });
        // Gaming preset - low latency focus
        this.presets.set('gaming', {
            name: 'Gaming',
            description: 'Optimized for low-latency gaming applications',
            config: {
                enabled: true,
                detectionThreshold: 30,
                maxGapFill: 100, // Very short gaps only
                predictionModel: 'simple',
                adaptationRate: 0.15,
                confidenceThreshold: 0.6
            }
        });
        // Professional preset - high quality recovery
        this.presets.set('professional', {
            name: 'Professional',
            description: 'High-quality recovery for professional calls',
            config: {
                enabled: true,
                detectionThreshold: 40,
                maxGapFill: 600,
                predictionModel: 'adaptive',
                adaptationRate: 0.08,
                confidenceThreshold: 0.75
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
        this.config = { ...this.config, ...newConfig };
        this.validateConfig();
    }
    /**
     * Load a preset configuration
     */
    loadPreset(presetName) {
        const preset = this.presets.get(presetName);
        if (preset) {
            this.config = { ...preset.config };
            return true;
        }
        return false;
    }
    /**
     * Get available presets
     */
    getPresets() {
        return Array.from(this.presets.values());
    }
    /**
     * Get a specific preset
     */
    getPreset(presetName) {
        return this.presets.get(presetName) || null;
    }
    /**
     * Save current configuration as a custom preset
     */
    saveAsPreset(name, description) {
        this.presets.set(name, {
            name,
            description,
            config: { ...this.config }
        });
    }
    /**
     * Delete a custom preset
     */
    deletePreset(presetName) {
        // Don't allow deletion of built-in presets
        const builtInPresets = ['conservative', 'balanced', 'aggressive', 'gaming', 'professional'];
        if (builtInPresets.includes(presetName)) {
            return false;
        }
        return this.presets.delete(presetName);
    }
    /**
     * Validate configuration parameters
     */
    validateConfig() {
        // Clamp detection threshold
        this.config.detectionThreshold = Math.max(10, Math.min(1000, this.config.detectionThreshold));
        // Clamp max gap fill
        this.config.maxGapFill = Math.max(50, Math.min(2000, this.config.maxGapFill));
        // Clamp adaptation rate
        this.config.adaptationRate = Math.max(0.01, Math.min(1.0, this.config.adaptationRate));
        // Clamp confidence threshold
        this.config.confidenceThreshold = Math.max(0.1, Math.min(1.0, this.config.confidenceThreshold));
        // Ensure max gap fill is >= detection threshold
        if (this.config.maxGapFill < this.config.detectionThreshold) {
            this.config.maxGapFill = this.config.detectionThreshold;
        }
    }
    /**
     * Get configuration optimized for specific use case
     */
    getOptimizedConfig(useCase) {
        switch (useCase) {
            case 'meeting':
                return this.getPreset('professional')?.config || this.config;
            case 'gaming':
                return this.getPreset('gaming')?.config || this.config;
            case 'streaming':
                return this.getPreset('aggressive')?.config || this.config;
            case 'recording':
                return this.getPreset('conservative')?.config || this.config;
            default:
                return this.config;
        }
    }
    /**
     * Auto-configure based on detected network conditions
     */
    autoConfigureForNetwork(networkQuality) {
        switch (networkQuality) {
            case 'excellent':
                this.loadPreset('conservative');
                break;
            case 'good':
                this.loadPreset('balanced');
                break;
            case 'fair':
                this.loadPreset('aggressive');
                this.config.detectionThreshold = 40;
                break;
            case 'poor':
                this.loadPreset('aggressive');
                this.config.detectionThreshold = 30;
                this.config.maxGapFill = 800;
                break;
        }
    }
    /**
     * Export configuration to JSON
     */
    exportConfig() {
        return JSON.stringify({
            config: this.config,
            presets: Array.from(this.presets.entries())
        }, null, 2);
    }
    /**
     * Import configuration from JSON
     */
    importConfig(jsonConfig) {
        try {
            const imported = JSON.parse(jsonConfig);
            if (imported.config) {
                this.config = imported.config;
                this.validateConfig();
            }
            if (imported.presets && Array.isArray(imported.presets)) {
                imported.presets.forEach(([name, preset]) => {
                    this.presets.set(name, preset);
                });
            }
            return true;
        }
        catch (error) {
            console.error('Failed to import configuration:', error);
            return false;
        }
    }
    /**
     * Reset to default configuration
     */
    resetToDefaults() {
        this.config = {
            enabled: true,
            detectionThreshold: 50,
            maxGapFill: 500,
            predictionModel: 'adaptive',
            adaptationRate: 0.1,
            confidenceThreshold: 0.7
        };
    }
    /**
     * Get recommended settings based on system performance
     */
    getRecommendedSettings(cpuUsage, memoryUsage) {
        const recommendations = {};
        // Adjust based on CPU usage
        if (cpuUsage > 80) {
            recommendations.predictionModel = 'simple';
            recommendations.maxGapFill = 200;
        }
        else if (cpuUsage > 60) {
            recommendations.predictionModel = 'adaptive';
            recommendations.maxGapFill = 400;
        }
        // Adjust based on memory usage
        if (memoryUsage > 85) {
            recommendations.adaptationRate = 0.05; // Slower learning to save memory
        }
        return recommendations;
    }
    /**
     * Create voice profile from previous session data
     */
    createVoiceProfileFromHistory(audioHistory) {
        if (audioHistory.length < 10) {
            return null; // Not enough data
        }
        // This is a simplified implementation
        // In practice, would perform sophisticated voice analysis
        return {
            fundamentalFreq: 150, // Default male voice
            formantFrequencies: [700, 1220, 2600],
            spectralEnvelope: new Float32Array(64).fill(1.0),
            temporalPatterns: new Float32Array(32).fill(0.5),
            energyProfile: 0.1,
            lastUpdated: Date.now()
        };
    }
}
exports.PacketLossConfigManager = PacketLossConfigManager;
