/**
 * Voice Characteristics Learning Service
 * Task AI-007: Personalized audio enhancement profiles
 * Based on AUDIO_PROCESSING.md section 2.4 and dependency on AI-006
 *
 * This service learns individual voice characteristics to create personalized
 * audio enhancement profiles for optimal speech quality and processing.
 */

import { EventEmitter } from 'events';
import { VoiceProfile, VoiceFeatures, AudioBuffer } from '../types';
import { VoiceFingerprintingService, VoiceIdentificationResult } from '../ml/VoiceFingerprintingService';
import { NoiseProfiler, AdaptiveNoiseProfile } from '../adaptive/NoiseProfiler';

export interface PersonalizedEnhancementProfile {
  id: string;
  speakerId: string;
  name?: string;

  // Voice characteristics
  voiceProfile: VoiceProfile;
  confidence: number; // 0-100% confidence in this profile

  // Personalized enhancement settings
  enhancements: {
    noiseReduction: PersonalizedNoiseReduction;
    volumeNormalization: PersonalizedVolumeControl;
    echoCancellation: PersonalizedEchoControl;
    dynamicRange: PersonalizedDynamicRange;
    packetLossRecovery: PersonalizedPacketLossConfig;
  };

  // Learning metadata
  learningSessions: LearningSession[];
  totalLearningTime: number; // seconds
  samplesAnalyzed: number;
  lastUpdated: number;
  createdAt: number;

  // Performance metrics
  qualityImprovement: {
    snrImprovement: number; // dB
    clarityImprovement: number; // 0-100%
    stabilityImprovement: number; // 0-100%
    overallScore: number; // 0-100%
  };

  // Environmental adaptation
  environmentProfiles: Map<string, EnvironmentSpecificProfile>; // Maps noise profile ID to voice adaptations
  adaptiveThresholds: AdaptiveThresholds;
}

export interface PersonalizedNoiseReduction {
  intensity: 'light' | 'medium' | 'aggressive' | 'adaptive';
  spectralProfile: Float32Array; // Voice-specific spectral preservation
  voiceProtectionMask: Float32Array; // Frequencies to preserve for this voice
  adaptationRate: number; // How fast to adapt to voice changes
  formantProtection: number[]; // Specific formant frequencies to protect
  breathNoiseHandling: 'preserve' | 'reduce' | 'eliminate';
  clickReduction: number; // 0-1 amount of mouth click reduction
}

export interface PersonalizedVolumeControl {
  targetLevel: number; // dBFS - personalized target based on voice characteristics
  dynamicRange: number; // Preferred dynamic range for this speaker
  compressionRatio: number; // Optimal compression ratio
  attackTime: number; // Voice-specific attack time
  releaseTime: number; // Voice-specific release time
  makeupGain: number; // Automatic makeup gain calculation
  peakLimiting: number; // dB - voice-specific peak limiting
  voiceEnergyProfile: Float32Array; // Expected energy distribution
}

export interface PersonalizedEchoControl {
  filterLength: number; // Optimal filter length for this voice
  adaptationSpeed: number; // Voice-specific adaptation rate
  voiceActivityThreshold: number; // Personalized VAD threshold
  doubletalkSensitivity: number; // How sensitive to doubletalk
  residualSuppressionStrength: number; // Amount of residual suppression
  formantPreservation: boolean; // Extra formant preservation for this voice
}

export interface PersonalizedDynamicRange {
  compressionMode: 'voice-optimized' | 'presentation' | 'conversation' | 'adaptive';
  spectralBalance: number; // Optimal spectral balance for this voice
  voiceClarity: number; // Enhancement factor for voice clarity
  presenceBoost: number; // dB boost in presence frequencies
  warmthAdjustment: number; // Low-mid frequency adjustment
  brillianceControl: number; // High frequency adjustment
  intelligibilityEnhancement: number; // Speech intelligibility factor
}

export interface PersonalizedPacketLossConfig {
  voiceModel: VoicePredictionModel;
  adaptationRate: number; // How fast to learn voice patterns
  predictionAccuracy: number; // Current prediction accuracy
  recoveryStrategies: RecoveryStrategy[]; // Ordered by preference for this voice
  confidenceThreshold: number; // Minimum confidence for gap filling
  maxGapDuration: number; // Max gap this voice model can handle
}

export interface VoicePredictionModel {
  fundamentalFreqModel: Float32Array; // Pitch prediction model
  formantModel: Float32Array; // Formant prediction model
  spectralModel: Float32Array; // Spectral envelope model
  temporalModel: Float32Array; // Temporal pattern model
  energyModel: Float32Array; // Energy pattern model
  phonemeTransitions: Map<string, number>; // Phoneme transition probabilities
  modelConfidence: number; // 0-1 confidence in model accuracy
  trainingDuration: number; // Total training time in seconds
}

export interface RecoveryStrategy {
  type: 'prediction' | 'interpolation' | 'repetition' | 'comfort-noise';
  confidence: number; // How well this strategy works for this voice
  maxGapLength: number; // Maximum gap length this strategy can handle
  quality: number; // Expected quality score for this strategy
}

