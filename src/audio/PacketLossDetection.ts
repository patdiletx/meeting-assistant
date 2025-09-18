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
import { AudioBuffer, AudioProblem, ProblemDetectionResult } from './types';
import { VoicePredictionModel, VoicePredictionConfig, PredictionInput, PredictionOutput } from './ml/VoicePredictionModel';
import { VoiceFingerprintingService, VoiceFingerprintConfig } from './ml/VoiceFingerprintingService';
import { NeuralInferenceEngine, InferenceConfig, ModelWeights } from './ml/NeuralInferenceEngine';

export interface PacketLossRecoveryConfig {
  enabled: boolean;
  detectionThreshold: number; // ms gap detection (default: 50ms)
  maxGapFill: number; // maximum gap to fill in ms (default: 500ms)
  predictionModel: 'simple' | 'neural' | 'adaptive';
  voiceCharacteristics?: VoiceProfile;
  adaptationRate: number; // 0.0 to 1.0 - how fast to adapt to speaker
  confidenceThreshold: number; // 0.0 to 1.0 - minimum confidence for gap filling

  // ML-specific configuration
  mlConfig?: {
    modelType: 'lstm' | 'gru' | 'transformer' | 'rnn';
    enableVoiceAdaptation: boolean;
    maxInferenceLatency: number; // ms - maximum acceptable ML inference time
    fallbackToSimple: boolean; // fallback if ML fails or is too slow
    enableContinuousLearning: boolean;
    modelPath?: string; // Path to pre-trained model weights
  };
}

export interface VoiceProfile {
  fundamentalFreq: number; // Hz - speaker's fundamental frequency
  formantFrequencies: number[]; // Hz array - speaker's formant frequencies
  spectralEnvelope: Float32Array; // Speaker's average spectral envelope
  temporalPatterns: Float32Array; // Speaker's temporal speech patterns
  energyProfile: number; // Average energy level
  lastUpdated: number; // Timestamp of last profile update
}

export interface PacketLossStats {
  dropletsDetected: number; // Total number of gaps detected
  dropletsRecovered: number; // Number of gaps successfully filled
  averageGapLength: number; // Average length of detected gaps (ms)
  longestGapFilled: number; // Longest gap successfully filled (ms)
  recoverySuccessRate: number; // % of gaps successfully recovered
  voiceAdaptationProgress: number; // 0-100% voice learning progress
  currentConfidence: number; // 0-100% current prediction confidence
  processingLatency: number; // ms latency added by processing
}

export interface GapDetectionResult {
  gapStart: number; // Sample index where gap starts
  gapEnd: number; // Sample index where gap ends
  gapLength: number; // Gap length in samples
  gapLengthMs: number; // Gap length in milliseconds
  confidence: number; // Confidence in gap detection (0-1)
  energyBefore: number; // Energy level before gap
  energyAfter: number; // Energy level after gap
}

export interface RecoveryResult {
  success: boolean;
  method: 'prediction' | 'interpolation' | 'repetition' | 'comfort_noise';
  confidence: number; // 0-1
  filledSamples: Float32Array;
  processingTime: number; // ms
}

export class PacketLossDetection extends EventEmitter {
  private config: PacketLossRecoveryConfig;
  private stats: PacketLossStats;
  private voiceProfile: VoiceProfile | null = null;
  private sampleRate: number;
  private isActive = false;

  // ML components
  private voicePredictionModel: VoicePredictionModel | null = null;
  private voiceFingerprintingService: VoiceFingerprintingService | null = null;
  private neuralInferenceEngine: NeuralInferenceEngine | null = null;
  private mlInitialized = false;

  // Gap detection state
  private audioHistory: Float32Array[] = [];
  private energyHistory: number[] = [];
  private silenceThreshold = -40; // dBFS
  private consecutiveSilentFrames = 0;
  private lastAudioTimestamp = 0;
  private expectedFrameInterval: number; // ms between frames

  // Voice learning state
  private voiceLearningBuffer: Float32Array[] = [];
  private learningFrameCount = 0;
  private readonly LEARNING_FRAMES_NEEDED = 1440; // ~30 seconds at 48kHz with 512-sample frames

  // Spectral analysis
  private fftSize = 2048;
  private fftBuffer: Float32Array;
  private windowFunction: Float32Array;
  private prevSpectrum: Float32Array | null = null;

  // Performance monitoring
  private processingTimes: number[] = [];

