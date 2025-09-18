/**
 * Voice Learning Integration Service
 * Task AI-007: Voice characteristic learning - Pipeline integration
 *
 * This service integrates the voice learning system with the existing
 * audio pipeline, enabling real-time personalized audio enhancement.
 */

import { EventEmitter } from 'events';
import { VoiceCharacteristicsLearner, PersonalizedEnhancementProfile } from './VoiceCharacteristicsLearner';
import { PersonalizedProfileManager } from './PersonalizedProfileManager';
import { VoiceFeatureExtractor } from './VoiceFeatureExtractor';
import { VoiceFingerprintingService } from '../ml/VoiceFingerprintingService';
import { NoiseProfiler } from '../adaptive/NoiseProfiler';
import { AudioBuffer, AudioCallback, AudioMetrics } from '../types';
import { NoiseReduction } from '../NoiseReduction';
import { VolumeNormalizer } from '../VolumeNormalizer';
import { EchoCancellation } from '../EchoCancellation';
import { DynamicRangeCompressor } from '../DynamicRangeCompressor';
import { PacketLossDetection } from '../PacketLossDetection';
import { AudioQualityScoring } from '../AudioQualityScoring';

export interface VoiceLearningConfig {
  enabled: boolean;
  realTimeAdaptation: boolean;
  autoProfileSwitching: boolean;
  qualityThreshold: number; // Minimum quality improvement to apply changes
  adaptationLatency: number; // Maximum latency added by adaptation (ms)
  learningMode: 'passive' | 'active' | 'guided';
  profilePersistence: boolean;
  enhancementIntegration: {
    noiseReduction: boolean;
    volumeNormalization: boolean;
    echoCancellation: boolean;
    dynamicRange: boolean;
    packetLossRecovery: boolean;
  };
}

export interface EnhancementPipeline {
  noiseReduction: NoiseReduction;
  volumeNormalizer: VolumeNormalizer;
  echoCancellation: EchoCancellation;
  dynamicRangeCompressor: DynamicRangeCompressor;
  packetLossDetection: PacketLossDetection;
  qualityScoring: AudioQualityScoring;
}

export interface VoiceLearningStats {
  currentProfileId: string | null;
  adaptationsToday: number;
  qualityImprovement: number; // Overall quality improvement percentage
  learningProgress: number; // 0-100% learning progress
  pipelineLatency: number; // Current pipeline latency in ms
  processingLoad: number; // CPU load percentage
  adaptationAccuracy: number; // How accurate adaptations have been
  profileSwitches: number; // Number of profile switches today
}

export interface AdaptationResult {
  profileId: string;
  adaptationType: 'enhancement' | 'profile-switch' | 'parameter-tuning';
  qualityImprovement: number;
  latencyImpact: number;
  confidence: number;
  applied: boolean;
  reason: string;
}

export class VoiceLearningIntegration extends EventEmitter {
  private config: VoiceLearningConfig;
  private voiceLearner: VoiceCharacteristicsLearner;
  private profileManager: PersonalizedProfileManager;
  private featureExtractor: VoiceFeatureExtractor;
  private enhancementPipeline: EnhancementPipeline;

  // State management
  private isEnabled = false;
  private currentProfile: PersonalizedEnhancementProfile | null = null;
  private adaptationInProgress = false;
  private qualityBuffer: AudioMetrics[] = [];
  private adaptationHistory: AdaptationResult[] = [];

  // Performance tracking
  private stats: VoiceLearningStats;
  private lastAdaptationTime = 0;
  private processingTimes: number[] = [];

  // Audio processing state
  private audioCallback: AudioCallback | null = null;
  private sampleRate: number = 48000;

