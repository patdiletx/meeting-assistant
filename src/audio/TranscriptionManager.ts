/**
 * Transcription Manager (AI-002)
 * Orchestrates both batch (AI-001) and streaming (AI-002) transcription services
 * Provides unified interface for real-time transcription pipeline
 */

import { EventEmitter } from 'events';
import {
  TranscriptionConfig,
  TranscriptionResult,
  TranscriptionSegment,
  TranscriptionStats,
  AudioBuffer
} from './types';

import { TranscriptionService } from './TranscriptionService';
import { StreamingTranscriptionService, StreamingTranscriptionConfig, StreamingTranscriptionStats } from './StreamingTranscriptionService';
import { SpeakerIdentificationService, SpeakerIdentificationConfig, SpeakerStats, SpeakerSegment } from './SpeakerIdentificationService';

export type TranscriptionMode = 'batch' | 'streaming' | 'hybrid';

export interface TranscriptionManagerConfig {
  mode: TranscriptionMode;
  batchConfig?: Partial<TranscriptionConfig>;
  streamingConfig?: Partial<StreamingTranscriptionConfig>;
  speakerIdentificationConfig?: Partial<SpeakerIdentificationConfig>;
  enableSpeakerIdentification?: boolean;
  hybridConfig?: {
    useStreamingForRealtime: boolean;
    useBatchForAccuracy: boolean;
    streamingLatencyThreshold: number; // ms
    batchAccuracyThreshold: number; // confidence
  };
}

export interface UnifiedTranscriptionStats extends TranscriptionStats {
  mode: TranscriptionMode;
  streamingStats?: StreamingTranscriptionStats;
  batchStats?: TranscriptionStats;
  speakerStats?: SpeakerStats;
  hybridStats?: {
    streamingSegments: number;
    batchSegments: number;
    averageStreamingLatency: number;
    averageBatchAccuracy: number;
  };
}

export class TranscriptionManager extends EventEmitter {
  private config: TranscriptionManagerConfig;
  private batchService: TranscriptionService | null = null;
  private streamingService: StreamingTranscriptionService | null = null;
  private speakerService: SpeakerIdentificationService | null = null;
  private currentMode: TranscriptionMode;
  private isInitialized = false;
  private segments: TranscriptionSegment[] = [];
  private speakerSegments: SpeakerSegment[] = [];
  private unifiedStats: UnifiedTranscriptionStats;

  constructor(config: TranscriptionManagerConfig) {
    super();

    this.config = {
      mode: 'streaming',
      enableSpeakerIdentification: false,
      hybridConfig: {
        useStreamingForRealtime: true,
        useBatchForAccuracy: true,
        streamingLatencyThreshold: 200, // ms
        batchAccuracyThreshold: 0.8
      },
      ...config
    };

    this.currentMode = this.config.mode;

    this.unifiedStats = {
      totalSegments: 0,
      averageConfidence: 0,
      processingLatency: 0,
      wordsPerMinute: 0,
      languageDetected: 'unknown',
      modelLoaded: false,
      isProcessing: false,
      bufferStatus: 'empty',
      mode: this.currentMode
    };

    this.initializeServices();
  }

  /**
   * Initialize transcription services based on mode
   */
  private async initializeServices(): Promise<void> {
    try {
      if (this.config.mode === 'batch' || this.config.mode === 'hybrid') {
        this.batchService = new TranscriptionService(this.config.batchConfig);
        this.setupBatchServiceEvents();
      }

      if (this.config.mode === 'streaming' || this.config.mode === 'hybrid') {
        this.streamingService = new StreamingTranscriptionService(this.config.streamingConfig);
        this.setupStreamingServiceEvents();
      }

      if (this.config.enableSpeakerIdentification) {
        this.speakerService = new SpeakerIdentificationService(this.config.speakerIdentificationConfig);
        this.setupSpeakerServiceEvents();
      }

    } catch (error) {
      console.error('Failed to initialize transcription services:', error);
      this.emit('error', error);
      throw error;
    }
  }

  /**
   * Set up batch service event handlers
   */
  private setupBatchServiceEvents(): void {
    if (!this.batchService) return;

    this.batchService.on('segment', (segment) => {
      this.handleBatchSegment(segment);
    });

    this.batchService.on('result', (result) => {
      this.emit('batch-result', result);
    });

    this.batchService.on('stats', (stats) => {
      this.updateUnifiedStats('batch', stats);
    });

    this.batchService.on('error', (error) => {
      this.emit('error', error);
    });

    this.batchService.on('model-loaded', (info) => {
      this.emit('batch-model-loaded', info);
      this.checkInitializationComplete();
    });

    this.batchService.on('shutdown', () => {
      this.emit('batch-shutdown');
    });
  }