  constructor(sampleRate: number, config: Partial<PacketLossRecoveryConfig> = {}) {
    super();

    this.sampleRate = sampleRate;
    this.expectedFrameInterval = (512 / sampleRate) * 1000; // Assuming 512-sample frames

    this.config = {
      enabled: true,
      detectionThreshold: 50, // ms
      maxGapFill: 500, // ms
      predictionModel: 'adaptive',
      adaptationRate: 0.1,
      confidenceThreshold: 0.7,
      mlConfig: {
        modelType: 'gru',
        enableVoiceAdaptation: true,
        maxInferenceLatency: 3, // 3ms target
        fallbackToSimple: true,
        enableContinuousLearning: true,
        modelPath: undefined
      },
      ...config
    };

    this.stats = {
      dropletsDetected: 0,
      dropletsRecovered: 0,
      averageGapLength: 0,
      longestGapFilled: 0,
      recoverySuccessRate: 0,
      voiceAdaptationProgress: 0,
      currentConfidence: 0,
      processingLatency: 0
    };

    this.fftBuffer = new Float32Array(this.fftSize);
    this.windowFunction = this.createHannWindow(this.fftSize);

    if (this.config.voiceCharacteristics) {
      this.voiceProfile = { ...this.config.voiceCharacteristics };
    }

    // Initialize ML components if neural prediction is enabled
    if (this.config.predictionModel === 'neural' || this.config.predictionModel === 'adaptive') {
      this.initializeMLComponents();
    }
  }

  /**
   * Initialize ML components for neural packet loss recovery
   */
  private async initializeMLComponents(): Promise<void> {
    try {
      const mlConfig = this.config.mlConfig;
      if (!mlConfig) return;

      // Initialize voice fingerprinting service
      const fingerprintConfig: Partial<VoiceFingerprintConfig> = {
        enabled: mlConfig.enableVoiceAdaptation,
        learningRate: this.config.adaptationRate,
        confidenceThreshold: this.config.confidenceThreshold,
        enableCrossTalk: true,
        persistProfiles: mlConfig.enableContinuousLearning
      };

      this.voiceFingerprintingService = new VoiceFingerprintingService(this.sampleRate, fingerprintConfig);

      // Initialize voice prediction model
      const predictionConfig: Partial<VoicePredictionConfig> = {
        modelType: mlConfig.modelType,
        enableVoiceAdaptation: mlConfig.enableVoiceAdaptation,
        adaptationRate: this.config.adaptationRate,
        predictionHorizon: Math.floor((this.config.maxGapFill / 1000) * this.sampleRate)
      };

      this.voicePredictionModel = new VoicePredictionModel(this.sampleRate, predictionConfig);

      // Initialize neural inference engine
      if (mlConfig.modelPath) {
        // Load pre-trained model weights
        const weights = await this.loadModelWeights(mlConfig.modelPath);

        const inferenceConfig: Partial<InferenceConfig> = {
          maxLatency: mlConfig.maxInferenceLatency,
          enableSIMD: true,
          enableQuantization: false,
          enableHardwareAcceleration: true
        };

        this.neuralInferenceEngine = new NeuralInferenceEngine(weights, inferenceConfig);
      }

      // Start voice fingerprinting service
      if (this.voiceFingerprintingService) {
        this.voiceFingerprintingService.start();
      }

      this.mlInitialized = true;

      this.emit('ml-initialized', {
        hasVoiceFingerprinting: !!this.voiceFingerprintingService,
        hasVoicePrediction: !!this.voicePredictionModel,
        hasNeuralInference: !!this.neuralInferenceEngine
      });

    } catch (error) {
      console.error('Failed to initialize ML components:', error);
      this.mlInitialized = false;

      if (this.config.mlConfig?.fallbackToSimple) {
        console.log('Falling back to simple prediction model');
        this.config.predictionModel = 'simple';
      }
    }
  }

  /**
   * Load model weights from file or URL
   */
  private async loadModelWeights(modelPath: string): Promise<ModelWeights> {
    // This would load actual model weights in a real implementation
    // For now, return dummy weights structure
    return {
      embedding: {
        weights: new Float32Array(32 * 48), // 32 features -> 48 hidden
        bias: new Float32Array(48),
        inputSize: 32,
        outputSize: 48
      },
      recurrent: {
        layers: [{
          weights: {
            input: new Float32Array(48 * 32 * 3), // GRU gates
            hidden: new Float32Array(48 * 32 * 3),
            bias: new Float32Array(32 * 3)
          },
          size: 32,
          gates: 3
        }],
        type: 'gru'
      },
      output: {
        weights: new Float32Array(32), // 32 hidden -> 1 output
        bias: new Float32Array(1),
        inputSize: 32,
        outputSize: 1
      }
    };
  }

  /**
   * Start packet loss detection
   */
  start(): void {
    if (this.isActive) return;

    this.isActive = true;
    this.lastAudioTimestamp = performance.now();

    this.emit('started');
  }

