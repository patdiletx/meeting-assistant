"use strict";
/**
 * Echo Cancellation Configuration Manager
 * Provides preset configurations and validation for echo cancellation settings
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.EchoCancellationConfigManager = void 0;
class EchoCancellationConfigManager {
    /**
     * Create echo cancellation configuration based on use case
     */
    static createUseCase(useCase) {
        switch (useCase) {
            case 'conservative':
                return { ...this.CONSERVATIVE_CONFIG };
            case 'aggressive':
                return { ...this.AGGRESSIVE_CONFIG };
            case 'low-latency':
                return { ...this.LOW_LATENCY_CONFIG };
            case 'challenging':
                return { ...this.CHALLENGING_ENVIRONMENT_CONFIG };
            case 'default':
            default:
                return { ...this.DEFAULT_CONFIG };
        }
    }
    /**
     * Create configuration based on room characteristics
     */
    static createRoomConfig(roomType) {
        const baseConfig = { ...this.DEFAULT_CONFIG };
        switch (roomType) {
            case 'small':
                return {
                    ...baseConfig,
                    filterLength: 1024,
                    echoTailLength: 50,
                    stepSize: 0.015,
                    convergenceRate: 0.6
                };
            case 'medium':
                return {
                    ...baseConfig,
                    filterLength: 2048,
                    echoTailLength: 100,
                    stepSize: 0.01,
                    convergenceRate: 0.5
                };
            case 'large':
                return {
                    ...baseConfig,
                    filterLength: 3072,
                    echoTailLength: 200,
                    stepSize: 0.008,
                    convergenceRate: 0.4
                };
            case 'reverberant':
                return {
                    ...baseConfig,
                    filterLength: 4096,
                    echoTailLength: 300,
                    stepSize: 0.005,
                    convergenceRate: 0.3,
                    residualEchoSuppression: true,
                    voiceActivityThreshold: -50
                };
            default:
                return baseConfig;
        }
    }
    /**
     * Create configuration optimized for specific sample rates
     */
    static createSampleRateConfig(sampleRate, baseConfig = {}) {
        const config = { ...this.DEFAULT_CONFIG, ...baseConfig };
        // Adjust filter length based on sample rate to maintain similar time duration
        const baseFilterTimeMs = (this.DEFAULT_CONFIG.filterLength / 48000) * 1000; // ~42.7ms
        const optimalFilterLength = Math.floor((baseFilterTimeMs * sampleRate) / 1000);
        // Ensure filter length is a power of 2 and within bounds
        const validFilterLength = Math.max(1024, Math.min(4096, Math.pow(2, Math.round(Math.log2(optimalFilterLength)))));
        // Adjust echo tail length proportionally
        const echoTailAdjustment = sampleRate / 48000;
        const adjustedEchoTail = Math.round(config.echoTailLength * echoTailAdjustment);
        return {
            ...config,
            filterLength: validFilterLength,
            echoTailLength: Math.max(20, Math.min(500, adjustedEchoTail))
        };
    }
    /**
     * Validate echo cancellation configuration
     */
    static validateConfig(config) {
        const errors = [];
        const warnings = [];
        // Filter length validation
        if (config.filterLength < 1024 || config.filterLength > 4096) {
            errors.push(`Filter length ${config.filterLength} is out of range (1024-4096)`);
        }
        if ((config.filterLength & (config.filterLength - 1)) !== 0) {
            warnings.push(`Filter length ${config.filterLength} is not a power of 2, may impact performance`);
        }
        // Step size validation
        if (config.stepSize < 0.001 || config.stepSize > 0.1) {
            errors.push(`Step size ${config.stepSize} is out of range (0.001-0.1)`);
        }
        if (config.stepSize > 0.05) {
            warnings.push(`Step size ${config.stepSize} is quite high, may cause instability`);
        }
        // Convergence rate validation
        if (config.convergenceRate < 0.1 || config.convergenceRate > 1.0) {
            errors.push(`Convergence rate ${config.convergenceRate} is out of range (0.1-1.0)`);
        }
        // Echo tail length validation
        if (config.echoTailLength < 10 || config.echoTailLength > 500) {
            errors.push(`Echo tail length ${config.echoTailLength} is out of range (10-500ms)`);
        }
        // Voice activity threshold validation
        if (config.voiceActivityThreshold < -80 || config.voiceActivityThreshold > -10) {
            errors.push(`Voice activity threshold ${config.voiceActivityThreshold} is out of range (-80 to -10 dBFS)`);
        }
        // Performance warnings
        if (config.filterLength > 2048 && config.stepSize > 0.02) {
            warnings.push('Large filter with high step size may cause high CPU usage');
        }
        if (!config.doubletalkDetection && config.stepSize > 0.015) {
            warnings.push('High step size without doubletalk detection may cause filter divergence');
        }
        return {
            isValid: errors.length === 0,
            errors,
            warnings
        };
    }
    /**
     * Optimize configuration for specific hardware capabilities
     */
    static optimizeForHardware(config, cpuCores, memoryMB) {
        const optimized = { ...config };
        // Adjust based on CPU cores
        if (cpuCores <= 2) {
            // Low-end hardware: reduce computational load
            optimized.filterLength = Math.min(optimized.filterLength, 2048);
            optimized.residualEchoSuppression = false;
            optimized.stepSize = Math.min(optimized.stepSize, 0.01);
        }
        else if (cpuCores >= 6) {
            // High-end hardware: can handle more processing
            optimized.filterLength = Math.max(optimized.filterLength, 2048);
            optimized.residualEchoSuppression = true;
        }
        // Adjust based on available memory
        if (memoryMB < 4096) {
            // Low memory: reduce buffer sizes
            optimized.filterLength = Math.min(optimized.filterLength, 1024);
            optimized.echoTailLength = Math.min(optimized.echoTailLength, 100);
        }
        return optimized;
    }
    /**
     * Create adaptive configuration that adjusts based on performance
     */
    static createAdaptiveConfig(baseConfig = {}, performanceTarget = 'balanced') {
        let config = { ...this.DEFAULT_CONFIG, ...baseConfig };
        switch (performanceTarget) {
            case 'low-latency':
                config = {
                    ...config,
                    filterLength: 1024,
                    doubletalkDetection: false,
                    residualEchoSuppression: false,
                    echoTailLength: 50,
                    stepSize: 0.02,
                    convergenceRate: 0.7
                };
                break;
            case 'high-quality':
                config = {
                    ...config,
                    filterLength: 4096,
                    doubletalkDetection: true,
                    residualEchoSuppression: true,
                    echoTailLength: 200,
                    stepSize: 0.005,
                    convergenceRate: 0.3
                };
                break;
            case 'balanced':
            default:
                // Use default configuration
                break;
        }
        return config;
    }
    /**
     * Merge multiple configuration sources with priority
     */
    static mergeConfigs(...configs) {
        let result = { ...this.DEFAULT_CONFIG };
        for (const config of configs) {
            result = { ...result, ...config };
        }
        return result;
    }
}
exports.EchoCancellationConfigManager = EchoCancellationConfigManager;
/**
 * Default echo cancellation configuration
 */
