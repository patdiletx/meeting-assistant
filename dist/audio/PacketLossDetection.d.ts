/**
 * Packet Loss Detection and Recovery Module
 * Implements ENH-003 specifications from AUDIO_PROCESSING.md
 *
 * Features:
 * - Gap detection: Identify audio dropouts >50ms
 * - AI-powered audio prediction for gaps up to 500ms
 * - Voice characteristic learning and adaptation
 * - Multiple fallback strategies for gap filling
 * - Real-time quality monitoring
 */
import { EventEmitter } from 'events';
import { AudioBuffer } from './types';
export interface PacketLossRecoveryConfig {
    enabled: boolean;
    detectionThreshold: number;
    maxGapFill: number;
    predictionModel: 'simple' | 'neural' | 'adaptive';
    voiceCharacteristics?: VoiceProfile;
    adaptationRate: number;
    confidenceThreshold: number;
    mlConfig?: {
        modelType: 'lstm' | 'gru' | 'transformer' | 'rnn';
        enableVoiceAdaptation: boolean;
        maxInferenceLatency: number;
        fallbackToSimple: boolean;
        enableContinuousLearning: boolean;
        modelPath?: string;
    };
}
export interface VoiceProfile {
    fundamentalFreq: number;
    formantFrequencies: number[];
    spectralEnvelope: Float32Array;
    temporalPatterns: Float32Array;
    energyProfile: number;
    lastUpdated: number;
}
export interface PacketLossStats {
    dropletsDetected: number;
    dropletsRecovered: number;
    averageGapLength: number;
    longestGapFilled: number;
    recoverySuccessRate: number;
    voiceAdaptationProgress: number;
    currentConfidence: number;
    processingLatency: number;
}
export interface GapDetectionResult {
    gapStart: number;
    gapEnd: number;
    gapLength: number;
    gapLengthMs: number;
    confidence: number;
    energyBefore: number;
    energyAfter: number;
}
export interface RecoveryResult {
    success: boolean;
    method: 'prediction' | 'interpolation' | 'repetition' | 'comfort_noise';
    confidence: number;
    filledSamples: Float32Array;
    processingTime: number;
}
export declare class PacketLossDetection extends EventEmitter {
    private config;
    private stats;
    private voiceProfile;
    private sampleRate;
    private isActive;
    private voicePredictionModel;
    private voiceFingerprintingService;
    private neuralInferenceEngine;
    private mlInitialized;
    private audioHistory;
    private energyHistory;
    private silenceThreshold;
    private consecutiveSilentFrames;
    private lastAudioTimestamp;
    private expectedFrameInterval;
    private voiceLearningBuffer;
    private learningFrameCount;
    private readonly LEARNING_FRAMES_NEEDED;
    private fftSize;
    private fftBuffer;
    private windowFunction;
    private prevSpectrum;
    private processingTimes;
    constructor(sampleRate: number, config?: Partial<PacketLossRecoveryConfig>);
    /**
     * Initialize ML components for neural packet loss recovery
     */
    private initializeMLComponents;
    /**
     * Load model weights from file or URL
     */
    private loadModelWeights;
    /**
     * Start packet loss detection
     */
    start(): void;
    /**
     * Stop packet loss detection
     */
    stop(): void;
    /**
     * Process incoming audio buffer and detect/recover packet loss
     */
    processAudioBuffer(inputBuffer: AudioBuffer): Promise<AudioBuffer>;
    /**
     * Detect gaps in audio stream
     */
    private detectGaps;
    /**
     * Detect gaps based on energy analysis
     */
    private detectEnergyGaps;
    /**
     * Process detected gaps and attempt recovery
     */
    private processDetectedGaps;
    /**
     * Attempt to recover a detected gap
     */
    private recoverGap;
    /**
     * Determine if ML prediction should be used for this gap
     */
    private shouldUseMLPrediction;
    /**
     * ML-powered predictive recovery using neural network
     */
    private mlPredictiveRecovery;
    /**
     * Get context audio for ML model input
     */
    private getContextForML;
    /**
     * Post-process ML prediction to improve quality and consistency
     */
    private postProcessMLPrediction;
    /**
     * AI-powered predictive recovery using voice profile
     */
    private predictiveRecovery;
    /**
     * Spectral interpolation recovery
     */
    private interpolationRecovery;
    /**
     * Simple repetition-based recovery
     */
    private repetitionRecovery;
    /**
     * Comfort noise generation for gap filling
     */
    private comfortNoiseRecovery;
    /**
     * Update voice learning with good audio samples
     */
    private updateVoiceLearning;
    /**
     * Analyze accumulated audio to build voice profile
     */
    private analyzeVoiceCharacteristics;
    private isVoiceActivity;
    private calculateEnergy;
    private getLastKnownEnergy;
    private getEnergyAtSample;
    private calculateGapConfidence;
    private getContextBefore;
    private getContextAfter;
    private updateAudioHistory;
    private getGapSeverity;
    private updateGapStatistics;
    private updatePerformanceMetrics;
    private estimateFundamentalFrequency;
    private estimateFormants;
    private calculateSpectralEnvelope;
    private createHannWindow;
    private applyLowPassFilter;
    getStats(): PacketLossStats;
    getConfig(): PacketLossRecoveryConfig;
    updateConfig(newConfig: Partial<PacketLossRecoveryConfig>): void;
    getVoiceProfile(): VoiceProfile | null;
    resetVoiceLearning(): void;
}
