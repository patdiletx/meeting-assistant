/**
 * Audio Anomaly Detection Service
 * Implements AI-008 specifications for detecting unusual audio patterns
 *
 * Features:
 * - Multiple detection algorithms (statistical, spectral, temporal, ML, pattern-based)
 * - Adaptive baseline learning
 * - Real-time anomaly detection with configurable sensitivity
 * - False positive reduction through contextual analysis
 * - Integration with existing audio quality and problem detection systems
 */

import { EventEmitter } from 'events';
import {
  AudioAnomalyDetectionConfig,
  AnomalyDetectionMethod,
  AudioAnomalyType,
  AnomalyDetectionResult,
  AnomalyDetectionStats,
  AnomalyBaseline,
  AnomalyMetadata,
  AudioBuffer,
  ProblemDetectionResult,
  AudioProblem
} from './types';

export interface AudioAnomalyDetectorEvents {
  'anomaly-detected': (result: AnomalyDetectionResult) => void;
  'baseline-updated': (baseline: AnomalyBaseline) => void;
  'stats-updated': (stats: AnomalyDetectionStats) => void;
  'problem-detected': (problem: ProblemDetectionResult) => void;
  'config-updated': (config: AudioAnomalyDetectionConfig) => void;
}

interface AudioFeatures {
  rmsLevel: number;
  peakLevel: number;
  spectralCentroid: number;
  spectralSpread: number;
  zeroCrossingRate: number;
  spectralEntropy: number;
  energyVariation: number;
  temporalPattern: number[];
}

interface DetectionContext {
  recentFeatures: AudioFeatures[];
  recentAnomalies: AnomalyDetectionResult[];
  environmentalFactors: string[];
  userActivity: string[];
}

export class AudioAnomalyDetector extends EventEmitter {
  private config: AudioAnomalyDetectionConfig;
  private sampleRate: number;
  private isActive = false;

  // Baseline and learning
  private baseline: AnomalyBaseline;
  private baselineHistory: AudioFeatures[] = [];
  private isLearningBaseline = true;
  private baselineStableThreshold = 100; // Minimum samples for stable baseline

  // Detection state
  private detectionMethods = new Map<string, any>();
  private detectionContext: DetectionContext;
  private anomalyHistory: AnomalyDetectionResult[] = [];
  private maxHistorySize = 100;

  // Statistics
  private stats: AnomalyDetectionStats;

  // Audio analysis buffers
  private audioFrameBuffer: Float32Array[] = [];
  private analysisWindowSize = 10; // Number of frames to keep for analysis

  constructor(sampleRate: number, config: Partial<AudioAnomalyDetectionConfig> = {}) {
    super();
    this.sampleRate = sampleRate;

    this.config = {
      enabled: true,
      sensitivity: 'medium',
      detectionMethods: [
        { type: 'statistical', enabled: true, weight: 0.3, config: {} },
        { type: 'spectral', enabled: true, weight: 0.25, config: {} },
        { type: 'temporal', enabled: true, weight: 0.25, config: {} },
        { type: 'pattern', enabled: true, weight: 0.2, config: {} }
      ],
      adaptiveThreshold: true,
      learningRate: 0.1,
      baselineWindow: 30000, // 30 seconds
      anomalyThreshold: 0.75,
      falsePositiveReduction: true,
      contextualAnalysis: true,
      ...config
    };

    this.initializeBaseline();
    this.initializeDetectionContext();
    this.initializeStats();
    this.initializeDetectionMethods();
  }

  /**
   * Start anomaly detection
   */
  start(): void {
    if (this.isActive || !this.config.enabled) {
      return;
    }

    this.isActive = true;
    this.resetDetectionState();
    this.emit('started');
  }

  /**
   * Stop anomaly detection
   */
  stop(): void {
    if (!this.isActive) {
      return;
    }

    this.isActive = false;
    this.emit('stopped');
  }

