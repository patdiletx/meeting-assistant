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
import { VoiceProfile, VoiceFeatures } from '../types';
import { VoicePredictionModel, TrainingData, VoicePredictionConfig } from './VoicePredictionModel';
import { VoiceFingerprintingService, SpeakerProfile } from './VoiceFingerprintingService';

export interface TrainingConfig {
  enabled: boolean;
  onlineLearning: boolean; // Enable continuous learning during usage
  batchSize: number; // Training batch size
  learningRate: number; // Training learning rate
  validationSplit: number; // 0.0-1.0 fraction for validation
  maxTrainingSamples: number; // Maximum samples to keep for training
  retrainingInterval: number; // Automatic retraining interval (ms)
  qualityThreshold: number; // Minimum quality for training data
  adaptationThreshold: number; // Threshold for triggering adaptation
  saveCheckpoints: boolean; // Save model checkpoints
  checkpointInterval: number; // Checkpoint saving interval (ms)
}

export interface TrainingSession {
  id: string;
  speakerId: string;
  startTime: number;
  endTime?: number;
  samplesCollected: number;
  qualityScore: number;
  adaptationProgress: number; // 0-100%
  status: 'collecting' | 'training' | 'validating' | 'completed' | 'failed';
}

export interface TrainingMetrics {
  totalSessions: number;
  activeSessions: number;
  averageQuality: number;
  adaptationSuccess: number; // % of successful adaptations
  trainingTime: number; // Total training time (ms)
  samplesPerSecond: number;
  modelAccuracy: number; // Current model accuracy
  lastTraining: number; // Timestamp of last training
  predictionsImproved: number; // Number of predictions that improved
}

export interface ValidationResult {
  accuracy: number; // 0.0-1.0
  loss: number;
  spectralConsistency: number;
  temporalConsistency: number;
  confidenceCalibration: number; // How well confidence matches actual accuracy
  speakerSpecificAccuracy: Map<string, number>; // Per-speaker accuracy
}

export interface TrainingDataPoint {
  id: string;
  timestamp: number;
  speakerId: string;
  audioContext: Float32Array; // Context audio before gap
  targetAudio: Float32Array; // Audio that should be predicted
  voiceFeatures: VoiceFeatures;
  gapLength: number; // Length of the gap to fill
  quality: number; // Quality score of this data point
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
export class VoiceTrainingPipeline extends EventEmitter {
  private config: TrainingConfig;
  private sampleRate: number;
  private isActive = false;

  // Training data management
  private trainingData: TrainingDataPoint[] = [];
  private validationData: TrainingDataPoint[] = [];
  private activeSessions: Map<string, TrainingSession> = new Map();

  // Model references
  private voicePredictionModel: VoicePredictionModel | null = null;
  private voiceFingerprintingService: VoiceFingerprintingService | null = null;

  // Training state
  private lastTrainingTime = 0;
  private lastCheckpointTime = 0;
  private trainingInProgress = false;

  // Metrics and monitoring
  private metrics: TrainingMetrics;
  private qualityHistory: number[] = [];
  private accuracyHistory: number[] = [];

  // Background training
  private trainingTimer: NodeJS.Timeout | null = null;
  private checkpointTimer: NodeJS.Timeout | null = null;

  constructor(sampleRate: number, config: Partial<TrainingConfig> = {}) {
    super();

    this.sampleRate = sampleRate;
    this.config = {
      enabled: true,
      onlineLearning: true,
      batchSize: 32,
      learningRate: 0.001,
      validationSplit: 0.2,
      maxTrainingSamples: 10000,
      retrainingInterval: 300000, // 5 minutes
      qualityThreshold: 0.6,
      adaptationThreshold: 0.1,
      saveCheckpoints: true,
      checkpointInterval: 600000, // 10 minutes
      ...config
    };

    this.metrics = {
      totalSessions: 0,
      activeSessions: 0,
      averageQuality: 0,
      adaptationSuccess: 0,
      trainingTime: 0,
      samplesPerSecond: 0,
      modelAccuracy: 0,
      lastTraining: 0,
      predictionsImproved: 0
    };
  }

