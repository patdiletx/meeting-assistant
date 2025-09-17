/**
 * Noise Gate Implementation
 * Implements AUD-005 specifications from AUDIO_PROCESSING.md
 *
 * Features:
 * - Silence detection and cleanup
 * - Configurable threshold and timing parameters
 * - Attack and release smoothing to prevent clicks
 * - Hold time to prevent chattering
 * - RMS and peak level detection
 * - Hysteresis for stable operation
 */
import { EventEmitter } from 'events';
export interface NoiseGateConfig {
    enabled: boolean;
    threshold: number;
    ratio: number;
    attackTime: number;
    releaseTime: number;
    holdTime: number;
    hysteresis: number;
    lookAheadTime: number;
    smoothingEnabled: boolean;
}
export interface NoiseGateStats {
    inputLevel: number;
    outputLevel: number;
    gateState: 'open' | 'closed' | 'opening' | 'closing';
    gateReduction: number;
    activationCount: number;
    holdTimeRemaining: number;
}
export declare class NoiseGate extends EventEmitter {
    private config;
    private sampleRate;
    private channelCount;
    private gateState;
    private gateGain;
    private targetGain;
    private rmsBuffer;
    private rmsBufferIndex;
    private currentLevel;
    private peakLevel;
    private attackCoeff;
    private releaseCoeff;
    private holdSamplesRemaining;
    private activationCount;
    private lookAheadBuffer;
    private lookAheadIndex;
    private lookAheadSize;
    private stats;
    constructor(sampleRate: number, channelCount: number, config?: Partial<NoiseGateConfig>);
    /**
     * Initialize the noise gate
     */
    private initialize;
    /**
     * Calculate attack and release coefficients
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
     * Process audio buffer through noise gate
     */
    processBuffer(inputBuffer: Float32Array): Float32Array;
    /**
     * Update level detection (RMS and peak)
     */
    private updateLevelDetection;
    /**
     * Update gate state based on input level and hysteresis
     */
    private updateGateState;
    /**
     * Calculate gate reduction based on ratio setting
     */
    private calculateGateReduction;
    /**
     * Update gate gain with smoothing
     */
    private updateGateGain;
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
     * Get current noise gate statistics
     */
    getStats(): NoiseGateStats;
    /**
     * Update configuration
     */
    updateConfig(newConfig: Partial<NoiseGateConfig>): void;
    /**
     * Get current configuration
     */
    getConfig(): NoiseGateConfig;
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
    /**
     * Force gate to open (useful for testing or manual override)
     */
    forceOpen(): void;
    /**
     * Force gate to close
     */
    forceClose(): void;
    /**
     * Check if gate is currently reducing signal
     */
    isGating(): boolean;
    /**
     * Get current gate gain (0 = closed, 1 = open)
     */
    getCurrentGain(): number;
}