  /**
   * Stop packet loss detection
   */
  stop(): void {
    if (!this.isActive) return;

    this.isActive = false;
    this.audioHistory = [];
    this.energyHistory = [];
    this.voiceLearningBuffer = [];

    this.emit('stopped');
  }

  /**
   * Process incoming audio buffer and detect/recover packet loss
   */
  async processAudioBuffer(inputBuffer: AudioBuffer): Promise<AudioBuffer> {
    if (!this.isActive || !this.config.enabled) {
      return inputBuffer;
    }

    const startTime = performance.now();
    let outputBuffer = inputBuffer;

    try {
      // Update timing information
      const currentTime = performance.now();
      const timeSinceLastFrame = currentTime - this.lastAudioTimestamp;

      // Detect potential gaps
      const gapDetection = this.detectGaps(inputBuffer, timeSinceLastFrame);

      if (gapDetection.length > 0) {
        // Process detected gaps
        outputBuffer = await this.processDetectedGaps(inputBuffer, gapDetection);
      }

      // Update voice learning if we have good audio
      if (this.isVoiceActivity(inputBuffer)) {
        this.updateVoiceLearning(inputBuffer);

        // Update ML voice fingerprinting if available
        if (this.mlInitialized && this.voiceFingerprintingService) {
          const identification = this.voiceFingerprintingService.processAudio(inputBuffer.data);
          if (identification && identification.voiceProfile) {
            this.voiceProfile = identification.voiceProfile;
            this.stats.currentConfidence = identification.confidence * 100;
          }
        }
      }

      // Update history
      this.updateAudioHistory(inputBuffer);
      this.lastAudioTimestamp = currentTime;

    } catch (error) {
      this.emit('error', error);
    }

    // Update performance metrics
    const processingTime = performance.now() - startTime;
    this.updatePerformanceMetrics(processingTime);

    return outputBuffer;
  }

  /**
   * Detect gaps in audio stream
   */
  private detectGaps(buffer: AudioBuffer, timeSinceLastFrame: number): GapDetectionResult[] {
    const gaps: GapDetectionResult[] = [];

    // Check for timing-based gaps (packet loss)
    if (timeSinceLastFrame > this.expectedFrameInterval * 2) {
      const gapLengthMs = timeSinceLastFrame - this.expectedFrameInterval;

      if (gapLengthMs >= this.config.detectionThreshold) {
        const gapLengthSamples = Math.floor((gapLengthMs / 1000) * this.sampleRate);

        gaps.push({
          gapStart: 0, // Gap is before this buffer
          gapEnd: 0,
          gapLength: gapLengthSamples,
          gapLengthMs: gapLengthMs,
          confidence: 0.9, // High confidence for timing-based detection
          energyBefore: this.getLastKnownEnergy(),
          energyAfter: this.calculateEnergy(buffer.data)
        });

        this.stats.dropletsDetected++;
      }
    }

    // Check for energy-based gaps within the buffer
    const energyGaps = this.detectEnergyGaps(buffer);
    gaps.push(...energyGaps);

    return gaps;
  }

  /**
   * Detect gaps based on energy analysis
   */
  private detectEnergyGaps(buffer: AudioBuffer): GapDetectionResult[] {
    const gaps: GapDetectionResult[] = [];
    const frameSize = 256; // Analyze in 256-sample frames
    const numFrames = Math.floor(buffer.data.length / frameSize);

    let inGap = false;
    let gapStart = 0;

    for (let i = 0; i < numFrames; i++) {
      const frameStart = i * frameSize;
      const frameEnd = Math.min(frameStart + frameSize, buffer.data.length);
      const frameData = buffer.data.slice(frameStart, frameEnd);
      const energy = this.calculateEnergy(frameData);
      const energyDb = 20 * Math.log10(Math.max(energy, 1e-10));

      const isSilent = energyDb < this.silenceThreshold;

      if (!inGap && isSilent) {
        // Potential gap start
        gapStart = frameStart;
        inGap = true;
      } else if (inGap && !isSilent) {
        // Gap end
        const gapLength = frameStart - gapStart;
        const gapLengthMs = (gapLength / this.sampleRate) * 1000;

        if (gapLengthMs >= this.config.detectionThreshold) {
          gaps.push({
            gapStart: gapStart,
            gapEnd: frameStart,
            gapLength: gapLength,
            gapLengthMs: gapLengthMs,
            confidence: this.calculateGapConfidence(gapStart, frameStart, buffer),
            energyBefore: this.getEnergyAtSample(gapStart - frameSize, buffer),
            energyAfter: this.calculateEnergy(frameData)
          });

          this.stats.dropletsDetected++;
        }

        inGap = false;
      }
    }

    return gaps;
  }

