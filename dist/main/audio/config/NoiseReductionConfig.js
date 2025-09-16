"use strict";
/**
 * Noise Reduction Configuration Manager
 * Based on AUDIO_PROCESSING.md section 2.1
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.NoiseReductionConfigManager = void 0;
class NoiseReductionConfigManager {
    /**
     * Get default configuration
     */
    static getDefaultConfig() {
        return { ...this.DEFAULT_CONFIG };
    }
    /**
     * Create configuration with specific intensity
     */
    static createConfig(intensity, options) {
        return {
            ...this.DEFAULT_CONFIG,
            intensity,
            ...options
        };
    }
    /**
     * Get intensity profile parameters
     */
    static getIntensityProfile(intensity) {
        return { ...this.INTENSITY_PROFILES[intensity] };
    }
    /**
     * Get predefined noise profile
     */
    static getNoiseProfile(type) {
        return { ...this.COMMON_NOISE_PROFILES[type] };
    }
    /**
     * Get all available noise profiles
     */
    static getAvailableNoiseProfiles() {
        return Object.keys(this.COMMON_NOISE_PROFILES);
    }
    /**
     * Validate configuration
     */
    static validateConfig(config) {
        const errors = [];
        // Check required fields
        if (typeof config.enabled !== 'boolean') {
            errors.push('enabled must be a boolean');
        }
        if (!['light', 'medium', 'aggressive'].includes(config.intensity)) {
            errors.push('intensity must be light, medium, or aggressive');
        }
        if (typeof config.adaptiveMode !== 'boolean') {
            errors.push('adaptiveMode must be a boolean');
        }
        if (typeof config.fallbackToJS !== 'boolean') {
            errors.push('fallbackToJS must be a boolean');
        }
        // Validate custom profile if provided
        if (config.customProfile) {
            const profileErrors = this.validateNoiseProfile(config.customProfile);
            errors.push(...profileErrors);
        }
        // Validate model path if provided
        if (config.modelPath && typeof config.modelPath !== 'string') {
            errors.push('modelPath must be a string');
        }
        return {
            isValid: errors.length === 0,
            errors
        };
    }
    /**
     * Validate noise profile
     */
    static validateNoiseProfile(profile) {
        const errors = [];
        if (!(profile.frequencyResponse instanceof Float32Array)) {
            errors.push('frequencyResponse must be a Float32Array');
        }
        if (typeof profile.noiseFloor !== 'number' || profile.noiseFloor > 0) {
            errors.push('noiseFloor must be a negative number (dBFS)');
        }
        if (!(profile.spectralMask instanceof Float32Array)) {
            errors.push('spectralMask must be a Float32Array');
        }
        if (typeof profile.adaptationRate !== 'number' ||
            profile.adaptationRate < 0 || profile.adaptationRate > 1) {
            errors.push('adaptationRate must be a number between 0 and 1');
        }
        if (!['stationary', 'non-stationary', 'mixed'].includes(profile.noiseType)) {
            errors.push('noiseType must be stationary, non-stationary, or mixed');
        }
        return errors;
    }
    /**
     * Create optimized configuration for specific environment
     */
    static createEnvironmentConfig(environment) {
        const baseConfig = this.getDefaultConfig();
        switch (environment) {
            case 'quiet':
                return {
                    ...baseConfig,
                    intensity: 'light',
                    adaptiveMode: false
                };
            case 'office':
                return {
                    ...baseConfig,
                    intensity: 'medium',
                    adaptiveMode: true,
                    customProfile: this.getNoiseProfile('office')
                };
            case 'home':
                return {
                    ...baseConfig,
                    intensity: 'medium',
                    adaptiveMode: true,
                    customProfile: this.getNoiseProfile('hvac')
                };
            case 'noisy':
                return {
                    ...baseConfig,
                    intensity: 'aggressive',
                    adaptiveMode: true
                };
            default:
                return baseConfig;
        }
    }
    /**
     * Automatically detect and suggest configuration based on environment
     */
    static suggestConfiguration(environmentClues) {
        const { averageNoiseLevel = -40, variability = 0.5 } = environmentClues;
        // Determine intensity based on noise level
        let intensity;
        if (averageNoiseLevel > -30) {
            intensity = 'aggressive';
        }
        else if (averageNoiseLevel > -45) {
            intensity = 'medium';
        }
        else {
            intensity = 'light';
        }
        // Enable adaptive mode for variable environments
        const adaptiveMode = variability > 0.3;
        return {
            ...this.getDefaultConfig(),
            intensity,
            adaptiveMode
        };
    }
    /**
     * Export configuration to JSON
     */
    static exportConfig(config) {
        // Convert Float32Arrays to regular arrays for JSON serialization
        const exportable = {
            ...config,
            customProfile: config.customProfile ? {
                ...config.customProfile,
                frequencyResponse: Array.from(config.customProfile.frequencyResponse),
                spectralMask: Array.from(config.customProfile.spectralMask)
            } : undefined
        };
        return JSON.stringify(exportable, null, 2);
    }
    /**
     * Import configuration from JSON
     */
    static importConfig(jsonString) {
        const imported = JSON.parse(jsonString);
        // Convert arrays back to Float32Arrays
        if (imported.customProfile) {
            imported.customProfile.frequencyResponse = new Float32Array(imported.customProfile.frequencyResponse);
            imported.customProfile.spectralMask = new Float32Array(imported.customProfile.spectralMask);
        }
        const validation = this.validateConfig(imported);
        if (!validation.isValid) {
            throw new Error(`Invalid configuration: ${validation.errors.join(', ')}`);
        }
        return imported;
    }
}
exports.NoiseReductionConfigManager = NoiseReductionConfigManager;
NoiseReductionConfigManager.DEFAULT_CONFIG = {
    enabled: true,
    intensity: 'medium',
    adaptiveMode: true,
    fallbackToJS: true,
    modelPath: undefined
};
NoiseReductionConfigManager.INTENSITY_PROFILES = {
    light: {
        noiseReduction: 10, // dB
        artifactSuppression: 0.3,
        speechPreservation: 0.9,
        adaptationRate: 0.05
    },
    medium: {
        noiseReduction: 18, // dB
        artifactSuppression: 0.6,
        speechPreservation: 0.8,
        adaptationRate: 0.1
    },
    aggressive: {
        noiseReduction: 25, // dB
        artifactSuppression: 0.8,
        speechPreservation: 0.7,
        adaptationRate: 0.15
    }
};
NoiseReductionConfigManager.COMMON_NOISE_PROFILES = {
    keyboard: {
        frequencyResponse: new Float32Array([
            // Keyboard typing has peaks around 2-4kHz
            0.2, 0.3, 0.8, 1.0, 0.9, 0.6, 0.4, 0.3, 0.2, 0.1
        ]),
        noiseFloor: -45,
        spectralMask: new Float32Array(10).fill(0.8),
        adaptationRate: 0.2,
        noiseType: 'non-stationary'
    },
    hvac: {
        frequencyResponse: new Float32Array([
            // HVAC has consistent low frequency rumble
            1.0, 0.8, 0.6, 0.4, 0.3, 0.2, 0.1, 0.1, 0.1, 0.1
        ]),
        noiseFloor: -35,
        spectralMask: new Float32Array(10).fill(0.9),
        adaptationRate: 0.05,
        noiseType: 'stationary'
    },
    traffic: {
        frequencyResponse: new Float32Array([
            // Traffic has broad spectrum with low-mid emphasis
            0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.2, 0.1
        ]),
        noiseFloor: -30,
        spectralMask: new Float32Array(10).fill(0.7),
        adaptationRate: 0.1,
        noiseType: 'mixed'
    },
    office: {
        frequencyResponse: new Float32Array([
            // General office noise (voices, papers, equipment)
            0.4, 0.5, 0.6, 0.7, 0.8, 0.6, 0.4, 0.3, 0.2, 0.2
        ]),
        noiseFloor: -40,
        spectralMask: new Float32Array(10).fill(0.6),
        adaptationRate: 0.08,
        noiseType: 'mixed'
    }
};