  /**
   * Process audio frame for anomaly detection
   */
  processAudioFrame(audioData: Float32Array, timestamp: number = performance.now()): AnomalyDetectionResult[] {
    if (!this.isActive || !this.config.enabled || audioData.length === 0) {
      return [];
    }

    // Update audio frame buffer
    this.updateAudioFrameBuffer(audioData);

    // Extract audio features
    const features = this.extractAudioFeatures(audioData, timestamp);

    // Update detection context
    this.updateDetectionContext(features);

    // Update baseline if still learning
    if (this.isLearningBaseline) {
      this.updateBaseline(features);
    }

    // Detect anomalies if baseline is stable
    const anomalies: AnomalyDetectionResult[] = [];
    if (this.baseline.isStable) {
      const detectedAnomalies = this.detectAnomalies(features, timestamp);
      anomalies.push(...detectedAnomalies);

      // Process anomalies and emit events
      for (const anomaly of detectedAnomalies) {
        this.processDetectedAnomaly(anomaly);
      }
    }

    // Update statistics
    this.updateStats();

    return anomalies;
  }

  /**
   * Get current configuration
   */
  getConfig(): AudioAnomalyDetectionConfig {
    return { ...this.config };
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<AudioAnomalyDetectionConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.reinitializeDetectionMethods();
    this.emit('config-updated', this.config);
  }

  /**
   * Get current statistics
   */
  getStats(): AnomalyDetectionStats {
    return { ...this.stats };
  }

  /**
   * Get current baseline
   */
  getBaseline(): AnomalyBaseline {
    return { ...this.baseline };
  }

  /**
   * Reset baseline and start learning again
   */
  resetBaseline(): void {
    this.initializeBaseline();
    this.baselineHistory = [];
    this.isLearningBaseline = true;
  }

  /**
   * Initialize baseline structure
   */
  private initializeBaseline(): void {
    this.baseline = {
      rmsLevelBaseline: {
        mean: 0,
        standardDeviation: 0,
        range: [-100, 0]
      },
      spectralBaseline: {
        centroidMean: 0,
        centroidStdDev: 0,
        spreadMean: 0,
        spreadStdDev: 0,
        entropyMean: 0,
        entropyStdDev: 0
      },
      temporalBaseline: {
        zcr: 0,
        zcrStdDev: 0,
        energyVariation: 0,
        rhythmPattern: []
      },
      lastUpdated: Date.now(),
      sampleCount: 0,
      isStable: false
    };
  }

  /**
   * Initialize detection context
   */
  private initializeDetectionContext(): void {
    this.detectionContext = {
      recentFeatures: [],
      recentAnomalies: [],
      environmentalFactors: [],
      userActivity: []
    };
  }

  /**
   * Initialize statistics
   */
  private initializeStats(): void {
    this.stats = {
      totalAnomaliesDetected: 0,
      anomaliesByType: new Map(),
      falsePositiveRate: 0.0,
      detectionLatency: 0,
      resolutionSuccessRate: 0,
      adaptationProgress: 0,
      baselineStability: 0,
      isLearning: true,
      lastAnomalyDetected: 0,
      averageConfidence: 0
    };
  }

  /**
   * Initialize detection methods
   */
  private initializeDetectionMethods(): void {
    this.detectionMethods.clear();

    // Statistical anomaly detection
    this.detectionMethods.set('statistical', {
      detect: this.statisticalAnomalyDetection.bind(this),
      threshold: this.getSensitivityThreshold('statistical')
    });

    // Spectral anomaly detection
    this.detectionMethods.set('spectral', {
      detect: this.spectralAnomalyDetection.bind(this),
      threshold: this.getSensitivityThreshold('spectral')
    });

    // Temporal anomaly detection
    this.detectionMethods.set('temporal', {
      detect: this.temporalAnomalyDetection.bind(this),
      threshold: this.getSensitivityThreshold('temporal')
    });

    // Pattern-based anomaly detection
    this.detectionMethods.set('pattern', {
      detect: this.patternAnomalyDetection.bind(this),
      threshold: this.getSensitivityThreshold('pattern')
    });
  }

