/**
 * Noise Reduction Configuration Manager
 * Based on AUDIO_PROCESSING.md section 2.1
 */
import { NoiseReductionConfig, NoiseProfile } from '../types';
export declare class NoiseReductionConfigManager {
    private static readonly DEFAULT_CONFIG;
    private static readonly INTENSITY_PROFILES;
    private static readonly COMMON_NOISE_PROFILES;
    /**
     * Get default configuration
     */
    static getDefaultConfig(): NoiseReductionConfig;
    /**
     * Create configuration with specific intensity
     */
    static createConfig(intensity: 'light' | 'medium' | 'aggressive', options?: Partial<NoiseReductionConfig>): NoiseReductionConfig;
    /**
     * Get intensity profile parameters
     */
    static getIntensityProfile(intensity: 'light' | 'medium' | 'aggressive'): {
        noiseReduction: number;
        artifactSuppression: number;
        speechPreservation: number;
        adaptationRate: number;
    } | {
        noiseReduction: number;
        artifactSuppression: number;
        speechPreservation: number;
        adaptationRate: number;
    } | {
        noiseReduction: number;
        artifactSuppression: number;
        speechPreservation: number;
        adaptationRate: number;
    };
    /**
     * Get predefined noise profile
     */
    static getNoiseProfile(type: 'keyboard' | 'hvac' | 'traffic' | 'office'): NoiseProfile;
    /**
     * Get all available noise profiles
     */
    static getAvailableNoiseProfiles(): string[];
    /**
     * Validate configuration
     */
    static validateConfig(config: NoiseReductionConfig): {
        isValid: boolean;
        errors: string[];
    };
    /**
     * Validate noise profile
     */
    static validateNoiseProfile(profile: NoiseProfile): string[];
    /**
     * Create optimized configuration for specific environment
     */
    static createEnvironmentConfig(environment: 'quiet' | 'office' | 'home' | 'noisy'): NoiseReductionConfig;
    /**
     * Automatically detect and suggest configuration based on environment
     */
    static suggestConfiguration(environmentClues: {
        averageNoiseLevel?: number;
        spectralCharacteristics?: Float32Array;
        variability?: number;
    }): NoiseReductionConfig;
    /**
     * Export configuration to JSON
     */
    static exportConfig(config: NoiseReductionConfig): string;
    /**
     * Import configuration from JSON
     */
    static importConfig(jsonString: string): NoiseReductionConfig;
}