  /**
   * Process detected gaps and attempt recovery
   */
  private async processDetectedGaps(inputBuffer: AudioBuffer, gaps: GapDetectionResult[]): Promise<AudioBuffer> {
    let outputData = new Float32Array(inputBuffer.data);

    for (const gap of gaps) {
      if (gap.gapLengthMs <= this.config.maxGapFill) {
        const recovery = await this.recoverGap(gap, inputBuffer);

        if (recovery.success) {
          // Insert recovered audio
          if (gap.gapStart < outputData.length && gap.gapEnd <= outputData.length) {
            outputData.set(recovery.filledSamples, gap.gapStart);
          }

          this.stats.dropletsRecovered++;
          this.stats.longestGapFilled = Math.max(this.stats.longestGapFilled, gap.gapLengthMs);

          this.emit('gap-recovered', {
            gap: gap,
            recovery: recovery
          });
        } else {
          this.emit('gap-detection', {
            problem: AudioProblem.PACKET_LOSS,
            severity: this.getGapSeverity(gap.gapLengthMs),
            confidence: gap.confidence * 100,
            suggestedAction: `Audio dropout detected (${gap.gapLengthMs.toFixed(1)}ms). Check network connection.`,
            autoFixAvailable: gap.gapLengthMs <= this.config.maxGapFill
          } as ProblemDetectionResult);
        }
      }
    }

    // Update statistics
    this.updateGapStatistics(gaps);

    return {
      ...inputBuffer,
      data: outputData
    };
  }

  /**
   * Attempt to recover a detected gap
   */
  private async recoverGap(gap: GapDetectionResult, buffer: AudioBuffer): Promise<RecoveryResult> {
    const startTime = performance.now();

    let result: RecoveryResult = {
      success: false,
      method: 'comfort_noise',
      confidence: 0,
      filledSamples: new Float32Array(gap.gapLength),
      processingTime: 0
    };

    // Choose recovery method based on gap length and available data
    if (this.shouldUseMLPrediction(gap)) {
      // Try ML-powered prediction for appropriate gaps
      result = await this.mlPredictiveRecovery(gap, buffer);
    } else if (this.voiceProfile && gap.gapLengthMs <= 200 && this.config.predictionModel !== 'simple') {
      // Try simple AI prediction for short gaps with voice model
      result = this.predictiveRecovery(gap, buffer);
    } else if (gap.gapLengthMs <= 100 && this.audioHistory.length > 0) {
      // Try interpolation for very short gaps
      result = this.interpolationRecovery(gap, buffer);
    } else if (gap.gapLengthMs <= 50 && this.audioHistory.length > 0) {
      // Try repetition for tiny gaps
      result = this.repetitionRecovery(gap, buffer);
    } else {
      // Use comfort noise for longer gaps
      result = this.comfortNoiseRecovery(gap, buffer);
    }

    result.processingTime = performance.now() - startTime;
    return result;
  }

  /**
   * Determine if ML prediction should be used for this gap
   */
  private shouldUseMLPrediction(gap: GapDetectionResult): boolean {
    return this.mlInitialized &&
           this.config.predictionModel !== 'simple' &&
           this.voicePredictionModel !== null &&
           gap.gapLengthMs <= this.config.maxGapFill &&
           gap.gapLengthMs >= 50 && // Worth using ML for gaps >= 50ms
           gap.confidence >= 0.5; // Only for confident gap detections
  }

  /**
   * ML-powered predictive recovery using neural network
   */
  private async mlPredictiveRecovery(gap: GapDetectionResult, buffer: AudioBuffer): Promise<RecoveryResult> {
    if (!this.voicePredictionModel) {
      // Fallback to simple prediction
      return this.predictiveRecovery(gap, buffer);
    }

    try {
      const startTime = performance.now();

      // Prepare context audio for ML model
      const contextSize = Math.min(1024, gap.gapStart); // Use up to 1024 samples of context
      const contextAudio = this.getContextForML(gap.gapStart, contextSize, buffer);

      if (!contextAudio || contextAudio.length < 256) {
        // Insufficient context, fallback to simple method
        return this.predictiveRecovery(gap, buffer);
      }

      // Extract voice features from context
      const voiceFeatures = this.voicePredictionModel.extractFeatures(contextAudio);

      // Create prediction input
      const predictionInput: PredictionInput = {
        contextAudio: contextAudio,
        voiceFeatures: voiceFeatures,
        gapLength: gap.gapLength,
        confidence: gap.confidence
      };

      // Perform ML prediction
      const predictionOutput = await this.voicePredictionModel.predictAudio(predictionInput);

      // Check if prediction quality is acceptable
      if (predictionOutput.confidence >= this.config.confidenceThreshold &&
          predictionOutput.processingTime <= (this.config.mlConfig?.maxInferenceLatency || 5)) {

        // Apply post-processing to improve quality
        const processedAudio = this.postProcessMLPrediction(
          predictionOutput.predictedAudio,
          contextAudio,
          gap
        );

        const processingTime = performance.now() - startTime;

        this.emit('ml-prediction-success', {
          gapLength: gap.gapLengthMs,
          confidence: predictionOutput.confidence,
          processingTime: processingTime,
          spectralConsistency: predictionOutput.spectralConsistency,
          temporalConsistency: predictionOutput.temporalConsistency
        });

        return {
          success: true,
          method: 'prediction',
          confidence: predictionOutput.confidence,
          filledSamples: processedAudio,
          processingTime: processingTime
        };

      } else {
        // ML prediction not confident enough, fallback
        console.log(`ML prediction confidence too low (${predictionOutput.confidence}), falling back`);
        return this.predictiveRecovery(gap, buffer);
      }

    } catch (error) {
      console.error('ML prediction failed:', error);

      // Fallback to simple prediction
      if (this.config.mlConfig?.fallbackToSimple) {
        return this.predictiveRecovery(gap, buffer);
      } else {
        return this.interpolationRecovery(gap, buffer);
      }
    }
  }