  /**
   * Reinitialize detection methods after config update
   */
  private reinitializeDetectionMethods(): void {
    this.initializeDetectionMethods();
  }

  /**
   * Get sensitivity threshold for detection method
   */
  private getSensitivityThreshold(methodType: string): number {
    const baseThresholds = {
      'low': 0.9,
      'medium': 0.75,
      'high': 0.6,
      'adaptive': this.config.anomalyThreshold
    };

    return baseThresholds[this.config.sensitivity] || baseThresholds.medium;
  }

  /**
   * Update audio frame buffer
   */
  private updateAudioFrameBuffer(audioData: Float32Array): void {
    this.audioFrameBuffer.push(new Float32Array(audioData));

    if (this.audioFrameBuffer.length > this.analysisWindowSize) {
      this.audioFrameBuffer.shift();
    }
  }

  /**
   * Extract audio features for analysis
   */
  private extractAudioFeatures(audioData: Float32Array, timestamp: number): AudioFeatures {
    const rmsLevel = this.calculateRMS(audioData);
    const peakLevel = this.calculatePeak(audioData);
    const spectralCentroid = this.calculateSpectralCentroid(audioData);
    const spectralSpread = this.calculateSpectralSpread(audioData, spectralCentroid);
    const zeroCrossingRate = this.calculateZeroCrossingRate(audioData);
    const spectralEntropy = this.calculateSpectralEntropy(audioData);
    const energyVariation = this.calculateEnergyVariation();
    const temporalPattern = this.calculateTemporalPattern();

    return {
      rmsLevel,
      peakLevel,
      spectralCentroid,
      spectralSpread,
      zeroCrossingRate,
      spectralEntropy,
      energyVariation,
      temporalPattern
    };
  }

  /**
   * Calculate RMS level in dBFS
   */
  private calculateRMS(audioData: Float32Array): number {
    let sum = 0;
    for (let i = 0; i < audioData.length; i++) {
      sum += audioData[i] * audioData[i];
    }
    const rms = Math.sqrt(sum / audioData.length);
    return rms > 0 ? 20 * Math.log10(rms) : -100;
  }

  /**
   * Calculate peak level in dBFS
   */
  private calculatePeak(audioData: Float32Array): number {
    let peak = 0;
    for (let i = 0; i < audioData.length; i++) {
      peak = Math.max(peak, Math.abs(audioData[i]));
    }
    return peak > 0 ? 20 * Math.log10(peak) : -100;
  }

  /**
   * Calculate spectral centroid
   */
  private calculateSpectralCentroid(audioData: Float32Array): number {
    const spectrum = this.performFFT(audioData);
    let numerator = 0;
    let denominator = 0;

    for (let i = 0; i < spectrum.length; i++) {
      const frequency = (i * this.sampleRate) / (2 * spectrum.length);
      const magnitude = spectrum[i] * spectrum[i];
      numerator += frequency * magnitude;
      denominator += magnitude;
    }

    return denominator > 0 ? numerator / denominator : 0;
  }

  /**
   * Calculate spectral spread
   */
  private calculateSpectralSpread(audioData: Float32Array, centroid: number): number {
    const spectrum = this.performFFT(audioData);
    let numerator = 0;
    let denominator = 0;

    for (let i = 0; i < spectrum.length; i++) {
      const frequency = (i * this.sampleRate) / (2 * spectrum.length);
      const magnitude = spectrum[i] * spectrum[i];
      numerator += Math.pow(frequency - centroid, 2) * magnitude;
      denominator += magnitude;
    }

    return denominator > 0 ? Math.sqrt(numerator / denominator) : 0;
  }

  /**
   * Calculate zero crossing rate
   */
  private calculateZeroCrossingRate(audioData: Float32Array): number {
    let crossings = 0;

    for (let i = 1; i < audioData.length; i++) {
      if ((audioData[i] >= 0) !== (audioData[i - 1] >= 0)) {
        crossings++;
      }
    }

    return crossings / (audioData.length - 1);
  }

