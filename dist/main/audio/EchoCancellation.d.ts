/**
 * Echo Cancellation Module
 * Implements ENH-002 specifications from AUDIO_PROCESSING.md
 * Features adaptive LMS echo cancellation with doubletalk detection
 */
import { EventEmitter } from 'events';
import { AudioBuffer, EchoCancellationConfig, EchoCancellationStats } from './types';
export declare class EchoCancellation extends EventEmitter {
    private config;
    private stats;
    private sampleRate;
    private channelCount;
    private isInitialized;
    private adaptiveFilter;
    private nearendHistory;
    private farendHistory;
    private outputHistory;
    private vadEnergyBuffer;
    private vadBufferIndex;
    private readonly vadBufferSize;
    private nearendPower;
    private farendPower;
    private echoPower;
    private powerSmoothingFactor;
    private echoSuppressionGain;
    private minSuppressionGain;
    private frameCount;
    private lastConvergenceCheck;
    private fftSize;
    private fftBuffer;
    private fftWindow;
    constructor(config: EchoCancellationConfig);
    /**
     * Initialize the echo cancellation module
     */
    initialize(sampleRate: number, channelCount?: number): Promise<void>;
    /**
     * Process audio buffer with echo cancellation
     */
    process(nearendBuffer: AudioBuffer, farendBuffer?: AudioBuffer): AudioBuffer;
    /**
     * Adaptive LMS filter processing
     */
    private processAdaptiveFilter;
    /**
     * Update adaptive filter coefficients using LMS algorithm
     */
    private updateAdaptiveFilter;
    /**
     * Calculate farend signal power for normalization
     */
    private calculateFarendPower;
    /**
     * Voice Activity Detection using energy-based method
     */
    private detectVoiceActivity;
    /**
     * Doubletalk detection using power ratio method
     */
    private detectDoubletalk;
    /**
     * Apply residual echo suppression
     */
    private applyResidualEchoSuppression;
    /**
     * Update history buffers
     */
    private updateHistoryBuffers;
    /**
     * Calculate RMS level in dBFS
     */
    private calculateRMSLevel;
    /**
     * Update statistics and performance metrics
     */
    private updateStats;
    /**
     * Estimate filter convergence status
     */
    private estimateConvergence;
    /**
     * Initialize internal buffers
     */
    private initializeBuffers;
    /**
     * Create Hamming window for FFT processing
     */
    private createHammingWindow;
    /**
     * Validate configuration parameters
     */
    private validateConfig;
    /**
     * Get current configuration
     */
    getConfig(): EchoCancellationConfig;
    /**
     * Update configuration
     */
    updateConfig(newConfig: Partial<EchoCancellationConfig>): void;
    /**
     * Get current statistics
     */
    getStats(): EchoCancellationStats;
    /**
     * Reset adaptive filter
     */
    reset(): void;
    /**
     * Enable/disable echo cancellation
     */
    setEnabled(enabled: boolean): void;
    /**
     * Check if echo cancellation is enabled
     */
    isEnabled(): boolean;
    /**
     * Get processing latency contribution
     */
    getLatencyMs(): number;
    /**
     * Cleanup resources
     */
    destroy(): void;
}
/**
 * Factory function for creating echo cancellation instances
 */
export declare function createEchoCancellation(config?: Partial<EchoCancellationConfig>): EchoCancellation;