  /**
   * Get context audio for ML model input
   */
  private getContextForML(position: number, contextSize: number, buffer: AudioBuffer): Float32Array | null {
    if (position <= contextSize) {
      // Need to get from audio history
      if (this.audioHistory.length > 0) {
        const lastBuffer = this.audioHistory[this.audioHistory.length - 1];
        const start = Math.max(0, lastBuffer.length - contextSize);
        return lastBuffer.slice(start);
      }
      return null;
    }

    const start = position - contextSize;
    return buffer.data.slice(start, position);
  }

  /**
   * Post-process ML prediction to improve quality and consistency
   */
  private postProcessMLPrediction(
    predictedAudio: Float32Array,
    contextAudio: Float32Array,
    gap: GapDetectionResult
  ): Float32Array {
    const processed = new Float32Array(predictedAudio);

    // Apply smoothing at boundaries to reduce artifacts
    const fadeLength = Math.min(32, processed.length / 4);

    // Fade in from context
    if (contextAudio.length > 0) {
      const contextEnd = contextAudio[contextAudio.length - 1];
      for (let i = 0; i < fadeLength; i++) {
        const ratio = i / fadeLength;
        const smoothed = contextEnd * (1 - ratio) + processed[i] * ratio;
        processed[i] = processed[i] * 0.7 + smoothed * 0.3; // Blend with original
      }
    }

    // Fade out to next audio (if available)
    const afterContext = this.getContextAfter(gap.gapEnd, fadeLength, { data: new Float32Array(), sampleRate: this.sampleRate, channels: 1, frameCount: 0, timestamp: 0 });
    if (afterContext && afterContext.length > 0) {
      const nextStart = afterContext[0];
      for (let i = 0; i < fadeLength; i++) {
        const idx = processed.length - fadeLength + i;
        if (idx >= 0 && idx < processed.length) {
          const ratio = i / fadeLength;
          const smoothed = processed[idx] * (1 - ratio) + nextStart * ratio;
          processed[idx] = processed[idx] * 0.7 + smoothed * 0.3;
        }
      }
    }

    // Apply gentle low-pass filtering to reduce artifacts
    this.applyLowPassFilter(processed, 0.8);

    // Normalize energy to match context
    const contextEnergy = this.calculateEnergy(contextAudio);
    const predictedEnergy = this.calculateEnergy(processed);
    if (predictedEnergy > 0 && contextEnergy > 0) {
      const energyRatio = Math.min(2.0, contextEnergy / predictedEnergy);
      for (let i = 0; i < processed.length; i++) {
        processed[i] *= energyRatio * 0.9; // Slightly reduce to be conservative
      }
    }

    return processed;
  }