  /**
   * Start the training pipeline
   */
  start(
    voicePredictionModel: VoicePredictionModel,
    voiceFingerprintingService: VoiceFingerprintingService
  ): void {
    if (this.isActive) return;

    this.voicePredictionModel = voicePredictionModel;
    this.voiceFingerprintingService = voiceFingerprintingService;
    this.isActive = true;

    // Set up automatic retraining
    if (this.config.onlineLearning) {
      this.setupAutomaticTraining();
    }

    // Set up checkpoint saving
    if (this.config.saveCheckpoints) {
      this.setupCheckpointSaving();
    }

    this.emit('started');
  }

  /**
   * Stop the training pipeline
   */
  stop(): void {
    if (!this.isActive) return;

    this.isActive = false;

    // Clear timers
    if (this.trainingTimer) {
      clearInterval(this.trainingTimer);
      this.trainingTimer = null;
    }

    if (this.checkpointTimer) {
      clearInterval(this.checkpointTimer);
      this.checkpointTimer = null;
    }

    // Complete any active sessions
    for (const session of this.activeSessions.values()) {
      this.completeTrainingSession(session.id);
    }

    this.emit('stopped');
  }

  /**
   * Collect training data from audio processing
   */
  collectTrainingData(
    contextAudio: Float32Array,
    targetAudio: Float32Array,
    voiceFeatures: VoiceFeatures,
    speakerId: string,
    gapLength: number,
    quality: number
  ): void {
    if (!this.isActive || !this.config.enabled) return;

    // Check quality threshold
    if (quality < this.config.qualityThreshold) {
      return;
    }

    // Create training data point
    const dataPoint: TrainingDataPoint = {
      id: this.generateDataPointId(),
      timestamp: Date.now(),
      speakerId: speakerId,
      audioContext: new Float32Array(contextAudio),
      targetAudio: new Float32Array(targetAudio),
      voiceFeatures: { ...voiceFeatures },
      gapLength: gapLength,
      quality: quality,
      metadata: {
        snr: this.estimateSNR(contextAudio),
        voiceActivity: voiceFeatures.voiceActivityProbability,
        confidence: quality,
        environment: this.classifyEnvironment(contextAudio)
      }
    };

    // Add to training data
    this.addTrainingDataPoint(dataPoint);

    // Update active session
    this.updateTrainingSession(speakerId, dataPoint);

    // Check if we should trigger adaptation
    if (this.shouldTriggerAdaptation(speakerId)) {
      this.triggerAdaptation(speakerId);
    }

    this.emit('data-collected', {
      speakerId: speakerId,
      quality: quality,
      totalSamples: this.trainingData.length
    });
  }

  /**
   * Add training data point to the dataset
   */
  private addTrainingDataPoint(dataPoint: TrainingDataPoint): void {
    this.trainingData.push(dataPoint);

    // Maintain size limit
    if (this.trainingData.length > this.config.maxTrainingSamples) {
      // Remove oldest data points, but try to maintain speaker balance
      this.pruneTrainingData();
    }

    // Update quality history
    this.qualityHistory.push(dataPoint.quality);
    if (this.qualityHistory.length > 1000) {
      this.qualityHistory.shift();
    }

    // Update metrics
    this.updateMetrics();
  }

  /**
   * Prune training data to maintain size limits while preserving speaker balance
   */
  private pruneTrainingData(): void {
    // Group by speaker
    const speakerData = new Map<string, TrainingDataPoint[]>();
    for (const dataPoint of this.trainingData) {
      if (!speakerData.has(dataPoint.speakerId)) {
        speakerData.set(dataPoint.speakerId, []);
      }
      speakerData.get(dataPoint.speakerId)!.push(dataPoint);
    }

    // Remove excess data from each speaker proportionally
    const targetSize = this.config.maxTrainingSamples;
    const speakerCount = speakerData.size;
    const samplesPerSpeaker = Math.floor(targetSize / speakerCount);

    this.trainingData = [];

    for (const [speakerId, data] of speakerData) {
      // Sort by quality and timestamp (keep high quality recent data)
      data.sort((a, b) => {
        const qualityDiff = b.quality - a.quality;
        if (Math.abs(qualityDiff) > 0.1) return qualityDiff;
        return b.timestamp - a.timestamp;
      });

      // Keep the best samples for this speaker
      const keepCount = Math.min(samplesPerSpeaker, data.length);
      this.trainingData.push(...data.slice(0, keepCount));
    }

    this.emit('data-pruned', {
      newSize: this.trainingData.length,
      speakerCount: speakerCount
    });
  }