  /**
   * Calculate spectral entropy
   */
  private calculateSpectralEntropy(audioData: Float32Array): number {
    const spectrum = this.performFFT(audioData);
    const totalEnergy = spectrum.reduce((sum, value) => sum + value * value, 0);

    if (totalEnergy === 0) {
      return 0;
    }

    let entropy = 0;
    for (let i = 0; i < spectrum.length; i++) {
      const normalizedEnergy = (spectrum[i] * spectrum[i]) / totalEnergy;
      if (normalizedEnergy > 0) {
        entropy -= normalizedEnergy * Math.log2(normalizedEnergy);
      }
    }

    return entropy;
  }

  /**
   * Calculate energy variation across recent frames
   */
  private calculateEnergyVariation(): number {
    if (this.audioFrameBuffer.length < 2) {
      return 0;
    }

    const energies = this.audioFrameBuffer.map(frame => {
      let sum = 0;
      for (let i = 0; i < frame.length; i++) {
        sum += frame[i] * frame[i];
      }
      return sum / frame.length;
    });

    let variation = 0;
    for (let i = 1; i < energies.length; i++) {
      variation += Math.abs(energies[i] - energies[i - 1]);
    }

    return variation / (energies.length - 1);
  }

  /**
   * Calculate temporal pattern
   */
  private calculateTemporalPattern(): number[] {
    if (this.audioFrameBuffer.length === 0) {
      return [];
    }

    // Simple pattern based on energy distribution over time
    const pattern: number[] = [];
    const windowSize = Math.min(5, this.audioFrameBuffer.length);

    for (let i = 0; i < windowSize; i++) {
      const frame = this.audioFrameBuffer[this.audioFrameBuffer.length - 1 - i];
      let energy = 0;
      for (let j = 0; j < frame.length; j++) {
        energy += frame[j] * frame[j];
      }
      pattern.push(energy / frame.length);
    }

    return pattern;
  }

  /**
   * Simple FFT implementation for spectral analysis
   */
  private performFFT(audioData: Float32Array): Float32Array {
    const N = Math.min(audioData.length, 1024);
    const spectrum = new Float32Array(N / 2);

    for (let k = 0; k < N / 2; k++) {
      let real = 0;
      let imag = 0;

      for (let n = 0; n < N; n++) {
        const angle = -2 * Math.PI * k * n / N;
        real += audioData[n] * Math.cos(angle);
        imag += audioData[n] * Math.sin(angle);
      }

      spectrum[k] = Math.sqrt(real * real + imag * imag);
    }

    return spectrum;
  }

  /**
   * Update detection context with new features
   */
  private updateDetectionContext(features: AudioFeatures): void {
    this.detectionContext.recentFeatures.push(features);

    if (this.detectionContext.recentFeatures.length > 20) {
      this.detectionContext.recentFeatures.shift();
    }
  }

  /**
   * Update baseline with new features
   */
  private updateBaseline(features: AudioFeatures): void {
    this.baselineHistory.push(features);

    // Keep only recent history for baseline
    const maxBaselineHistory = Math.floor((this.config.baselineWindow / 1000) * (this.sampleRate / 1024));
    if (this.baselineHistory.length > maxBaselineHistory) {
      this.baselineHistory.shift();
    }

    // Update baseline statistics
    this.calculateBaselineStatistics();

    // Check if baseline is stable
    if (this.baselineHistory.length >= this.baselineStableThreshold) {
      this.baseline.isStable = true;
      this.isLearningBaseline = false;
    }

    this.baseline.lastUpdated = Date.now();
    this.emit('baseline-updated', this.baseline);
  }

