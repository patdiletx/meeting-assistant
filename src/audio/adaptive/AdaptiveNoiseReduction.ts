/**
 * Adaptive Noise Reduction Module
 * Task AI-006: Integrates NoiseProfiler with existing NoiseReduction
 * Based on AUDIO_PROCESSING.md section 2.1
 *
 * This module extends the existing noise reduction system with adaptive
 * noise profiling capabilities, automatically adjusting noise reduction
 * parameters based on learned environment patterns.
 */

import { EventEmitter } from 'events';
import { NoiseReduction } from '../NoiseReduction';
import { NoiseReductionConfig, NoiseProfile, AudioBuffer, NoiseReductionStats } from '../types';
import { NoiseProfiler, AdaptiveNoiseProfile, NoiseProfilerConfig, NoiseEnvironmentDetection } from './NoiseProfiler';

export interface AdaptiveNoiseReductionConfig extends NoiseReductionConfig {
  // Adaptive-specific configurations
  enableAdaptiveProfile: boolean; // Enable automatic profile switching
  profileSwitchSmoothness: number; // 0.1-1.0 how smoothly to transition between profiles
  environmentLearningEnabled: boolean; // Enable continuous learning
  manualProfileOverride: boolean; // Allow manual profile selection to override auto-detection
  adaptationSensitivity: number; // 0.1-1.0 how sensitive to environment changes
  profileConfidenceThreshold: number; // 0.5-0.9 minimum confidence for profile switching

  // Profile management
  profiler: NoiseProfilerConfig;
}

export interface AdaptiveNoiseReductionStats extends NoiseReductionStats {
  // Adaptive-specific stats
  currentProfileId: string | null;
  currentProfileName: string | null;
  profileConfidence: number; // 0-100
  environmentType: string;
  totalProfileSwitches: number;
  learningProgress: number; // 0-100
  adaptationActive: boolean;
  lastProfileSwitch: number; // Timestamp
  availableProfiles: number;
}

export interface ProfileTransition {
  fromProfileId: string | null;
  toProfileId: string;
  confidence: number;
  transitionDuration: number; // ms
  reason: 'auto-detect' | 'manual' | 'confidence-threshold' | 'environment-change';
}

export class AdaptiveNoiseReduction extends EventEmitter {
  private config: AdaptiveNoiseReductionConfig;
  private noiseReduction: NoiseReduction;
  private noiseProfiler: NoiseProfiler;
  private isInitialized: boolean = false;
  private stats: AdaptiveNoiseReductionStats;
  private currentTransition: ProfileTransition | null = null;
  private transitionStartTime: number = 0;
  private transitionDuration: number = 2000; // 2 seconds for smooth transitions
  private lastEnvironmentCheck: number = 0;
  private environmentCheckInterval: number = 1000; // Check environment every 1 second
  private manualProfileOverride: string | null = null;

  constructor(config: AdaptiveNoiseReductionConfig) {
    super();
    this.config = { ...this.getDefaultConfig(), ...config };

    // Initialize components
    this.noiseReduction = new NoiseReduction(this.extractNoiseReductionConfig());
    this.noiseProfiler = new NoiseProfiler(this.config.profiler);

    this.initializeStats();
    this.setupEventHandlers();
  }

  private getDefaultConfig(): AdaptiveNoiseReductionConfig {
    return {
      // Base noise reduction config
      enabled: true,
      intensity: 'medium',
      adaptiveMode: true,
      fallbackToJS: true,

      // Adaptive-specific config
      enableAdaptiveProfile: true,
      profileSwitchSmoothness: 0.7,
      environmentLearningEnabled: true,
      manualProfileOverride: false,
      adaptationSensitivity: 0.6,
      profileConfidenceThreshold: 0.75,

      // Profiler config
      profiler: {
        enabled: true,
        learningRate: 0.05,
        profileSwitchThreshold: 0.8,
        maxProfiles: 10,
        minLearningDuration: 30000,
        adaptationWindow: 5000,
        stabilityThreshold: 0.7,
        autoCreateProfiles: true,
        profileRetentionDays: 30,
        spectralAnalysisBands: 32
      }
    };
  }

  private extractNoiseReductionConfig(): NoiseReductionConfig {
    return {
      enabled: this.config.enabled,
      intensity: this.config.intensity,
      adaptiveMode: this.config.adaptiveMode,
      customProfile: this.config.customProfile,
      modelPath: this.config.modelPath,
      fallbackToJS: this.config.fallbackToJS
    };
  }

