/**
 * Language Detection Service (AI-004)
 * Implements automatic spoken language detection for transcription
 * Based on AUDIO_PROCESSING.md specifications
 */

import { EventEmitter } from 'events';
import {
  AudioBuffer,
  TranscriptionSegment,
  VoiceProfile
} from './types';

export interface LanguageDetectionConfig {
  enabled: boolean;
  detectionThreshold: number; // Minimum confidence required (0.0-1.0)
  analysisWindowDuration: number; // ms - audio buffer duration for analysis (default: 3000ms)
  minAnalysisSamples: number; // Minimum audio samples before detection
  supportedLanguages: string[]; // List of supported language codes
  fallbackLanguage: string; // Default language if detection fails
  adaptiveDetection: boolean; // Learn from user corrections
  confidenceBoostFactor: number; // Factor to boost confidence for familiar languages
  historyWeight: number; // Weight given to previously detected languages (0.0-1.0)
}

export interface LanguageDetectionResult {
  language: string; // ISO 639-1 language code (e.g., 'en', 'es', 'fr')
  confidence: number; // Detection confidence (0.0-1.0)
  alternativeLanguages: LanguageAlternative[]; // Other possible languages
  detectionMethod: 'spectral' | 'phonetic' | 'hybrid' | 'historical';
  audioFeatures: AudioLanguageFeatures;
  processingTime: number; // ms taken for detection
  sampleCount: number; // Number of audio samples analyzed
}

export interface LanguageAlternative {
  language: string;
  confidence: number;
  score: number; // Raw detection score
}

export interface AudioLanguageFeatures {
  spectralCentroid: number; // Hz - center frequency of speech
  formantFrequencies: number[]; // Hz - detected formant frequencies
  fundamentalFrequency: number; // Hz - detected F0
  rhythmPattern: number[]; // Temporal rhythm characteristics
  phonemeDistribution: Map<string, number>; // Detected phoneme patterns
  energyDistribution: number[]; // Energy distribution across frequency bands
  speechRate: number; // Estimated syllables per second
}

export interface LanguageStats {
  totalDetections: number;
  correctDetections: number; // Based on user feedback
  accuracyRate: number; // Percentage (0-100)
  averageConfidence: number;
  languageDistribution: Map<string, number>; // Language usage statistics
  averageProcessingTime: number; // ms
  adaptationProgress: number; // Learning progress (0-100)
  isAdapting: boolean;
}

export interface LanguageAdaptationData {
  language: string;
  voiceCharacteristics: VoiceProfile;
  confirmationCount: number;
  lastConfirmed: number; // Timestamp
  adaptationScore: number; // 0.0-1.0
}

export class LanguageDetectionService extends EventEmitter {
  private config: LanguageDetectionConfig;
  private isInitialized = false;
  private stats: LanguageStats;
  private detectionHistory: LanguageDetectionResult[] = [];
  private audioBuffer: Float32Array[] = [];
  private bufferDuration = 0; // Current buffer duration in ms
  private adaptationData: Map<string, LanguageAdaptationData> = new Map();
  private languageProfiles: Map<string, AudioLanguageFeatures> = new Map();
  private sessionStartTime: number;

  // Language-specific acoustic characteristics
  private readonly LANGUAGE_CHARACTERISTICS = new Map([
    ['en', { formantRange: [500, 1500, 2500], rhythmPattern: 'stress-timed', spectralCenter: 1200 }],
    ['es', { formantRange: [400, 1400, 2300], rhythmPattern: 'syllable-timed', spectralCenter: 1100 }],
    ['fr', { formantRange: [450, 1350, 2200], rhythmPattern: 'syllable-timed', spectralCenter: 1050 }],
    ['de', { formantRange: [550, 1600, 2600], rhythmPattern: 'stress-timed', spectralCenter: 1300 }],
    ['it', { formantRange: [400, 1300, 2200], rhythmPattern: 'syllable-timed', spectralCenter: 1000 }],
    ['pt', { formantRange: [450, 1350, 2250], rhythmPattern: 'syllable-timed', spectralCenter: 1080 }],
    ['ru', { formantRange: [500, 1400, 2400], rhythmPattern: 'stress-timed', spectralCenter: 1150 }],
    ['zh', { formantRange: [400, 1200, 2000], rhythmPattern: 'tone-based', spectralCenter: 950 }],
    ['ja', { formantRange: [350, 1100, 1900], rhythmPattern: 'mora-timed', spectralCenter: 900 }],
    ['ar', { formantRange: [500, 1300, 2100], rhythmPattern: 'stress-timed', spectralCenter: 1050 }]
  ]);