export interface LearningSession {
  id: string;
  startTime: number;
  endTime: number;
  samplesProcessed: number;
  qualityScores: number[]; // Quality scores during session
  adaptationProgress: number; // 0-100% adaptation progress
  environmentId?: string; // Associated noise profile if any
  improvements: {
    before: QualityMetrics;
    after: QualityMetrics;
    delta: QualityMetrics;
  };
}

export interface QualityMetrics {
  snr: number;
  clarity: number;
  stability: number;
  distortion: number;
  overall: number;
}

export interface EnvironmentSpecificProfile {
  environmentId: string;
  environmentType: string;
  voiceAdaptation: VoiceProfile; // How voice characteristics change in this environment
  enhancementAdjustments: {
    noiseReductionAdjustment: number; // Multiplier for noise reduction intensity
    volumeAdjustment: number; // dB adjustment for volume
    clarityBoost: number; // Additional clarity enhancement
    compressionAdjustment: number; // Compression ratio adjustment
  };
  qualityImprovement: QualityMetrics;
  confidence: number;
  usageCount: number;
  lastUsed: number;
}

export interface AdaptiveThresholds {
  qualityThreshold: number; // Minimum quality to maintain
  adaptationTrigger: number; // Quality drop that triggers re-adaptation
  learningRate: number; // How fast to adapt to changes
  stabilityRequirement: number; // Stability needed before trusting adaptations
  convergenceThreshold: number; // When to consider learning "complete"
}

export interface VoiceLearningConfig {
  enabled: boolean;
  minLearningDuration: number; // seconds - minimum time to build reliable profile
  maxProfiles: number; // maximum number of voice profiles to maintain
  adaptationRate: number; // 0.0-1.0 - how fast to adapt profiles
  qualityThreshold: number; // minimum quality improvement to keep adaptations
  autoAdaptation: boolean; // automatically adapt to voice changes
  profileExpiration: number; // days - how long to keep unused profiles
  learningMode: 'passive' | 'active' | 'guided'; // learning interaction mode
  requireUserConfirmation: boolean; // confirm before applying major adaptations
  crossEnvironmentLearning: boolean; // learn how voice changes across environments
  personalizedDefaults: boolean; // use learned characteristics as defaults
}

export interface VoiceLearningStats {
  totalProfiles: number;
  activeLearning: boolean;
  currentProfileId: string | null;
  learningProgress: number; // 0-100% for current profile
  totalLearningTime: number; // Total time spent learning all profiles
  averageQualityImprovement: number; // Average quality improvement across all profiles
  profileAccuracy: number; // How accurately profiles predict voice characteristics
  adaptationCount: number; // Number of adaptations made today
  environmentsLearned: number; // Number of different environments learned
  predictionAccuracy: number; // Accuracy of voice prediction models
}

export class VoiceCharacteristicsLearner extends EventEmitter {
  private config: VoiceLearningConfig;
  private profiles: Map<string, PersonalizedEnhancementProfile> = new Map();
  private currentProfile: PersonalizedEnhancementProfile | null = null;
  private learningBuffer: AudioBuffer[] = [];
  private qualityBuffer: QualityMetrics[] = [];

  // Dependencies
  private voiceFingerprintingService: VoiceFingerprintingService;
  private noiseProfiler: NoiseProfiler;

  // Learning state
  private isLearning = false;
  private currentSession: LearningSession | null = null;
  private sessionStartTime = 0;
  private learningStats: VoiceLearningStats;

  // Analysis components
  private sampleRate: number;
  private analysisWindowSize = 1024;
  private featureExtractor: VoiceFeatureExtractor;
  private enhancementOptimizer: EnhancementOptimizer;
  private qualityAnalyzer: VoiceQualityAnalyzer;

  constructor(
    sampleRate: number,
    voiceFingerprintingService: VoiceFingerprintingService,
    noiseProfiler: NoiseProfiler,
    config: Partial<VoiceLearningConfig> = {}
  ) {
    super();

    this.sampleRate = sampleRate;
    this.voiceFingerprintingService = voiceFingerprintingService;
    this.noiseProfiler = noiseProfiler;

    this.config = {
      enabled: true,
      minLearningDuration: 60, // 1 minute minimum
      maxProfiles: 10,
      adaptationRate: 0.1,
      qualityThreshold: 0.05, // 5% improvement required
      autoAdaptation: true,
      profileExpiration: 90, // 90 days
      learningMode: 'passive',
      requireUserConfirmation: false,
      crossEnvironmentLearning: true,
      personalizedDefaults: true,
      ...config
    };

    this.learningStats = {
      totalProfiles: 0,
      activeLearning: false,
      currentProfileId: null,
      learningProgress: 0,
      totalLearningTime: 0,
      averageQualityImprovement: 0,
      profileAccuracy: 0,
      adaptationCount: 0,
      environmentsLearned: 0,
      predictionAccuracy: 0
    };

    this.featureExtractor = new VoiceFeatureExtractor(sampleRate);
    this.enhancementOptimizer = new EnhancementOptimizer();
    this.qualityAnalyzer = new VoiceQualityAnalyzer();

    this.setupEventListeners();
    this.loadPersistedProfiles();
  }