  constructor(
    sampleRate: number,
    voiceFingerprintingService: VoiceFingerprintingService,
    noiseProfiler: NoiseProfiler,
    config: Partial<VoiceLearningConfig> = {}
  ) {
    super();

    this.sampleRate = sampleRate;
    this.config = {
      enabled: true,
      realTimeAdaptation: true,
      autoProfileSwitching: true,
      qualityThreshold: 5, // 5% improvement threshold
      adaptationLatency: 20, // Max 20ms added latency
      learningMode: 'passive',
      profilePersistence: true,
      enhancementIntegration: {
        noiseReduction: true,
        volumeNormalization: true,
        echoCancellation: true,
        dynamicRange: true,
        packetLossRecovery: true
      },
      ...config
    };

    // Initialize components
    this.voiceLearner = new VoiceCharacteristicsLearner(
      sampleRate,
      voiceFingerprintingService,
      noiseProfiler,
      {
        enabled: this.config.enabled,
        learningMode: this.config.learningMode,
        autoAdaptation: this.config.realTimeAdaptation
      }
    );

    this.profileManager = new PersonalizedProfileManager({
      maxProfiles: 20,
      autoSaveInterval: 30000,
      profileStoragePath: './voice-profiles',
      analyticsEnabled: true
    });

    this.featureExtractor = new VoiceFeatureExtractor(sampleRate);

    this.stats = {
      currentProfileId: null,
      adaptationsToday: 0,
      qualityImprovement: 0,
      learningProgress: 0,
      pipelineLatency: 0,
      processingLoad: 0,
      adaptationAccuracy: 0,
      profileSwitches: 0
    };

    this.setupEventHandlers();
  }

  /**
   * Initialize the voice learning integration system
   */
  async initialize(enhancementPipeline: EnhancementPipeline): Promise<boolean> {
    try {
      this.enhancementPipeline = enhancementPipeline;

      // Initialize all components
      await this.voiceLearner.initialize();
      await this.profileManager.initialize();
      await this.featureExtractor.initialize();

      // Setup pipeline integration
      this.setupPipelineIntegration();

      this.isEnabled = this.config.enabled;

      this.emit('initialized', {
        enabled: this.isEnabled,
        profileCount: this.profileManager.getAllProfiles().length
      });

      console.log('[VoiceLearningIntegration] Initialized successfully');
      return true;
    } catch (error) {
      console.error('[VoiceLearningIntegration] Initialization failed:', error);
      this.emit('error', error);
      return false;
    }
  }

  /**
   * Create audio callback that integrates voice learning with enhancement pipeline
   */
  createAudioCallback(): AudioCallback {
    this.audioCallback = (inputBuffer: AudioBuffer, outputBuffer: AudioBuffer) => {
      const startTime = performance.now();

      try {
        // Process through voice learning system
        this.processVoiceLearning(inputBuffer);

        // Apply personalized enhancements
        this.applyPersonalizedEnhancements(inputBuffer, outputBuffer);

        // Track processing performance
        const processingTime = performance.now() - startTime;
        this.updatePerformanceStats(processingTime);

      } catch (error) {
        console.error('[VoiceLearningIntegration] Audio processing error:', error);
        // Fallback: pass through audio without enhancement
        outputBuffer.data.set(inputBuffer.data);
      }
    };

    return this.audioCallback;
  }

  /**
   * Process audio through voice learning system
   */
  private processVoiceLearning(audioBuffer: AudioBuffer): void {
    if (!this.isEnabled) return;

    // Calculate current quality metrics
    const qualityMetrics = this.enhancementPipeline.qualityScoring.analyzeBuffer(audioBuffer);
    this.qualityBuffer.push(qualityMetrics);

    // Keep quality buffer manageable
    if (this.qualityBuffer.length > 100) {
      this.qualityBuffer.shift();
    }

    // Process through voice learner
    const profile = this.voiceLearner.processAudio(audioBuffer, qualityMetrics);

    // Handle profile changes
    if (profile && profile.id !== this.currentProfile?.id) {
      this.handleProfileChange(profile);
    }

    // Check if adaptation is needed
    if (this.shouldTriggerAdaptation(qualityMetrics)) {
      this.triggerAdaptation(audioBuffer, qualityMetrics);
    }
  }