  /**
   * Update or create training session for speaker
   */
  private updateTrainingSession(speakerId: string, dataPoint: TrainingDataPoint): void {
    let session = this.activeSessions.get(speakerId);

    if (!session) {
      // Create new session
      session = {
        id: this.generateSessionId(),
        speakerId: speakerId,
        startTime: Date.now(),
        samplesCollected: 0,
        qualityScore: 0,
        adaptationProgress: 0,
        status: 'collecting'
      };

      this.activeSessions.set(speakerId, session);
      this.metrics.totalSessions++;
    }

    // Update session
    session.samplesCollected++;
    session.qualityScore = (session.qualityScore * (session.samplesCollected - 1) + dataPoint.quality) / session.samplesCollected;

    this.metrics.activeSessions = this.activeSessions.size;
  }

  /**
   * Check if we should trigger adaptation for a speaker
   */
  private shouldTriggerAdaptation(speakerId: string): boolean {
    const session = this.activeSessions.get(speakerId);
    if (!session) return false;

    // Trigger adaptation if we have enough samples and quality is good
    return session.samplesCollected >= this.config.batchSize &&
           session.qualityScore >= this.config.qualityThreshold &&
           session.status === 'collecting';
  }

  /**
   * Trigger model adaptation for a specific speaker
   */
  private async triggerAdaptation(speakerId: string): Promise<void> {
    const session = this.activeSessions.get(speakerId);
    if (!session || !this.voicePredictionModel) return;

    session.status = 'training';

    try {
      // Collect training data for this speaker
      const speakerData = this.trainingData.filter(d => d.speakerId === speakerId);

      if (speakerData.length < this.config.batchSize) {
        throw new Error('Insufficient training data');
      }

      // Prepare training data
      const trainingBatch = this.prepareTrainingBatch(speakerData);

      // Perform adaptation
      const startTime = performance.now();
      await this.voicePredictionModel.trainModel(trainingBatch);
      const trainingTime = performance.now() - startTime;

      // Validate adaptation
      const validationResult = await this.validateAdaptation(speakerId);

      // Update session
      session.status = 'completed';
      session.endTime = Date.now();
      session.adaptationProgress = 100;

      // Update metrics
      this.metrics.trainingTime += trainingTime;
      this.metrics.lastTraining = Date.now();

      if (validationResult.accuracy > 0.7) {
        this.metrics.adaptationSuccess++;
        this.metrics.predictionsImproved++;
      }

      this.emit('adaptation-completed', {
        speakerId: speakerId,
        trainingTime: trainingTime,
        accuracy: validationResult.accuracy,
        samplesUsed: speakerData.length
      });

    } catch (error) {
      console.error('Adaptation failed:', error);
      session.status = 'failed';

      this.emit('adaptation-failed', {
        speakerId: speakerId,
        error: error.message
      });
    }
  }

  /**
   * Prepare training batch from collected data
   */
  private prepareTrainingBatch(data: TrainingDataPoint[]): TrainingData[] {
    return data.map(dataPoint => ({
      inputSequences: [dataPoint.audioContext],
      targetSequences: [dataPoint.targetAudio],
      voiceFeatures: [dataPoint.voiceFeatures],
      metadata: {
        speakerId: dataPoint.speakerId,
        recordingQuality: dataPoint.quality,
        timestamp: dataPoint.timestamp
      }
    }));
  }