  /**
   * Initialize the voice learning service
   */
  async initialize(): Promise<boolean> {
    try {
      await this.featureExtractor.initialize();
      await this.enhancementOptimizer.initialize();
      await this.qualityAnalyzer.initialize();

      // Load default profiles if none exist
      if (this.profiles.size === 0) {
        this.createDefaultProfile();
      }

      this.emit('initialized');
      console.log(`[VoiceCharacteristicsLearner] Initialized with ${this.profiles.size} profiles`);
      return true;
    } catch (error) {
      this.emit('error', error);
      console.error('[VoiceCharacteristicsLearner] Initialization failed:', error);
      return false;
    }
  }

  /**
   * Start voice learning session
   */
  startLearning(profileId?: string): boolean {
    if (!this.config.enabled || this.isLearning) {
      return false;
    }

    this.isLearning = true;
    this.sessionStartTime = performance.now();
    this.learningStats.activeLearning = true;

    // Create or find profile
    if (profileId && this.profiles.has(profileId)) {
      this.currentProfile = this.profiles.get(profileId)!;
    } else {
      // Start with default profile, will create specific profile when speaker is identified
      this.currentProfile = null;
    }

    // Create learning session
    this.currentSession = {
      id: this.generateSessionId(),
      startTime: Date.now(),
      endTime: 0,
      samplesProcessed: 0,
      qualityScores: [],
      adaptationProgress: 0,
      improvements: {
        before: this.getCurrentQualityBaseline(),
        after: this.getCurrentQualityBaseline(),
        delta: this.createEmptyQualityMetrics()
      }
    };

    this.emit('learningStarted', {
      sessionId: this.currentSession.id,
      profileId: this.currentProfile?.id || null
    });

    console.log('[VoiceCharacteristicsLearner] Learning session started');
    return true;
  }

  /**
   * Stop voice learning session
   */
  stopLearning(): boolean {
    if (!this.isLearning) {
      return false;
    }

    this.isLearning = false;
    this.learningStats.activeLearning = false;

    if (this.currentSession) {
      this.currentSession.endTime = Date.now();
      this.currentSession.improvements.after = this.getCurrentQualityBaseline();
      this.currentSession.improvements.delta = this.calculateQualityDelta(
        this.currentSession.improvements.before,
        this.currentSession.improvements.after
      );

      // Save session to profile if we have one
      if (this.currentProfile) {
        this.currentProfile.learningSessions.push(this.currentSession);
        this.updateProfileStats(this.currentProfile, this.currentSession);
      }

      this.emit('learningCompleted', {
        sessionId: this.currentSession.id,
        profileId: this.currentProfile?.id || null,
        improvements: this.currentSession.improvements,
        duration: this.currentSession.endTime - this.currentSession.startTime
      });

      this.currentSession = null;
    }

    // Save profiles
    this.persistProfiles();

    console.log('[VoiceCharacteristicsLearner] Learning session completed');
    return true;
  }

  /**
   * Process audio for voice learning and enhancement optimization
   */
  processAudio(audioBuffer: AudioBuffer, currentQuality?: QualityMetrics): PersonalizedEnhancementProfile | null {
    if (!this.config.enabled) {
      return this.currentProfile;
    }

    // Add to learning buffer
    this.learningBuffer.push({ ...audioBuffer });

    // Maintain buffer size
    const maxBufferSize = Math.ceil(this.config.minLearningDuration * this.sampleRate / audioBuffer.frameCount);
    while (this.learningBuffer.length > maxBufferSize) {
      this.learningBuffer.shift();
    }

    // Process voice identification
    const voiceFeatures = this.featureExtractor.extractFeatures(audioBuffer);
    const voiceIdentification = this.voiceFingerprintingService.processAudio(audioBuffer.data);

    if (voiceIdentification) {
      this.handleVoiceIdentification(voiceIdentification, voiceFeatures, audioBuffer, currentQuality);
    }

    // Update learning progress
    if (this.isLearning && this.currentSession) {
      this.updateLearningProgress(audioBuffer, currentQuality);
    }

    return this.currentProfile;
  }

  /**
   * Handle voice identification and profile management
   */
  private handleVoiceIdentification(
    identification: VoiceIdentificationResult,
    features: VoiceFeatures,
    audioBuffer: AudioBuffer,
    currentQuality?: QualityMetrics
  ): void {
    const speakerId = identification.speakerId;
    if (!speakerId) return;

    // Find or create personalized profile
    let profile = this.findProfileBySpeakerId(speakerId);

    if (!profile) {
      if (identification.isNewSpeaker && this.profiles.size < this.config.maxProfiles) {
        profile = this.createPersonalizedProfile(speakerId, identification.voiceProfile, features);
        this.emit('profileCreated', profile);
      } else {
        // Use default profile
        profile = this.getDefaultProfile();
      }
    }

    // Switch to this profile if different
    if (this.currentProfile?.id !== profile.id) {
      this.switchToProfile(profile);
    }

    // Learn and adapt if in learning mode
    if (this.isLearning || this.config.autoAdaptation) {
      this.adaptProfile(profile, features, audioBuffer, currentQuality);
    }
  }

