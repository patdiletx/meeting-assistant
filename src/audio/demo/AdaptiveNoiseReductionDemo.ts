/**
 * Adaptive Noise Reduction Integration Demo
 * Task AI-006: Demonstrates integration with existing audio pipeline
 * Based on AUDIO_PROCESSING.md section 2.1
 *
 * This demo shows how to integrate the AdaptiveNoiseReduction module
 * into the existing audio processing pipeline for real-world usage.
 */

import { EventEmitter } from 'events';
import {
  AdaptiveNoiseReduction,
  AdaptiveNoiseReductionConfig,
  AdaptiveNoiseReductionStats
} from '../adaptive/AdaptiveNoiseReduction';
import {
  AdaptiveNoiseProfile,
  NoiseEnvironmentDetection
} from '../adaptive/NoiseProfiler';
import {
  AudioBuffer,
  AudioDeviceConfig,
  PerformanceMetrics
} from '../types';
import { AudioBufferManager } from '../AudioBufferManager';
import { VolumeNormalizer } from '../VolumeNormalizer';
import { PerformanceMonitor } from '../PerformanceMonitor';

interface AudioPipelineConfig {
  sampleRate: number;
  channelCount: number;
  bufferSize: number;
  enableAdaptiveNoise: boolean;
  enableVolumeNormalization: boolean;
  enablePerformanceMonitoring: boolean;
}

interface AudioPipelineStats {
  adaptiveNoiseStats?: AdaptiveNoiseReductionStats;
  performanceStats?: PerformanceMetrics;
  pipelineLatency: number;
  totalProcessedFrames: number;
  averageProcessingTime: number;
}

/**
 * Enhanced Audio Pipeline with Adaptive Noise Reduction
 */
export class AudioPipelineDemo extends EventEmitter {
  private config: AudioPipelineConfig;
  private isInitialized: boolean = false;
  private isProcessing: boolean = false;

  // Audio processing components
  private bufferManager: AudioBufferManager;
  private adaptiveNoiseReduction: AdaptiveNoiseReduction | null = null;
  private volumeNormalizer: VolumeNormalizer | null = null;
  private performanceMonitor: PerformanceMonitor | null = null;

  // Statistics tracking
  private stats: AudioPipelineStats;
  private processedFrames: number = 0;
  private totalProcessingTime: number = 0;

  constructor(config: AudioPipelineConfig) {
    super();
    this.config = { ...this.getDefaultConfig(), ...config };
    this.initializeStats();
    this.initializeComponents();
  }

  private getDefaultConfig(): AudioPipelineConfig {
    return {
      sampleRate: 48000,
      channelCount: 1,
      bufferSize: 512,
      enableAdaptiveNoise: true,
      enableVolumeNormalization: true,
      enablePerformanceMonitoring: true
    };
  }

  private initializeStats(): void {
    this.stats = {
      pipelineLatency: 0,
      totalProcessedFrames: 0,
      averageProcessingTime: 0
    };
  }