  /**
   * Set up streaming service event handlers
   */
  private setupStreamingServiceEvents(): void {
    if (!this.streamingService) return;

    this.streamingService.on('streaming-segment', (segment) => {
      this.handleStreamingSegment(segment);
    });

    this.streamingService.on('streaming-result', (result) => {
      this.emit('streaming-result', result);
    });

    this.streamingService.on('streaming-stats', (stats) => {
      this.updateUnifiedStats('streaming', stats);
    });

    this.streamingService.on('error', (error) => {
      this.emit('error', error);
    });

    this.streamingService.on('model-loaded', (info) => {
      this.emit('streaming-model-loaded', info);
      this.checkInitializationComplete();
    });

    this.streamingService.on('shutdown', () => {
      this.emit('streaming-shutdown');
    });
  }

  /**
   * Set up speaker identification service event handlers
   */
  private setupSpeakerServiceEvents(): void {
    if (!this.speakerService) return;

    this.speakerService.on('speaker-identified', (identification) => {
      this.emit('speaker-identified', identification);
    });

    this.speakerService.on('speaker-segment', (segment) => {
      this.handleSpeakerSegment(segment);
    });

    this.speakerService.on('new-speaker', (profile) => {
      this.emit('new-speaker', profile);
    });

    this.speakerService.on('speaker-profile-updated', (profile) => {
      this.emit('speaker-profile-updated', profile);
    });

    this.speakerService.on('transcription-speaker-matched', (match) => {
      this.emit('transcription-speaker-matched', match);
    });

    this.speakerService.on('stats-updated', (stats) => {
      this.updateUnifiedStats('speaker', stats);
    });

    this.speakerService.on('error', (error) => {
      this.emit('error', error);
    });

    this.speakerService.on('initialized', () => {
      this.emit('speaker-service-initialized');
      this.checkInitializationComplete();
    });

    this.speakerService.on('shutdown', () => {
      this.emit('speaker-service-shutdown');
    });
  }

  /**
   * Handle speaker segment
   */
  private handleSpeakerSegment(segment: SpeakerSegment): void {
    this.speakerSegments.push(segment);

    // Limit stored segments
    if (this.speakerSegments.length > 1000) {
      this.speakerSegments = this.speakerSegments.slice(-500);
    }

    this.emit('speaker-segment', segment);
  }

  /**
   * Handle segment from batch service
   */
  private handleBatchSegment(segment: TranscriptionSegment): void {
    if (this.config.mode === 'hybrid') {
      // In hybrid mode, use batch results for accuracy validation
      this.validateWithBatch(segment);
    } else {
      // In batch mode, emit directly
      this.addSegment(segment);
      this.emit('segment', segment);
    }
  }

  /**
   * Handle segment from streaming service
   */
  private handleStreamingSegment(segment: TranscriptionSegment): void {
    if (this.config.mode === 'hybrid') {
      // In hybrid mode, emit streaming results immediately for low latency
      this.addSegment(segment);
      this.emit('segment', segment);
      this.emit('streaming-segment', segment);

      // Queue for batch validation if accuracy is below threshold
      if (segment.confidence < (this.config.hybridConfig?.batchAccuracyThreshold || 0.8)) {
        this.queueForBatchValidation(segment);
      }
    } else {
      // In streaming mode, emit directly
      this.addSegment(segment);
      this.emit('segment', segment);
    }

    // Process transcription segment with speaker identification
    if (this.speakerService && this.config.enableSpeakerIdentification) {
      this.speakerService.processTranscriptionSegment(segment).catch(error => {
        console.error('Error processing transcription segment for speaker identification:', error);
      });
    }
  }

  /**
   * Add segment to internal collection
   */
  private addSegment(segment: TranscriptionSegment): void {
    this.segments.push(segment);

    // Limit stored segments to prevent memory issues
    if (this.segments.length > 1000) {
      this.segments = this.segments.slice(-500); // Keep last 500 segments
    }
  }