  /**
   * Create a new personalized enhancement profile
   */
  private createPersonalizedProfile(
    speakerId: string,
    voiceProfile: VoiceProfile,
    features: VoiceFeatures
  ): PersonalizedEnhancementProfile {
    const profileId = this.generateProfileId();

    // Analyze voice characteristics to determine optimal enhancements
    const optimalEnhancements = this.enhancementOptimizer.optimizeForVoice(voiceProfile, features);

    const profile: PersonalizedEnhancementProfile = {
      id: profileId,
      speakerId: speakerId,
      voiceProfile: { ...voiceProfile },
      confidence: 60, // Start with moderate confidence
      enhancements: optimalEnhancements,
      learningSessions: [],
      totalLearningTime: 0,
      samplesAnalyzed: 0,
      lastUpdated: Date.now(),
      createdAt: Date.now(),
      qualityImprovement: {
        snrImprovement: 0,
        clarityImprovement: 0,
        stabilityImprovement: 0,
        overallScore: 0
      },
      environmentProfiles: new Map(),
      adaptiveThresholds: this.createDefaultAdaptiveThresholds()
    };

    this.profiles.set(profileId, profile);
    this.learningStats.totalProfiles = this.profiles.size;

    console.log(`[VoiceCharacteristicsLearner] Created personalized profile for speaker ${speakerId}`);
    return profile;
  }

  /**
   * Adapt profile based on new voice data and quality metrics
   */
  private adaptProfile(
    profile: PersonalizedEnhancementProfile,
    features: VoiceFeatures,
    audioBuffer: AudioBuffer,
    currentQuality?: QualityMetrics
  ): void {
    const adaptationRate = this.config.adaptationRate;

    // Update voice profile with new characteristics
    this.adaptVoiceProfile(profile.voiceProfile, features, adaptationRate);

    // Analyze current audio environment
    const currentEnvironment = this.noiseProfiler.getCurrentProfile();
    if (currentEnvironment && this.config.crossEnvironmentLearning) {
      this.adaptToEnvironment(profile, currentEnvironment, features, currentQuality);
    }

    // Optimize enhancements based on current performance
    if (currentQuality) {
      this.optimizeEnhancements(profile, currentQuality, features);
    }

    // Update profile metadata
    profile.samplesAnalyzed += audioBuffer.frameCount;
    profile.lastUpdated = Date.now();
    profile.confidence = Math.min(100, profile.confidence + 0.1);

    this.emit('profileAdapted', {
      profileId: profile.id,
      adaptationRate: adaptationRate,
      confidence: profile.confidence
    });
  }

  /**
   * Adapt voice profile characteristics
   */
  private adaptVoiceProfile(profile: VoiceProfile, features: VoiceFeatures, rate: number): void {
    // Adapt fundamental frequency
    if (features.fundamentalFrequency > 0) {
      profile.fundamentalFreq = profile.fundamentalFreq * (1 - rate) + features.fundamentalFrequency * rate;
    }

    // Adapt spectral envelope
    for (let i = 0; i < Math.min(profile.spectralEnvelope.length, features.spectralFeatures.length); i++) {
      profile.spectralEnvelope[i] = profile.spectralEnvelope[i] * (1 - rate) + features.spectralFeatures[i] * rate;
    }

    // Adapt temporal patterns
    for (let i = 0; i < Math.min(profile.temporalPatterns.length, features.temporalFeatures.length); i++) {
      profile.temporalPatterns[i] = profile.temporalPatterns[i] * (1 - rate) + features.temporalFeatures[i] * rate;
    }

    // Update energy profile
    const currentEnergy = this.calculateFeatureEnergy(features);
    profile.energyProfile = profile.energyProfile * (1 - rate) + currentEnergy * rate;

    profile.lastUpdated = Date.now();
  }

  /**
   * Adapt to specific environment conditions
   */
  private adaptToEnvironment(
    profile: PersonalizedEnhancementProfile,
    environment: AdaptiveNoiseProfile,
    features: VoiceFeatures,
    currentQuality?: QualityMetrics
  ): void {
    const envId = environment.id;

    // Get or create environment-specific profile
    let envProfile = profile.environmentProfiles.get(envId);
    if (!envProfile) {
      envProfile = this.createEnvironmentSpecificProfile(environment, profile.voiceProfile);
      profile.environmentProfiles.set(envId, envProfile);
      this.learningStats.environmentsLearned = profile.environmentProfiles.size;
    }

    // Adapt voice characteristics for this environment
    this.adaptVoiceProfile(envProfile.voiceAdaptation, features, this.config.adaptationRate);

    // Optimize enhancement adjustments for this environment
    if (currentQuality) {
      this.optimizeEnvironmentEnhancements(envProfile, currentQuality, environment);
    }

    envProfile.usageCount++;
    envProfile.lastUsed = Date.now();
    envProfile.confidence = Math.min(100, envProfile.confidence + 0.5);
  }