  /**
   * Calculate baseline statistics from history
   */
  private calculateBaselineStatistics(): void {
    if (this.baselineHistory.length === 0) {
      return;
    }

    // RMS level statistics
    const rmsLevels = this.baselineHistory.map(f => f.rmsLevel);
    this.baseline.rmsLevelBaseline.mean = rmsLevels.reduce((a, b) => a + b, 0) / rmsLevels.length;
    this.baseline.rmsLevelBaseline.standardDeviation = this.calculateStandardDeviation(rmsLevels, this.baseline.rmsLevelBaseline.mean);
    this.baseline.rmsLevelBaseline.range = [Math.min(...rmsLevels), Math.max(...rmsLevels)];

    // Spectral statistics
    const centroids = this.baselineHistory.map(f => f.spectralCentroid);
    const spreads = this.baselineHistory.map(f => f.spectralSpread);
    const entropies = this.baselineHistory.map(f => f.spectralEntropy);

    this.baseline.spectralBaseline.centroidMean = centroids.reduce((a, b) => a + b, 0) / centroids.length;
    this.baseline.spectralBaseline.centroidStdDev = this.calculateStandardDeviation(centroids, this.baseline.spectralBaseline.centroidMean);
    this.baseline.spectralBaseline.spreadMean = spreads.reduce((a, b) => a + b, 0) / spreads.length;
    this.baseline.spectralBaseline.spreadStdDev = this.calculateStandardDeviation(spreads, this.baseline.spectralBaseline.spreadMean);
    this.baseline.spectralBaseline.entropyMean = entropies.reduce((a, b) => a + b, 0) / entropies.length;
    this.baseline.spectralBaseline.entropyStdDev = this.calculateStandardDeviation(entropies, this.baseline.spectralBaseline.entropyMean);

    // Temporal statistics
    const zcrs = this.baselineHistory.map(f => f.zeroCrossingRate);
    const energyVariations = this.baselineHistory.map(f => f.energyVariation);

    this.baseline.temporalBaseline.zcr = zcrs.reduce((a, b) => a + b, 0) / zcrs.length;
    this.baseline.temporalBaseline.zcrStdDev = this.calculateStandardDeviation(zcrs, this.baseline.temporalBaseline.zcr);
    this.baseline.temporalBaseline.energyVariation = energyVariations.reduce((a, b) => a + b, 0) / energyVariations.length;

    this.baseline.sampleCount = this.baselineHistory.length;
  }

  /**
   * Calculate standard deviation
   */
  private calculateStandardDeviation(values: number[], mean: number): number {
    if (values.length === 0) {
      return 0;
    }

    const squaredDifferences = values.map(value => Math.pow(value - mean, 2));
    const variance = squaredDifferences.reduce((a, b) => a + b, 0) / values.length;
    return Math.sqrt(variance);
  }

  /**
   * Detect anomalies using all enabled methods
   */
  private detectAnomalies(features: AudioFeatures, timestamp: number): AnomalyDetectionResult[] {
    const anomalies: AnomalyDetectionResult[] = [];

    for (const methodConfig of this.config.detectionMethods) {
      if (!methodConfig.enabled) {
        continue;
      }

      const method = this.detectionMethods.get(methodConfig.type);
      if (!method) {
        continue;
      }

      try {
        const result = method.detect(features, timestamp, method.threshold);
        if (result) {
          // Apply method weight to confidence
          result.confidence *= methodConfig.weight;
          anomalies.push(result);
        }
      } catch (error) {
        console.warn(`Error in ${methodConfig.type} anomaly detection:`, error);
      }
    }

    // Merge and deduplicate similar anomalies
    const mergedAnomalies = this.mergeAnomalies(anomalies);

    // Apply false positive reduction if enabled
    if (this.config.falsePositiveReduction) {
      return this.reduceFalsePositives(mergedAnomalies);
    }

    return mergedAnomalies;
  }