  /**
   * Validate streaming result with batch processing (hybrid mode)
   */
  private validateWithBatch(batchSegment: TranscriptionSegment): void {
    // Find corresponding streaming segment
    const streamingSegment = this.segments.find(s =>
      Math.abs(s.start - batchSegment.start) < 1.0 && // Within 1 second
      s.id.startsWith('streaming_')
    );

    if (streamingSegment && batchSegment.confidence > streamingSegment.confidence) {
      // Batch result has higher confidence, emit correction
      this.emit('segment-correction', {
        original: streamingSegment,
        corrected: batchSegment
      });
    }
  }

  /**
   * Queue segment for batch validation (hybrid mode)
   */
  private queueForBatchValidation(segment: TranscriptionSegment): void {
    // This would typically queue the original audio buffer for batch processing
    // For now, we'll just emit a validation request event
    this.emit('validation-requested', segment);
  }

  /**
   * Update unified statistics
   */
  private updateUnifiedStats(source: 'batch' | 'streaming' | 'speaker', stats: TranscriptionStats | StreamingTranscriptionStats | SpeakerStats): void {
    if (source === 'batch') {
      this.unifiedStats.batchStats = stats as TranscriptionStats;
    } else if (source === 'streaming') {
      this.unifiedStats.streamingStats = stats as StreamingTranscriptionStats;
    } else if (source === 'speaker') {
      this.unifiedStats.speakerStats = stats as SpeakerStats;
    }

    // Update unified stats based on current mode
    if (this.config.mode === 'batch' && this.unifiedStats.batchStats) {
      Object.assign(this.unifiedStats, this.unifiedStats.batchStats);
    } else if (this.config.mode === 'streaming' && this.unifiedStats.streamingStats) {
      Object.assign(this.unifiedStats, this.unifiedStats.streamingStats);
    } else if (this.config.mode === 'hybrid') {
      this.updateHybridStats();
    }

    this.unifiedStats.mode = this.currentMode;
    this.emit('stats', this.unifiedStats);
  }

  /**
   * Update hybrid mode statistics
   */
  private updateHybridStats(): void {
    const streamingStats = this.unifiedStats.streamingStats;
    const batchStats = this.unifiedStats.batchStats;

    if (!streamingStats && !batchStats) return;

    // Calculate combined stats
    if (streamingStats && batchStats) {
      this.unifiedStats.totalSegments = streamingStats.totalSegments + batchStats.totalSegments;
      this.unifiedStats.averageConfidence = (streamingStats.averageConfidence + batchStats.averageConfidence) / 2;
      this.unifiedStats.processingLatency = streamingStats.processingLatency; // Use streaming latency
      this.unifiedStats.wordsPerMinute = Math.max(streamingStats.wordsPerMinute, batchStats.wordsPerMinute);
      this.unifiedStats.languageDetected = batchStats.languageDetected || streamingStats.languageDetected;
      this.unifiedStats.modelLoaded = streamingStats.modelLoaded && batchStats.modelLoaded;
      this.unifiedStats.isProcessing = streamingStats.isProcessing || batchStats.isProcessing;

      // Hybrid-specific stats
      this.unifiedStats.hybridStats = {
        streamingSegments: streamingStats.totalSegments,
        batchSegments: batchStats.totalSegments,
        averageStreamingLatency: (streamingStats as any).streamingLatency || streamingStats.processingLatency,
        averageBatchAccuracy: batchStats.averageConfidence
      };
    } else if (streamingStats) {
      Object.assign(this.unifiedStats, streamingStats);
    } else if (batchStats) {
      Object.assign(this.unifiedStats, batchStats);
    }
  }

  /**
   * Check if initialization is complete
   */
  private checkInitializationComplete(): void {
    const batchReady = !this.batchService || this.batchService.getStats().modelLoaded;
    const streamingReady = !this.streamingService || this.streamingService.getStats().modelLoaded;
    const speakerReady = !this.speakerService || !this.config.enableSpeakerIdentification;

    if (batchReady && streamingReady && speakerReady && !this.isInitialized) {
      this.isInitialized = true;
      this.unifiedStats.modelLoaded = true;
      this.emit('initialized', { mode: this.currentMode });
    }
  }

