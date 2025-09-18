/**
 * Adaptive Noise Profiler Service
 * Task AI-006: Learn user's environment noise patterns
 * Based on AUDIO_PROCESSING.md section 2.1
 *
 * This service continuously learns and adapts to the user's noise environment,
 * creating and managing multiple noise profiles for different situations.
 */

import { EventEmitter } from 'events';
import { NoiseProfile, AudioBuffer } from '../types';

export interface AdaptiveNoiseProfile extends NoiseProfile {
  id: string;
  name: string;
  environment: string; // 'home', 'office', 'cafe', 'outdoor', 'quiet', 'custom'
  confidence: number; // 0-100 confidence in this profile
  usageCount: number; // Number of times this profile has been used
  lastUsed: number; // Timestamp of last use
  learningSamples: number; // Number of samples used to build this profile
  isActive: boolean; // Whether this profile is currently being used
  autoDetected: boolean; // Whether this profile was auto-detected vs manually created
  // Adaptation tracking
  adaptationHistory: AdaptationSnapshot[];
  stabilityScore: number; // 0-100 how stable this environment is
  variabilityIndex: number; // 0-1 how much the noise varies in this environment
}

export interface AdaptationSnapshot {
  timestamp: number;
  spectralCharacteristics: Float32Array;
  noiseLevel: number;
  adaptationScore: number;
}

export interface NoiseProfilerConfig {
  enabled: boolean;
  learningRate: number; // 0.01-0.1 how fast to adapt profiles
  profileSwitchThreshold: number; // 0.7-0.9 confidence threshold for switching profiles
  maxProfiles: number; // Maximum number of profiles to maintain (default: 10)
  minLearningDuration: number; // ms - minimum time to learn before creating profile (default: 30000)
  adaptationWindow: number; // ms - window for comparing current audio to profiles (default: 5000)
  stabilityThreshold: number; // Threshold for considering an environment stable
  autoCreateProfiles: boolean; // Whether to automatically create new profiles
  profileRetentionDays: number; // Days to keep unused profiles (default: 30)
  spectralAnalysisBands: number; // Number of frequency bands for analysis (default: 32)
}

export interface NoiseEnvironmentDetection {
  profileId: string | null;
  confidence: number;
  environmentType: string;
  isNewEnvironment: boolean;
  suggestedActions: string[];
}

export interface NoiseProfilerStats {
  totalProfiles: number;
  activeProfile: string | null;
  currentConfidence: number;
  adaptationProgress: number;
  learningDuration: number;
  environmentChanges: number;
  averageStabilityScore: number;
  isLearning: boolean;
  lastAdaptation: number;
}

export class NoiseProfiler extends EventEmitter {
  private config: NoiseProfilerConfig;
  private profiles: Map<string, AdaptiveNoiseProfile> = new Map();
  private currentProfile: AdaptiveNoiseProfile | null = null;
  private learningBuffer: AudioBuffer[] = [];
  private adaptationBuffer: Float32Array[] = [];
  private isLearning: boolean = false;
  private stats: NoiseProfilerStats;
  private sampleRate: number = 48000;
  private analysisWindowSize: number = 1024;
  private lastAnalysisTime: number = 0;

  // Spectral analysis components
  private spectralAnalyzer: SpectralAnalyzer;
  private environmentDetector: EnvironmentDetector;

  constructor(config: NoiseProfilerConfig) {
    super();
    this.config = { ...this.getDefaultConfig(), ...config };
    this.initializeStats();
    this.spectralAnalyzer = new SpectralAnalyzer(this.config.spectralAnalysisBands);
    this.environmentDetector = new EnvironmentDetector();
    this.loadStoredProfiles();
  }

  private getDefaultConfig(): NoiseProfilerConfig {
    return {
      enabled: true,
      learningRate: 0.05,
      profileSwitchThreshold: 0.8,
      maxProfiles: 10,
      minLearningDuration: 30000, // 30 seconds
      adaptationWindow: 5000, // 5 seconds
      stabilityThreshold: 0.7,
      autoCreateProfiles: true,
      profileRetentionDays: 30,
      spectralAnalysisBands: 32
    };
  }

  private initializeStats(): void {
    this.stats = {
      totalProfiles: 0,
      activeProfile: null,
      currentConfidence: 0,
      adaptationProgress: 0,
      learningDuration: 0,
      environmentChanges: 0,
      averageStabilityScore: 0,
      isLearning: false,
      lastAdaptation: 0
    };
  }