  /**
   * Statistical anomaly detection
   */
  private statisticalAnomalyDetection(features: AudioFeatures, timestamp: number, threshold: number): AnomalyDetectionResult | null {
    // RMS level anomaly
    const rmsDeviation = Math.abs(features.rmsLevel - this.baseline.rmsLevelBaseline.mean) /
                        (this.baseline.rmsLevelBaseline.standardDeviation + 0.001);

    if (rmsDeviation > 3) { // 3-sigma rule
      const confidence = Math.min(1.0, rmsDeviation / 5);

      if (confidence >= threshold) {
        return {
          anomalyType: AudioAnomalyType.SUDDEN_VOLUME_CHANGE,
          severity: this.getSeverityFromConfidence(confidence),
          confidence,
          timestamp,
          description: `Sudden volume change detected (${rmsDeviation.toFixed(2)} σ from baseline)`,
          suggestedAction: 'Check audio input levels and microphone positioning',
          canAutoResolve: true,
          metadata: this.createAnomalyMetadata(features, 'statistical', rmsDeviation)
        };
      }
    }

    return null;
  }

  /**
   * Spectral anomaly detection
   */
  private spectralAnomalyDetection(features: AudioFeatures, timestamp: number, threshold: number): AnomalyDetectionResult | null {
    // Spectral centroid anomaly
    const centroidDeviation = Math.abs(features.spectralCentroid - this.baseline.spectralBaseline.centroidMean) /
                             (this.baseline.spectralBaseline.centroidStdDev + 0.001);

    // Spectral entropy anomaly
    const entropyDeviation = Math.abs(features.spectralEntropy - this.baseline.spectralBaseline.entropyMean) /
                            (this.baseline.spectralBaseline.entropyStdDev + 0.001);

    const maxDeviation = Math.max(centroidDeviation, entropyDeviation);

    if (maxDeviation > 2.5) {
      const confidence = Math.min(1.0, maxDeviation / 4);

      if (confidence >= threshold) {
        let anomalyType = AudioAnomalyType.SPECTRAL_ABNORMALITY;
        let description = 'Spectral abnormality detected';

        if (centroidDeviation > entropyDeviation) {
          anomalyType = AudioAnomalyType.FREQUENCY_ANOMALY;
          description = `Frequency anomaly detected (centroid ${centroidDeviation.toFixed(2)} σ from baseline)`;
        } else {
          description = `Spectral entropy anomaly detected (${entropyDeviation.toFixed(2)} σ from baseline)`;
        }

        return {
          anomalyType,
          severity: this.getSeverityFromConfidence(confidence),
          confidence,
          timestamp,
          description,
          suggestedAction: 'Check for audio interference or equipment malfunction',
          canAutoResolve: false,
          metadata: this.createAnomalyMetadata(features, 'spectral', maxDeviation)
        };
      }
    }

    return null;
  }

  /**
   * Temporal anomaly detection
   */
  private temporalAnomalyDetection(features: AudioFeatures, timestamp: number, threshold: number): AnomalyDetectionResult | null {
    // Zero crossing rate anomaly
    const zcrDeviation = Math.abs(features.zeroCrossingRate - this.baseline.temporalBaseline.zcr) /
                        (this.baseline.temporalBaseline.zcrStdDev + 0.001);

    // Energy variation anomaly
    const energyVarDeviation = Math.abs(features.energyVariation - this.baseline.temporalBaseline.energyVariation) /
                              (this.baseline.temporalBaseline.energyVariation + 0.001);

    const maxDeviation = Math.max(zcrDeviation, energyVarDeviation);

    if (maxDeviation > 2.0) {
      const confidence = Math.min(1.0, maxDeviation / 3);

      if (confidence >= threshold) {
        return {
          anomalyType: AudioAnomalyType.TEMPORAL_DISRUPTION,
          severity: this.getSeverityFromConfidence(confidence),
          confidence,
          timestamp,
          description: `Temporal disruption detected (${maxDeviation.toFixed(2)} × baseline variation)`,
          suggestedAction: 'Check for audio dropouts or processing interruptions',
          canAutoResolve: false,
          metadata: this.createAnomalyMetadata(features, 'temporal', maxDeviation)
        };
      }
    }

    return null;
  }

