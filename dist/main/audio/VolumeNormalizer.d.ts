/**
 * Volume Normalization Module
 * Implements AUD-004 specifications from AUDIO_PROCESSING.md
 *
 * Features:
 * - Adaptive Gain Control (AGC) with look-ahead limiting
 * - Multi-band compressor (3 bands: low, mid, high)
 * - Dynamic range compression with soft knee
 * - Automatic makeup gain calculation
 * - RMS and peak level detection
 * - Configurable target levels and compression ratios
 */
import { EventEmitter } from 'events';
export interface VolumeNormalizationConfig {
    enabled: boolean;
    targetLevel: number;
    compressionRatio: number;
    attackTime: number;
    releaseTime: number;
    lookAheadTime: number;
    kneeWidth: number;
    enableMultiband: boolean;
    sideChainHighPass: number;
}
export interface VolumeStats {
    inputLevel: number;
    outputLevel: number;
    gainReduction: number;
    makeupGain: number;
    compressionRatio: number;
    peakLevel: number;
    rmsLevel: number;
    dynamicRange: number;
}
export declare class VolumeNormalizer extends EventEmitter {
    private config;
    private sampleRate;
    private channelCount;
    private rmsBuffer;
    private rmsBufferIndex;
    private peakHoldValue;
    private peakHoldTime;
    private attackCoeff;
    private releaseCoeff;
    private envelopeLevel;
    private delayBuffer;
    private delayBufferIndex;
    private delayBufferSize;
    private bands;
    private crossoverFreqs;
    private stats;
    private isProcessing;
    private currentGain;
    private targetGain;
    private gainSmoothingCoeff;
    constructor(sampleRate: number, channelCount: number, config?: Partial<VolumeNormalizationConfig>);
    /**
     * Initialize the volume normalizer
     */
    private initialize;
    /**
     * Calculate attack, release, and smoothing coefficients
     */
    private calculateCoefficients;
    /**
     * Initialize RMS calculation buffer
     */
    private initializeRMSBuffer;
    /**
     * Initialize look-ahead delay buffer
     */
    private initializeLookAheadBuffer;
    /**
     * Initialize multiband filters
     */
    private initializeMultibandFilters;
    /**
     * Create a biquad high-pass filter
     */
    private createHighPassFilter;
    /**
     * Create a biquad low-pass filter
     */
    private createLowPassFilter;
    /**
     * Create a biquad band-pass filter
     */
    private createBandPassFilter;
    /**
     * Calculate automatic makeup gain based on compression settings
     */
    private calculateMakeupGain;
    /**
     * Process audio buffer through volume normalization
     */
    processBuffer(inputBuffer: Float32Array): Float32Array;
    /**
     * Process single-band compression
     */
    private processSingleBandCompression;
    /**
     * Process multiband compression
     */
    private processMultibandCompression;
    /**
     * Apply biquad filter to sample
     */
    private applyBiquadFilter;
    /**
     * Update level detection (RMS and peak)
     */
    private updateLevelDetection;
    /**
     * Update output statistics
     */
    private updateOutputStats;
    /**
     * Utility functions
     */
    private linearToDb;
    private dbToLinear;
    /**
     * Get current volume statistics
     */
    getStats(): VolumeStats;
    /**
     * Update configuration
     */
    updateConfig(newConfig: Partial<VolumeNormalizationConfig>): void;
    /**
     * Get current configuration
     */
    getConfig(): VolumeNormalizationConfig;
    /**
     * Enable/disable processing
     */
    setEnabled(enabled: boolean): void;
    /**
     * Check if processing is enabled
     */
    isEnabled(): boolean;
    /**
     * Reset all internal state
     */
    reset(): void;
}