  /**
   * Initialize the noise profiler
   */
  async initialize(sampleRate: number = 48000): Promise<boolean> {
    this.sampleRate = sampleRate;
    this.analysisWindowSize = Math.floor(sampleRate * 0.02); // 20ms windows

    try {
      await this.spectralAnalyzer.initialize(sampleRate);
      this.environmentDetector.initialize();

      // Load default profiles if none exist
      if (this.profiles.size === 0) {
        this.createDefaultProfiles();
      }

      this.emit('initialized');
      console.log(`[NoiseProfiler] Initialized with ${this.profiles.size} profiles`);
      return true;
    } catch (error) {
      this.emit('error', error);
      return false;
    }
  }

  /**
   * Process audio buffer and adapt noise profiles
   */
  processAudio(audioBuffer: AudioBuffer): NoiseEnvironmentDetection {
    if (!this.config.enabled) {
      return this.createEmptyDetection();
    }

    // Add to learning buffer
    this.learningBuffer.push({...audioBuffer});

    // Maintain buffer size
    const maxBufferDuration = this.config.adaptationWindow;
    const maxBuffers = Math.floor(maxBufferDuration * this.sampleRate / audioBuffer.frameCount / 1000);
    while (this.learningBuffer.length > maxBuffers) {
      this.learningBuffer.shift();
    }

    // Analyze current audio characteristics
    const currentTime = performance.now();
    if (currentTime - this.lastAnalysisTime >= this.config.adaptationWindow) {
      this.lastAnalysisTime = currentTime;
      return this.analyzeAndAdapt();
    }

    return this.createEmptyDetection();
  }

  /**
   * Analyze current audio and adapt profiles
   */
  private analyzeAndAdapt(): NoiseEnvironmentDetection {
    if (this.learningBuffer.length === 0) {
      return this.createEmptyDetection();
    }

    // Extract spectral characteristics from current buffer
    const spectralCharacteristics = this.extractSpectralCharacteristics();
    const noiseLevel = this.calculateNoiseLevel();

    // Find best matching profile
    const matchResult = this.findBestMatchingProfile(spectralCharacteristics, noiseLevel);

    let detection: NoiseEnvironmentDetection;

    if (matchResult.confidence >= this.config.profileSwitchThreshold) {
      // Use existing profile and adapt it
      detection = this.adaptExistingProfile(matchResult.profile, spectralCharacteristics, noiseLevel);
    } else if (this.config.autoCreateProfiles && this.profiles.size < this.config.maxProfiles) {
      // Create new profile for new environment
      detection = this.createNewProfile(spectralCharacteristics, noiseLevel);
    } else {
      // Use best available profile but mark as uncertain
      detection = {
        profileId: matchResult.profile?.id || null,
        confidence: matchResult.confidence,
        environmentType: matchResult.profile?.environment || 'unknown',
        isNewEnvironment: false,
        suggestedActions: ['Consider manually creating a profile for this environment']
      };
    }

    this.updateStats(detection);
    this.emit('environmentDetected', detection);

    return detection;
  }

  /**
   * Extract spectral characteristics from current learning buffer
   */
  private extractSpectralCharacteristics(): Float32Array {
    if (this.learningBuffer.length === 0) {
      return new Float32Array(this.config.spectralAnalysisBands);
    }

    // Combine all buffers in learning window
    const totalSamples = this.learningBuffer.reduce((sum, buf) => sum + buf.frameCount, 0);
    const combinedBuffer = new Float32Array(totalSamples);

    let offset = 0;
    for (const buffer of this.learningBuffer) {
      combinedBuffer.set(buffer.data, offset);
      offset += buffer.frameCount;
    }

    return this.spectralAnalyzer.analyzeSpectrum(combinedBuffer);
  }

  /**
   * Calculate current noise level
   */
  private calculateNoiseLevel(): number {
    if (this.learningBuffer.length === 0) {
      return -60;
    }

    let totalEnergy = 0;
    let totalSamples = 0;

    for (const buffer of this.learningBuffer) {
      for (let i = 0; i < buffer.data.length; i++) {
        totalEnergy += buffer.data[i] * buffer.data[i];
        totalSamples++;
      }
    }

    const rms = Math.sqrt(totalEnergy / totalSamples);
    return rms > 0 ? 20 * Math.log10(rms) : -60;
  }

  /**
   * Find the best matching profile for current characteristics
   */
  private findBestMatchingProfile(spectral: Float32Array, noiseLevel: number): {
    profile: AdaptiveNoiseProfile | null;
    confidence: number;
  } {
    let bestProfile: AdaptiveNoiseProfile | null = null;
    let bestConfidence = 0;

    for (const profile of this.profiles.values()) {
      const confidence = this.calculateProfileMatch(profile, spectral, noiseLevel);
      if (confidence > bestConfidence) {
        bestConfidence = confidence;
        bestProfile = profile;
      }
    }

    return { profile: bestProfile, confidence: bestConfidence };
  }