  /**
   * Optimize enhancement settings based on quality feedback
   */
  private optimizeEnhancements(
    profile: PersonalizedEnhancementProfile,
    quality: QualityMetrics,
    features: VoiceFeatures
  ): void {
    const targetQuality = 85; // Target quality score
    const qualityGap = targetQuality - quality.overall;

    if (Math.abs(qualityGap) < profile.adaptiveThresholds.qualityThreshold) {
      return; // Quality is acceptable, no optimization needed
    }

    // Optimize based on specific quality issues
    if (quality.snr < 20) {
      this.optimizeNoiseReduction(profile, quality, features);
    }

    if (quality.clarity < 80) {
      this.optimizeClarityEnhancement(profile, quality, features);
    }

    if (quality.stability < 75) {
      this.optimizeStabilityControls(profile, quality, features);
    }

    if (quality.distortion > 5) {
      this.optimizeDistortionReduction(profile, quality, features);
    }

    this.learningStats.adaptationCount++;
  }

  /**
   * Optimize noise reduction for this voice
   */
  private optimizeNoiseReduction(
    profile: PersonalizedEnhancementProfile,
    quality: QualityMetrics,
    features: VoiceFeatures
  ): void {
    const noiseReduction = profile.enhancements.noiseReduction;

    // Adjust intensity based on SNR
    if (quality.snr < 10) {
      noiseReduction.intensity = 'aggressive';
    } else if (quality.snr < 15) {
      noiseReduction.intensity = 'medium';
    } else {
      noiseReduction.intensity = 'light';
    }

    // Update voice protection mask based on formants
    this.updateVoiceProtectionMask(noiseReduction, features);

    // Adjust adaptation rate based on voice stability
    noiseReduction.adaptationRate = Math.max(0.01, Math.min(0.2, 0.1 / (quality.stability / 100)));
  }

  /**
   * Update voice protection mask to preserve important voice frequencies
   */
  private updateVoiceProtectionMask(
    noiseReduction: PersonalizedNoiseReduction,
    features: VoiceFeatures
  ): void {
    // Create protection mask based on voice characteristics
    const maskSize = noiseReduction.voiceProtectionMask.length;
    const fundamentalFreq = features.fundamentalFrequency;

    // Protect fundamental frequency and harmonics
    if (fundamentalFreq > 0) {
      for (let i = 0; i < maskSize; i++) {
        const freq = (i / maskSize) * (this.sampleRate / 2);
        const harmonic = Math.round(freq / fundamentalFreq);

        if (harmonic >= 1 && harmonic <= 5 && Math.abs(freq - harmonic * fundamentalFreq) < 50) {
          noiseReduction.voiceProtectionMask[i] = Math.max(0.8, noiseReduction.voiceProtectionMask[i]);
        }
      }
    }

    // Protect spectral peaks (formants)
    for (let i = 0; i < features.spectralFeatures.length && i < maskSize; i++) {
      const energy = features.spectralFeatures[i];
      const threshold = 0.7; // Protection threshold

      if (energy > threshold) {
        noiseReduction.voiceProtectionMask[i] = Math.max(0.6, noiseReduction.voiceProtectionMask[i]);
      }
    }
  }

  // Helper methods and utilities

  private setupEventListeners(): void {
    // Listen to voice fingerprinting events
    this.voiceFingerprintingService.on('new-speaker-detected', (data) => {
      this.handleNewSpeakerDetected(data);
    });

    // Listen to noise profiler events
    this.noiseProfiler.on('profileSwitched', (profile) => {
      this.handleEnvironmentChange(profile);
    });
  }

  private handleNewSpeakerDetected(data: any): void {
    if (this.isLearning && this.config.learningMode === 'active') {
      this.emit('newSpeakerDetected', {
        speakerId: data.speakerId,
        canCreateProfile: this.profiles.size < this.config.maxProfiles
      });
    }
  }

  private handleEnvironmentChange(profile: AdaptiveNoiseProfile): void {
    if (this.currentProfile && this.config.crossEnvironmentLearning) {
      this.emit('environmentChanged', {
        environmentId: profile.id,
        environmentType: profile.environment,
        profileId: this.currentProfile.id
      });
    }
  }

  private findProfileBySpeakerId(speakerId: string): PersonalizedEnhancementProfile | null {
    for (const profile of this.profiles.values()) {
      if (profile.speakerId === speakerId) {
        return profile;
      }
    }
    return null;
  }

  private switchToProfile(profile: PersonalizedEnhancementProfile): void {
    this.currentProfile = profile;
    this.learningStats.currentProfileId = profile.id;

    this.emit('profileSwitched', {
      profileId: profile.id,
      speakerId: profile.speakerId,
      confidence: profile.confidence
    });
  }

  private getDefaultProfile(): PersonalizedEnhancementProfile {
    // Return the first profile or create a generic one
    const firstProfile = Array.from(this.profiles.values())[0];
    if (firstProfile) return firstProfile;

    return this.createDefaultProfile();
  }