  /**
   * Initialize the transcription manager
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      console.log(`Initializing transcription manager in ${this.config.mode} mode...`);

      const promises: Promise<void>[] = [];

      if (this.batchService) {
        promises.push(this.batchService.initialize());
      }

      if (this.streamingService) {
        promises.push(this.streamingService.initialize());
      }

      if (this.speakerService) {
        promises.push(this.speakerService.initialize());
      }

      await Promise.all(promises);

      console.log(`Transcription manager initialized in ${this.config.mode} mode`);

    } catch (error) {
      console.error('Failed to initialize transcription manager:', error);
      this.emit('error', error);
      throw error;
    }
  }

  /**
   * Process audio buffer through active transcription services
   */
  async processAudioBuffer(audioBuffer: AudioBuffer): Promise<void> {
    if (!this.isInitialized) {
      return;
    }

    try {
      const promises: Promise<void>[] = [];

      if (this.streamingService && (this.config.mode === 'streaming' || this.config.mode === 'hybrid')) {
        promises.push(this.streamingService.processAudioBuffer(audioBuffer));
      }

      if (this.batchService && this.config.mode === 'batch') {
        promises.push(this.batchService.processAudioBuffer(audioBuffer));
      }

      if (this.speakerService && this.config.enableSpeakerIdentification) {
        promises.push(this.speakerService.processAudioBuffer(audioBuffer));
      }

      await Promise.all(promises);

    } catch (error) {
      console.error('Error processing audio buffer:', error);
      this.emit('error', error);
    }
  }

  /**
   * Switch transcription mode
   */
  async switchMode(newMode: TranscriptionMode): Promise<void> {
    if (newMode === this.currentMode) return;

    console.log(`Switching transcription mode from ${this.currentMode} to ${newMode}`);

    this.currentMode = newMode;
    this.config.mode = newMode;

    // Initialize new services if needed
    if (newMode === 'batch' && !this.batchService) {
      this.batchService = new TranscriptionService(this.config.batchConfig);
      this.setupBatchServiceEvents();
      await this.batchService.initialize();
    }

    if ((newMode === 'streaming' || newMode === 'hybrid') && !this.streamingService) {
      this.streamingService = new StreamingTranscriptionService(this.config.streamingConfig);
      this.setupStreamingServiceEvents();
      await this.streamingService.initialize();
    }

    this.emit('mode-switched', { from: this.currentMode, to: newMode });
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<TranscriptionManagerConfig>): void {
    this.config = { ...this.config, ...config };

    if (config.batchConfig && this.batchService) {
      this.batchService.updateConfig(config.batchConfig);
    }

    if (config.streamingConfig && this.streamingService) {
      this.streamingService.updateConfig(config.streamingConfig);
    }

    this.emit('config-updated', this.config);
  }

  /**
   * Get current configuration
   */
  getConfig(): TranscriptionManagerConfig {
    return { ...this.config };
  }

  /**
   * Get unified statistics
   */
  getStats(): UnifiedTranscriptionStats {
    return { ...this.unifiedStats };
  }

  /**
   * Get all segments
   */
  getSegments(): TranscriptionSegment[] {
    return [...this.segments];
  }

  /**
   * Clear all segments
   */
  clearSegments(): void {
    this.segments = [];
    this.emit('segments-cleared');
  }

  /**
   * Enable/disable transcription
   */
  setEnabled(enabled: boolean): void {
    if (this.batchService) {
      this.batchService.updateConfig({ enabled });
    }

    if (this.streamingService) {
      this.streamingService.updateConfig({ enabled });
    }

    console.log(`Transcription ${enabled ? 'enabled' : 'disabled'}`);
  }

  /**
   * Check if transcription is enabled
   */
  isEnabled(): boolean {
    if (this.config.mode === 'batch' && this.batchService) {
      return this.batchService.getConfig().enabled;
    }

    if (this.config.mode === 'streaming' && this.streamingService) {
      return this.streamingService.getConfig().enabled;
    }

    if (this.config.mode === 'hybrid') {
      const batchEnabled = this.batchService ? this.batchService.getConfig().enabled : false;
      const streamingEnabled = this.streamingService ? this.streamingService.getConfig().enabled : false;
      return batchEnabled || streamingEnabled;
    }

    return false;
  }

  /**
   * Force process current buffers
   */
  async flush(): Promise<void> {
    const promises: Promise<void>[] = [];

    if (this.batchService) {
      promises.push(this.batchService.flushBuffer());
    }

    if (this.streamingService) {
      promises.push(this.streamingService.flushBuffers());
    }

    await Promise.all(promises);
  }