  /**
   * Calculate how well current audio matches a profile
   */
  private calculateProfileMatch(
    profile: AdaptiveNoiseProfile,
    spectral: Float32Array,
    noiseLevel: number
  ): number {
    // Spectral similarity (0-1)
    const spectralSimilarity = this.calculateSpectralSimilarity(
      profile.frequencyResponse,
      spectral
    );

    // Noise level similarity (0-1)
    const levelDifference = Math.abs(profile.noiseFloor - noiseLevel);
    const levelSimilarity = Math.max(0, 1 - levelDifference / 30); // 30dB range

    // Weighted average
    const spectralWeight = 0.7;
    const levelWeight = 0.3;

    return spectralSimilarity * spectralWeight + levelSimilarity * levelWeight;
  }

  /**
   * Calculate spectral similarity between two frequency responses
   */
  private calculateSpectralSimilarity(profile: Float32Array, current: Float32Array): number {
    const minLength = Math.min(profile.length, current.length);
    let similarity = 0;

    for (let i = 0; i < minLength; i++) {
      const diff = Math.abs(profile[i] - current[i]);
      similarity += 1 - Math.min(1, diff);
    }

    return similarity / minLength;
  }

  /**
   * Adapt existing profile with new characteristics
   */
  private adaptExistingProfile(
    profile: AdaptiveNoiseProfile,
    spectral: Float32Array,
    noiseLevel: number
  ): NoiseEnvironmentDetection {
    const adaptationRate = this.config.learningRate * profile.adaptationRate;

    // Update frequency response
    for (let i = 0; i < Math.min(profile.frequencyResponse.length, spectral.length); i++) {
      profile.frequencyResponse[i] =
        profile.frequencyResponse[i] * (1 - adaptationRate) +
        spectral[i] * adaptationRate;
    }

    // Update noise floor
    profile.noiseFloor = profile.noiseFloor * (1 - adaptationRate) + noiseLevel * adaptationRate;

    // Update adaptation history
    profile.adaptationHistory.push({
      timestamp: Date.now(),
      spectralCharacteristics: new Float32Array(spectral),
      noiseLevel,
      adaptationScore: adaptationRate
    });

    // Maintain history size
    if (profile.adaptationHistory.length > 100) {
      profile.adaptationHistory.splice(0, 50); // Keep last 50 entries
    }

    // Update profile statistics
    profile.learningSamples++;
    profile.lastUsed = Date.now();
    profile.usageCount++;
    profile.confidence = Math.min(100, profile.confidence + 0.5);

    // Set as current profile
    this.setCurrentProfile(profile);

    return {
      profileId: profile.id,
      confidence: profile.confidence / 100,
      environmentType: profile.environment,
      isNewEnvironment: false,
      suggestedActions: []
    };
  }

  /**
   * Create a new profile for unrecognized environment
   */
  private createNewProfile(spectral: Float32Array, noiseLevel: number): NoiseEnvironmentDetection {
    const profileId = this.generateProfileId();
    const environmentType = this.environmentDetector.detectEnvironmentType(spectral, noiseLevel);

    const newProfile: AdaptiveNoiseProfile = {
      id: profileId,
      name: `${environmentType} ${this.profiles.size + 1}`,
      environment: environmentType,
      frequencyResponse: new Float32Array(spectral),
      noiseFloor: noiseLevel,
      spectralMask: new Float32Array(spectral.length).fill(1.0),
      adaptationRate: 0.1,
      noiseType: 'mixed',
      confidence: 60, // Start with moderate confidence
      usageCount: 1,
      lastUsed: Date.now(),
      learningSamples: 1,
      isActive: false,
      autoDetected: true,
      adaptationHistory: [{
        timestamp: Date.now(),
        spectralCharacteristics: new Float32Array(spectral),
        noiseLevel,
        adaptationScore: 1.0
      }],
      stabilityScore: 50,
      variabilityIndex: 0.5
    };

    this.profiles.set(profileId, newProfile);
    this.setCurrentProfile(newProfile);
    this.saveProfiles();

    this.emit('profileCreated', newProfile);

    return {
      profileId,
      confidence: 0.6,
      environmentType,
      isNewEnvironment: true,
      suggestedActions: ['New environment detected and profile created']
    };
  }