  private createDefaultProfile(): PersonalizedEnhancementProfile {
    const profileId = this.generateProfileId();
    const defaultVoiceProfile = this.createDefaultVoiceProfile();
    const defaultEnhancements = this.enhancementOptimizer.createDefaultEnhancements();

    const profile: PersonalizedEnhancementProfile = {
      id: profileId,
      speakerId: 'default',
      name: 'Default Profile',
      voiceProfile: defaultVoiceProfile,
      confidence: 50,
      enhancements: defaultEnhancements,
      learningSessions: [],
      totalLearningTime: 0,
      samplesAnalyzed: 0,
      lastUpdated: Date.now(),
      createdAt: Date.now(),
      qualityImprovement: {
        snrImprovement: 0,
        clarityImprovement: 0,
        stabilityImprovement: 0,
        overallScore: 0
      },
      environmentProfiles: new Map(),
      adaptiveThresholds: this.createDefaultAdaptiveThresholds()
    };

    this.profiles.set(profileId, profile);
    this.learningStats.totalProfiles = this.profiles.size;

    return profile;
  }

  private createDefaultVoiceProfile(): VoiceProfile {
    return {
      fundamentalFreq: 120, // Average human voice
      formantFrequencies: [700, 1220, 2600], // Average formants
      spectralEnvelope: new Float32Array(32).fill(0.5),
      temporalPatterns: new Float32Array(16).fill(0.5),
      energyProfile: 0.3,
      lastUpdated: Date.now()
    };
  }

  private createDefaultAdaptiveThresholds(): AdaptiveThresholds {
    return {
      qualityThreshold: 5, // 5% improvement threshold
      adaptationTrigger: 10, // 10% quality drop triggers adaptation
      learningRate: 0.1,
      stabilityRequirement: 80, // 80% stability required
      convergenceThreshold: 95 // 95% confidence for convergence
    };
  }

  private createEnvironmentSpecificProfile(
    environment: AdaptiveNoiseProfile,
    baseVoice: VoiceProfile
  ): EnvironmentSpecificProfile {
    return {
      environmentId: environment.id,
      environmentType: environment.environment,
      voiceAdaptation: { ...baseVoice },
      enhancementAdjustments: {
        noiseReductionAdjustment: 1.0,
        volumeAdjustment: 0.0,
        clarityBoost: 0.0,
        compressionAdjustment: 1.0
      },
      qualityImprovement: this.createEmptyQualityMetrics(),
      confidence: 50,
      usageCount: 0,
      lastUsed: Date.now()
    };
  }

  // Additional helper methods (continued in next part due to length)
  private updateLearningProgress(audioBuffer: AudioBuffer, currentQuality?: QualityMetrics): void {
    if (!this.currentSession) return;

    this.currentSession.samplesProcessed += audioBuffer.frameCount;

    if (currentQuality) {
      this.currentSession.qualityScores.push(currentQuality.overall);
      this.qualityBuffer.push(currentQuality);

      // Keep quality buffer manageable
      if (this.qualityBuffer.length > 100) {
        this.qualityBuffer.shift();
      }
    }

    // Update learning progress based on session duration
    const sessionDuration = (performance.now() - this.sessionStartTime) / 1000;
    this.learningStats.learningProgress = Math.min(100, (sessionDuration / this.config.minLearningDuration) * 100);
    this.learningStats.totalLearningTime += audioBuffer.frameCount / this.sampleRate;

    // Update adaptation progress
    this.currentSession.adaptationProgress = this.learningStats.learningProgress;
  }

  private updateProfileStats(profile: PersonalizedEnhancementProfile, session: LearningSession): void {
    profile.totalLearningTime += (session.endTime - session.startTime) / 1000;

    // Update quality improvement metrics
    const improvement = session.improvements.delta;
    const weight = 0.1; // Weight for new data

    profile.qualityImprovement.snrImprovement =
      profile.qualityImprovement.snrImprovement * (1 - weight) + improvement.snr * weight;
    profile.qualityImprovement.clarityImprovement =
      profile.qualityImprovement.clarityImprovement * (1 - weight) + improvement.clarity * weight;
    profile.qualityImprovement.stabilityImprovement =
      profile.qualityImprovement.stabilityImprovement * (1 - weight) + improvement.stability * weight;
    profile.qualityImprovement.overallScore =
      profile.qualityImprovement.overallScore * (1 - weight) + improvement.overall * weight;

    // Update learning stats
    this.updateGlobalStats();
  }

  private updateGlobalStats(): void {
    let totalImprovement = 0;
    let profileCount = 0;

    for (const profile of this.profiles.values()) {
      totalImprovement += profile.qualityImprovement.overallScore;
      profileCount++;
    }

    this.learningStats.averageQualityImprovement = profileCount > 0 ? totalImprovement / profileCount : 0;
    this.learningStats.totalProfiles = this.profiles.size;

    // Calculate accuracy based on recent learning sessions
    let accuracySum = 0;
    let sessionCount = 0;

    for (const profile of this.profiles.values()) {
      for (const session of profile.learningSessions.slice(-5)) { // Last 5 sessions
        accuracySum += session.improvements.delta.overall > 0 ? 100 : 0;
        sessionCount++;
      }
    }

    this.learningStats.profileAccuracy = sessionCount > 0 ? accuracySum / sessionCount : 0;
  }