  /**
   * AI-powered predictive recovery using voice profile
   */
  private predictiveRecovery(gap: GapDetectionResult, buffer: AudioBuffer): RecoveryResult {
    if (!this.voiceProfile) {
      return this.interpolationRecovery(gap, buffer);
    }

    // Simple predictive model based on voice characteristics
    // In a real implementation, this would use a neural network
    const filledSamples = new Float32Array(gap.gapLength);

    // Use formant frequencies and temporal patterns to generate plausible audio
    const fundamentalPeriod = this.sampleRate / this.voiceProfile.fundamentalFreq;
    const energy = (gap.energyBefore + gap.energyAfter) / 2;

    for (let i = 0; i < gap.gapLength; i++) {
      // Generate harmonic content based on voice profile
      let sample = 0;

      // Add fundamental and harmonics
      for (let harmonic = 1; harmonic <= 5; harmonic++) {
        const freq = this.voiceProfile.fundamentalFreq * harmonic;
        const amplitude = energy / (harmonic * harmonic); // Natural harmonic rolloff
        const phase = (i / this.sampleRate) * freq * 2 * Math.PI;
        sample += amplitude * Math.sin(phase);
      }

      // Apply spectral envelope shaping
      const envelopeIndex = Math.floor((i / gap.gapLength) * this.voiceProfile.spectralEnvelope.length);
      const envelopeFactor = this.voiceProfile.spectralEnvelope[envelopeIndex] || 1.0;
      sample *= envelopeFactor;

      // Smooth transitions
      const fadeIn = Math.min(1.0, i / (gap.gapLength * 0.1));
      const fadeOut = Math.min(1.0, (gap.gapLength - i) / (gap.gapLength * 0.1));
      sample *= fadeIn * fadeOut;

      filledSamples[i] = sample;
    }

    return {
      success: true,
      method: 'prediction',
      confidence: Math.min(0.9, this.stats.voiceAdaptationProgress / 100),
      filledSamples: filledSamples,
      processingTime: 0 // Will be set by caller
    };
  }

  /**
   * Spectral interpolation recovery
   */
  private interpolationRecovery(gap: GapDetectionResult, buffer: AudioBuffer): RecoveryResult {
    const filledSamples = new Float32Array(gap.gapLength);

    // Get context before and after gap
    const contextSize = Math.min(256, gap.gapLength);
    const beforeContext = this.getContextBefore(gap.gapStart, contextSize, buffer);
    const afterContext = this.getContextAfter(gap.gapEnd, contextSize, buffer);

    if (beforeContext && afterContext) {
      // Linear interpolation with spectral smoothing
      for (let i = 0; i < gap.gapLength; i++) {
        const ratio = i / (gap.gapLength - 1);
        const beforeSample = beforeContext[beforeContext.length - 1] || 0;
        const afterSample = afterContext[0] || 0;
        filledSamples[i] = beforeSample * (1 - ratio) + afterSample * ratio;
      }

      return {
        success: true,
        method: 'interpolation',
        confidence: 0.6,
        filledSamples: filledSamples,
        processingTime: 0
      };
    }

    return this.comfortNoiseRecovery(gap, buffer);
  }

  /**
   * Simple repetition-based recovery
   */
  private repetitionRecovery(gap: GapDetectionResult, buffer: AudioBuffer): RecoveryResult {
    const filledSamples = new Float32Array(gap.gapLength);
    const contextSize = Math.min(gap.gapLength, 128);
    const beforeContext = this.getContextBefore(gap.gapStart, contextSize, buffer);

    if (beforeContext && beforeContext.length > 0) {
      // Repeat the last known audio with fade
      for (let i = 0; i < gap.gapLength; i++) {
        const sourceIndex = beforeContext.length - 1 - (i % beforeContext.length);
        const fade = 1.0 - (i / gap.gapLength) * 0.5; // Gradual fade
        filledSamples[i] = beforeContext[sourceIndex] * fade;
      }

      return {
        success: true,
        method: 'repetition',
        confidence: 0.4,
        filledSamples: filledSamples,
        processingTime: 0
      };
    }

    return this.comfortNoiseRecovery(gap, buffer);
  }

  /**
   * Comfort noise generation for gap filling
   */
  private comfortNoiseRecovery(gap: GapDetectionResult, buffer: AudioBuffer): RecoveryResult {
    const filledSamples = new Float32Array(gap.gapLength);
    const noiseLevel = Math.min(gap.energyBefore, gap.energyAfter) * 0.1; // 10% of surrounding energy

    // Generate pink noise with appropriate level
    for (let i = 0; i < gap.gapLength; i++) {
      filledSamples[i] = (Math.random() * 2 - 1) * noiseLevel;
    }

    // Apply gentle filtering to make it more natural
    this.applyLowPassFilter(filledSamples, 0.7);

    return {
      success: true,
      method: 'comfort_noise',
      confidence: 0.3,
      filledSamples: filledSamples,
      processingTime: 0
    };
  }

  /**
   * Update voice learning with good audio samples
   */
  private updateVoiceLearning(buffer: AudioBuffer): void {
    if (this.learningFrameCount >= this.LEARNING_FRAMES_NEEDED) {
      return; // Already learned enough
    }

    this.voiceLearningBuffer.push(new Float32Array(buffer.data));
    this.learningFrameCount++;

    // Update learning progress
    this.stats.voiceAdaptationProgress = (this.learningFrameCount / this.LEARNING_FRAMES_NEEDED) * 100;

    // Analyze voice characteristics periodically
    if (this.learningFrameCount % 48 === 0) { // Every ~1 second
      this.analyzeVoiceCharacteristics();
    }

    this.emit('voice-learning-progress', this.stats.voiceAdaptationProgress);
  }

