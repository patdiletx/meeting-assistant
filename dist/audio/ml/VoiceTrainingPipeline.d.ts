/**
 * Voice Training Pipeline for Model Adaptation
 * Implements continuous learning and model adaptation for voice prediction
 *
 * Features:
 * - Online learning with streaming data
 * - Voice-specific model adaptation
 * - Training data collection and management
 * - Model performance monitoring and validation
 * - Automated retraining triggers
 */
import { EventEmitter } from 'events';
import { VoiceFeatures } from '../types';
import { VoicePredictionModel } from './VoicePredictionModel';
import { VoiceFingerprintingService } from './VoiceFingerprintingService';
export interface TrainingConfig {
    enabled: boolean;
    onlineLearning: boolean;
    batchSize: number;
    learningRate: number;
    validationSplit: number;
    maxTrainingSamples: number;
    retrainingInterval: number;
    qualityThreshold: number;
    adaptationThreshold: number;
    saveCheckpoints: boolean;
    checkpointInterval: number;
}
export interface TrainingSession {
    id: string;
    speakerId: string;
    startTime: number;
    endTime?: number;
    samplesCollected: number;
    qualityScore: number;
    adaptationProgress: number;
    status: 'collecting' | 'training' | 'validating' | 'completed' | 'failed';
}
export interface TrainingMetrics {
    totalSessions: number;
    activeSessions: number;
    averageQuality: number;
    adaptationSuccess: number;
    trainingTime: number;
    samplesPerSecond: number;
    modelAccuracy: number;
    lastTraining: number;
    predictionsImproved: number;
}
export interface ValidationResult {
    accuracy: number;
    loss: number;
    spectralConsistency: number;
    temporalConsistency: number;
    confidenceCalibration: number;
    speakerSpecificAccuracy: Map<string, number>;
}
export interface TrainingDataPoint {
    id: string;
    timestamp: number;
    speakerId: string;
    audioContext: Float32Array;
    targetAudio: Float32Array;
    voiceFeatures: VoiceFeatures;
    gapLength: number;
    quality: number;
    metadata: {
        snr: number;
        voiceActivity: number;
        confidence: number;
        environment: 'quiet' | 'noisy' | 'mixed';
    };
}
/**
 * Voice training pipeline for continuous model improvement
 */
export declare class VoiceTrainingPipeline extends EventEmitter {
    private config;
    private sampleRate;
    private isActive;
    private trainingData;
    private validationData;
    private activeSessions;
    private voicePredictionModel;
    private voiceFingerprintingService;
    private lastTrainingTime;
    private lastCheckpointTime;
    private trainingInProgress;
    private metrics;
    private qualityHistory;
    private accuracyHistory;
    private trainingTimer;
    private checkpointTimer;
    constructor(sampleRate: number, config?: Partial<TrainingConfig>);
    /**
     * Start the training pipeline
     */
    start(voicePredictionModel: VoicePredictionModel, voiceFingerprintingService: VoiceFingerprintingService): void;
    /**
     * Stop the training pipeline
     */
    stop(): void;
    /**
     * Collect training data from audio processing
     */
    collectTrainingData(contextAudio: Float32Array, targetAudio: Float32Array, voiceFeatures: VoiceFeatures, speakerId: string, gapLength: number, quality: number): void;
    /**
     * Add training data point to the dataset
     */
    private addTrainingDataPoint;
    /**
     * Prune training data to maintain size limits while preserving speaker balance
     */
    private pruneTrainingData;
    /**
     * Update or create training session for speaker
     */
    private updateTrainingSession;
    /**
     * Check if we should trigger adaptation for a speaker
     */
    private shouldTriggerAdaptation;
    /**
     * Trigger model adaptation for a specific speaker
     */
    private triggerAdaptation;
    /**
     * Prepare training batch from collected data
     */
    private prepareTrainingBatch;
    /**
     * Validate model adaptation
     */
    private validateAdaptation;
    /**
     * Get validation data for a speaker
     */
    private getValidationData;
    /**
     * Calculate prediction accuracy
     */
    private calculatePredictionAccuracy;
    /**
     * Calculate loss function
     */
    private calculateLoss;
    /**
     * Set up automatic retraining
     */
    private setupAutomaticTraining;
    /**
     * Set up checkpoint saving
     */
    private setupCheckpointSaving;
    /**
     * Check if automatic retraining should be triggered
     */
    private shouldRetrain;
    /**
     * Check if data quality has improved since last training
     */
    private hasQualityImproved;
    /**
     * Perform automatic retraining
     */
    private performAutomaticRetraining;
    /**
     * Validate the full model across all speakers
     */
    private validateFullModel;
    /**
     * Save model checkpoint
     */
    private saveCheckpoint;
    /**
     * Complete a training session
     */
    private completeTrainingSession;
    /**
     * Update training metrics
     */
    private updateMetrics;
    private generateDataPointId;
    private generateSessionId;
    private estimateSNR;
    private classifyEnvironment;
    getConfig(): TrainingConfig;
    updateConfig(newConfig: Partial<TrainingConfig>): void;
    getMetrics(): TrainingMetrics;
    getActiveSessions(): TrainingSession[];
    getTrainingDataSize(): number;
    clearTrainingData(speakerId?: string): void;
    exportTrainingData(): string;
    importTrainingData(data: string): boolean;
    forceRetraining(): Promise<ValidationResult>;
}