  private getCurrentQualityBaseline(): QualityMetrics {
    if (this.qualityBuffer.length === 0) {
      return this.createEmptyQualityMetrics();
    }

    // Average last few quality measurements
    const recentMetrics = this.qualityBuffer.slice(-10);
    return {
      snr: recentMetrics.reduce((sum, m) => sum + m.snr, 0) / recentMetrics.length,
      clarity: recentMetrics.reduce((sum, m) => sum + m.clarity, 0) / recentMetrics.length,
      stability: recentMetrics.reduce((sum, m) => sum + m.stability, 0) / recentMetrics.length,
      distortion: recentMetrics.reduce((sum, m) => sum + m.distortion, 0) / recentMetrics.length,
      overall: recentMetrics.reduce((sum, m) => sum + m.overall, 0) / recentMetrics.length
    };
  }

  private calculateQualityDelta(before: QualityMetrics, after: QualityMetrics): QualityMetrics {
    return {
      snr: after.snr - before.snr,
      clarity: after.clarity - before.clarity,
      stability: after.stability - before.stability,
      distortion: before.distortion - after.distortion, // Reduction in distortion is positive
      overall: after.overall - before.overall
    };
  }

  private createEmptyQualityMetrics(): QualityMetrics {
    return {
      snr: 0,
      clarity: 0,
      stability: 0,
      distortion: 0,
      overall: 0
    };
  }

  private calculateFeatureEnergy(features: VoiceFeatures): number {
    let energy = 0;
    for (let i = 0; i < features.spectralFeatures.length; i++) {
      energy += features.spectralFeatures[i] * features.spectralFeatures[i];
    }
    return Math.sqrt(energy / features.spectralFeatures.length);
  }

  private generateProfileId(): string {
    return `voice_profile_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateSessionId(): string {
    return `learning_session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private optimizeClarityEnhancement(profile: PersonalizedEnhancementProfile, quality: QualityMetrics, features: VoiceFeatures): void {
    // Implementation for clarity optimization
    const dynamicRange = profile.enhancements.dynamicRange;
    dynamicRange.voiceClarity = Math.min(3.0, dynamicRange.voiceClarity + 0.1);
    dynamicRange.presenceBoost = Math.min(6.0, dynamicRange.presenceBoost + 0.2);
  }

  private optimizeStabilityControls(profile: PersonalizedEnhancementProfile, quality: QualityMetrics, features: VoiceFeatures): void {
    // Implementation for stability optimization
    const volumeControl = profile.enhancements.volumeNormalization;
    volumeControl.compressionRatio = Math.min(6.0, volumeControl.compressionRatio + 0.1);
    volumeControl.releaseTime = Math.max(50, volumeControl.releaseTime - 5);
  }

  private optimizeDistortionReduction(profile: PersonalizedEnhancementProfile, quality: QualityMetrics, features: VoiceFeatures): void {
    // Implementation for distortion reduction
    const volumeControl = profile.enhancements.volumeNormalization;
    volumeControl.peakLimiting = Math.max(-12, volumeControl.peakLimiting - 0.5);
    volumeControl.targetLevel = Math.max(-18, volumeControl.targetLevel - 0.5);
  }

  private optimizeEnvironmentEnhancements(envProfile: EnvironmentSpecificProfile, quality: QualityMetrics, environment: AdaptiveNoiseProfile): void {
    // Adjust enhancements based on environment and quality
    if (quality.snr < 15) {
      envProfile.enhancementAdjustments.noiseReductionAdjustment = Math.min(2.0, envProfile.enhancementAdjustments.noiseReductionAdjustment + 0.1);
    }

    if (quality.clarity < 75) {
      envProfile.enhancementAdjustments.clarityBoost = Math.min(3.0, envProfile.enhancementAdjustments.clarityBoost + 0.1);
    }
  }

  private loadPersistedProfiles(): void {
    // Implementation would load from persistent storage
    console.log('[VoiceCharacteristicsLearner] Profile loading from storage not implemented yet');
  }

  private persistProfiles(): void {
    // Implementation would save to persistent storage
    console.log('[VoiceCharacteristicsLearner] Profile saving to storage not implemented yet');
  }

  // Public API methods

  /**
   * Get all personalized profiles
   */
  getProfiles(): PersonalizedEnhancementProfile[] {
    return Array.from(this.profiles.values());
  }

  /**
   * Get current active profile
   */
  getCurrentProfile(): PersonalizedEnhancementProfile | null {
    return this.currentProfile;
  }

  /**
   * Get profile by ID
   */
  getProfile(profileId: string): PersonalizedEnhancementProfile | null {
    return this.profiles.get(profileId) || null;
  }

  /**
   * Get learning statistics
   */
  getStats(): VoiceLearningStats {
    return { ...this.learningStats };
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
    this.emit('configUpdated', this.config);
  }

  /**
   * Manually set active profile
   */
  setActiveProfile(profileId: string): boolean {
    const profile = this.profiles.get(profileId);
    if (profile) {
      this.switchToProfile(profile);
      return true;
    }
    return false;
  }

  /**
   * Remove a profile
   */
  removeProfile(profileId: string): boolean {
    if (this.currentProfile?.id === profileId) {
      this.currentProfile = this.getDefaultProfile();
    }

    const removed = this.profiles.delete(profileId);
    if (removed) {
      this.learningStats.totalProfiles = this.profiles.size;
      this.emit('profileRemoved', { profileId });
    }
    return removed;
  }

  /**
   * Export profiles for backup/transfer
   */
  exportProfiles(): string {
    const exportData = {
      profiles: Array.from(this.profiles.entries()),
      stats: this.learningStats,
      timestamp: Date.now(),
      version: '1.0'
    };
    return JSON.stringify(exportData);
  }

  /**
   * Import profiles from backup
   */
  importProfiles(data: string): boolean {
    try {
      const importData = JSON.parse(data);
      if (importData.profiles && Array.isArray(importData.profiles)) {
        this.profiles.clear();
        for (const [id, profile] of importData.profiles) {
          this.profiles.set(id, profile);
        }
        this.learningStats.totalProfiles = this.profiles.size;
        this.emit('profilesImported', { count: this.profiles.size });
        return true;
      }
    } catch (error) {
      this.emit('error', new Error(`Failed to import profiles: ${error.message}`));
    }
    return false;
  }

  /**
   * Cleanup and destroy service
   */
  destroy(): void {
    if (this.isLearning) {
      this.stopLearning();
    }

    this.persistProfiles();
    this.profiles.clear();
    this.learningBuffer = [];
    this.qualityBuffer = [];
    this.currentProfile = null;
    this.currentSession = null;

    this.featureExtractor.destroy();
    this.enhancementOptimizer.destroy();
    this.qualityAnalyzer.destroy();

    this.emit('destroyed');
  }
}

// Supporting classes that will be implemented in separate files

class VoiceFeatureExtractor {
  constructor(private sampleRate: number) {}