  private initializeComponents(): void {
    // Initialize buffer manager
    this.bufferManager = new AudioBufferManager({
      sampleRate: this.config.sampleRate,
      channelCount: this.config.channelCount,
      initialBufferSize: this.config.bufferSize,
      targetLatency: 20, // 20ms target
      maxBuffers: 3,
      enableAutoResize: true,
      memoryPoolSize: 10
    });

    // Initialize adaptive noise reduction
    if (this.config.enableAdaptiveNoise) {
      const adaptiveConfig: AdaptiveNoiseReductionConfig = {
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

      this.adaptiveNoiseReduction = new AdaptiveNoiseReduction(adaptiveConfig);
      this.setupAdaptiveNoiseEvents();
    }

    // Initialize volume normalizer
    if (this.config.enableVolumeNormalization) {
      this.volumeNormalizer = new VolumeNormalizer({
        enabled: true,
        targetLevel: -12,
        compressionRatio: 3,
        attackTime: 10,
        releaseTime: 100,
        lookAheadTime: 10,
        kneeWidth: 2,
        enableMultiband: true,
        sideChainHighPass: 80
      });
    }

    // Initialize performance monitor
    if (this.config.enablePerformanceMonitoring) {
      this.performanceMonitor = new PerformanceMonitor({
        enabled: true,
        monitoringInterval: 1000,
        enableCPUMonitoring: true,
        enableMemoryMonitoring: true,
        enableLatencyMonitoring: true,
        alertThresholds: {
          cpuUsage: 80,
          memoryUsage: 500,
          latency: 50
        }
      });
    }
  }

  private setupAdaptiveNoiseEvents(): void {
    if (!this.adaptiveNoiseReduction) return;

    this.adaptiveNoiseReduction.on('initialized', () => {
      console.log('[AudioPipelineDemo] Adaptive noise reduction initialized');
      this.emit('adaptiveNoiseInitialized');
    });

    this.adaptiveNoiseReduction.on('profileCreated', (profile: AdaptiveNoiseProfile) => {
      console.log(`[AudioPipelineDemo] New noise profile created: ${profile.name} (${profile.environment})`);
      this.emit('noiseProfileCreated', profile);
    });

    this.adaptiveNoiseReduction.on('profileTransitionStarted', (transition) => {
      console.log(`[AudioPipelineDemo] Profile transition started: ${transition.reason}`);
      this.emit('profileTransitionStarted', transition);
    });

    this.adaptiveNoiseReduction.on('profileTransitionCompleted', (transition) => {
      console.log(`[AudioPipelineDemo] Profile transition completed: ${transition.toProfileId}`);
      this.emit('profileTransitionCompleted', transition);
    });

    this.adaptiveNoiseReduction.on('processed', (data) => {
      // Update adaptive noise stats
      this.stats.adaptiveNoiseStats = data.adaptiveStats;
    });

    this.adaptiveNoiseReduction.on('error', (error) => {
      console.error('[AudioPipelineDemo] Adaptive noise reduction error:', error);
      this.emit('error', error);
    });
  }

  /**
   * Initialize the audio pipeline
   */
  async initialize(): Promise<boolean> {
    try {
      console.log('[AudioPipelineDemo] Initializing audio pipeline...');

      // Initialize buffer manager
      const bufferInitialized = await this.bufferManager.initialize();
      if (!bufferInitialized) {
        throw new Error('Failed to initialize buffer manager');
      }

      // Initialize adaptive noise reduction
      if (this.adaptiveNoiseReduction) {
        const adaptiveInitialized = await this.adaptiveNoiseReduction.initialize(this.config.sampleRate);
        if (!adaptiveInitialized) {
          throw new Error('Failed to initialize adaptive noise reduction');
        }
      }

      // Initialize volume normalizer
      if (this.volumeNormalizer) {
        const volumeInitialized = await this.volumeNormalizer.initialize(this.config.sampleRate);
        if (!volumeInitialized) {
          throw new Error('Failed to initialize volume normalizer');
        }
      }

      // Initialize performance monitor
      if (this.performanceMonitor) {
        await this.performanceMonitor.initialize();
      }

      this.isInitialized = true;
      console.log('[AudioPipelineDemo] Audio pipeline initialized successfully');
      this.emit('initialized');

      return true;
    } catch (error) {
      console.error('[AudioPipelineDemo] Initialization failed:', error);
      this.emit('error', error);
      return false;
    }
  }

  /**
   * Process audio buffer through the pipeline
   */
  processAudio(inputBuffer: AudioBuffer): AudioBuffer {
    if (!this.isInitialized) {
      console.warn('[AudioPipelineDemo] Pipeline not initialized');
      return inputBuffer;
    }

    const startTime = performance.now();
    let currentBuffer = inputBuffer;

    try {
      // Step 1: Buffer management
      currentBuffer = this.processBufferManagement(currentBuffer);

      // Step 2: Adaptive noise reduction
      if (this.adaptiveNoiseReduction) {
        currentBuffer = this.adaptiveNoiseReduction.process(currentBuffer);
      }

      // Step 3: Volume normalization
      if (this.volumeNormalizer) {
        currentBuffer = this.volumeNormalizer.process(currentBuffer);
      }

      // Update statistics
      const processingTime = performance.now() - startTime;
      this.updateProcessingStats(processingTime);

      // Performance monitoring
      if (this.performanceMonitor) {
        this.performanceMonitor.recordLatency(processingTime);
      }

      this.emit('audioProcessed', {
        inputBuffer,
        outputBuffer: currentBuffer,
        processingTime,
        stats: this.getStats()
      });

      return currentBuffer;

    } catch (error) {
      console.error('[AudioPipelineDemo] Audio processing error:', error);
      this.emit('error', error);
      return inputBuffer;
    }
  }

  /**
   * Process buffer management
   */
  private processBufferManagement(buffer: AudioBuffer): AudioBuffer {
    // The buffer manager would handle buffer optimization here
    // For demo purposes, we'll just pass through
    return buffer;
  }

  /**
   * Update processing statistics
   */
  private updateProcessingStats(processingTime: number): void {
    this.processedFrames++;
    this.totalProcessingTime += processingTime;

    this.stats.pipelineLatency = processingTime;
    this.stats.totalProcessedFrames = this.processedFrames;
    this.stats.averageProcessingTime = this.totalProcessingTime / this.processedFrames;

    // Update performance stats if monitor is available
    if (this.performanceMonitor) {
      this.stats.performanceStats = this.performanceMonitor.getStats();
    }
  }

  /**
   * Start continuous audio processing
   */
  startProcessing(): void {
    if (!this.isInitialized) {
      console.error('[AudioPipelineDemo] Cannot start processing - pipeline not initialized');
      return;
    }

    this.isProcessing = true;
    console.log('[AudioPipelineDemo] Audio processing started');
    this.emit('processingStarted');

    // In a real implementation, this would start audio capture
    this.simulateAudioProcessing();
  }

  /**
   * Stop audio processing
   */
  stopProcessing(): void {
    this.isProcessing = false;
    console.log('[AudioPipelineDemo] Audio processing stopped');
    this.emit('processingStopped');
  }

  /**
   * Simulate audio processing for demo purposes
   */
  private simulateAudioProcessing(): void {
    if (!this.isProcessing) return;

    // Create a mock audio buffer
    const mockBuffer: AudioBuffer = {
      data: new Float32Array(this.config.bufferSize).map(() =>
        (Math.random() - 0.5) * 0.1 // Simulate quiet audio
      ),
      sampleRate: this.config.sampleRate,
      channels: this.config.channelCount,
      frameCount: this.config.bufferSize,
      timestamp: Date.now()
    };

    // Process the mock buffer
    this.processAudio(mockBuffer);

    // Schedule next processing cycle
    setTimeout(() => this.simulateAudioProcessing(),
      (this.config.bufferSize / this.config.sampleRate) * 1000);
  }

  /**
   * Get adaptive noise reduction profiles
   */
  getNoiseProfiles(): AdaptiveNoiseProfile[] {
    return this.adaptiveNoiseReduction?.getProfiles() || [];
  }

  /**
   * Get current active noise profile
   */
  getCurrentNoiseProfile(): AdaptiveNoiseProfile | null {
    return this.adaptiveNoiseReduction?.getCurrentProfile() || null;
  }

  /**
   * Manually set noise profile
   */
  setNoiseProfile(profileId: string): boolean {
    return this.adaptiveNoiseReduction?.setActiveProfile(profileId) || false;
  }

  /**
   * Clear manual noise profile override
   */
  clearNoiseProfileOverride(): void {
    this.adaptiveNoiseReduction?.clearManualOverride();
  }

  /**
   * Create a new noise profile
   */
  createNoiseProfile(name: string, environment: string): string | null {
    return this.adaptiveNoiseReduction?.createProfile(name, environment) || null;
  }

  /**
   * Delete a noise profile
   */
  deleteNoiseProfile(profileId: string): boolean {
    return this.adaptiveNoiseReduction?.deleteProfile(profileId) || false;
  }

  /**
   * Enable/disable adaptive profiling
   */
  setAdaptiveProfilingEnabled(enabled: boolean): void {
    this.adaptiveNoiseReduction?.setAdaptiveProfilingEnabled(enabled);
  }

  /**
   * Enable/disable environment learning
   */
  setEnvironmentLearningEnabled(enabled: boolean): void {
    this.adaptiveNoiseReduction?.setEnvironmentLearningEnabled(enabled);
  }

  /**
   * Get current pipeline statistics
   */
  getStats(): AudioPipelineStats {
    // Update adaptive noise stats if available
    if (this.adaptiveNoiseReduction) {
      this.stats.adaptiveNoiseStats = this.adaptiveNoiseReduction.getStats();
    }

    return { ...this.stats };
  }

  /**
   * Get detailed performance metrics
   */
  getPerformanceMetrics(): PerformanceMetrics | null {
    return this.performanceMonitor?.getStats() || null;
  }

  /**
   * Update pipeline configuration
   */
  updateConfig(newConfig: Partial<AudioPipelineConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.emit('configUpdated', this.config);
  }

  /**
   * Get current configuration
   */
  getConfig(): AudioPipelineConfig {
    return { ...this.config };
  }

  /**
   * Cleanup and destroy the pipeline
   */
  destroy(): void {
    console.log('[AudioPipelineDemo] Destroying audio pipeline...');

    this.stopProcessing();

    if (this.adaptiveNoiseReduction) {
      this.adaptiveNoiseReduction.destroy();
    }

    if (this.volumeNormalizer) {
      this.volumeNormalizer.destroy();
    }

    if (this.performanceMonitor) {
      this.performanceMonitor.destroy();
    }

    if (this.bufferManager) {
      this.bufferManager.destroy();
    }

    this.isInitialized = false;
    this.emit('destroyed');
  }
}

/**
 * Demo usage example
 */
export async function runAdaptiveNoiseReductionDemo(): Promise<void> {
  console.log('🎯 Starting Adaptive Noise Reduction Demo...');

  // Create demo pipeline
  const pipeline = new AudioPipelineDemo({
    sampleRate: 48000,
    channelCount: 1,
    bufferSize: 512,
    enableAdaptiveNoise: true,
    enableVolumeNormalization: true,
    enablePerformanceMonitoring: true
  });

  // Set up event listeners
  pipeline.on('initialized', () => {
    console.log('✅ Pipeline initialized');
  });

  pipeline.on('adaptiveNoiseInitialized', () => {
    console.log('✅ Adaptive noise reduction ready');
  });

  pipeline.on('noiseProfileCreated', (profile: AdaptiveNoiseProfile) => {
    console.log(`🆕 New noise profile: ${profile.name} (${profile.environment})`);
  });

  pipeline.on('profileTransitionStarted', (transition) => {
    console.log(`🔄 Profile transition: ${transition.reason}`);
  });

  pipeline.on('audioProcessed', (data) => {
    // Log stats every 100 frames
    if (data.stats.totalProcessedFrames % 100 === 0) {
      const stats = data.stats.adaptiveNoiseStats;
      if (stats) {
        console.log(`📊 Stats - Frames: ${stats.totalProcessedFrames}, ` +
                   `Profile: ${stats.currentProfileName}, ` +
                   `Confidence: ${Math.round(stats.profileConfidence)}%, ` +
                   `Latency: ${Math.round(stats.processingLatency)}ms`);
      }
    }
  });

  pipeline.on('error', (error) => {
    console.error('❌ Pipeline error:', error);
  });

  try {
    // Initialize the pipeline
    const initialized = await pipeline.initialize();
    if (!initialized) {
      throw new Error('Failed to initialize pipeline');
    }

    // Start processing
    pipeline.startProcessing();

    // Run demo for 30 seconds
    console.log('🎵 Processing audio for 30 seconds...');
    await new Promise(resolve => setTimeout(resolve, 30000));

    // Show final statistics
    const finalStats = pipeline.getStats();
    console.log('📈 Final Statistics:');
    console.log(`   Total Frames Processed: ${finalStats.totalProcessedFrames}`);
    console.log(`   Average Processing Time: ${finalStats.averageProcessingTime.toFixed(2)}ms`);

    if (finalStats.adaptiveNoiseStats) {
      console.log(`   Profile Switches: ${finalStats.adaptiveNoiseStats.totalProfileSwitches}`);
      console.log(`   Available Profiles: ${finalStats.adaptiveNoiseStats.availableProfiles}`);
      console.log(`   Current Environment: ${finalStats.adaptiveNoiseStats.environmentType}`);
    }

    // Show available profiles
    const profiles = pipeline.getNoiseProfiles();
    console.log(`📋 Available Noise Profiles (${profiles.length}):`);
    profiles.forEach(profile => {
      console.log(`   - ${profile.name} (${profile.environment}) - ` +
                 `Confidence: ${Math.round(profile.confidence)}%, ` +
                 `Used: ${profile.usageCount} times`);
    });

  } catch (error) {
    console.error('❌ Demo failed:', error);
  } finally {
    // Cleanup
    pipeline.destroy();
    console.log('🧹 Demo completed and cleaned up');
  }
}

// Export for standalone execution
if (require.main === module) {
  runAdaptiveNoiseReductionDemo().catch(console.error);
}