  /**
   * Validate model adaptation
   */
  private async validateAdaptation(speakerId: string): Promise<ValidationResult> {
    // Get validation data for this speaker
    const validationData = this.getValidationData(speakerId);

    if (validationData.length === 0) {
      // Use a subset of training data for validation
      const speakerData = this.trainingData.filter(d => d.speakerId === speakerId);
      const validationSize = Math.floor(speakerData.length * 0.2);
      validationData.push(...speakerData.slice(-validationSize));
    }

    let totalAccuracy = 0;
    let totalLoss = 0;
    let spectralConsistency = 0;
    let temporalConsistency = 0;

    for (const dataPoint of validationData) {
      if (!this.voicePredictionModel) continue;

      try {
        // Make prediction
        const prediction = await this.voicePredictionModel.predictAudio({
          contextAudio: dataPoint.audioContext,
          voiceFeatures: dataPoint.voiceFeatures,
          gapLength: dataPoint.gapLength,
          confidence: dataPoint.quality
        });

        // Calculate accuracy metrics
        const accuracy = this.calculatePredictionAccuracy(prediction.predictedAudio, dataPoint.targetAudio);
        totalAccuracy += accuracy;

        const loss = this.calculateLoss(prediction.predictedAudio, dataPoint.targetAudio);
        totalLoss += loss;

        spectralConsistency += prediction.spectralConsistency;
        temporalConsistency += prediction.temporalConsistency;

      } catch (error) {
        console.error('Validation prediction failed:', error);
      }
    }

    const sampleCount = validationData.length;
    return {
      accuracy: sampleCount > 0 ? totalAccuracy / sampleCount : 0,
      loss: sampleCount > 0 ? totalLoss / sampleCount : 0,
      spectralConsistency: sampleCount > 0 ? spectralConsistency / sampleCount : 0,
      temporalConsistency: sampleCount > 0 ? temporalConsistency / sampleCount : 0,
      confidenceCalibration: 0.8, // Placeholder
      speakerSpecificAccuracy: new Map([[speakerId, sampleCount > 0 ? totalAccuracy / sampleCount : 0]])
    };
  }

  /**
   * Get validation data for a speaker
   */
  private getValidationData(speakerId: string): TrainingDataPoint[] {
    // Return dedicated validation data or empty array
    return this.validationData.filter(d => d.speakerId === speakerId);
  }

  /**
   * Calculate prediction accuracy
   */
  private calculatePredictionAccuracy(predicted: Float32Array, target: Float32Array): number {
    if (predicted.length !== target.length) return 0;

    let mse = 0;
    for (let i = 0; i < predicted.length; i++) {
      const diff = predicted[i] - target[i];
      mse += diff * diff;
    }

    const rmse = Math.sqrt(mse / predicted.length);
    // Convert RMSE to accuracy (0-1 scale)
    return Math.max(0, 1 - rmse);
  }

  /**
   * Calculate loss function
   */
  private calculateLoss(predicted: Float32Array, target: Float32Array): number {
    if (predicted.length !== target.length) return 1;

    let mse = 0;
    for (let i = 0; i < predicted.length; i++) {
      const diff = predicted[i] - target[i];
      mse += diff * diff;
    }

    return mse / predicted.length;
  }

  /**
   * Set up automatic retraining
   */
  private setupAutomaticTraining(): void {
    this.trainingTimer = setInterval(() => {
      if (this.shouldRetrain()) {
        this.performAutomaticRetraining();
      }
    }, this.config.retrainingInterval);
  }

  /**
   * Set up checkpoint saving
   */
  private setupCheckpointSaving(): void {
    this.checkpointTimer = setInterval(() => {
      this.saveCheckpoint();
    }, this.config.checkpointInterval);
  }

  /**
   * Check if automatic retraining should be triggered
   */
  private shouldRetrain(): boolean {
    const timeSinceLastTraining = Date.now() - this.lastTrainingTime;
    const hasEnoughData = this.trainingData.length >= this.config.batchSize * 2;
    const qualityImproved = this.hasQualityImproved();

    return timeSinceLastTraining > this.config.retrainingInterval &&
           hasEnoughData &&
           qualityImproved &&
           !this.trainingInProgress;
  }

  /**
   * Check if data quality has improved since last training
   */
  private hasQualityImproved(): boolean {
    if (this.qualityHistory.length < 100) return false;

    const recentQuality = this.qualityHistory.slice(-50);
    const olderQuality = this.qualityHistory.slice(-100, -50);

    const recentAvg = recentQuality.reduce((a, b) => a + b, 0) / recentQuality.length;
    const olderAvg = olderQuality.reduce((a, b) => a + b, 0) / olderQuality.length;

    return recentAvg > olderAvg + this.config.adaptationThreshold;
  }