  /**
   * Pattern-based anomaly detection
   */
  private patternAnomalyDetection(features: AudioFeatures, timestamp: number, threshold: number): AnomalyDetectionResult | null {
    if (this.detectionContext.recentFeatures.length < 5) {
      return null;
    }

    // Look for sudden pattern breaks in recent features
    const recentRmsLevels = this.detectionContext.recentFeatures.slice(-5).map(f => f.rmsLevel);
    const recentVariation = this.calculateStandardDeviation(recentRmsLevels, recentRmsLevels.reduce((a, b) => a + b, 0) / recentRmsLevels.length);

    // Check if current variation is much higher than baseline
    const variationRatio = recentVariation / (this.baseline.temporalBaseline.energyVariation + 0.001);

    if (variationRatio > 3.0) {
      const confidence = Math.min(1.0, variationRatio / 5);

      if (confidence >= threshold) {
        return {
          anomalyType: AudioAnomalyType.PATTERN_BREAK,
          severity: this.getSeverityFromConfidence(confidence),
          confidence,
          timestamp,
          description: `Audio pattern break detected (${variationRatio.toFixed(2)} × baseline pattern)`,
          suggestedAction: 'Check audio source stability and connection',
          canAutoResolve: false,
          metadata: this.createAnomalyMetadata(features, 'pattern', variationRatio)
        };
      }
    }

    return null;
  }

  /**
   * Create anomaly metadata
   */
  private createAnomalyMetadata(features: AudioFeatures, detectionMethod: string, baselineDeviation: number): AnomalyMetadata {
    return {
      detectionMethod,
      baselineDeviation,
      affectedChannels: [0], // Assuming mono for simplicity
      contextualFactors: [...this.detectionContext.environmentalFactors],
      relatedAnomalies: [],
      audioFeatures: {
        rmsLevel: features.rmsLevel,
        peakLevel: features.peakLevel,
        spectralCentroid: features.spectralCentroid,
        spectralSpread: features.spectralSpread,
        zeroCrossingRate: features.zeroCrossingRate,
        spectralEntropy: features.spectralEntropy
      }
    };
  }

  /**
   * Get severity from confidence score
   */
  private getSeverityFromConfidence(confidence: number): 'low' | 'medium' | 'high' | 'critical' {
    if (confidence >= 0.9) return 'critical';
    if (confidence >= 0.75) return 'high';
    if (confidence >= 0.5) return 'medium';
    return 'low';
  }

  /**
   * Merge similar anomalies to reduce duplicates
   */
  private mergeAnomalies(anomalies: AnomalyDetectionResult[]): AnomalyDetectionResult[] {
    if (anomalies.length <= 1) {
      return anomalies;
    }

    const merged: AnomalyDetectionResult[] = [];
    const processed = new Set<number>();

    for (let i = 0; i < anomalies.length; i++) {
      if (processed.has(i)) continue;

      const current = anomalies[i];
      const similar: AnomalyDetectionResult[] = [current];

      // Find similar anomalies within time window
      for (let j = i + 1; j < anomalies.length; j++) {
        if (processed.has(j)) continue;

        const other = anomalies[j];
        if (Math.abs(other.timestamp - current.timestamp) < 1000 && // Within 1 second
            this.areAnomaliesSimilar(current, other)) {
          similar.push(other);
          processed.add(j);
        }
      }

      // Merge similar anomalies
      if (similar.length > 1) {
        const mergedAnomaly = this.mergeAnomalyGroup(similar);
        merged.push(mergedAnomaly);
      } else {
        merged.push(current);
      }

      processed.add(i);
    }

    return merged;
  }

  /**
   * Check if two anomalies are similar
   */
  private areAnomaliesSimilar(a: AnomalyDetectionResult, b: AnomalyDetectionResult): boolean {
    return a.anomalyType === b.anomalyType ||
           (a.severity === b.severity && Math.abs(a.confidence - b.confidence) < 0.2);
  }