  private initializeStats(): void {
    this.stats = {
      // Base noise reduction stats
      inputLevel: -60,
      outputLevel: -60,
      noiseReduction: 0,
      snrImprovement: 0,
      processingLatency: 0,
      adaptationProgress: 0,
      isAdapting: false,

      // Adaptive-specific stats
      currentProfileId: null,
      currentProfileName: null,
      profileConfidence: 0,
      environmentType: 'unknown',
      totalProfileSwitches: 0,
      learningProgress: 0,
      adaptationActive: false,
      lastProfileSwitch: 0,
      availableProfiles: 0
    };
  }

  private setupEventHandlers(): void {
    // Listen to noise reduction events
    this.noiseReduction.on('processed', (data) => {
      this.updateBaseStats(data.stats);
      this.emit('processed', { ...data, adaptiveStats: this.stats });
    });

    this.noiseReduction.on('error', (error) => {
      this.emit('error', error);
    });

    // Listen to profiler events
    this.noiseProfiler.on('environmentDetected', (detection: NoiseEnvironmentDetection) => {
      this.handleEnvironmentDetection(detection);
    });

    this.noiseProfiler.on('profileCreated', (profile: AdaptiveNoiseProfile) => {
      this.emit('profileCreated', profile);
      this.updateProfileStats();
    });

    this.noiseProfiler.on('profileSwitched', (profile: AdaptiveNoiseProfile) => {
      this.handleProfileSwitch(profile, 'auto-detect');
    });

    this.noiseProfiler.on('error', (error) => {
      this.emit('error', error);
    });
  }

  /**
   * Initialize the adaptive noise reduction system
   */
  async initialize(sampleRate: number = 48000): Promise<boolean> {
    try {
      // Initialize base noise reduction
      const noiseReductionInitialized = await this.noiseReduction.initialize(sampleRate);
      if (!noiseReductionInitialized) {
        throw new Error('Failed to initialize base noise reduction');
      }

      // Initialize noise profiler
      const profilerInitialized = await this.noiseProfiler.initialize(sampleRate);
      if (!profilerInitialized) {
        throw new Error('Failed to initialize noise profiler');
      }

      this.isInitialized = true;
      this.updateProfileStats();

      this.emit('initialized');
      console.log('[AdaptiveNoiseReduction] Initialized successfully');
      return true;

    } catch (error) {
      console.error('[AdaptiveNoiseReduction] Initialization failed:', error);
      this.emit('error', error);
      return false;
    }
  }

  /**
   * Process audio buffer with adaptive noise reduction
   */
  process(inputBuffer: AudioBuffer): AudioBuffer {
    if (!this.isInitialized || !this.config.enabled) {
      return inputBuffer;
    }

    const startTime = performance.now();

    try {
      // Check for environment changes periodically
      const currentTime = Date.now();
      if (currentTime - this.lastEnvironmentCheck >= this.environmentCheckInterval) {
        this.lastEnvironmentCheck = currentTime;
        this.checkEnvironmentAdaptation(inputBuffer);
      }

      // Apply current profile transitions if active
      this.applyProfileTransition();

      // Process with base noise reduction
      const processedBuffer = this.noiseReduction.process(inputBuffer);

      // Update adaptive stats
      this.stats.processingLatency = performance.now() - startTime;
      this.updateAdaptiveStats();

      return processedBuffer;

    } catch (error) {
      this.emit('error', error);
      return inputBuffer;
    }
  }

  /**
   * Check for environment adaptation
   */
  private checkEnvironmentAdaptation(audioBuffer: AudioBuffer): void {
    if (!this.config.enableAdaptiveProfile || !this.config.environmentLearningEnabled) {
      return;
    }

    // Let the profiler analyze the audio
    const detection = this.noiseProfiler.processAudio(audioBuffer);

    // Handle detection is done through event listeners
  }

  /**
   * Handle environment detection from profiler
   */
  private handleEnvironmentDetection(detection: NoiseEnvironmentDetection): void {
    if (!this.config.enableAdaptiveProfile) {
      return;
    }

    // Check if manual override is active
    if (this.manualProfileOverride) {
      return;
    }

    // Check confidence threshold
    if (detection.confidence < this.config.profileConfidenceThreshold) {
      return;
    }

    // Check if we need to switch profiles
    const currentProfile = this.noiseProfiler.getCurrentProfile();
    if (detection.profileId &&
        (!currentProfile || currentProfile.id !== detection.profileId)) {

      const newProfile = this.noiseProfiler.getProfile(detection.profileId);
      if (newProfile) {
        this.initiateProfileTransition(newProfile, 'environment-change');
      }
    }

    // Update environment stats
    this.stats.environmentType = detection.environmentType;
    this.stats.profileConfidence = detection.confidence * 100;
  }