  /**
   * Analyze accumulated audio to build voice profile
   */
  private analyzeVoiceCharacteristics(): void {
    if (this.voiceLearningBuffer.length === 0) return;

    // Concatenate recent audio for analysis
    const analysisLength = Math.min(this.voiceLearningBuffer.length, 48); // Last ~1 second
    const concatenated = new Float32Array(analysisLength * 512);

    for (let i = 0; i < analysisLength; i++) {
      const bufferIndex = this.voiceLearningBuffer.length - analysisLength + i;
      const buffer = this.voiceLearningBuffer[bufferIndex];
      concatenated.set(buffer, i * 512);
    }

    // Estimate fundamental frequency
    const fundamentalFreq = this.estimateFundamentalFrequency(concatenated);

    // Estimate formant frequencies (simplified)
    const formants = this.estimateFormants(concatenated);

    // Calculate spectral envelope
    const spectralEnvelope = this.calculateSpectralEnvelope(concatenated);

    // Calculate average energy
    const energy = this.calculateEnergy(concatenated);

    // Update or create voice profile
    if (!this.voiceProfile) {
      this.voiceProfile = {
        fundamentalFreq: fundamentalFreq,
        formantFrequencies: formants,
        spectralEnvelope: spectralEnvelope,
        temporalPatterns: new Float32Array(64), // Placeholder
        energyProfile: energy,
        lastUpdated: Date.now()
      };
    } else {
      // Adaptive update
      const rate = this.config.adaptationRate;
      this.voiceProfile.fundamentalFreq = this.voiceProfile.fundamentalFreq * (1 - rate) + fundamentalFreq * rate;
      this.voiceProfile.energyProfile = this.voiceProfile.energyProfile * (1 - rate) + energy * rate;
      this.voiceProfile.lastUpdated = Date.now();

      // Update spectral envelope
      for (let i = 0; i < Math.min(this.voiceProfile.spectralEnvelope.length, spectralEnvelope.length); i++) {
        this.voiceProfile.spectralEnvelope[i] =
          this.voiceProfile.spectralEnvelope[i] * (1 - rate) + spectralEnvelope[i] * rate;
      }
    }

    this.emit('voice-profile-updated', this.voiceProfile);
  }

  // Helper methods

  private isVoiceActivity(buffer: AudioBuffer): boolean {
    const energy = this.calculateEnergy(buffer.data);
    const energyDb = 20 * Math.log10(Math.max(energy, 1e-10));
    return energyDb > this.silenceThreshold;
  }

  private calculateEnergy(samples: Float32Array): number {
    let energy = 0;
    for (let i = 0; i < samples.length; i++) {
      energy += samples[i] * samples[i];
    }
    return Math.sqrt(energy / samples.length);
  }

  private getLastKnownEnergy(): number {
    return this.energyHistory.length > 0 ? this.energyHistory[this.energyHistory.length - 1] : 0.01;
  }

  private getEnergyAtSample(sampleIndex: number, buffer: AudioBuffer): number {
    if (sampleIndex < 0 || sampleIndex >= buffer.data.length) {
      return this.getLastKnownEnergy();
    }

    const frameSize = 64;
    const start = Math.max(0, sampleIndex - frameSize / 2);
    const end = Math.min(buffer.data.length, start + frameSize);
    const frameData = buffer.data.slice(start, end);

    return this.calculateEnergy(frameData);
  }

  private calculateGapConfidence(gapStart: number, gapEnd: number, buffer: AudioBuffer): number {
    // Simple confidence based on energy transition sharpness
    const beforeEnergy = this.getEnergyAtSample(gapStart - 64, buffer);
    const afterEnergy = this.getEnergyAtSample(gapEnd + 64, buffer);
    const gapLength = gapEnd - gapStart;

    // Higher confidence for sharp energy drops and shorter gaps
    const energyDrop = Math.abs(beforeEnergy - afterEnergy) / Math.max(beforeEnergy, afterEnergy, 0.001);
    const lengthFactor = Math.min(1.0, 100.0 / gapLength);

    return Math.min(0.95, energyDrop * lengthFactor * 0.8 + 0.2);
  }

  private getContextBefore(position: number, contextSize: number, buffer: AudioBuffer): Float32Array | null {
    if (position <= contextSize) {
      // Need to get from audio history
      if (this.audioHistory.length > 0) {
        const lastBuffer = this.audioHistory[this.audioHistory.length - 1];
        const start = Math.max(0, lastBuffer.length - contextSize);
        return lastBuffer.slice(start);
      }
      return null;
    }

    const start = position - contextSize;
    return buffer.data.slice(start, position);
  }