  /**
   * Apply personalized enhancements based on current profile
   */
  private applyPersonalizedEnhancements(inputBuffer: AudioBuffer, outputBuffer: AudioBuffer): void {
    let processedBuffer = { ...inputBuffer };

    if (!this.currentProfile) {
      // No personalized profile, use default pipeline
      outputBuffer.data.set(inputBuffer.data);
      return;
    }

    const enhancements = this.currentProfile.enhancements;

    try {
      // Apply enhancements in optimal order for this voice
      if (this.config.enhancementIntegration.noiseReduction) {
        processedBuffer = this.applyPersonalizedNoiseReduction(processedBuffer, enhancements.noiseReduction);
      }

      if (this.config.enhancementIntegration.echoCancellation) {
        processedBuffer = this.applyPersonalizedEchoCancellation(processedBuffer, enhancements.echoCancellation);
      }

      if (this.config.enhancementIntegration.volumeNormalization) {
        processedBuffer = this.applyPersonalizedVolumeNormalization(processedBuffer, enhancements.volumeNormalization);
      }

      if (this.config.enhancementIntegration.dynamicRange) {
        processedBuffer = this.applyPersonalizedDynamicRange(processedBuffer, enhancements.dynamicRange);
      }

      outputBuffer.data.set(processedBuffer.data);

    } catch (error) {
      console.error('[VoiceLearningIntegration] Enhancement application failed:', error);
      // Fallback to input
      outputBuffer.data.set(inputBuffer.data);
    }
  }

  /**
   * Apply personalized noise reduction
   */
  private applyPersonalizedNoiseReduction(
    buffer: AudioBuffer,
    settings: PersonalizedEnhancementProfile['enhancements']['noiseReduction']
  ): AudioBuffer {
    // Configure noise reduction based on personalized settings
    const noiseReduction = this.enhancementPipeline.noiseReduction;

    // Apply voice protection mask
    noiseReduction.setVoiceProtectionMask(settings.voiceProtectionMask);

    // Set intensity based on personalized preference
    noiseReduction.setIntensity(settings.intensity);

    // Protect formant frequencies for this voice
    noiseReduction.setFormantProtection(settings.formantProtection);

    // Process audio
    return noiseReduction.process(buffer);
  }

  /**
   * Apply personalized volume normalization
   */
  private applyPersonalizedVolumeNormalization(
    buffer: AudioBuffer,
    settings: PersonalizedEnhancementProfile['enhancements']['volumeNormalization']
  ): AudioBuffer {
    const volumeNormalizer = this.enhancementPipeline.volumeNormalizer;

    // Configure based on voice characteristics
    volumeNormalizer.setTargetLevel(settings.targetLevel);
    volumeNormalizer.setCompressionRatio(settings.compressionRatio);
    volumeNormalizer.setAttackTime(settings.attackTime);
    volumeNormalizer.setReleaseTime(settings.releaseTime);
    volumeNormalizer.setPeakLimiting(settings.peakLimiting);

    // Apply voice-specific energy profile
    volumeNormalizer.setEnergyProfile(settings.voiceEnergyProfile);

    return volumeNormalizer.process(buffer);
  }

  /**
   * Apply personalized echo cancellation
   */
  private applyPersonalizedEchoCancellation(
    buffer: AudioBuffer,
    settings: PersonalizedEnhancementProfile['enhancements']['echoCancellation']
  ): AudioBuffer {
    const echoCancellation = this.enhancementPipeline.echoCancellation;

    // Configure for this voice
    echoCancellation.setFilterLength(settings.filterLength);
    echoCancellation.setAdaptationSpeed(settings.adaptationSpeed);
    echoCancellation.setVoiceActivityThreshold(settings.voiceActivityThreshold);
    echoCancellation.setDoubletalkSensitivity(settings.doubletalkSensitivity);

    // Enable formant preservation for this voice
    if (settings.formantPreservation) {
      echoCancellation.enableFormantPreservation(true);
    }

    return echoCancellation.process(buffer);
  }