  /**
   * Handle profile switch from profiler
   */
  private handleProfileSwitch(profile: AdaptiveNoiseProfile, reason: ProfileTransition['reason']): void {
    if (this.manualProfileOverride && reason === 'auto-detect') {
      return; // Don't auto-switch when manual override is active
    }

    this.initiateProfileTransition(profile, reason);
  }

  /**
   * Initiate a smooth transition to a new profile
   */
  private initiateProfileTransition(
    newProfile: AdaptiveNoiseProfile,
    reason: ProfileTransition['reason']
  ): void {
    const currentProfile = this.noiseProfiler.getCurrentProfile();

    this.currentTransition = {
      fromProfileId: currentProfile?.id || null,
      toProfileId: newProfile.id,
      confidence: newProfile.confidence,
      transitionDuration: this.transitionDuration,
      reason
    };

    this.transitionStartTime = Date.now();
    this.stats.totalProfileSwitches++;
    this.stats.lastProfileSwitch = this.transitionStartTime;

    // Apply the new profile to noise reduction
    this.applyProfileToNoiseReduction(newProfile);

    this.emit('profileTransitionStarted', this.currentTransition);
    console.log(`[AdaptiveNoiseReduction] Starting transition to profile: ${newProfile.name} (${reason})`);
  }

  /**
   * Apply profile transition smoothing
   */
  private applyProfileTransition(): void {
    if (!this.currentTransition) {
      return;
    }

    const elapsed = Date.now() - this.transitionStartTime;
    const progress = Math.min(1, elapsed / this.currentTransition.transitionDuration);

    if (progress >= 1) {
      // Transition complete
      this.completeProfileTransition();
    } else {
      // Apply smoothing based on progress
      this.applySmoothTransition(progress);
    }
  }

  /**
   * Apply smooth transition between profiles
   */
  private applySmoothTransition(progress: number): void {
    // Apply easing function for smooth transition
    const smoothness = this.config.profileSwitchSmoothness;
    const easedProgress = this.easeInOutCubic(progress * smoothness + (1 - smoothness));

    // Update adaptation progress in stats
    this.stats.adaptationProgress = easedProgress * 100;
    this.stats.isAdapting = true;
  }

  /**
   * Complete profile transition
   */
  private completeProfileTransition(): void {
    if (!this.currentTransition) {
      return;
    }

    this.stats.adaptationProgress = 100;
    this.stats.isAdapting = false;
    this.stats.adaptationActive = false;

    const completedTransition = this.currentTransition;
    this.currentTransition = null;

    this.updateProfileStats();
    this.emit('profileTransitionCompleted', completedTransition);

    console.log(`[AdaptiveNoiseReduction] Completed transition to profile: ${this.stats.currentProfileName}`);
  }

  /**
   * Apply adaptive noise profile to the base noise reduction
   */
  private applyProfileToNoiseReduction(profile: AdaptiveNoiseProfile): void {
    const adaptedProfile: NoiseProfile = {
      frequencyResponse: profile.frequencyResponse,
      noiseFloor: profile.noiseFloor,
      spectralMask: profile.spectralMask,
      adaptationRate: profile.adaptationRate,
      noiseType: profile.noiseType
    };

    // Update noise reduction configuration with new profile
    const updatedConfig = {
      ...this.extractNoiseReductionConfig(),
      customProfile: adaptedProfile,
      adaptiveMode: true
    };

    this.noiseReduction.updateConfig(updatedConfig);
  }

