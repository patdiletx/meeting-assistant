/**
 * RNNoise-based Noise Reduction Module
 * Based on AUDIO_PROCESSING.md section 2.1
 *
 * Implements real-time noise reduction using RNNoise algorithm
 * with WebAssembly acceleration and JavaScript fallback.
 */
import { EventEmitter } from 'events';
import { NoiseReductionConfig, NoiseProfile, NoiseReductionStats, AudioBuffer } from './types';
export declare class NoiseReduction extends EventEmitter {
    private config;
    private processor;
    private isInitialized;
    private stats;
    private sampleRate;
    private frameSize;
    private adaptationBuffer;
    private adaptationProgress;
    private noiseProfile;
    constructor(config: NoiseReductionConfig);
    private initializeStats;
    /**
     * Initialize the noise reduction processor
     */
    initialize(sampleRate?: number): Promise<boolean>;
    /**
     * Process audio buffer with noise reduction
     */
    process(inputBuffer: AudioBuffer): AudioBuffer;
    /**
     * Process audio in frames of appropriate size for RNNoise
     */
    private processInFrames;
    /**
     * Calculate RMS level in dBFS
     */
    private calculateRMSLevel;
    /**
     * Estimate SNR improvement based on spectral analysis
     */
    private estimateSNRImprovement;
    /**
     * Get noise reduction intensity factor
     */
    private getIntensityFactor;
    /**
     * Update noise adaptation in adaptive mode
     */
    private updateAdaptation;
    /**
     * Create noise profile from adaptation buffer
     */
    private createNoiseProfile;
    /**
     * Initialize WebAssembly RNNoise processor
     */
    private initializeWASMProcessor;
    /**
     * Initialize JavaScript fallback processor
     */
    private initializeJSProcessor;
    /**
     * Update configuration
     */
    updateConfig(newConfig: Partial<NoiseReductionConfig>): void;
    /**
     * Get current statistics
     */
    getStats(): NoiseReductionStats;
    /**
     * Get current configuration
     */
    getConfig(): NoiseReductionConfig;
    /**
     * Get current noise profile
     */
    getNoiseProfile(): NoiseProfile | null;
    /**
     * Cleanup resources
     */
    destroy(): void;
}
