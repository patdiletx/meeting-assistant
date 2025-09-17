/**
 * Echo Cancellation Configuration Manager
 * Provides preset configurations and validation for echo cancellation settings
 */
import { EchoCancellationConfig } from '../types';
export declare class EchoCancellationConfigManager {
    /**
     * Default echo cancellation configuration
     */
    static readonly DEFAULT_CONFIG: EchoCancellationConfig;
    /**
     * Conservative configuration for stable performance
     */
    static readonly CONSERVATIVE_CONFIG: EchoCancellationConfig;
    /**
     * Aggressive configuration for maximum echo reduction
     */
    static readonly AGGRESSIVE_CONFIG: EchoCancellationConfig;
    /**
     * Low latency configuration optimized for real-time applications
     */
    static readonly LOW_LATENCY_CONFIG: EchoCancellationConfig;
    /**
     * Configuration for challenging acoustic environments
     */
    static readonly CHALLENGING_ENVIRONMENT_CONFIG: EchoCancellationConfig;
    /**
     * Create echo cancellation configuration based on use case
     */
    static createUseCase(useCase: 'default' | 'conservative' | 'aggressive' | 'low-latency' | 'challenging'): EchoCancellationConfig;
    /**
     * Create configuration based on room characteristics
     */
    static createRoomConfig(roomType: 'small' | 'medium' | 'large' | 'reverberant'): EchoCancellationConfig;
    /**
     * Create configuration optimized for specific sample rates
     */
    static createSampleRateConfig(sampleRate: number, baseConfig?: Partial<EchoCancellationConfig>): EchoCancellationConfig;
    /**
     * Validate echo cancellation configuration
     */
    static validateConfig(config: EchoCancellationConfig): {
        isValid: boolean;
        errors: string[];
        warnings: string[];
    };
    /**
     * Optimize configuration for specific hardware capabilities
     */
    static optimizeForHardware(config: EchoCancellationConfig, cpuCores: number, memoryMB: number): EchoCancellationConfig;
    /**
     * Create adaptive configuration that adjusts based on performance
     */
    static createAdaptiveConfig(baseConfig?: Partial<EchoCancellationConfig>, performanceTarget?: 'low-latency' | 'balanced' | 'high-quality'): EchoCancellationConfig;
    /**
     * Merge multiple configuration sources with priority
     */
    static mergeConfigs(...configs: Partial<EchoCancellationConfig>[]): EchoCancellationConfig;
}