  /**
   * Apply personalized dynamic range compression
   */
  private applyPersonalizedDynamicRange(
    buffer: AudioBuffer,
    settings: PersonalizedEnhancementProfile['enhancements']['dynamicRange']
  ): AudioBuffer {
    const dynamicRange = this.enhancementPipeline.dynamicRangeCompressor;

    // Set voice-optimized mode
    dynamicRange.setCompressionMode(settings.compressionMode);
    dynamicRange.setSpectralBalance(settings.spectralBalance);
    dynamicRange.setVoiceClarity(settings.voiceClarity);

    // Apply voice-specific frequency adjustments
    dynamicRange.setPresenceBoost(settings.presenceBoost);
    dynamicRange.setWarmthAdjustment(settings.warmthAdjustment);
    dynamicRange.setBrillianceControl(settings.brillianceControl);
    dynamicRange.setIntelligibilityEnhancement(settings.intelligibilityEnhancement);

    return dynamicRange.process(buffer);
  }

  /**
   * Handle profile change
   */
  private handleProfileChange(newProfile: PersonalizedEnhancementProfile): void {
    const previousProfile = this.currentProfile;
    this.currentProfile = newProfile;
    this.stats.currentProfileId = newProfile.id;
    this.stats.profileSwitches++;

    // Start performance session for new profile
    this.profileManager.startSession(newProfile.id);

    this.emit('profileChanged', {
      previousProfileId: previousProfile?.id || null,
      newProfileId: newProfile.id,
      speakerId: newProfile.speakerId,
      confidence: newProfile.confidence
    });

    console.log(`[VoiceLearningIntegration] Switched to profile ${newProfile.id} for speaker ${newProfile.speakerId}`);
  }

  /**
   * Check if adaptation should be triggered
   */
  private shouldTriggerAdaptation(currentQuality: AudioMetrics): boolean {
    if (!this.config.realTimeAdaptation || this.adaptationInProgress) {
      return false;
    }

    // Throttle adaptations
    if (Date.now() - this.lastAdaptationTime < 5000) { // Minimum 5 seconds between adaptations
      return false;
    }

    // Check if quality has dropped significantly
    if (this.qualityBuffer.length >= 10) {
      const recentQuality = this.qualityBuffer.slice(-5);
      const averageRecent = recentQuality.reduce((sum, q) => sum + q.overallScore, 0) / recentQuality.length;

      const previousQuality = this.qualityBuffer.slice(-15, -5);
      const averagePrevious = previousQuality.reduce((sum, q) => sum + q.overallScore, 0) / previousQuality.length;

      const qualityDrop = averagePrevious - averageRecent;

      return qualityDrop > this.config.qualityThreshold;
    }

    return false;
  }

  /**
   * Trigger adaptation process
   */
  private async triggerAdaptation(audioBuffer: AudioBuffer, qualityMetrics: AudioMetrics): Promise<void> {
    if (this.adaptationInProgress || !this.currentProfile) {
      return;
    }

    this.adaptationInProgress = true;
    this.lastAdaptationTime = Date.now();

    try {
      const beforeQuality = qualityMetrics.overallScore;

      // Try to optimize current profile
      const optimized = await this.profileManager.optimizeProfile(this.currentProfile.id);

      if (optimized) {
        // Measure improvement
        const afterQuality = this.calculateCurrentQuality();
        const improvement = afterQuality - beforeQuality;

        const adaptationResult: AdaptationResult = {
          profileId: this.currentProfile.id,
          adaptationType: 'parameter-tuning',
          qualityImprovement: improvement,
          latencyImpact: 0, // Measured separately
          confidence: 0.8,
          applied: improvement > this.config.qualityThreshold,
          reason: improvement > 0 ? 'Quality improvement achieved' : 'No significant improvement'
        };

        this.adaptationHistory.push(adaptationResult);
        this.stats.adaptationsToday++;

        if (adaptationResult.applied) {
          this.stats.qualityImprovement = this.calculateOverallQualityImprovement();

          this.emit('adaptationApplied', adaptationResult);
        }

        console.log(`[VoiceLearningIntegration] Adaptation completed: ${improvement.toFixed(2)}% improvement`);
      }

    } catch (error) {
      console.error('[VoiceLearningIntegration] Adaptation failed:', error);
    } finally {
      this.adaptationInProgress = false;
    }
  }