  async initialize(): Promise<void> {
    // Initialize feature extraction
  }

  extractFeatures(audioBuffer: AudioBuffer): VoiceFeatures {
    // Implementation would extract comprehensive voice features
    return {
      spectralFeatures: new Float32Array(32),
      temporalFeatures: new Float32Array(16),
      voiceActivityProbability: 0.5,
      fundamentalFrequency: 120,
      spectralCentroid: 1000,
      spectralRolloff: 4000,
      mfccFeatures: new Float32Array(13),
      voicePrint: new Float32Array(32)
    };
  }

  destroy(): void {}
}

class EnhancementOptimizer {
  async initialize(): Promise<void> {
    // Initialize optimization algorithms
  }

  optimizeForVoice(voiceProfile: VoiceProfile, features: VoiceFeatures): PersonalizedEnhancementProfile['enhancements'] {
    // Implementation would analyze voice characteristics and determine optimal settings
    return this.createDefaultEnhancements();
  }

  createDefaultEnhancements(): PersonalizedEnhancementProfile['enhancements'] {
    return {
      noiseReduction: {
        intensity: 'medium',
        spectralProfile: new Float32Array(32).fill(0.5),
        voiceProtectionMask: new Float32Array(32).fill(0.8),
        adaptationRate: 0.1,
        formantProtection: [700, 1220, 2600],
        breathNoiseHandling: 'reduce',
        clickReduction: 0.5
      },
      volumeNormalization: {
        targetLevel: -12,
        dynamicRange: 24,
        compressionRatio: 3.0,
        attackTime: 10,
        releaseTime: 100,
        makeupGain: 0,
        peakLimiting: -6,
        voiceEnergyProfile: new Float32Array(16).fill(0.5)
      },
      echoCancellation: {
        filterLength: 2048,
        adaptationSpeed: 0.1,
        voiceActivityThreshold: -30,
        doubletalkSensitivity: 0.5,
        residualSuppressionStrength: 0.3,
        formantPreservation: true
      },
      dynamicRange: {
        compressionMode: 'voice-optimized',
        spectralBalance: 0.5,
        voiceClarity: 1.0,
        presenceBoost: 2.0,
        warmthAdjustment: 0.0,
        brillianceControl: 1.0,
        intelligibilityEnhancement: 1.2
      },
      packetLossRecovery: {
        voiceModel: {
          fundamentalFreqModel: new Float32Array(16),
          formantModel: new Float32Array(16),
          spectralModel: new Float32Array(32),
          temporalModel: new Float32Array(16),
          energyModel: new Float32Array(8),
          phonemeTransitions: new Map(),
          modelConfidence: 0.5,
          trainingDuration: 0
        },
        adaptationRate: 0.1,
        predictionAccuracy: 0.7,
        recoveryStrategies: [
          { type: 'prediction', confidence: 0.8, maxGapLength: 200, quality: 0.9 },
          { type: 'interpolation', confidence: 0.9, maxGapLength: 100, quality: 0.8 },
          { type: 'repetition', confidence: 0.7, maxGapLength: 50, quality: 0.6 },
          { type: 'comfort-noise', confidence: 1.0, maxGapLength: 1000, quality: 0.3 }
        ],
        confidenceThreshold: 0.6,
        maxGapDuration: 500
      }
    };
  }

  destroy(): void {}
}

class VoiceQualityAnalyzer {
  async initialize(): Promise<void> {
    // Initialize quality analysis
  }

  destroy(): void {}
}