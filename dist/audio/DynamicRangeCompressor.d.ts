/**
 * Dynamic Range Compressor Module (ENH-005)
 * Implements intelligent audio leveling with advanced compression features
 *
 * Features:
 * - Intelligent gain control with auto-sensing
 * - Advanced multi-band compression with adaptive crossovers
 * - Spectral-aware compression based on content analysis
 * - Dynamic adaptation to speaker characteristics
 * - Lookahead compression with smooth transitions
 * - Intelligent ducking and automatic level management
 */
import { EventEmitter } from 'events';
import { VolumeStats } from './VolumeNormalizer';
export interface DynamicRangeCompressionConfig {
    enabled: boolean;
    mode: 'gentle' | 'standard' | 'aggressive' | 'auto';
    targetLevel: number;
    maxCompressionRatio: number;
    adaptiveThreshold: boolean;
    spectralAwareness: boolean;
    voiceOptimization: boolean;
    musicOptimization: boolean;
    dynamicAttackRelease: boolean;
    intelligentLookahead: number;
    crossoverAdaptation: boolean;
    ducking: {
        enabled: boolean;
        threshold: number;
        ratio: number;
        speed: number;
    };
    automakeupGain: boolean;
}
export interface DynamicRangeStats extends VolumeStats {
    compressionMode: string;
    spectralBalance: number;
    contentType: 'speech' | 'music' | 'mixed' | 'silence';
    adaptationLevel: number;
    duckingActive: boolean;
    duckingReduction: number;
    intelligentGainReduction: number;
    crossoverFrequencies: number[];
    bandEnergies: number[];
}
export declare class DynamicRangeCompressor extends EventEmitter {
    private config;
    private volumeNormalizer;
    private sampleRate;
    private channelCount;
    private spectralAnalyzer;
    private contentAnalyzer;
    private adaptiveParams;
    private processingHistory;
    private gainHistory;
    private historyIndex;
    private historySize;
    private adaptiveCrossovers;
    private crossoverUpdateCounter;
    private crossoverUpdateInterval;
    private duckingEnvelope;
    private duckingDetector;
    private stats;
    private analysisFrameSize;
    private analysisHopSize;
    private analysisBuffer;
    private analysisBufferIndex;
    constructor(sampleRate: number, channelCount: number, config?: Partial<DynamicRangeCompressionConfig>);
    /**
     * Initialize the dynamic range compressor
     */
    private initialize;
    /**
     * Initialize spectral analysis components
     */
    private initializeSpectralAnalyzer;
    /**
     * Initialize content analyzer
     */
    private initializeContentAnalyzer;
    /**
     * Initialize adaptive parameters
     */
    private initializeAdaptiveParameters;
    /**
     * Initialize processing history buffers
     */
    private initializeProcessingHistory;
    /**
     * Initialize analysis buffer
     */
    private initializeAnalysisBuffer;
    /**
     * Process audio buffer through dynamic range compression
     */
    processBuffer(inputBuffer: Float32Array): Float32Array;
    /**
     * Collect samples for spectral analysis
     */
    private collectAnalysisSamples;
    /**
     * Perform FFT-based spectral analysis
     */
    private performSpectralAnalysis;
    /**
     * Simplified FFT implementation (placeholder for real FFT)
     */
    private performSimplifiedFFT;
    /**
     * Calculate spectral features for content analysis
     */
    private calculateSpectralFeatures;
    /**
     * Analyze content type and characteristics
     */
    private analyzeContent;
    /**
     * Update adaptive parameters based on content analysis
     */
    private updateAdaptiveParameters;
    /**
     * Adapt parameters for speech content
     */
    private adaptForSpeech;
    /**
     * Adapt parameters for music content
     */
    private adaptForMusic;
    /**
     * Adapt parameters for mixed content
     */
    private adaptForMixed;
    /**
     * Adapt parameters for silence
     */
    private adaptForSilence;
    /**
     * Apply fixed mode settings
     */
    private applyFixedModeSettings;
    /**
     * Update adaptive crossover frequencies
     */
    private updateAdaptiveCrossovers;
    /**
     * Adapt a parameter smoothly towards a target
     */
    private adaptParameter;
    /**
     * Smooth adaptive parameters to avoid abrupt changes
     */
    private smoothAdaptiveParameters;
    /**
     * Update volume normalizer configuration with adaptive parameters
     */
    private updateVolumeNormalizerConfig;
    /**
     * Apply intelligent post-processing
     */
    private applyIntelligentPostProcessing;
    /**
     * Apply intelligent ducking
     */
    private applyIntelligentDucking;
    /**
     * Apply spectral enhancement
     */
    private applySpectralEnhancement;
    /**
     * Update processing history
     */
    private updateProcessingHistory;
    /**
     * Update statistics
     */
    private updateStatistics;
    /**
     * Utility functions
     */
    private linearToDb;
    private dbToLinear;
    /**
     * Get current statistics
     */
    getStats(): DynamicRangeStats;
    /**
     * Update configuration
     */
    updateConfig(newConfig: Partial<DynamicRangeCompressionConfig>): void;
    /**
     * Get current configuration
     */
    getConfig(): DynamicRangeCompressionConfig;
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