  private getContextAfter(position: number, contextSize: number, buffer: AudioBuffer): Float32Array | null {
    if (position + contextSize >= buffer.data.length) {
      return null; // Can't look ahead beyond current buffer
    }

    return buffer.data.slice(position, position + contextSize);
  }

  private updateAudioHistory(buffer: AudioBuffer): void {
    this.audioHistory.push(new Float32Array(buffer.data));
    this.energyHistory.push(this.calculateEnergy(buffer.data));

    // Keep only recent history (last 5 seconds)
    const maxHistoryFrames = Math.ceil(5 * this.sampleRate / 512);
    if (this.audioHistory.length > maxHistoryFrames) {
      this.audioHistory.shift();
      this.energyHistory.shift();
    }
  }

  private getGapSeverity(gapLengthMs: number): 'low' | 'medium' | 'high' | 'critical' {
    if (gapLengthMs < 100) return 'low';
    if (gapLengthMs < 250) return 'medium';
    if (gapLengthMs < 500) return 'high';
    return 'critical';
  }

  private updateGapStatistics(gaps: GapDetectionResult[]): void {
    if (gaps.length === 0) return;

    const totalGapLength = gaps.reduce((sum, gap) => sum + gap.gapLengthMs, 0);
    this.stats.averageGapLength = totalGapLength / gaps.length;
    this.stats.recoverySuccessRate = (this.stats.dropletsRecovered / Math.max(1, this.stats.dropletsDetected)) * 100;
  }

  private updatePerformanceMetrics(processingTime: number): void {
    this.processingTimes.push(processingTime);
    if (this.processingTimes.length > 100) {
      this.processingTimes.shift();
    }

    this.stats.processingLatency = this.processingTimes.reduce((a, b) => a + b, 0) / this.processingTimes.length;
  }

  // Simplified audio analysis methods

  private estimateFundamentalFrequency(samples: Float32Array): number {
    // Simplified autocorrelation-based pitch detection
    const minPeriod = Math.floor(this.sampleRate / 500); // 500 Hz max
    const maxPeriod = Math.floor(this.sampleRate / 80);  // 80 Hz min

    let maxCorrelation = 0;
    let bestPeriod = minPeriod;

    for (let period = minPeriod; period <= maxPeriod; period++) {
      let correlation = 0;
      const numSamples = Math.min(samples.length - period, 1024);

      for (let i = 0; i < numSamples; i++) {
        correlation += samples[i] * samples[i + period];
      }

      if (correlation > maxCorrelation) {
        maxCorrelation = correlation;
        bestPeriod = period;
      }
    }

    return this.sampleRate / bestPeriod;
  }

  private estimateFormants(samples: Float32Array): number[] {
    // Simplified formant estimation - in practice would use LPC analysis
    // Return typical formant frequencies for now
    return [700, 1220, 2600]; // Typical average formants
  }

  private calculateSpectralEnvelope(samples: Float32Array): Float32Array {
    // Simplified spectral envelope calculation
    const envelope = new Float32Array(64);
    const binSize = this.sampleRate / 2 / envelope.length;

    // Fill with typical speech spectrum shape
    for (let i = 0; i < envelope.length; i++) {
      const freq = i * binSize;
      // Simplified speech spectral envelope
      envelope[i] = Math.exp(-freq / 3000) * (1 + 0.5 * Math.exp(-Math.pow((freq - 700) / 300, 2)));
    }

    return envelope;
  }

  private createHannWindow(size: number): Float32Array {
    const window = new Float32Array(size);
    for (let i = 0; i < size; i++) {
      window[i] = 0.5 * (1 - Math.cos(2 * Math.PI * i / (size - 1)));
    }
    return window;
  }

  private applyLowPassFilter(samples: Float32Array, cutoff: number): void {
    // Simple one-pole low-pass filter
    let prev = 0;
    for (let i = 0; i < samples.length; i++) {
      prev = samples[i] = samples[i] * cutoff + prev * (1 - cutoff);
    }
  }

  // Public API methods

  getStats(): PacketLossStats {
    return { ...this.stats };
  }

  getConfig(): PacketLossRecoveryConfig {
    return { ...this.config };
  }

  updateConfig(newConfig: Partial<PacketLossRecoveryConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.emit('config-updated', this.config);
  }

  getVoiceProfile(): VoiceProfile | null {
    return this.voiceProfile ? { ...this.voiceProfile } : null;
  }

  resetVoiceLearning(): void {
    this.voiceProfile = null;
    this.voiceLearningBuffer = [];
    this.learningFrameCount = 0;
    this.stats.voiceAdaptationProgress = 0;
    this.emit('voice-learning-reset');
  }
}