  constructor(config: Partial<LanguageDetectionConfig> = {}) {
    super();

    this.config = {
      enabled: true,
      detectionThreshold: 0.6,
      analysisWindowDuration: 3000, // 3 seconds
      minAnalysisSamples: 16000, // ~1 second at 16kHz
      supportedLanguages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'ru', 'zh', 'ja', 'ar'],
      fallbackLanguage: 'en',
      adaptiveDetection: true,
      confidenceBoostFactor: 1.2,
      historyWeight: 0.3,
      ...config
    };

    this.stats = {
      totalDetections: 0,
      correctDetections: 0,
      accuracyRate: 0,
      averageConfidence: 0,
      languageDistribution: new Map(),
      averageProcessingTime: 0,
      adaptationProgress: 0,
      isAdapting: false
    };

    this.sessionStartTime = Date.now();
    this.initializeLanguageProfiles();
  }

  /**
   * Initialize language profiles with default characteristics
   */
  private initializeLanguageProfiles(): void {
    for (const [lang, characteristics] of this.LANGUAGE_CHARACTERISTICS) {
      const profile: AudioLanguageFeatures = {
        spectralCentroid: characteristics.spectralCenter,
        formantFrequencies: characteristics.formantRange,
        fundamentalFrequency: 150, // Default F0
        rhythmPattern: this.generateRhythmPattern(characteristics.rhythmPattern),
        phonemeDistribution: new Map(),
        energyDistribution: this.generateEnergyDistribution(lang),
        speechRate: this.getExpectedSpeechRate(lang)
      };
      this.languageProfiles.set(lang, profile);
    }
  }

  /**
   * Generate rhythm pattern based on language type
   */
  private generateRhythmPattern(rhythmType: string): number[] {
    switch (rhythmType) {
      case 'stress-timed':
        return [1.0, 0.6, 0.8, 0.4, 1.0, 0.5]; // Irregular stress pattern
      case 'syllable-timed':
        return [0.8, 0.8, 0.8, 0.8, 0.8, 0.8]; // Regular syllable timing
      case 'mora-timed':
        return [0.7, 0.7, 0.9, 0.7, 0.7, 0.9]; // Mora-based timing
      case 'tone-based':
        return [0.9, 0.6, 1.0, 0.7, 0.8, 0.9]; // Tonal variations
      default:
        return [0.8, 0.8, 0.8, 0.8, 0.8, 0.8];
    }
  }

  /**
   * Generate energy distribution for language
   */
  private generateEnergyDistribution(language: string): number[] {
    // 8-band energy distribution (125Hz to 8kHz)
    const distributions = new Map([
      ['en', [0.1, 0.15, 0.2, 0.25, 0.15, 0.1, 0.04, 0.01]],
      ['es', [0.12, 0.18, 0.22, 0.20, 0.15, 0.1, 0.02, 0.01]],
      ['fr', [0.08, 0.12, 0.25, 0.25, 0.18, 0.1, 0.02, 0.00]],
      ['de', [0.1, 0.14, 0.18, 0.24, 0.18, 0.12, 0.03, 0.01]],
      ['zh', [0.15, 0.20, 0.25, 0.20, 0.12, 0.06, 0.02, 0.00]]
    ]);

    return distributions.get(language) || distributions.get('en')!;
  }

  /**
   * Get expected speech rate for language
   */
  private getExpectedSpeechRate(language: string): number {
    const speechRates = new Map([
      ['en', 4.5], // syllables per second
      ['es', 5.8],
      ['fr', 5.0],
      ['de', 4.2],
      ['it', 5.5],
      ['pt', 5.2],
      ['ru', 4.8],
      ['zh', 3.8],
      ['ja', 4.0],
      ['ar', 4.6]
    ]);

    return speechRates.get(language) || 4.5;
  }

  /**
   * Initialize the language detection service
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      console.log('Initializing language detection service...');

      // Load any saved adaptation data
      await this.loadAdaptationData();

      // Initialize language profiles
      this.initializeLanguageProfiles();

      this.isInitialized = true;
      console.log('Language detection service initialized');
      this.emit('initialized');

    } catch (error) {
      console.error('Failed to initialize language detection service:', error);
      this.emit('error', error);
      throw error;
    }
  }

  /**
   * Process audio buffer for language detection
   */
  async processAudioBuffer(audioBuffer: AudioBuffer): Promise<void> {
    if (!this.config.enabled || !this.isInitialized) {
      return;
    }

    try {
      // Add audio data to buffer
      this.audioBuffer.push(audioBuffer.data);
      this.bufferDuration += (audioBuffer.frameCount / audioBuffer.sampleRate) * 1000;

      // Check if we have enough audio for analysis
      if (this.bufferDuration >= this.config.analysisWindowDuration) {
        await this.performLanguageDetection();
      }

    } catch (error) {
      console.error('Error processing audio buffer for language detection:', error);
      this.emit('error', error);
    }
  }

  /**
   * Process transcription segment for language confirmation/correction
   */
  async processTranscriptionSegment(segment: TranscriptionSegment): Promise<void> {
    if (!this.config.enabled || !segment.text.trim()) {
      return;
    }

    try {
      // Use transcription text to validate language detection
      const textBasedLanguage = await this.detectLanguageFromText(segment.text);

      // Compare with audio-based detection
      const recentDetection = this.getRecentDetection();

      if (recentDetection && textBasedLanguage.language !== recentDetection.language) {
        // Potential language detection correction
        this.emit('language-mismatch', {
          audioDetected: recentDetection.language,
          textSuggested: textBasedLanguage.language,
          segment,
          confidence: textBasedLanguage.confidence
        });
      }

      // Update adaptation data
      if (this.config.adaptiveDetection && recentDetection) {
        await this.updateAdaptationData(recentDetection.language, segment);
      }

    } catch (error) {
      console.error('Error processing transcription segment for language detection:', error);
      this.emit('error', error);
    }
  }

  /**
   * Perform language detection on accumulated audio buffer
   */
  private async performLanguageDetection(): Promise<void> {
    const startTime = Date.now();

    try {
      // Concatenate audio buffers
      const totalLength = this.audioBuffer.reduce((sum, buffer) => sum + buffer.length, 0);

      if (totalLength < this.config.minAnalysisSamples) {
        return; // Not enough audio samples
      }

      const combinedBuffer = new Float32Array(totalLength);
      let offset = 0;

      for (const buffer of this.audioBuffer) {
        combinedBuffer.set(buffer, offset);
        offset += buffer.length;
      }

      // Extract audio features
      const audioFeatures = await this.extractAudioFeatures(combinedBuffer);

      // Perform language classification
      const detectionResult = await this.classifyLanguage(audioFeatures);

      const processingTime = Date.now() - startTime;
      detectionResult.processingTime = processingTime;
      detectionResult.sampleCount = totalLength;

      // Apply confidence threshold
      if (detectionResult.confidence >= this.config.detectionThreshold) {
        // Update statistics
        this.updateDetectionStats(detectionResult);

        // Add to history
        this.addToHistory(detectionResult);

        // Emit detection result
        this.emit('language-detected', detectionResult);
        console.log(`Language detected: ${detectionResult.language} (confidence: ${detectionResult.confidence.toFixed(2)})`);
      } else {
        // Low confidence - use fallback
        const fallbackResult: LanguageDetectionResult = {
          ...detectionResult,
          language: this.config.fallbackLanguage,
          confidence: 0.5,
          detectionMethod: 'historical'
        };

        this.emit('language-detected', fallbackResult);
        console.log(`Language detection confidence too low, using fallback: ${this.config.fallbackLanguage}`);
      }

      // Clear processed buffer
      this.audioBuffer = [];
      this.bufferDuration = 0;

    } catch (error) {
      console.error('Error during language detection:', error);
      this.emit('error', error);
    }
  }

  /**
   * Extract audio features for language classification
   */
  private async extractAudioFeatures(audioData: Float32Array): Promise<AudioLanguageFeatures> {
    const sampleRate = 16000; // Assume 16kHz for processing

    // Calculate spectral centroid
    const spectralCentroid = this.calculateSpectralCentroid(audioData, sampleRate);

    // Estimate formant frequencies
    const formantFrequencies = this.estimateFormants(audioData, sampleRate);

    // Calculate fundamental frequency (F0)
    const fundamentalFrequency = this.calculateF0(audioData, sampleRate);

    // Analyze rhythm patterns
    const rhythmPattern = this.analyzeRhythmPattern(audioData, sampleRate);

    // Analyze phoneme distribution (simplified)
    const phonemeDistribution = this.analyzePhonemeDistribution(audioData);

    // Calculate energy distribution across frequency bands
    const energyDistribution = this.calculateEnergyDistribution(audioData, sampleRate);

    // Estimate speech rate
    const speechRate = this.estimateSpeechRate(audioData, sampleRate);

    return {
      spectralCentroid,
      formantFrequencies,
      fundamentalFrequency,
      rhythmPattern,
      phonemeDistribution,
      energyDistribution,
      speechRate
    };
  }

  /**
   * Calculate spectral centroid
   */
  private calculateSpectralCentroid(audioData: Float32Array, sampleRate: number): number {
    const fftSize = 1024;
    const numFrames = Math.floor(audioData.length / (fftSize / 2));
    let totalCentroid = 0;
    let frameCount = 0;

    for (let i = 0; i < numFrames; i++) {
      const frameStart = i * (fftSize / 2);
      const frameData = audioData.slice(frameStart, frameStart + fftSize);

      // Simple spectral centroid calculation (would use FFT in production)
      let weightedSum = 0;
      let magnitudeSum = 0;

      for (let j = 1; j < frameData.length / 2; j++) {
        const frequency = (j * sampleRate) / fftSize;
        const magnitude = Math.abs(frameData[j]);
        weightedSum += frequency * magnitude;
        magnitudeSum += magnitude;
      }

      if (magnitudeSum > 0) {
        totalCentroid += weightedSum / magnitudeSum;
        frameCount++;
      }
    }

    return frameCount > 0 ? totalCentroid / frameCount : 1000;
  }

  /**
   * Estimate formant frequencies
   */
  private estimateFormants(audioData: Float32Array, sampleRate: number): number[] {
    // Simplified formant estimation
    // In production, this would use linear prediction or spectral peak picking
    const spectralCentroid = this.calculateSpectralCentroid(audioData, sampleRate);

    // Estimate based on spectral characteristics
    const f1 = Math.max(300, spectralCentroid * 0.4);
    const f2 = Math.max(800, spectralCentroid * 1.2);
    const f3 = Math.max(1500, spectralCentroid * 2.0);

    return [f1, f2, f3];
  }

  /**
   * Calculate fundamental frequency (F0)
   */
  private calculateF0(audioData: Float32Array, sampleRate: number): number {
    // Simplified autocorrelation-based F0 estimation
    const minPeriod = Math.floor(sampleRate / 400); // 400 Hz max
    const maxPeriod = Math.floor(sampleRate / 80);  // 80 Hz min

    let maxCorrelation = 0;
    let bestPeriod = minPeriod;

    for (let period = minPeriod; period <= maxPeriod; period++) {
      let correlation = 0;
      const samples = Math.min(audioData.length - period, 1024);

      for (let i = 0; i < samples; i++) {
        correlation += audioData[i] * audioData[i + period];
      }

      if (correlation > maxCorrelation) {
        maxCorrelation = correlation;
        bestPeriod = period;
      }
    }

    return sampleRate / bestPeriod;
  }

  /**
   * Analyze rhythm patterns
   */
  private analyzeRhythmPattern(audioData: Float32Array, sampleRate: number): number[] {
    const windowSize = Math.floor(sampleRate * 0.1); // 100ms windows
    const numWindows = Math.floor(audioData.length / windowSize);
    const energyPattern: number[] = [];

    for (let i = 0; i < numWindows; i++) {
      const windowStart = i * windowSize;
      const windowData = audioData.slice(windowStart, windowStart + windowSize);

      let energy = 0;
      for (let j = 0; j < windowData.length; j++) {
        energy += windowData[j] * windowData[j];
      }

      energyPattern.push(Math.sqrt(energy / windowData.length));
    }

    // Normalize pattern
    const maxEnergy = Math.max(...energyPattern);
    return energyPattern.map(e => maxEnergy > 0 ? e / maxEnergy : 0);
  }

  /**
   * Analyze phoneme distribution (simplified)
   */
  private analyzePhonemeDistribution(audioData: Float32Array): Map<string, number> {
    // Simplified phoneme detection based on spectral characteristics
    // In production, this would use more sophisticated acoustic modeling
    const distribution = new Map<string, number>();

    // Basic vowel/consonant detection based on energy patterns
    const windowSize = 512;
    const numWindows = Math.floor(audioData.length / windowSize);

    let vowelCount = 0;
    let consonantCount = 0;

    for (let i = 0; i < numWindows; i++) {
      const windowStart = i * windowSize;
      const windowData = audioData.slice(windowStart, windowStart + windowSize);

      const energy = this.calculateWindowEnergy(windowData);
      const spectralFlux = this.calculateSpectralFlux(windowData);

      // Simple classification based on energy and spectral characteristics
      if (energy > 0.01 && spectralFlux < 0.5) {
        vowelCount++;
      } else if (energy > 0.005) {
        consonantCount++;
      }
    }

    const total = vowelCount + consonantCount;
    if (total > 0) {
      distribution.set('vowels', vowelCount / total);
      distribution.set('consonants', consonantCount / total);
    }

    return distribution;
  }

  /**
   * Calculate energy distribution across frequency bands
   */
  private calculateEnergyDistribution(audioData: Float32Array, sampleRate: number): number[] {
    // 8-band energy distribution
    const bands = [125, 250, 500, 1000, 2000, 4000, 8000];
    const distribution: number[] = new Array(bands.length).fill(0);
    const windowSize = 1024;
    const numWindows = Math.floor(audioData.length / windowSize);

    for (let i = 0; i < numWindows; i++) {
      const windowStart = i * windowSize;
      const windowData = audioData.slice(windowStart, windowStart + windowSize);

      // Calculate energy in each band (simplified)
      for (let band = 0; band < bands.length; band++) {
        const bandEnergy = this.calculateBandEnergy(windowData, bands[band], sampleRate);
        distribution[band] += bandEnergy;
      }
    }

    // Normalize
    const totalEnergy = distribution.reduce((sum, energy) => sum + energy, 0);
    return distribution.map(energy => totalEnergy > 0 ? energy / totalEnergy : 0);
  }

  /**
   * Estimate speech rate
   */
  private estimateSpeechRate(audioData: Float32Array, sampleRate: number): number {
    // Estimate syllables per second based on energy envelope
    const energyPattern = this.analyzeRhythmPattern(audioData, sampleRate);
    const duration = audioData.length / sampleRate;

    // Count peaks in energy pattern (simplified syllable detection)
    let peakCount = 0;
    const threshold = 0.3;

    for (let i = 1; i < energyPattern.length - 1; i++) {
      if (energyPattern[i] > threshold &&
          energyPattern[i] > energyPattern[i-1] &&
          energyPattern[i] > energyPattern[i+1]) {
        peakCount++;
      }
    }

    return duration > 0 ? peakCount / duration : 0;
  }

  /**
   * Calculate window energy
   */
  private calculateWindowEnergy(windowData: Float32Array): number {
    let energy = 0;
    for (let i = 0; i < windowData.length; i++) {
      energy += windowData[i] * windowData[i];
    }
    return Math.sqrt(energy / windowData.length);
  }

  /**
   * Calculate spectral flux
   */
  private calculateSpectralFlux(windowData: Float32Array): number {
    // Simplified spectral flux calculation
    let flux = 0;
    for (let i = 1; i < windowData.length; i++) {
      const diff = Math.abs(windowData[i] - windowData[i-1]);
      flux += diff;
    }
    return flux / windowData.length;
  }

  /**
   * Calculate energy in frequency band
   */
  private calculateBandEnergy(windowData: Float32Array, centerFreq: number, sampleRate: number): number {
    // Simplified band energy calculation
    // In production, this would use proper frequency domain analysis
    const normalizedFreq = centerFreq / (sampleRate / 2);
    const bandWidth = 0.1; // 10% bandwidth

    let energy = 0;
    const startIdx = Math.floor((normalizedFreq - bandWidth/2) * windowData.length);
    const endIdx = Math.floor((normalizedFreq + bandWidth/2) * windowData.length);

    for (let i = Math.max(0, startIdx); i < Math.min(windowData.length, endIdx); i++) {
      energy += windowData[i] * windowData[i];
    }

    return energy;
  }

  /**
   * Classify language based on extracted features
   */
  private async classifyLanguage(features: AudioLanguageFeatures): Promise<LanguageDetectionResult> {
    const scores = new Map<string, number>();
    const alternatives: LanguageAlternative[] = [];

    // Score each supported language
    for (const language of this.config.supportedLanguages) {
      const profile = this.languageProfiles.get(language);
      if (!profile) continue;

      let score = 0;

      // Spectral centroid matching (30% weight)
      const spectralScore = 1 - Math.abs(features.spectralCentroid - profile.spectralCentroid) / 2000;
      score += Math.max(0, spectralScore) * 0.3;

      // Formant frequency matching (25% weight)
      const formantScore = this.calculateFormantScore(features.formantFrequencies, profile.formantFrequencies);
      score += formantScore * 0.25;

      // Speech rate matching (20% weight)
      const rateScore = 1 - Math.abs(features.speechRate - profile.speechRate) / 3;
      score += Math.max(0, rateScore) * 0.2;

      // Energy distribution matching (15% weight)
      const energyScore = this.calculateEnergyScore(features.energyDistribution, profile.energyDistribution);
      score += energyScore * 0.15;

      // Rhythm pattern matching (10% weight)
      const rhythmScore = this.calculateRhythmScore(features.rhythmPattern, profile.rhythmPattern);
      score += rhythmScore * 0.1;

      scores.set(language, score);
    }

    // Apply historical weighting
    const historicalBoost = this.applyHistoricalWeighting(scores);

    // Apply adaptation boost
    const adaptationBoost = this.applyAdaptationBoost(scores);

    // Find best match
    let bestLanguage = this.config.fallbackLanguage;
    let bestScore = 0;

    for (const [language, score] of scores) {
      const adjustedScore = score + (historicalBoost.get(language) || 0) + (adaptationBoost.get(language) || 0);

      alternatives.push({
        language,
        confidence: Math.min(1, adjustedScore),
        score: adjustedScore
      });

      if (adjustedScore > bestScore) {
        bestScore = adjustedScore;
        bestLanguage = language;
      }
    }

    // Sort alternatives by confidence
    alternatives.sort((a, b) => b.confidence - a.confidence);

    const confidence = Math.min(1, bestScore);
    const detectionMethod = this.determineDetectionMethod(bestScore, historicalBoost.get(bestLanguage) || 0);

    return {
      language: bestLanguage,
      confidence,
      alternativeLanguages: alternatives.slice(0, 3), // Top 3 alternatives
      detectionMethod,
      audioFeatures: features,
      processingTime: 0, // Will be set by caller
      sampleCount: 0 // Will be set by caller
    };
  }

  /**
   * Calculate formant score
   */
  private calculateFormantScore(detected: number[], reference: number[]): number {
    if (detected.length === 0 || reference.length === 0) return 0;

    let totalScore = 0;
    const minLength = Math.min(detected.length, reference.length);

    for (let i = 0; i < minLength; i++) {
      const diff = Math.abs(detected[i] - reference[i]);
      const maxExpectedDiff = reference[i] * 0.3; // 30% tolerance
      const score = Math.max(0, 1 - diff / maxExpectedDiff);
      totalScore += score;
    }

    return totalScore / minLength;
  }

  /**
   * Calculate energy distribution score
   */
  private calculateEnergyScore(detected: number[], reference: number[]): number {
    if (detected.length !== reference.length) return 0;

    let similarity = 0;
    for (let i = 0; i < detected.length; i++) {
      const diff = Math.abs(detected[i] - reference[i]);
      similarity += 1 - diff;
    }

    return Math.max(0, similarity / detected.length);
  }

  /**
   * Calculate rhythm pattern score
   */
  private calculateRhythmScore(detected: number[], reference: number[]): number {
    if (detected.length === 0 || reference.length === 0) return 0;

    // Calculate correlation between rhythm patterns
    const minLength = Math.min(detected.length, reference.length);
    let correlation = 0;

    for (let i = 0; i < minLength; i++) {
      correlation += detected[i] * reference[i];
    }

    return Math.max(0, correlation / minLength);
  }

  /**
   * Apply historical weighting based on recent detections
   */
  private applyHistoricalWeighting(scores: Map<string, number>): Map<string, number> {
    const boost = new Map<string, number>();

    if (this.detectionHistory.length === 0) return boost;

    // Get recent detections (last 10)
    const recentDetections = this.detectionHistory.slice(-10);
    const languageCounts = new Map<string, number>();

    for (const detection of recentDetections) {
      const count = languageCounts.get(detection.language) || 0;
      languageCounts.set(detection.language, count + 1);
    }

    // Apply boost based on frequency
    for (const [language, count] of languageCounts) {
      const frequency = count / recentDetections.length;
      boost.set(language, frequency * this.config.historyWeight);
    }

    return boost;
  }

  /**
   * Apply adaptation boost based on learned characteristics
   */
  private applyAdaptationBoost(scores: Map<string, number>): Map<string, number> {
    const boost = new Map<string, number>();

    for (const [language, adaptationData] of this.adaptationData) {
      if (adaptationData.confirmationCount > 2) {
        const boostFactor = Math.min(0.2, adaptationData.adaptationScore * this.config.confidenceBoostFactor);
        boost.set(language, boostFactor);
      }
    }

    return boost;
  }

  /**
   * Determine detection method used
   */
  private determineDetectionMethod(score: number, historicalBoost: number): LanguageDetectionResult['detectionMethod'] {
    if (historicalBoost > 0.1) return 'historical';
    if (score > 0.8) return 'spectral';
    if (score > 0.6) return 'phonetic';
    return 'hybrid';
  }

  /**
   * Detect language from transcription text (as validation)
   */
  private async detectLanguageFromText(text: string): Promise<{language: string, confidence: number}> {
    // Simple text-based language detection using character patterns
    // In production, this could use a proper text language detection library

    const patterns = new Map([
      ['en', /^[a-zA-Z\s.,!?'"()-]+$/],
      ['es', /[ñáéíóúü]/],
      ['fr', /[àâäéèêëïîôùûüÿç]/],
      ['de', /[äöüßẞ]/],
      ['it', /[àèéìíîòóù]/],
      ['pt', /[ãâêôõç]/],
      ['ru', /[а-яёА-ЯЁ]/],
      ['zh', /[\u4e00-\u9fff]/],
      ['ja', /[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf]/],
      ['ar', /[\u0600-\u06ff]/]
    ]);

    let bestMatch = this.config.fallbackLanguage;
    let bestScore = 0;

    for (const [language, pattern] of patterns) {
      const matches = text.match(pattern);
      if (matches) {
        const score = matches.join('').length / text.length;
        if (score > bestScore) {
          bestScore = score;
          bestMatch = language;
        }
      }
    }

    return {
      language: bestMatch,
      confidence: Math.min(1, bestScore * 1.2)
    };
  }

  /**
   * Get most recent detection result
   */
  private getRecentDetection(): LanguageDetectionResult | null {
    return this.detectionHistory.length > 0 ?
      this.detectionHistory[this.detectionHistory.length - 1] : null;
  }

  /**
   * Add detection result to history
   */
  private addToHistory(result: LanguageDetectionResult): void {
    this.detectionHistory.push(result);

    // Limit history size
    if (this.detectionHistory.length > 100) {
      this.detectionHistory = this.detectionHistory.slice(-50);
    }
  }

  /**
   * Update detection statistics
   */
  private updateDetectionStats(result: LanguageDetectionResult): void {
    this.stats.totalDetections++;

    // Update average confidence
    const totalConfidence = this.stats.averageConfidence * (this.stats.totalDetections - 1) + result.confidence;
    this.stats.averageConfidence = totalConfidence / this.stats.totalDetections;

    // Update language distribution
    const count = this.stats.languageDistribution.get(result.language) || 0;
    this.stats.languageDistribution.set(result.language, count + 1);

    // Update average processing time
    const totalTime = this.stats.averageProcessingTime * (this.stats.totalDetections - 1) + result.processingTime;
    this.stats.averageProcessingTime = totalTime / this.stats.totalDetections;

    // Calculate accuracy rate (based on user confirmations)
    this.stats.accuracyRate = this.stats.totalDetections > 0 ?
      (this.stats.correctDetections / this.stats.totalDetections) * 100 : 0;

    this.emit('stats-updated', this.stats);
  }

  /**
   * Update adaptation data
   */
  private async updateAdaptationData(language: string, segment: TranscriptionSegment): Promise<void> {
    let adaptationData = this.adaptationData.get(language);

    if (!adaptationData) {
      adaptationData = {
        language,
        voiceCharacteristics: {
          fundamentalFreq: 150,
          formantFrequencies: [500, 1500, 2500],
          spectralEnvelope: new Float32Array(512),
          temporalPatterns: new Float32Array(100),
          energyProfile: 0.1,
          lastUpdated: Date.now()
        },
        confirmationCount: 0,
        lastConfirmed: Date.now(),
        adaptationScore: 0.1
      };
    }

    // Update confirmation count and timestamp
    adaptationData.confirmationCount++;
    adaptationData.lastConfirmed = Date.now();

    // Update adaptation score
    adaptationData.adaptationScore = Math.min(1.0,
      adaptationData.confirmationCount * 0.1 +
      Math.min(segment.confidence, 0.5)
    );

    this.adaptationData.set(language, adaptationData);

    // Update adaptation progress
    const totalConfirmations = Array.from(this.adaptationData.values())
      .reduce((sum, data) => sum + data.confirmationCount, 0);

    this.stats.adaptationProgress = Math.min(100, totalConfirmations * 2);
    this.stats.isAdapting = true;

    this.emit('adaptation-updated', { language, adaptationData });
  }

  /**
   * Load saved adaptation data
   */
  private async loadAdaptationData(): Promise<void> {
    // In production, this would load from persistent storage
    // For now, we'll start with empty adaptation data
    console.log('Loading language detection adaptation data...');
  }

  /**
   * Confirm language detection (user feedback)
   */
  confirmLanguageDetection(language: string, isCorrect: boolean): void {
    if (isCorrect) {
      this.stats.correctDetections++;
    }

    // Update accuracy rate
    this.stats.accuracyRate = this.stats.totalDetections > 0 ?
      (this.stats.correctDetections / this.stats.totalDetections) * 100 : 0;

    this.emit('detection-confirmed', { language, isCorrect, stats: this.stats });

    console.log(`Language detection ${isCorrect ? 'confirmed' : 'corrected'}: ${language}`);
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<LanguageDetectionConfig>): void {
    this.config = { ...this.config, ...newConfig };
    console.log('Language detection config updated:', this.config);
    this.emit('config-updated', this.config);
  }

  /**
   * Get current configuration
   */
  getConfig(): LanguageDetectionConfig {
    return { ...this.config };
  }

  /**
   * Get current statistics
   */
  getStats(): LanguageStats {
    return { ...this.stats };
  }

  /**
   * Get detection history
   */
  getDetectionHistory(): LanguageDetectionResult[] {
    return [...this.detectionHistory];
  }

  /**
   * Get supported languages
   */
  getSupportedLanguages(): string[] {
    return [...this.config.supportedLanguages];
  }

  /**
   * Clear detection history and reset stats
   */
  clearHistory(): void {
    this.detectionHistory = [];
    this.stats.totalDetections = 0;
    this.stats.correctDetections = 0;
    this.stats.accuracyRate = 0;
    this.stats.averageConfidence = 0;
    this.stats.languageDistribution.clear();
    this.emit('history-cleared');
  }

  /**
   * Clear adaptation data
   */
  clearAdaptationData(): void {
    this.adaptationData.clear();
    this.stats.adaptationProgress = 0;
    this.stats.isAdapting = false;
    this.emit('adaptation-cleared');
  }

  /**
   * Set enabled state
   */
  setEnabled(enabled: boolean): void {
    this.config.enabled = enabled;
    console.log(`Language detection ${enabled ? 'enabled' : 'disabled'}`);
    this.emit('enabled-changed', enabled);
  }

  /**
   * Check if service is enabled
   */
  isEnabled(): boolean {
    return this.config.enabled;
  }

  /**
   * Shutdown the language detection service
   */
  async shutdown(): Promise<void> {
    console.log('Shutting down language detection service...');

    // Save adaptation data
    // In production, this would persist to storage

    // Reset state
    this.audioBuffer = [];
    this.bufferDuration = 0;
    this.isInitialized = false;

    this.emit('shutdown');
  }
}