  /**
   * Easing function for smooth transitions
   */
  private easeInOutCubic(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  /**
   * Update base noise reduction stats
   */
  private updateBaseStats(baseStats: NoiseReductionStats): void {
    this.stats.inputLevel = baseStats.inputLevel;
    this.stats.outputLevel = baseStats.outputLevel;
    this.stats.noiseReduction = baseStats.noiseReduction;
    this.stats.snrImprovement = baseStats.snrImprovement;
    this.stats.processingLatency = baseStats.processingLatency;
  }

  /**
   * Update adaptive-specific stats
   */
  private updateAdaptiveStats(): void {
    const currentProfile = this.noiseProfiler.getCurrentProfile();
    const profilerStats = this.noiseProfiler.getStats();

    this.stats.currentProfileId = currentProfile?.id || null;
    this.stats.currentProfileName = currentProfile?.name || null;
    this.stats.profileConfidence = profilerStats.currentConfidence;
    this.stats.learningProgress = profilerStats.adaptationProgress;
    this.stats.adaptationActive = this.currentTransition !== null;
    this.stats.availableProfiles = profilerStats.totalProfiles;
  }

  /**
   * Update profile-related stats
   */
  private updateProfileStats(): void {
    const profilerStats = this.noiseProfiler.getStats();
    this.stats.availableProfiles = profilerStats.totalProfiles;
  }

  /**
   * Manually set active profile
   */
  setActiveProfile(profileId: string, temporary: boolean = false): boolean {
    const profile = this.noiseProfiler.getProfile(profileId);
    if (!profile) {
      return false;
    }

    // Set manual override if not temporary
    if (!temporary) {
      this.manualProfileOverride = profileId;
    }

    // Force profile switch
    this.initiateProfileTransition(profile, 'manual');
    return true;
  }

  /**
   * Clear manual profile override
   */
  clearManualOverride(): void {
    this.manualProfileOverride = null;
    this.emit('manualOverrideCleared');
  }

  /**
   * Get all available profiles
   */
  getProfiles(): AdaptiveNoiseProfile[] {
    return this.noiseProfiler.getProfiles();
  }

  /**
   * Get current active profile
   */
  getCurrentProfile(): AdaptiveNoiseProfile | null {
    return this.noiseProfiler.getCurrentProfile();
  }

  /**
   * Create a new profile manually
   */
  createProfile(name: string, environment: string): string | null {
    // This would be implemented to create a profile from current audio
    // For now, return null as placeholder
    console.log(`[AdaptiveNoiseReduction] Manual profile creation not yet implemented`);
    return null;
  }

  /**
   * Delete a profile
   */
  deleteProfile(profileId: string): boolean {
    if (this.manualProfileOverride === profileId) {
      this.clearManualOverride();
    }

    return this.noiseProfiler.deleteProfile(profileId);
  }

  /**
   * Get current statistics
   */
  getStats(): AdaptiveNoiseReductionStats {
    this.updateAdaptiveStats();
    return { ...this.stats };
  }

  /**
   * Get base noise reduction stats
   */
  getBaseNoiseReductionStats(): NoiseReductionStats {
    return this.noiseReduction.getStats();
  }

  /**
   * Get profiler stats
   */
  getProfilerStats() {
    return this.noiseProfiler.getStats();
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<AdaptiveNoiseReductionConfig>): void {
    this.config = { ...this.config, ...newConfig };

    // Update base noise reduction config
    if (newConfig.enabled !== undefined ||
        newConfig.intensity !== undefined ||
        newConfig.adaptiveMode !== undefined ||
        newConfig.customProfile !== undefined ||
        newConfig.modelPath !== undefined ||
        newConfig.fallbackToJS !== undefined) {

      this.noiseReduction.updateConfig(this.extractNoiseReductionConfig());
    }

    // Update profiler config
    if (newConfig.profiler) {
      this.noiseProfiler.updateConfig(newConfig.profiler);
    }

    this.emit('configUpdated', this.config);
  }

  /**
   * Get current configuration
   */
  getConfig(): AdaptiveNoiseReductionConfig {
    return { ...this.config };
  }

  /**
   * Enable/disable adaptive profiling
   */
  setAdaptiveProfilingEnabled(enabled: boolean): void {
    this.updateConfig({ enableAdaptiveProfile: enabled });

    if (!enabled && this.currentTransition) {
      this.completeProfileTransition();
    }
  }

  /**
   * Set environment learning enabled/disabled
   */
  setEnvironmentLearningEnabled(enabled: boolean): void {
    this.updateConfig({ environmentLearningEnabled: enabled });
  }

  /**
   * Cleanup resources
   */
  destroy(): void {
    if (this.noiseReduction) {
      this.noiseReduction.destroy();
    }

    if (this.noiseProfiler) {
      this.noiseProfiler.destroy();
    }

    this.isInitialized = false;
    this.currentTransition = null;
    this.manualProfileOverride = null;

    this.emit('destroyed');
  }
}