  /**
   * Perform automatic retraining
   */
  private async performAutomaticRetraining(): Promise<void> {
    if (this.trainingInProgress || !this.voicePredictionModel) return;

    this.trainingInProgress = true;

    try {
      console.log('Starting automatic retraining...');

      // Prepare full training batch
      const allTrainingData = this.prepareTrainingBatch(this.trainingData);

      // Perform training
      const startTime = performance.now();
      await this.voicePredictionModel.trainModel(allTrainingData);
      const trainingTime = performance.now() - startTime;

      // Validate results
      const validationResult = await this.validateFullModel();

      // Update metrics
      this.metrics.trainingTime += trainingTime;
      this.metrics.lastTraining = Date.now();
      this.metrics.modelAccuracy = validationResult.accuracy;
      this.lastTrainingTime = Date.now();

      console.log(`Automatic retraining completed in ${trainingTime.toFixed(2)}ms with accuracy ${validationResult.accuracy.toFixed(3)}`);

      this.emit('automatic-retraining-completed', {
        trainingTime: trainingTime,
        accuracy: validationResult.accuracy,
        samplesUsed: this.trainingData.length
      });

    } catch (error) {
      console.error('Automatic retraining failed:', error);

      this.emit('automatic-retraining-failed', {
        error: error.message
      });

    } finally {
      this.trainingInProgress = false;
    }
  }

  /**
   * Validate the full model across all speakers
   */
  private async validateFullModel(): Promise<ValidationResult> {
    // Use validation data or a subset of training data
    const validationData = this.validationData.length > 0
      ? this.validationData
      : this.trainingData.slice(-Math.floor(this.trainingData.length * 0.2));

    let totalAccuracy = 0;
    let totalLoss = 0;
    let spectralConsistency = 0;
    let temporalConsistency = 0;
    const speakerAccuracy = new Map<string, number[]>();

    for (const dataPoint of validationData) {
      if (!this.voicePredictionModel) continue;

      try {
        const prediction = await this.voicePredictionModel.predictAudio({
          contextAudio: dataPoint.audioContext,
          voiceFeatures: dataPoint.voiceFeatures,
          gapLength: dataPoint.gapLength,
          confidence: dataPoint.quality
        });

        const accuracy = this.calculatePredictionAccuracy(prediction.predictedAudio, dataPoint.targetAudio);
        totalAccuracy += accuracy;

        const loss = this.calculateLoss(prediction.predictedAudio, dataPoint.targetAudio);
        totalLoss += loss;

        spectralConsistency += prediction.spectralConsistency;
        temporalConsistency += prediction.temporalConsistency;

        // Track per-speaker accuracy
        if (!speakerAccuracy.has(dataPoint.speakerId)) {
          speakerAccuracy.set(dataPoint.speakerId, []);
        }
        speakerAccuracy.get(dataPoint.speakerId)!.push(accuracy);

      } catch (error) {
        console.error('Validation prediction failed:', error);
      }
    }

    // Calculate per-speaker averages
    const speakerAverages = new Map<string, number>();
    for (const [speakerId, accuracies] of speakerAccuracy) {
      const avg = accuracies.reduce((a, b) => a + b, 0) / accuracies.length;
      speakerAverages.set(speakerId, avg);
    }

    const sampleCount = validationData.length;
    return {
      accuracy: sampleCount > 0 ? totalAccuracy / sampleCount : 0,
      loss: sampleCount > 0 ? totalLoss / sampleCount : 0,
      spectralConsistency: sampleCount > 0 ? spectralConsistency / sampleCount : 0,
      temporalConsistency: sampleCount > 0 ? temporalConsistency / sampleCount : 0,
      confidenceCalibration: 0.8, // Placeholder
      speakerSpecificAccuracy: speakerAverages
    };
  }

  /**
   * Save model checkpoint
   */
  private saveCheckpoint(): void {
    if (!this.voicePredictionModel) return;

    try {
      const checkpoint = {
        timestamp: Date.now(),
        metrics: { ...this.metrics },
        config: { ...this.config },
        trainingDataSize: this.trainingData.length,
        activeSessions: this.activeSessions.size
      };

      // In a real implementation, this would save to persistent storage
      console.log('Checkpoint saved:', checkpoint);

      this.lastCheckpointTime = Date.now();

      this.emit('checkpoint-saved', checkpoint);

    } catch (error) {
      console.error('Failed to save checkpoint:', error);
    }
  }