EchoCancellationConfigManager.DEFAULT_CONFIG = {
    enabled: true,
    filterLength: 2048, // 42.7ms at 48kHz
    stepSize: 0.01,
    doubletalkDetection: true,
    residualEchoSuppression: true,
    convergenceRate: 0.5,
    echoTailLength: 100, // ms
    voiceActivityThreshold: -40 // dBFS
};
/**
 * Conservative configuration for stable performance
 */
EchoCancellationConfigManager.CONSERVATIVE_CONFIG = {
    enabled: true,
    filterLength: 1024, // Shorter filter for lower latency
    stepSize: 0.005, // Slower adaptation for stability
    doubletalkDetection: true,
    residualEchoSuppression: false, // Disabled for lower CPU usage
    convergenceRate: 0.3,
    echoTailLength: 50,
    voiceActivityThreshold: -35
};
/**
 * Aggressive configuration for maximum echo reduction
 */
EchoCancellationConfigManager.AGGRESSIVE_CONFIG = {
    enabled: true,
    filterLength: 4096, // Longer filter for better performance
    stepSize: 0.02, // Faster adaptation
    doubletalkDetection: true,
    residualEchoSuppression: true,
    convergenceRate: 0.8,
    echoTailLength: 200, // Handle longer echo tails
    voiceActivityThreshold: -45
};
/**
 * Low latency configuration optimized for real-time applications
 */
EchoCancellationConfigManager.LOW_LATENCY_CONFIG = {
    enabled: true,
    filterLength: 1024, // Minimum filter length
    stepSize: 0.015, // Balanced adaptation speed
    doubletalkDetection: false, // Disabled for lower latency
    residualEchoSuppression: false,
    convergenceRate: 0.6,
    echoTailLength: 30,
    voiceActivityThreshold: -30
};
/**
 * Configuration for challenging acoustic environments
 */
EchoCancellationConfigManager.CHALLENGING_ENVIRONMENT_CONFIG = {
    enabled: true,
    filterLength: 3072, // Medium-long filter
    stepSize: 0.008, // Slower adaptation for stability
    doubletalkDetection: true,
    residualEchoSuppression: true,
    convergenceRate: 0.4,
    echoTailLength: 150,
    voiceActivityThreshold: -50 // More sensitive VAD
};