  /**
   * Clear all buffers
   */
  clearBuffers(): void {
    if (this.batchService) {
      this.batchService.clearBuffer();
    }

    if (this.streamingService) {
      this.streamingService.clearBuffers();
    }
  }

  /**
   * Enable low latency mode (streaming only)
   */
  setLowLatencyMode(enabled: boolean): void {
    if (this.streamingService) {
      this.streamingService.setLowLatencyMode(enabled);
    }
  }

  /**
   * Enable/disable speaker identification
   */
  setSpeakerIdentificationEnabled(enabled: boolean): void {
    this.config.enableSpeakerIdentification = enabled;

    if (enabled && !this.speakerService) {
      // Initialize speaker service if not already created
      this.speakerService = new SpeakerIdentificationService(this.config.speakerIdentificationConfig);
      this.setupSpeakerServiceEvents();
      this.speakerService.initialize().catch(error => {
        console.error('Failed to initialize speaker service:', error);
        this.emit('error', error);
      });
    } else if (this.speakerService) {
      this.speakerService.setEnabled(enabled);
    }

    console.log(`Speaker identification ${enabled ? 'enabled' : 'disabled'}`);
  }

  /**
   * Check if speaker identification is enabled
   */
  isSpeakerIdentificationEnabled(): boolean {
    return this.config.enableSpeakerIdentification || false;
  }

  /**
   * Get all speaker profiles
   */
  getSpeakerProfiles(): any[] {
    return this.speakerService ? this.speakerService.getSpeakerProfiles() : [];
  }

  /**
   * Get speaker profile by ID
   */
  getSpeakerProfile(speakerId: string): any | undefined {
    return this.speakerService ? this.speakerService.getSpeakerProfile(speakerId) : undefined;
  }

  /**
   * Get all speaker segments
   */
  getSpeakerSegments(): SpeakerSegment[] {
    return [...this.speakerSegments];
  }

  /**
   * Clear all speaker data
   */
  clearSpeakers(): void {
    if (this.speakerService) {
      this.speakerService.clearSpeakers();
    }
    this.speakerSegments = [];
  }

  /**
   * Get current detected language
   */
  getDetectedLanguage(): string {
    if (this.config.mode === 'streaming' && this.streamingService) {
      return this.streamingService.getDetectedLanguage();
    } else if (this.batchService) {
      return this.batchService.getDetectedLanguage();
    }
    return 'unknown';
  }

  /**
   * Get language detection confidence
   */
  getLanguageConfidence(): number {
    if (this.config.mode === 'streaming' && this.streamingService) {
      return this.streamingService.getLanguageConfidence();
    } else if (this.batchService) {
      return this.batchService.getLanguageConfidence();
    }
    return 0;
  }

  /**
   * Confirm language detection (user feedback)
   */
  confirmLanguageDetection(language: string, isCorrect: boolean): void {
    if (this.batchService) {
      this.batchService.confirmLanguageDetection(language, isCorrect);
    }
    if (this.streamingService) {
      this.streamingService.confirmLanguageDetection(language, isCorrect);
    }
  }

  /**
   * Enable/disable language detection
   */
  setLanguageDetectionEnabled(enabled: boolean): void {
    if (this.batchService) {
      this.batchService.setLanguageDetectionEnabled(enabled);
    }
    if (this.streamingService) {
      this.streamingService.setLanguageDetectionEnabled(enabled);
    }
    console.log(`Language detection ${enabled ? 'enabled' : 'disabled'} for transcription manager`);
  }

  /**
   * Update speaker identification configuration
   */
  updateSpeakerConfig(config: Partial<SpeakerIdentificationConfig>): void {
    if (this.speakerService) {
      this.speakerService.updateConfig(config);
    }
    this.config.speakerIdentificationConfig = { ...this.config.speakerIdentificationConfig, ...config };
  }

  /**
   * Shutdown the transcription manager
   */
  async shutdown(): Promise<void> {
    console.log('Shutting down transcription manager...');

    const promises: Promise<void>[] = [];

    if (this.batchService) {
      promises.push(this.batchService.shutdown());
    }

    if (this.streamingService) {
      promises.push(this.streamingService.shutdown());
    }

    if (this.speakerService) {
      promises.push(this.speakerService.shutdown());
    }

    await Promise.all(promises);

    this.segments = [];
    this.speakerSegments = [];
    this.isInitialized = false;
    this.unifiedStats.modelLoaded = false;

    this.emit('shutdown');
  }
}