  /**
   * Complete a training session
   */
  private completeTrainingSession(sessionId: string): void {
    for (const [speakerId, session] of this.activeSessions) {
      if (session.id === sessionId) {
        session.endTime = Date.now();
        if (session.status === 'collecting') {
          session.status = 'completed';
        }
        this.activeSessions.delete(speakerId);
        break;
      }
    }

    this.metrics.activeSessions = this.activeSessions.size;
  }

  /**
   * Update training metrics
   */
  private updateMetrics(): void {
    this.metrics.averageQuality = this.qualityHistory.length > 0
      ? this.qualityHistory.reduce((a, b) => a + b, 0) / this.qualityHistory.length
      : 0;

    // Calculate samples per second
    const recentData = this.trainingData.filter(d => Date.now() - d.timestamp < 60000); // Last minute
    this.metrics.samplesPerSecond = recentData.length / 60;

    // Calculate adaptation success rate
    const completedSessions = Array.from(this.activeSessions.values())
      .filter(s => s.status === 'completed' || s.status === 'failed');

    if (completedSessions.length > 0) {
      const successfulSessions = completedSessions.filter(s => s.status === 'completed').length;
      this.metrics.adaptationSuccess = (successfulSessions / completedSessions.length) * 100;
    }
  }

  // Helper methods

  private generateDataPointId(): string {
    return `dp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateSessionId(): string {
    return `ts_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private estimateSNR(audio: Float32Array): number {
    // Simplified SNR estimation
    let signal = 0;
    let noise = 0;

    for (let i = 0; i < audio.length; i++) {
      const sample = Math.abs(audio[i]);
      if (sample > 0.1) {
        signal += sample * sample;
      } else {
        noise += sample * sample;
      }
    }

    const signalPower = signal / audio.length;
    const noisePower = Math.max(noise / audio.length, 1e-10);

    return 10 * Math.log10(signalPower / noisePower);
  }

  private classifyEnvironment(audio: Float32Array): 'quiet' | 'noisy' | 'mixed' {
    const snr = this.estimateSNR(audio);

    if (snr > 20) return 'quiet';
    if (snr < 10) return 'noisy';
    return 'mixed';
  }

  // Public API methods

  getConfig(): TrainingConfig {
    return { ...this.config };
  }

  updateConfig(newConfig: Partial<TrainingConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.emit('config-updated', this.config);
  }

  getMetrics(): TrainingMetrics {
    this.updateMetrics();
    return { ...this.metrics };
  }

  getActiveSessions(): TrainingSession[] {
    return Array.from(this.activeSessions.values());
  }

  getTrainingDataSize(): number {
    return this.trainingData.length;
  }

  clearTrainingData(speakerId?: string): void {
    if (speakerId) {
      this.trainingData = this.trainingData.filter(d => d.speakerId !== speakerId);
      this.activeSessions.delete(speakerId);
    } else {
      this.trainingData = [];
      this.activeSessions.clear();
    }

    this.updateMetrics();
    this.emit('training-data-cleared', { speakerId });
  }

  exportTrainingData(): string {
    const exportData = {
      trainingData: this.trainingData,
      metrics: this.metrics,
      timestamp: Date.now(),
      version: '1.0'
    };

    return JSON.stringify(exportData);
  }

  importTrainingData(data: string): boolean {
    try {
      const importData = JSON.parse(data);
      if (importData.trainingData && Array.isArray(importData.trainingData)) {
        this.trainingData = importData.trainingData;
        this.updateMetrics();
        this.emit('training-data-imported', { count: this.trainingData.length });
        return true;
      }
    } catch (error) {
      console.error('Failed to import training data:', error);
    }
    return false;
  }

  async forceRetraining(): Promise<ValidationResult> {
    if (!this.voicePredictionModel) {
      throw new Error('Voice prediction model not available');
    }

    const allTrainingData = this.prepareTrainingBatch(this.trainingData);
    await this.voicePredictionModel.trainModel(allTrainingData);

    const result = await this.validateFullModel();
    this.metrics.lastTraining = Date.now();
    this.metrics.modelAccuracy = result.accuracy;

    this.emit('forced-retraining-completed', result);
    return result;
  }
}