  /**
   * Set the current active profile
   */
  private setCurrentProfile(profile: AdaptiveNoiseProfile): void {
    // Deactivate previous profile
    if (this.currentProfile) {
      this.currentProfile.isActive = false;
    }

    // Activate new profile
    this.currentProfile = profile;
    profile.isActive = true;
    this.stats.activeProfile = profile.id;

    this.emit('profileSwitched', profile);
  }

  /**
   * Create default noise profiles
   */
  private createDefaultProfiles(): void {
    const defaultProfiles = [
      {
        name: 'Quiet Environment',
        environment: 'quiet',
        frequencyResponse: new Float32Array(32).fill(0.1),
        noiseFloor: -55,
        stabilityScore: 90
      },
      {
        name: 'Home Office',
        environment: 'home',
        frequencyResponse: this.createHVACProfile(),
        noiseFloor: -45,
        stabilityScore: 80
      },
      {
        name: 'Open Office',
        environment: 'office',
        frequencyResponse: this.createOfficeProfile(),
        noiseFloor: -35,
        stabilityScore: 60
      },
      {
        name: 'Outdoor',
        environment: 'outdoor',
        frequencyResponse: this.createTrafficProfile(),
        noiseFloor: -30,
        stabilityScore: 40
      }
    ];

    for (const template of defaultProfiles) {
      const profile: AdaptiveNoiseProfile = {
        id: this.generateProfileId(),
        name: template.name,
        environment: template.environment,
        frequencyResponse: template.frequencyResponse,
        noiseFloor: template.noiseFloor,
        spectralMask: new Float32Array(32).fill(0.8),
        adaptationRate: 0.1,
        noiseType: 'mixed',
        confidence: 75,
        usageCount: 0,
        lastUsed: Date.now(),
        learningSamples: 0,
        isActive: false,
        autoDetected: false,
        adaptationHistory: [],
        stabilityScore: template.stabilityScore,
        variabilityIndex: 0.3
      };

      this.profiles.set(profile.id, profile);
    }

    console.log(`[NoiseProfiler] Created ${defaultProfiles.length} default profiles`);
  }

  /**
   * Create HVAC noise profile
   */
  private createHVACProfile(): Float32Array {
    const profile = new Float32Array(32);
    // HVAC has low frequency emphasis
    for (let i = 0; i < 32; i++) {
      const freq = i / 32;
      profile[i] = Math.exp(-freq * 3) * 0.8 + 0.1;
    }
    return profile;
  }

  /**
   * Create office noise profile
   */
  private createOfficeProfile(): Float32Array {
    const profile = new Float32Array(32);
    // Office has mid-frequency emphasis (voices, equipment)
    for (let i = 0; i < 32; i++) {
      const freq = i / 32;
      profile[i] = Math.exp(-Math.pow(freq - 0.4, 2) * 8) * 0.7 + 0.2;
    }
    return profile;
  }

  /**
   * Create traffic noise profile
   */
  private createTrafficProfile(): Float32Array {
    const profile = new Float32Array(32);
    // Traffic has broad spectrum with low-mid emphasis
    for (let i = 0; i < 32; i++) {
      const freq = i / 32;
      profile[i] = Math.exp(-freq * 1.5) * 0.6 + 0.3;
    }
    return profile;
  }