  /**
   * Setup event handlers for voice learning components
   */
  private setupEventHandlers(): void {
    // Voice learner events
    this.voiceLearner.on('profileCreated', (data) => {
      this.emit('voiceProfileCreated', data);
    });

    this.voiceLearner.on('profileAdapted', (data) => {
      this.emit('voiceProfileAdapted', data);
    });

    this.voiceLearner.on('learningCompleted', (data) => {
      this.emit('voiceLearningCompleted', data);
    });

    // Profile manager events
    this.profileManager.on('profileOptimized', (data) => {
      this.emit('profileOptimized', data);
    });

    this.profileManager.on('sessionEnded', (data) => {
      this.updateProfileStats(data);
    });
  }

  /**
   * Setup pipeline integration
   */
  private setupPipelineIntegration(): void {
    // Configure enhancement modules for voice learning integration
    if (this.enhancementPipeline.noiseReduction) {
      this.enhancementPipeline.noiseReduction.enableVoiceLearningMode(true);
    }

    if (this.enhancementPipeline.volumeNormalizer) {
      this.enhancementPipeline.volumeNormalizer.enableAdaptiveMode(true);
    }

    if (this.enhancementPipeline.echoCancellation) {
      this.enhancementPipeline.echoCancellation.enableVoiceAdaptation(true);
    }

    if (this.enhancementPipeline.dynamicRangeCompressor) {
      this.enhancementPipeline.dynamicRangeCompressor.enableVoiceOptimization(true);
    }
  }

  /**
   * Update performance statistics
   */
  private updatePerformanceStats(processingTime: number): void {
    this.processingTimes.push(processingTime);

    // Keep processing times manageable
    if (this.processingTimes.length > 100) {
      this.processingTimes.shift();
    }

    // Update average pipeline latency
    this.stats.pipelineLatency = this.processingTimes.reduce((sum, time) => sum + time, 0) / this.processingTimes.length;

    // Estimate processing load (simplified)
    this.stats.processingLoad = Math.min(100, (this.stats.pipelineLatency / this.config.adaptationLatency) * 100);

    // Update learning progress
    const learningStats = this.voiceLearner.getStats();
    this.stats.learningProgress = learningStats.learningProgress;
  }

  /**
   * Update profile statistics
   */
  private updateProfileStats(sessionData: any): void {
    // Record quality measurements
    if (this.qualityBuffer.length > 0) {
      const sessionQuality = this.qualityBuffer.slice(-10); // Last 10 measurements
      sessionQuality.forEach(quality => {
        this.profileManager.recordQualityMeasurement(quality.overallScore);
      });
    }

    // Record performance measurements
    if (this.processingTimes.length > 0) {
      const avgLatency = this.processingTimes.reduce((sum, time) => sum + time, 0) / this.processingTimes.length;
      this.profileManager.recordPerformanceMeasurement({
        latency: avgLatency,
        cpuUsage: this.stats.processingLoad
      });
    }
  }

  /**
   * Calculate current quality
   */
  private calculateCurrentQuality(): number {
    if (this.qualityBuffer.length === 0) return 0;

    const recent = this.qualityBuffer.slice(-5);
    return recent.reduce((sum, q) => sum + q.overallScore, 0) / recent.length;
  }

