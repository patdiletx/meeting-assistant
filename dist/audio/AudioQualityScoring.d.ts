/**
 * Audio Quality Scoring System
 * Implements ENH-004 specifications from AUDIO_PROCESSING.md
 *
 * Features:
 * - Real-time quality assessment (0-100 scale)
 * - SNR calculation and spectral clarity analysis
 * - Temporal stability measurement
 * - Distortion detection and dynamic range analysis
 * - Problem detection system for audio issues
 * - PESQ-inspired quality measurement with perceptual weighting
 */
import { EventEmitter } from 'events';
import { AudioMetrics, ProblemDetectionResult } from './types';
export interface AudioQualityConfig {
    enabled: boolean;
    windowSize: number;
    overlap: number;
    smoothingFactor: number;
    problemDetectionEnabled: boolean;
    enablePerceptualWeighting: boolean;
    qualityThresholds: QualityThresholds;
}
export interface QualityThresholds {
    excellent: number;
    good: number;
    fair: number;
    poor: number;
    snrMinimum: number;
    distortionMaximum: number;
}
export interface QualityAnalysisResult {
    metrics: AudioMetrics;
    problems: ProblemDetectionResult[];
    qualityTrend: 'improving' | 'stable' | 'degrading';
    timestamp: number;
}
export declare class AudioQualityScoring extends EventEmitter {
    private config;
    private isAnalyzing;
    private sampleRate;
    private audioFrames;
    private noiseFrames;
    private silenceThreshold;
    private voiceActivityDetected;
    private qualityHistory;
    private currentMetrics;
    private lastProblemCheck;
    private muteStartTime;
    private clippingFrameCount;
    private totalFrameCount;
    private fftSize;
    private hammingWindow;
    constructor(sampleRate: number, config?: Partial<AudioQualityConfig>);
    /**
     * Initialize the quality scoring system
     */
    private initialize;
    /**
     * Create Hamming window for spectral analysis
     */
    private createHammingWindow;
    /**
     * Start audio quality analysis
     */
    start(): void;
    /**
     * Stop audio quality analysis
     */
    stop(): void;
    /**
     * Process audio frame for quality analysis
     */
    processAudioFrame(audioData: Float32Array, timestamp?: number): QualityAnalysisResult | null;
    /**
     * Get current quality metrics
     */
    getCurrentMetrics(): AudioMetrics;
    /**
     * Get quality scoring configuration
     */
    getConfig(): AudioQualityConfig;
    /**
     * Update quality scoring configuration
     */
    updateConfig(newConfig: Partial<AudioQualityConfig>): void;
    /**
     * Reset analysis state
     */
    private resetAnalysisState;
    /**
     * Create audio frame with basic analysis
     */
    private createAudioFrame;
    /**
     * Calculate RMS level in dBFS
     */
    private calculateRMS;
    /**
     * Calculate peak level in dBFS
     */
    private calculatePeak;
    /**
     * Perform FFT for spectral analysis
     */
    private performFFT;
    /**
     * Update voice activity detection
     */
    private updateVoiceActivity;
    /**
     * Clean up old frames to maintain window size
     */
    private cleanupOldFrames;
    /**
     * Perform comprehensive quality analysis
     */
    private performQualityAnalysis;
    /**
     * Calculate Signal-to-Noise Ratio
     */
    private calculateSNR;
    /**
     * Calculate spectral clarity (high-frequency content preservation)
     */
    private calculateSpectralClarity;
    /**
     * Calculate temporal stability (frame-to-frame consistency)
     */
    private calculateTemporalStability;
    /**
     * Calculate distortion level (THD + clipping detection)
     */
    private calculateDistortion;
    /**
     * Calculate dynamic range
     */
    private calculateDynamicRange;
    /**
     * Calculate voice activity percentage
     */
    private calculateVoiceActivity;
    /**
     * Calculate overall quality score with perceptual weighting
     */
    private calculateOverallScore;
    /**
     * Apply smoothing to overall score to prevent jitter
     */
    private applySmoothingToScore;
    /**
     * Detect audio problems
     */
    private detectProblems;
    /**
     * Update quality history for trend analysis
     */
    private updateQualityHistory;
    /**
     * Determine quality trend
     */
    private determineQualityTrend;
}