  /**
   * Generate unique profile ID
   */
  private generateProfileId(): string {
    return `profile_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Update profiler statistics
   */
  private updateStats(detection: NoiseEnvironmentDetection): void {
    this.stats.totalProfiles = this.profiles.size;
    this.stats.currentConfidence = detection.confidence * 100;
    this.stats.isLearning = this.isLearning;
    this.stats.lastAdaptation = Date.now();

    if (detection.isNewEnvironment) {
      this.stats.environmentChanges++;
    }

    // Calculate average stability
    let totalStability = 0;
    for (const profile of this.profiles.values()) {
      totalStability += profile.stabilityScore;
    }
    this.stats.averageStabilityScore = this.profiles.size > 0 ?
      totalStability / this.profiles.size : 0;
  }

  /**
   * Create empty detection result
   */
  private createEmptyDetection(): NoiseEnvironmentDetection {
    return {
      profileId: this.currentProfile?.id || null,
      confidence: this.currentProfile?.confidence / 100 || 0,
      environmentType: this.currentProfile?.environment || 'unknown',
      isNewEnvironment: false,
      suggestedActions: []
    };
  }

  /**
   * Get all profiles
   */
  getProfiles(): AdaptiveNoiseProfile[] {
    return Array.from(this.profiles.values());
  }

  /**
   * Get current active profile
   */
  getCurrentProfile(): AdaptiveNoiseProfile | null {
    return this.currentProfile;
  }

  /**
   * Get profile by ID
   */
  getProfile(id: string): AdaptiveNoiseProfile | null {
    return this.profiles.get(id) || null;
  }

  /**
   * Manually set active profile
   */
  setActiveProfile(profileId: string): boolean {
    const profile = this.profiles.get(profileId);
    if (profile) {
      this.setCurrentProfile(profile);
      return true;
    }
    return false;
  }

  /**
   * Delete a profile
   */
  deleteProfile(profileId: string): boolean {
    if (this.currentProfile?.id === profileId) {
      this.currentProfile = null;
      this.stats.activeProfile = null;
    }

    const deleted = this.profiles.delete(profileId);
    if (deleted) {
      this.saveProfiles();
      this.emit('profileDeleted', profileId);
    }
    return deleted;
  }

  /**
   * Get current statistics
   */
  getStats(): NoiseProfilerStats {
    return { ...this.stats };
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<NoiseProfilerConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.emit('configUpdated', this.config);
  }

  /**
   * Get current configuration
   */
  getConfig(): NoiseProfilerConfig {
    return { ...this.config };
  }

  /**
   * Load stored profiles from storage
   */
  private async loadStoredProfiles(): Promise<void> {
    try {
      // In a real implementation, this would load from persistent storage
      // For now, this is a placeholder
      console.log('[NoiseProfiler] Profile loading from storage not implemented yet');
    } catch (error) {
      console.warn('[NoiseProfiler] Failed to load stored profiles:', error);
    }
  }

  /**
   * Save profiles to storage
   */
  private async saveProfiles(): Promise<void> {
    try {
      // In a real implementation, this would save to persistent storage
      // For now, this is a placeholder
      console.log('[NoiseProfiler] Profile saving to storage not implemented yet');
    } catch (error) {
      console.warn('[NoiseProfiler] Failed to save profiles:', error);
    }
  }

  /**
   * Clean up old unused profiles
   */
  private cleanupOldProfiles(): void {
    const now = Date.now();
    const retentionTime = this.config.profileRetentionDays * 24 * 60 * 60 * 1000;

    for (const [id, profile] of this.profiles.entries()) {
      if (profile.autoDetected &&
          profile.usageCount < 5 &&
          now - profile.lastUsed > retentionTime) {
        this.deleteProfile(id);
      }
    }
  }

  /**
   * Cleanup resources
   */
  destroy(): void {
    this.cleanupOldProfiles();
    this.saveProfiles();
    this.spectralAnalyzer.destroy();
    this.environmentDetector.destroy();
    this.profiles.clear();
    this.learningBuffer = [];
    this.adaptationBuffer = [];
    this.currentProfile = null;
    this.emit('destroyed');
  }
}

/**
 * Spectral analyzer for noise characteristics
 */
class SpectralAnalyzer {
  private bandCount: number;
  private sampleRate: number = 48000;
  private fftSize: number = 1024;

  constructor(bandCount: number) {
    this.bandCount = bandCount;
  }

  async initialize(sampleRate: number): Promise<void> {
    this.sampleRate = sampleRate;
    this.fftSize = Math.min(2048, Math.pow(2, Math.ceil(Math.log2(sampleRate * 0.02))));
  }

  analyzeSpectrum(audioData: Float32Array): Float32Array {
    // Simple spectral analysis - in a real implementation this would use FFT
    const bands = new Float32Array(this.bandCount);
    const samplesPerBand = Math.floor(audioData.length / this.bandCount);

    for (let band = 0; band < this.bandCount; band++) {
      let energy = 0;
      const start = band * samplesPerBand;
      const end = Math.min(start + samplesPerBand, audioData.length);

      for (let i = start; i < end; i++) {
        energy += audioData[i] * audioData[i];
      }

      bands[band] = Math.sqrt(energy / (end - start));
    }

    return bands;
  }

  destroy(): void {
    // Cleanup if needed
  }
}

/**
 * Environment type detector
 */
class EnvironmentDetector {
  initialize(): void {
    // Initialize environment detection
  }

  detectEnvironmentType(spectral: Float32Array, noiseLevel: number): string {
    // Simple heuristic environment detection
    if (noiseLevel < -50) return 'quiet';
    if (noiseLevel < -40) return 'home';
    if (noiseLevel < -30) return 'office';
    if (noiseLevel < -25) return 'cafe';
    return 'outdoor';
  }

  destroy(): void {
    // Cleanup if needed
  }
}