/**
 * Speaker Identification Service (AI-003)
 * Multi-speaker detection and labeling system
 * Integrates with the existing transcription pipeline to provide speaker diarization
 */

import { EventEmitter } from 'events';
import {
  SpeakerProfile,
  SpeakerIdentificationResult,
  VoiceProfile,
  AudioBuffer,
  TranscriptionSegment
} from './types';

export interface SpeakerIdentificationConfig {
  enabled: boolean;
  minSegmentDuration: number; // ms - minimum duration for speaker identification
  speakerSimilarityThreshold: number; // 0.0-1.0 - threshold for same speaker detection
  newSpeakerThreshold: number; // 0.0-1.0 - threshold for detecting new speakers
  maxSpeakers: number; // maximum number of speakers to track
  voiceProfileUpdateRate: number; // 0.0-1.0 - how fast to adapt speaker profiles
  confidenceThreshold: number; // 0.0-1.0 - minimum confidence for speaker assignment
  speakerMemoryDuration: number; // ms - how long to remember inactive speakers
  enableVoiceActivityDetection: boolean; // use VAD to improve accuracy
  adaptiveThresholds: boolean; // adapt thresholds based on audio conditions
}

export interface SpeakerSegment {
  segmentId: string;
  speakerId: string;
  startTime: number; // seconds
  endTime: number; // seconds
  timestamp: number; // timestamp for compatibility
  duration: number; // duration for compatibility
  confidence: number;
  text?: string; // from transcription
  voiceFeatures: VoiceFeatures;
}

export interface VoiceFeatures {
  fundamentalFrequency: number; // Hz - average F0
  formants: number[]; // Hz array - F1, F2, F3, F4
  spectralCentroid: number; // Hz - brightness
  spectralRolloff: number; // Hz - spectral rolloff point
  zeroCrossingRate: number; // rate of zero crossings
  mfcc: Float32Array; // Mel-frequency cepstral coefficients
  energy: number; // dBFS
  voicingProbability: number; // 0.0-1.0 - probability of voiced speech
}

export interface SpeakerStats {
  totalSpeakers: number;
  activeSpeakers: number;
  averageConfidence: number;
  segmentsProcessed: number;
  newSpeakersDetected: number;
  voiceProfileUpdates: number;
  processingLatency: number; // ms
  identificationAccuracy: number; // % estimated accuracy
}

export class SpeakerIdentificationService extends EventEmitter {
  private config: SpeakerIdentificationConfig;
  private speakerProfiles: Map<string, SpeakerProfile> = new Map();
  private speakerSegments: SpeakerSegment[] = [];
  private speakerCounter = 0;
  private stats: SpeakerStats;
  private isInitialized = false;
  private lastActivityTime: Map<string, number> = new Map();

  // Audio analysis parameters
  private readonly SAMPLE_RATE = 44100;
  private readonly FRAME_SIZE = 1024;
  private readonly HOP_SIZE = 512;
  private readonly MEL_FILTERS = 13;

  constructor(config: Partial<SpeakerIdentificationConfig> = {}) {
    super();

    this.config = {
      enabled: true,
      minSegmentDuration: 500, // 500ms minimum
      speakerSimilarityThreshold: 0.75,
      newSpeakerThreshold: 0.6,
      maxSpeakers: 10,
      voiceProfileUpdateRate: 0.1,
      confidenceThreshold: 0.5,
      speakerMemoryDuration: 300000, // 5 minutes
      enableVoiceActivityDetection: true,
      adaptiveThresholds: true,
      ...config
    };

    this.stats = {
      totalSpeakers: 0,
      activeSpeakers: 0,
      averageConfidence: 0,
      segmentsProcessed: 0,
      newSpeakersDetected: 0,
      voiceProfileUpdates: 0,
      processingLatency: 0,
      identificationAccuracy: 0
    };

    // Clean up inactive speakers periodically
    this.startCleanupTimer();
  }