  /**
   * Merge a group of similar anomalies
   */
  private mergeAnomalyGroup(anomalies: AnomalyDetectionResult[]): AnomalyDetectionResult {
    const primary = anomalies[0];
    const avgConfidence = anomalies.reduce((sum, a) => sum + a.confidence, 0) / anomalies.length;

    return {
      ...primary,
      confidence: avgConfidence,
      description: `${primary.description} (detected by ${anomalies.length} methods)`,
      metadata: {
        ...primary.metadata,
        relatedAnomalies: anomalies.slice(1).map((_, idx) => `merged_${idx}`)
      }
    };
  }

  /**
   * Reduce false positives through contextual analysis
   */
  private reduceFalsePositives(anomalies: AnomalyDetectionResult[]): AnomalyDetectionResult[] {
    if (!this.config.contextualAnalysis) {
      return anomalies;
    }

    return anomalies.filter(anomaly => {
      // Skip low confidence anomalies that might be false positives
      if (anomaly.confidence < 0.6 && anomaly.severity === 'low') {
        return false;
      }

      // Check if this type of anomaly was recently detected (might be ongoing)
      const recentSimilar = this.detectionContext.recentAnomalies.filter(recent =>
        recent.anomalyType === anomaly.anomalyType &&
        Math.abs(recent.timestamp - anomaly.timestamp) < 5000 // Within 5 seconds
      );

      if (recentSimilar.length > 3) {
        // Too many recent similar anomalies, might be false positive
        return false;
      }

      return true;
    });
  }

  /**
   * Process detected anomaly
   */
  private processDetectedAnomaly(anomaly: AnomalyDetectionResult): void {
    // Add to history
    this.anomalyHistory.push(anomaly);
    if (this.anomalyHistory.length > this.maxHistorySize) {
      this.anomalyHistory.shift();
    }

    // Add to recent anomalies in context
    this.detectionContext.recentAnomalies.push(anomaly);
    if (this.detectionContext.recentAnomalies.length > 10) {
      this.detectionContext.recentAnomalies.shift();
    }

    // Emit events
    this.emit('anomaly-detected', anomaly);

    // Convert to problem detection result for integration with existing system
    if (anomaly.severity === 'high' || anomaly.severity === 'critical') {
      const problemResult: ProblemDetectionResult = {
        problem: AudioProblem.AUDIO_ANOMALY,
        severity: anomaly.severity,
        confidence: Math.round(anomaly.confidence * 100),
        suggestedAction: anomaly.suggestedAction || 'Check audio system for issues',
        autoFixAvailable: anomaly.canAutoResolve
      };

      this.emit('problem-detected', problemResult);
    }
  }

  /**
   * Update statistics
   */
  private updateStats(): void {
    this.stats.totalAnomaliesDetected = this.anomalyHistory.length;
    this.stats.baselineStability = this.baseline.isStable ? 100 :
      Math.min(100, (this.baseline.sampleCount / this.baselineStableThreshold) * 100);
    this.stats.isLearning = this.isLearningBaseline;
    this.stats.adaptationProgress = this.stats.baselineStability;

    if (this.anomalyHistory.length > 0) {
      this.stats.lastAnomalyDetected = this.anomalyHistory[this.anomalyHistory.length - 1].timestamp;
      this.stats.averageConfidence = this.anomalyHistory.reduce((sum, a) => sum + a.confidence, 0) / this.anomalyHistory.length;

      // Update anomalies by type
      this.stats.anomaliesByType.clear();
      for (const anomaly of this.anomalyHistory) {
        const current = this.stats.anomaliesByType.get(anomaly.anomalyType) || 0;
        this.stats.anomaliesByType.set(anomaly.anomalyType, current + 1);
      }
    }

    this.emit('stats-updated', this.stats);
  }

  /**
   * Reset detection state
   */
  private resetDetectionState(): void {
    this.audioFrameBuffer = [];
    this.detectionContext.recentFeatures = [];
    this.detectionContext.recentAnomalies = [];
  }
}