  /**
   * Calculate overall quality improvement
   */
  private calculateOverallQualityImprovement(): number {
    let totalImprovement = 0;
    let count = 0;

    for (const adaptation of this.adaptationHistory) {
      if (adaptation.applied) {
        totalImprovement += adaptation.qualityImprovement;
        count++;
      }
    }

    return count > 0 ? totalImprovement / count : 0;
  }

  // Public API methods

  /**
   * Enable/disable voice learning
   */
  setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
    this.config.enabled = enabled;

    if (enabled) {
      this.voiceLearner.startLearning();
    } else {
      this.voiceLearner.stopLearning();
    }

    this.emit('enabledChanged', { enabled });
  }

  /**
   * Get current statistics
   */
  getStats(): VoiceLearningStats {
    return { ...this.stats };
  }

  /**
   * Get current profile
   */
  getCurrentProfile(): PersonalizedEnhancementProfile | null {
    return this.currentProfile;
  }

  /**
   * Get all profiles
   */
  getAllProfiles(): PersonalizedEnhancementProfile[] {
    return this.profileManager.getAllProfiles();
  }

  /**
   * Manually set active profile
   */
  setActiveProfile(profileId: string): boolean {
    const profile = this.profileManager.getProfile(profileId);
    if (profile) {
      this.handleProfileChange(profile);
      return true;
    }
    return false;
  }

  /**
   * Start manual learning session
   */
  startLearningSession(profileId?: string): boolean {
    return this.voiceLearner.startLearning(profileId);
  }

  /**
   * Stop learning session
   */
  stopLearningSession(): boolean {
    return this.voiceLearner.stopLearning();
  }

  /**
   * Get adaptation history
   */
  getAdaptationHistory(): AdaptationResult[] {
    return [...this.adaptationHistory];
  }

  /**
   * Get current configuration
   */
  getConfig(): VoiceLearningConfig {
    return { ...this.config };
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<VoiceLearningConfig>): void {
    this.config = { ...this.config, ...newConfig };

    // Update learner config
    this.voiceLearner.updateConfig({
      enabled: this.config.enabled,
      learningMode: this.config.learningMode,
      autoAdaptation: this.config.realTimeAdaptation
    });

    this.emit('configUpdated', this.config);
  }

  /**
   * Export current profile
   */
  async exportProfile(profileId?: string): Promise<string | null> {
    const id = profileId || this.currentProfile?.id;
    if (!id) return null;

    return await this.profileManager.exportProfile(id);
  }

  /**
   * Import profile
   */
  async importProfile(profileData: string): Promise<boolean> {
    const profile = await this.profileManager.importProfile(profileData);
    return profile !== null;
  }

  /**
   * Get profile analytics
   */
  getProfileAnalytics(profileId?: string): any {
    const id = profileId || this.currentProfile?.id;
    if (!id) return null;

    return this.profileManager.getProfileAnalytics(id);
  }

  /**
   * Get profile suggestions
   */
  getProfileSuggestions(profileId?: string): any[] {
    const id = profileId || this.currentProfile?.id;
    if (!id) return [];

    return this.profileManager.getProfileSuggestions(id);
  }

  /**
   * Cleanup and destroy integration
   */
  async destroy(): Promise<void> {
    // Stop any active learning
    if (this.voiceLearner) {
      this.voiceLearner.stopLearning();
      this.voiceLearner.destroy();
    }

    // Stop profile management
    if (this.profileManager) {
      await this.profileManager.destroy();
    }

    // Stop feature extraction
    if (this.featureExtractor) {
      this.featureExtractor.destroy();
    }

    // Clear state
    this.currentProfile = null;
    this.qualityBuffer = [];
    this.adaptationHistory = [];
    this.processingTimes = [];

    this.emit('destroyed');
  }
}