  /**
   * Initialize the speaker identification service
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      console.log('Initializing speaker identification service...');

      // In a real implementation, this would load ML models for voice feature extraction
      // For now, we'll simulate the initialization
      await new Promise(resolve => setTimeout(resolve, 200));

      this.isInitialized = true;
      console.log('Speaker identification service initialized');
      this.emit('initialized');

    } catch (error) {
      console.error('Failed to initialize speaker identification service:', error);
      this.emit('error', error);
      throw error;
    }
  }

  /**
   * Process audio buffer and extract voice features for speaker identification
   */
  async processAudioBuffer(audioBuffer: AudioBuffer): Promise<void> {
    if (!this.config.enabled || !this.isInitialized) {
      return;
    }

    try {
      const startTime = Date.now();

      // Extract voice features from audio buffer
      const voiceFeatures = this.extractVoiceFeatures(audioBuffer);

      // Perform voice activity detection if enabled
      if (this.config.enableVoiceActivityDetection) {
        if (!this.detectVoiceActivity(voiceFeatures)) {
          return; // Skip processing if no voice activity detected
        }
      }

      // Identify speaker based on voice features
      const identification = await this.identifySpeaker(voiceFeatures, audioBuffer.timestamp);

      // Create speaker segment
      const duration = (audioBuffer.frameCount / audioBuffer.sampleRate) * 1000;
      const segment: SpeakerSegment = {
        segmentId: `speaker_segment_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        speakerId: identification.speakerId,
        startTime: (audioBuffer.timestamp) / 1000,
        endTime: (audioBuffer.timestamp + duration) / 1000,
        timestamp: audioBuffer.timestamp,
        duration: duration,
        confidence: identification.confidence,
        voiceFeatures
      };

      // Add segment to collection
      this.speakerSegments.push(segment);

      // Limit stored segments
      if (this.speakerSegments.length > 1000) {
        this.speakerSegments = this.speakerSegments.slice(-500);
      }

      // Update statistics
      const processingTime = Date.now() - startTime;
      this.updateStats(identification, processingTime);

      // Emit events
      this.emit('speaker-identified', identification);
      this.emit('speaker-segment', segment);

      console.log(`Speaker identified: ${identification.speakerId} (confidence: ${identification.confidence.toFixed(2)})`);

    } catch (error) {
      console.error('Error processing audio buffer for speaker identification:', error);
      this.emit('error', error);
    }
  }

  /**
   * Process transcription segment and associate with speaker
   */
  async processTranscriptionSegment(segment: TranscriptionSegment): Promise<SpeakerSegment | null> {
    if (!this.config.enabled || !this.isInitialized) {
      return null;
    }

    try {
      // Find the most recent speaker segment that overlaps with the transcription
      const matchingSegment = this.findMatchingSpeakerSegment(segment.start, segment.end);

      if (matchingSegment) {
        // Add transcription text to speaker segment
        matchingSegment.text = segment.text;

        this.emit('transcription-speaker-matched', {
          transcriptionSegment: segment,
          speakerSegment: matchingSegment
        });

        return matchingSegment;
      }

      return null;

    } catch (error) {
      console.error('Error processing transcription segment:', error);
      this.emit('error', error);
      return null;
    }
  }

  /**
   * Extract voice features from audio buffer
   */
  private extractVoiceFeatures(audioBuffer: AudioBuffer): VoiceFeatures {
    const audioData = audioBuffer.data;

    // Calculate fundamental frequency (F0) using autocorrelation
    const fundamentalFrequency = this.calculateFundamentalFrequency(audioData, audioBuffer.sampleRate);

    // Extract formants using LPC analysis (simplified)
    const formants = this.extractFormants(audioData, audioBuffer.sampleRate);

    // Calculate spectral features
    const spectralFeatures = this.calculateSpectralFeatures(audioData, audioBuffer.sampleRate);

    // Calculate MFCC features
    const mfcc = this.calculateMFCC(audioData, audioBuffer.sampleRate);

    // Calculate energy
    const energy = this.calculateEnergy(audioData);

    // Calculate zero crossing rate
    const zeroCrossingRate = this.calculateZeroCrossingRate(audioData);

    // Estimate voicing probability
    const voicingProbability = this.estimateVoicingProbability(
      fundamentalFrequency,
      spectralFeatures.spectralCentroid,
      zeroCrossingRate
    );

    return {
      fundamentalFrequency,
      formants,
      spectralCentroid: spectralFeatures.spectralCentroid,
      spectralRolloff: spectralFeatures.spectralRolloff,
      zeroCrossingRate,
      mfcc,
      energy,
      voicingProbability
    };
  }

  /**
   * Calculate fundamental frequency using autocorrelation
   */
  private calculateFundamentalFrequency(audioData: Float32Array, sampleRate: number): number {
    const minPeriod = Math.floor(sampleRate / 500); // 500 Hz max
    const maxPeriod = Math.floor(sampleRate / 50);  // 50 Hz min

    let maxCorrelation = 0;
    let bestPeriod = minPeriod;

    // Autocorrelation-based pitch detection
    for (let period = minPeriod; period <= maxPeriod && period < audioData.length / 2; period++) {
      let correlation = 0;
      let count = 0;

      for (let i = 0; i < audioData.length - period; i++) {
        correlation += audioData[i] * audioData[i + period];
        count++;
      }

      correlation /= count;

      if (correlation > maxCorrelation) {
        maxCorrelation = correlation;
        bestPeriod = period;
      }
    }

    return maxCorrelation > 0.3 ? sampleRate / bestPeriod : 0;
  }

  /**
   * Extract formant frequencies using simplified LPC analysis
   */
  private extractFormants(audioData: Float32Array, sampleRate: number): number[] {
    // Simplified formant estimation based on spectral peaks
    // In a real implementation, this would use proper LPC analysis
    const fftSize = 1024;
    const spectrum = this.computeSpectrum(audioData.slice(0, fftSize));
    const formants: number[] = [];

    // Find spectral peaks that could be formants
    const peaks = this.findSpectralPeaks(spectrum, sampleRate);

    // Typical formant ranges for adult speakers
    const formantRanges = [
      [200, 1000],   // F1
      [800, 2500],   // F2
      [1500, 4000],  // F3
      [2500, 5000]   // F4
    ];

    for (const range of formantRanges) {
      const formantPeak = peaks.find(peak => peak >= range[0] && peak <= range[1]);
      formants.push(formantPeak || range[0] + (range[1] - range[0]) / 2);
    }

    return formants;
  }

  /**
   * Calculate spectral features
   */
  private calculateSpectralFeatures(audioData: Float32Array, sampleRate: number): {
    spectralCentroid: number;
    spectralRolloff: number;
  } {
    const spectrum = this.computeSpectrum(audioData);

    // Calculate spectral centroid
    let weightedSum = 0;
    let magnitudeSum = 0;

    for (let i = 0; i < spectrum.length; i++) {
      const frequency = (i * sampleRate) / (2 * spectrum.length);
      const magnitude = spectrum[i];
      weightedSum += frequency * magnitude;
      magnitudeSum += magnitude;
    }

    const spectralCentroid = magnitudeSum > 0 ? weightedSum / magnitudeSum : 0;

    // Calculate spectral rolloff (85% of spectral energy)
    const energyThreshold = magnitudeSum * 0.85;
    let cumulativeEnergy = 0;
    let spectralRolloff = 0;

    for (let i = 0; i < spectrum.length; i++) {
      cumulativeEnergy += spectrum[i];
      if (cumulativeEnergy >= energyThreshold) {
        spectralRolloff = (i * sampleRate) / (2 * spectrum.length);
        break;
      }
    }

    return { spectralCentroid, spectralRolloff };
  }

  /**
   * Calculate MFCC features (simplified)
   */
  private calculateMFCC(audioData: Float32Array, sampleRate: number): Float32Array {
    // Simplified MFCC calculation
    // In a real implementation, this would use proper mel-scale filtering and DCT
    const mfcc = new Float32Array(this.MEL_FILTERS);
    const spectrum = this.computeSpectrum(audioData);

    // Create mel-scale filter bank (simplified)
    const melFilters = this.createMelFilterBank(spectrum.length, sampleRate);

    // Apply filters and calculate log energy
    for (let i = 0; i < this.MEL_FILTERS; i++) {
      let energy = 0;
      for (let j = 0; j < spectrum.length; j++) {
        energy += spectrum[j] * melFilters[i][j];
      }
      mfcc[i] = Math.log(Math.max(energy, 1e-10));
    }

    return mfcc;
  }

  /**
   * Create simplified mel-scale filter bank
   */
  private createMelFilterBank(spectrumLength: number, sampleRate: number): Float32Array[] {
    const filters: Float32Array[] = [];
    const nyquist = sampleRate / 2;

    for (let i = 0; i < this.MEL_FILTERS; i++) {
      const filter = new Float32Array(spectrumLength);
      const centerFreq = (i + 1) * nyquist / (this.MEL_FILTERS + 1);
      const centerBin = Math.floor(centerFreq * spectrumLength / nyquist);
      const bandwidth = Math.floor(spectrumLength / this.MEL_FILTERS);

      // Triangular filter
      for (let j = Math.max(0, centerBin - bandwidth); j < Math.min(spectrumLength, centerBin + bandwidth); j++) {
        if (j < centerBin) {
          filter[j] = (j - (centerBin - bandwidth)) / bandwidth;
        } else {
          filter[j] = ((centerBin + bandwidth) - j) / bandwidth;
        }
      }

      filters.push(filter);
    }

    return filters;
  }

  /**
   * Compute power spectrum using simplified FFT
   */
  private computeSpectrum(audioData: Float32Array): Float32Array {
    // Simplified power spectrum calculation
    // In a real implementation, this would use proper FFT
    const windowSize = Math.min(audioData.length, 1024);
    const spectrum = new Float32Array(windowSize / 2);

    for (let k = 0; k < spectrum.length; k++) {
      let real = 0;
      let imag = 0;

      for (let n = 0; n < windowSize; n++) {
        const angle = -2 * Math.PI * k * n / windowSize;
        real += audioData[n] * Math.cos(angle);
        imag += audioData[n] * Math.sin(angle);
      }

      spectrum[k] = Math.sqrt(real * real + imag * imag);
    }

    return spectrum;
  }

  /**
   * Find spectral peaks
   */
  private findSpectralPeaks(spectrum: Float32Array, sampleRate: number): number[] {
    const peaks: number[] = [];
    const threshold = Math.max(...spectrum) * 0.1; // 10% of max magnitude

    for (let i = 1; i < spectrum.length - 1; i++) {
      if (spectrum[i] > spectrum[i - 1] &&
          spectrum[i] > spectrum[i + 1] &&
          spectrum[i] > threshold) {
        const frequency = (i * sampleRate) / (2 * spectrum.length);
        peaks.push(frequency);
      }
    }

    return peaks.sort((a, b) => a - b);
  }

  /**
   * Calculate audio energy in dBFS
   */
  private calculateEnergy(audioData: Float32Array): number {
    let energy = 0;
    for (let i = 0; i < audioData.length; i++) {
      energy += audioData[i] * audioData[i];
    }
    const rms = Math.sqrt(energy / audioData.length);
    return 20 * Math.log10(Math.max(rms, 1e-10));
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
    return crossings / audioData.length;
  }

  /**
   * Estimate voicing probability
   */
  private estimateVoicingProbability(f0: number, spectralCentroid: number, zcr: number): number {
    let voicingProb = 0;

    // F0 contribution (voiced speech has clear pitch)
    if (f0 > 50 && f0 < 500) {
      voicingProb += 0.4;
    }

    // Spectral centroid contribution (voiced speech has lower centroid)
    if (spectralCentroid > 500 && spectralCentroid < 3000) {
      voicingProb += 0.3;
    }

    // Zero crossing rate contribution (voiced speech has lower ZCR)
    if (zcr < 0.1) {
      voicingProb += 0.3;
    }

    return Math.min(1.0, voicingProb);
  }

  /**
   * Detect voice activity based on features
   */
  private detectVoiceActivity(features: VoiceFeatures): boolean {
    // Simple VAD based on energy and voicing probability
    return features.energy > -40 && features.voicingProbability > 0.3;
  }

  /**
   * Identify speaker based on voice features
   */
  private async identifySpeaker(features: VoiceFeatures, timestamp: number): Promise<SpeakerIdentificationResult> {
    if (this.speakerProfiles.size === 0) {
      // First speaker
      return this.createNewSpeaker(features, timestamp);
    }

    // Calculate similarity with existing speakers
    let bestMatch: { speakerId: string; similarity: number } | null = null;

    for (const [speakerId, profile] of this.speakerProfiles.entries()) {
      const similarity = this.calculateVoiceSimilarity(features, profile.voiceCharacteristics);

      if (!bestMatch || similarity > bestMatch.similarity) {
        bestMatch = { speakerId, similarity };
      }
    }

    // Determine if this is the same speaker or a new one
    if (bestMatch && bestMatch.similarity >= this.config.speakerSimilarityThreshold) {
      // Same speaker - update profile
      await this.updateSpeakerProfile(bestMatch.speakerId, features, timestamp);

      return {
        speakerId: bestMatch.speakerId,
        confidence: bestMatch.similarity,
        isNewSpeaker: false,
        profile: this.speakerProfiles.get(bestMatch.speakerId)
      };
    } else {
      // New speaker
      if (this.speakerProfiles.size >= this.config.maxSpeakers) {
        // Remove least recently used speaker
        this.removeLeastRecentSpeaker();
      }

      return this.createNewSpeaker(features, timestamp);
    }
  }

  /**
   * Calculate similarity between voice features
   */
  private calculateVoiceSimilarity(features1: VoiceFeatures, voiceProfile: VoiceProfile): number {
    let similarity = 0;
    let weights = 0;

    // Fundamental frequency similarity
    if (features1.fundamentalFrequency > 0 && voiceProfile.fundamentalFreq > 0) {
      const f0Diff = Math.abs(features1.fundamentalFrequency - voiceProfile.fundamentalFreq);
      const f0Similarity = Math.exp(-f0Diff / 50); // 50 Hz tolerance
      similarity += f0Similarity * 0.3;
      weights += 0.3;
    }

    // Formant similarity
    if (features1.formants.length > 0 && voiceProfile.formantFrequencies.length > 0) {
      let formantSimilarity = 0;
      const minFormants = Math.min(features1.formants.length, voiceProfile.formantFrequencies.length);

      for (let i = 0; i < minFormants; i++) {
        const formantDiff = Math.abs(features1.formants[i] - voiceProfile.formantFrequencies[i]);
        formantSimilarity += Math.exp(-formantDiff / 200); // 200 Hz tolerance per formant
      }

      formantSimilarity /= minFormants;
      similarity += formantSimilarity * 0.4;
      weights += 0.4;
    }

    // MFCC similarity (simplified cosine similarity)
    if (features1.mfcc.length > 0 && voiceProfile.spectralEnvelope.length > 0) {
      const mfccSimilarity = this.cosineSimilarity(features1.mfcc, voiceProfile.spectralEnvelope);
      similarity += mfccSimilarity * 0.3;
      weights += 0.3;
    }

    return weights > 0 ? similarity / weights : 0;
  }

  /**
   * Calculate cosine similarity between two arrays
   */
  private cosineSimilarity(a: Float32Array, b: Float32Array): number {
    const minLength = Math.min(a.length, b.length);
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < minLength; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    const norm = Math.sqrt(normA * normB);
    return norm > 0 ? dotProduct / norm : 0;
  }

  /**
   * Create a new speaker profile
   */
  private createNewSpeaker(features: VoiceFeatures, timestamp: number): SpeakerIdentificationResult {
    const speakerId = `speaker_${this.speakerCounter++}`;

    const profile: SpeakerProfile = {
      id: speakerId,
      name: `Speaker ${this.speakerCounter}`,
      voiceCharacteristics: {
        fundamentalFreq: features.fundamentalFrequency,
        formantFrequencies: [...features.formants],
        spectralEnvelope: new Float32Array(features.mfcc),
        temporalPatterns: new Float32Array(16), // Placeholder for temporal patterns
        energyProfile: features.energy,
        lastUpdated: timestamp
      },
      segmentCount: 1,
      averageConfidence: 1.0,
      lastSeen: timestamp
    };

    this.speakerProfiles.set(speakerId, profile);
    this.lastActivityTime.set(speakerId, timestamp);
    this.stats.totalSpeakers++;
    this.stats.newSpeakersDetected++;

    console.log(`New speaker detected: ${speakerId}`);
    this.emit('new-speaker', profile);

    return {
      speakerId,
      confidence: 1.0,
      isNewSpeaker: true,
      profile
    };
  }

  /**
   * Update existing speaker profile
   */
  private async updateSpeakerProfile(speakerId: string, features: VoiceFeatures, timestamp: number): Promise<void> {
    const profile = this.speakerProfiles.get(speakerId);
    if (!profile) return;

    const updateRate = this.config.voiceProfileUpdateRate;

    // Update voice characteristics with exponential moving average
    if (features.fundamentalFrequency > 0) {
      profile.voiceCharacteristics.fundamentalFreq =
        profile.voiceCharacteristics.fundamentalFreq * (1 - updateRate) +
        features.fundamentalFrequency * updateRate;
    }

    // Update formants
    for (let i = 0; i < Math.min(features.formants.length, profile.voiceCharacteristics.formantFrequencies.length); i++) {
      profile.voiceCharacteristics.formantFrequencies[i] =
        profile.voiceCharacteristics.formantFrequencies[i] * (1 - updateRate) +
        features.formants[i] * updateRate;
    }

    // Update spectral envelope (MFCC)
    for (let i = 0; i < Math.min(features.mfcc.length, profile.voiceCharacteristics.spectralEnvelope.length); i++) {
      profile.voiceCharacteristics.spectralEnvelope[i] =
        profile.voiceCharacteristics.spectralEnvelope[i] * (1 - updateRate) +
        features.mfcc[i] * updateRate;
    }

    // Update energy profile
    profile.voiceCharacteristics.energyProfile =
      profile.voiceCharacteristics.energyProfile * (1 - updateRate) +
      features.energy * updateRate;

    // Update metadata
    profile.segmentCount++;
    profile.lastSeen = timestamp;
    profile.voiceCharacteristics.lastUpdated = timestamp;
    this.lastActivityTime.set(speakerId, timestamp);

    this.stats.voiceProfileUpdates++;

    this.emit('speaker-profile-updated', profile);
  }

  /**
   * Find matching speaker segment for transcription
   */
  private findMatchingSpeakerSegment(startTime: number, endTime: number): SpeakerSegment | null {
    // Find the most recent segment that overlaps with the transcription timing
    for (let i = this.speakerSegments.length - 1; i >= 0; i--) {
      const segment = this.speakerSegments[i];

      // Check for temporal overlap
      if (segment.startTime <= endTime && segment.endTime >= startTime) {
        return segment;
      }
    }

    return null;
  }

  /**
   * Remove least recently used speaker to make room for new ones
   */
  private removeLeastRecentSpeaker(): void {
    let oldestSpeaker: { speakerId: string; lastSeen: number } | null = null;

    for (const [speakerId, lastSeen] of this.lastActivityTime.entries()) {
      if (!oldestSpeaker || lastSeen < oldestSpeaker.lastSeen) {
        oldestSpeaker = { speakerId, lastSeen };
      }
    }

    if (oldestSpeaker) {
      this.speakerProfiles.delete(oldestSpeaker.speakerId);
      this.lastActivityTime.delete(oldestSpeaker.speakerId);
      console.log(`Removed inactive speaker: ${oldestSpeaker.speakerId}`);
      this.emit('speaker-removed', oldestSpeaker.speakerId);
    }
  }

  /**
   * Start cleanup timer to remove inactive speakers
   */
  private startCleanupTimer(): void {
    setInterval(() => {
      const currentTime = Date.now();
      const speakersToRemove: string[] = [];

      for (const [speakerId, lastSeen] of this.lastActivityTime.entries()) {
        if (currentTime - lastSeen > this.config.speakerMemoryDuration) {
          speakersToRemove.push(speakerId);
        }
      }

      for (const speakerId of speakersToRemove) {
        this.speakerProfiles.delete(speakerId);
        this.lastActivityTime.delete(speakerId);
        console.log(`Removed inactive speaker due to timeout: ${speakerId}`);
        this.emit('speaker-removed', speakerId);
      }

      // Update active speakers count
      this.stats.activeSpeakers = this.speakerProfiles.size;

    }, 60000); // Check every minute
  }

  /**
   * Update statistics
   */
  private updateStats(identification: SpeakerIdentificationResult, processingTime: number): void {
    this.stats.segmentsProcessed++;
    this.stats.processingLatency = processingTime;
    this.stats.activeSpeakers = this.speakerProfiles.size;

    // Update average confidence
    const totalConfidence = this.stats.averageConfidence * (this.stats.segmentsProcessed - 1) + identification.confidence;
    this.stats.averageConfidence = totalConfidence / this.stats.segmentsProcessed;

    // Estimate identification accuracy (simplified)
    this.stats.identificationAccuracy = Math.min(95, this.stats.averageConfidence * 100);

    this.emit('stats-updated', this.getStats());
  }

  /**
   * Get all speaker profiles
   */
  getSpeakerProfiles(): SpeakerProfile[] {
    return Array.from(this.speakerProfiles.values());
  }

  /**
   * Get speaker profile by ID
   */
  getSpeakerProfile(speakerId: string): SpeakerProfile | undefined {
    return this.speakerProfiles.get(speakerId);
  }

  /**
   * Get all speaker segments
   */
  getSpeakerSegments(): SpeakerSegment[] {
    return [...this.speakerSegments];
  }

  /**
   * Get current statistics
   */
  getStats(): SpeakerStats {
    return { ...this.stats };
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<SpeakerIdentificationConfig>): void {
    this.config = { ...this.config, ...newConfig };
    console.log('Speaker identification config updated:', this.config);
    this.emit('config-updated', this.config);
  }

  /**
   * Get current configuration
   */
  getConfig(): SpeakerIdentificationConfig {
    return { ...this.config };
  }

  /**
   * Clear all speaker data
   */
  clearSpeakers(): void {
    this.speakerProfiles.clear();
    this.speakerSegments.length = 0;
    this.lastActivityTime.clear();
    this.speakerCounter = 0;
    this.stats.totalSpeakers = 0;
    this.stats.activeSpeakers = 0;
    this.stats.newSpeakersDetected = 0;
    this.emit('speakers-cleared');
  }

  /**
   * Enable/disable speaker identification
   */
  setEnabled(enabled: boolean): void {
    this.config.enabled = enabled;
    console.log(`Speaker identification ${enabled ? 'enabled' : 'disabled'}`);
    this.emit('enabled-changed', enabled);
  }

  /**
   * Check if speaker identification is enabled
   */
  isEnabled(): boolean {
    return this.config.enabled;
  }

  /**
   * Shutdown the speaker identification service
   */
  async shutdown(): Promise<void> {
    console.log('Shutting down speaker identification service...');

    this.clearSpeakers();
    this.isInitialized = false;

    this.emit('shutdown');
  }
}