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
import { MeetingSessionDetector, MeetingSessionConfig, MeetingSession, MeetingDetectionStats } from './MeetingSessionDetector';
import { ActionItemExtractor, ActionItemExtractionConfig, ActionItem, ActionItemStats, ActionItemExtractionResult } from './ActionItemExtractor';
import { MeetingSummaryService, MeetingSummaryConfig, MeetingSummary, MeetingSummaryStats, SummaryGenerationOptions } from './MeetingSummaryService';
// import { SentimentAnalysisService, SentimentAnalysisConfig, SentimentSegment, SentimentAnalysisStats, SentimentTrend, ConversationMood } from './SentimentAnalysisService';

// Placeholder types for sentiment analysis (until SentimentAnalysisService is implemented)
type SentimentAnalysisService = any;
type SentimentAnalysisConfig = any;
type SentimentSegment = any;
type SentimentAnalysisStats = any;
type SentimentTrend = any;
type ConversationMood = any;

export type TranscriptionMode = 'batch' | 'streaming' | 'hybrid';

export interface TranscriptionManagerConfig {
  mode: TranscriptionMode;
  batchConfig?: Partial<TranscriptionConfig>;
  streamingConfig?: Partial<StreamingTranscriptionConfig>;
  speakerIdentificationConfig?: Partial<SpeakerIdentificationConfig>;
  meetingSessionConfig?: Partial<MeetingSessionConfig>;
  actionItemExtractionConfig?: Partial<ActionItemExtractionConfig>;
  meetingSummaryConfig?: Partial<MeetingSummaryConfig>;
  sentimentAnalysisConfig?: Partial<SentimentAnalysisConfig>;
  enableSpeakerIdentification?: boolean;
  enableMeetingDetection?: boolean;
  enableActionItemExtraction?: boolean;
  enableMeetingSummary?: boolean;
  enableSentimentAnalysis?: boolean;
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
  meetingStats?: MeetingDetectionStats;
  actionItemStats?: ActionItemStats;
  summaryStats?: MeetingSummaryStats;
  sentimentStats?: SentimentAnalysisStats;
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
  private meetingDetector: MeetingSessionDetector | null = null;
  private actionItemExtractor: ActionItemExtractor | null = null;
  private summaryService: MeetingSummaryService | null = null;
  private sentimentService: SentimentAnalysisService | null = null;
  private currentMode: TranscriptionMode;
  private isInitialized = false;
  private segments: TranscriptionSegment[] = [];
  private speakerSegments: SpeakerSegment[] = [];
  private actionItems: ActionItem[] = [];
  private summaries: MeetingSummary[] = [];
  private sentimentSegments: SentimentSegment[] = [];
  private sentimentTrends: SentimentTrend[] = [];
  private conversationMoods: ConversationMood[] = [];
  private unifiedStats: UnifiedTranscriptionStats;

  constructor(config: TranscriptionManagerConfig) {
    super();

    this.config = {
      mode: 'streaming',
      enableSpeakerIdentification: false,
      enableMeetingDetection: false,
      enableActionItemExtraction: false,
      enableMeetingSummary: false,
      enableSentimentAnalysis: false,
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

      if (this.config.enableMeetingDetection) {
        this.meetingDetector = new MeetingSessionDetector(this.config.meetingSessionConfig);
        this.setupMeetingDetectorEvents();
      }

      if (this.config.enableActionItemExtraction) {
        this.actionItemExtractor = new ActionItemExtractor(this.config.actionItemExtractionConfig);
        this.setupActionItemExtractorEvents();
      }

      if (this.config.enableMeetingSummary) {
        this.summaryService = new MeetingSummaryService(this.config.meetingSummaryConfig);
        this.setupSummaryServiceEvents();
      }

      if (this.config.enableSentimentAnalysis) {
        // this.sentimentService = new SentimentAnalysisService(this.config.sentimentAnalysisConfig);
        // this.setupSentimentServiceEvents();
        console.warn('SentimentAnalysisService not yet implemented');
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
   * Set up meeting session detector event handlers
   */
  private setupMeetingDetectorEvents(): void {
    if (!this.meetingDetector) return;

    this.meetingDetector.on('meeting-session-starting', (session) => {
      this.emit('meeting-session-starting', session);
    });

    this.meetingDetector.on('meeting-session-started', (session) => {
      this.emit('meeting-session-started', session);
    });

    this.meetingDetector.on('meeting-session-updated', (session) => {
      this.emit('meeting-session-updated', session);
    });

    this.meetingDetector.on('meeting-session-ended', (session) => {
      this.emit('meeting-session-ended', session);

      // Auto-generate summary if summary service is enabled
      if (this.summaryService && this.config.enableMeetingSummary) {
        this.generateSummaryForSession(session).catch(error => {
          console.error('Error auto-generating summary:', error);
          this.emit('error', error);
        });
      }
    });

    this.meetingDetector.on('meeting-session-cancelled', (event) => {
      this.emit('meeting-session-cancelled', event);
    });

    this.meetingDetector.on('stats-updated', (stats) => {
      this.updateUnifiedStats('meeting', stats);
    });

    this.meetingDetector.on('error', (error) => {
      this.emit('error', error);
    });

    this.meetingDetector.on('shutdown', () => {
      this.emit('meeting-detector-shutdown');
    });
  }

  /**
   * Set up action item extractor event handlers
   */
  private setupActionItemExtractorEvents(): void {
    if (!this.actionItemExtractor) return;

    this.actionItemExtractor.on('action-items-extracted', (result) => {
      this.actionItems.push(...result.actionItems);
      this.emit('action-items-extracted', result);
    });

    this.actionItemExtractor.on('action-item-detected', (event) => {
      this.emit('action-item-detected', event);
    });

    this.actionItemExtractor.on('action-item-updated', (actionItem) => {
      this.emit('action-item-updated', actionItem);
    });

    this.actionItemExtractor.on('action-item-assigned', (actionItem) => {
      this.emit('action-item-assigned', actionItem);
    });

    this.actionItemExtractor.on('stats-updated', (stats) => {
      this.updateUnifiedStats('actionItem', stats);
    });

    this.actionItemExtractor.on('config-updated', (config) => {
      this.emit('action-item-config-updated', config);
    });

    this.actionItemExtractor.on('enabled-changed', (enabled) => {
      this.emit('action-item-enabled-changed', enabled);
    });

    this.actionItemExtractor.on('action-items-cleared', () => {
      this.actionItems = [];
      this.emit('action-items-cleared');
    });

    this.actionItemExtractor.on('feedback-received', (feedback) => {
      this.emit('action-item-feedback-received', feedback);
    });

    this.actionItemExtractor.on('shutdown', () => {
      this.emit('action-item-extractor-shutdown');
    });
  }

  /**
   * Set up meeting summary service event handlers
   */
  private setupSummaryServiceEvents(): void {
    if (!this.summaryService) return;

    this.summaryService.on('summary-generated', (summary) => {
      this.summaries.push(summary);
      this.emit('summary-generated', summary);
    });

    this.summaryService.on('stats-updated', (stats) => {
      this.updateUnifiedStats('summary', stats);
    });

    this.summaryService.on('config-updated', (config) => {
      this.emit('summary-config-updated', config);
    });

    this.summaryService.on('enabled-changed', (enabled) => {
      this.emit('summary-enabled-changed', enabled);
    });

    this.summaryService.on('summaries-cleared', () => {
      this.summaries = [];
      this.emit('summaries-cleared');
    });

    this.summaryService.on('feedback-received', (feedback) => {
      this.emit('summary-feedback-received', feedback);
    });

    this.summaryService.on('error', (error) => {
      this.emit('error', error);
    });

    this.summaryService.on('shutdown', () => {
      this.emit('summary-service-shutdown');
    });
  }

  /**
   * Set up sentiment analysis service event handlers
   */
  private setupSentimentServiceEvents(): void {
    if (!this.sentimentService) return;

    this.sentimentService.on('sentiment-analyzed', (sentimentSegment) => {
      this.sentimentSegments.push(sentimentSegment);

      // Limit stored segments
      if (this.sentimentSegments.length > 1000) {
        this.sentimentSegments = this.sentimentSegments.slice(-500);
      }

      this.emit('sentiment-analyzed', sentimentSegment);
    });

    this.sentimentService.on('sentiment-trend-updated', (trend) => {
      this.sentimentTrends.push(trend);

      // Limit stored trends
      if (this.sentimentTrends.length > 100) {
        this.sentimentTrends = this.sentimentTrends.slice(-50);
      }

      this.emit('sentiment-trend-updated', trend);
    });

    this.sentimentService.on('conversation-mood-updated', (mood) => {
      const existingIndex = this.conversationMoods.findIndex(m => m.sessionId === mood.sessionId);
      if (existingIndex >= 0) {
        this.conversationMoods[existingIndex] = mood;
      } else {
        this.conversationMoods.push(mood);
      }

      this.emit('conversation-mood-updated', mood);
    });

    this.sentimentService.on('key-moment-detected', (event) => {
      this.emit('key-moment-detected', event);
    });

    this.sentimentService.on('stats-updated', (stats) => {
      this.updateUnifiedStats('sentiment', stats);
    });

    this.sentimentService.on('config-updated', (config) => {
      this.emit('sentiment-config-updated', config);
    });

    this.sentimentService.on('enabled-changed', (enabled) => {
      this.emit('sentiment-enabled-changed', enabled);
    });

    this.sentimentService.on('sentiment-data-cleared', () => {
      this.sentimentSegments = [];
      this.sentimentTrends = [];
      this.conversationMoods = [];
      this.emit('sentiment-data-cleared');
    });

    this.sentimentService.on('error', (error) => {
      this.emit('error', error);
    });

    this.sentimentService.on('shutdown', () => {
      this.emit('sentiment-service-shutdown');
    });

    this.sentimentService.on('initialized', () => {
      this.emit('sentiment-service-initialized');
      this.checkInitializationComplete();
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

    // Feed to meeting detector
    if (this.meetingDetector && this.config.enableMeetingDetection) {
      this.meetingDetector.processSpeakerSegment(segment);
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

    // Feed to meeting detector
    if (this.meetingDetector && this.config.enableMeetingDetection) {
      this.meetingDetector.processTranscriptionSegment(segment);
    }

    // Feed to action item extractor
    if (this.actionItemExtractor && this.config.enableActionItemExtraction) {
      this.actionItemExtractor.processTranscriptionSegment(segment);
    }

    // Feed to sentiment analysis
    if (this.sentimentService && this.config.enableSentimentAnalysis) {
      // Get speaker ID if speaker identification is enabled
      const speakerId = this.speakerService ? this.findSpeakerForSegment(segment) : undefined;

      // Get session ID if meeting detection is enabled
      const sessionId = this.meetingDetector ? this.meetingDetector.getCurrentSession()?.id : undefined;

      this.sentimentService.processTranscriptionSegment(segment, speakerId, sessionId).catch(error => {
        console.error('Error processing transcription segment for sentiment analysis:', error);
      });
    }
  }

  /**
   * Find speaker ID for a transcription segment based on timing
   */
  private findSpeakerForSegment(segment: TranscriptionSegment): string | undefined {
    if (!this.speakerService) return undefined;

    // Find speaker segment that overlaps with transcription segment timing
    const segmentStart = segment.start * 1000; // Convert to milliseconds
    const segmentEnd = segment.end * 1000;

    const overlappingSpeaker = this.speakerSegments.find(speaker => {
      const speakerStart = speaker.timestamp;
      const speakerEnd = speaker.timestamp + (speaker.duration || 1000); // Default 1 second if no duration

      // Check for overlap
      return (segmentStart < speakerEnd && segmentEnd > speakerStart);
    });

    return overlappingSpeaker?.speakerId;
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
  private updateUnifiedStats(source: 'batch' | 'streaming' | 'speaker' | 'meeting' | 'actionItem' | 'summary' | 'sentiment', stats: TranscriptionStats | StreamingTranscriptionStats | SpeakerStats | MeetingDetectionStats | ActionItemStats | MeetingSummaryStats | SentimentAnalysisStats): void {
    if (source === 'batch') {
      this.unifiedStats.batchStats = stats as TranscriptionStats;
    } else if (source === 'streaming') {
      this.unifiedStats.streamingStats = stats as StreamingTranscriptionStats;
    } else if (source === 'speaker') {
      this.unifiedStats.speakerStats = stats as SpeakerStats;
    } else if (source === 'meeting') {
      this.unifiedStats.meetingStats = stats as MeetingDetectionStats;
    } else if (source === 'actionItem') {
      this.unifiedStats.actionItemStats = stats as ActionItemStats;
    } else if (source === 'summary') {
      this.unifiedStats.summaryStats = stats as MeetingSummaryStats;
    } else if (source === 'sentiment') {
      this.unifiedStats.sentimentStats = stats as SentimentAnalysisStats;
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

      if (this.sentimentService) {
        promises.push(this.sentimentService.initialize());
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

      // Feed audio activity to meeting detector
      if (this.meetingDetector && this.config.enableMeetingDetection) {
        // Simple voice activity detection for meeting detector
        const energy = this.calculateAudioEnergy(audioBuffer.data);
        const hasVoice = energy > 0.001; // Simple threshold
        this.meetingDetector.processAudioActivity(hasVoice, energy);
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
   * Enable/disable meeting session detection
   */
  setMeetingDetectionEnabled(enabled: boolean): void {
    this.config.enableMeetingDetection = enabled;

    if (enabled && !this.meetingDetector) {
      // Initialize meeting detector if not already created
      this.meetingDetector = new MeetingSessionDetector(this.config.meetingSessionConfig);
      this.setupMeetingDetectorEvents();
    } else if (this.meetingDetector) {
      this.meetingDetector.setEnabled(enabled);
    }

    console.log(`Meeting session detection ${enabled ? 'enabled' : 'disabled'}`);
  }

  /**
   * Check if meeting detection is enabled
   */
  isMeetingDetectionEnabled(): boolean {
    return this.config.enableMeetingDetection || false;
  }

  /**
   * Get current meeting session
   */
  getCurrentMeetingSession(): MeetingSession | null {
    return this.meetingDetector ? this.meetingDetector.getCurrentSession() : null;
  }

  /**
   * Get all completed meeting sessions
   */
  getCompletedMeetingSessions(): MeetingSession[] {
    return this.meetingDetector ? this.meetingDetector.getCompletedSessions() : [];
  }

  /**
   * Get meeting detection statistics
   */
  getMeetingDetectionStats(): MeetingDetectionStats | null {
    return this.meetingDetector ? this.meetingDetector.getStats() : null;
  }

  /**
   * Force end current meeting session
   */
  forceEndMeetingSession(): void {
    if (this.meetingDetector) {
      this.meetingDetector.forceEndSession();
    }
  }

  /**
   * Clear all meeting session data
   */
  clearMeetingSessions(): void {
    if (this.meetingDetector) {
      this.meetingDetector.clearSessions();
    }
  }

  /**
   * Update meeting detection configuration
   */
  updateMeetingConfig(config: Partial<MeetingSessionConfig>): void {
    if (this.meetingDetector) {
      this.meetingDetector.updateConfig(config);
    }
    this.config.meetingSessionConfig = { ...this.config.meetingSessionConfig, ...config };
  }

  /**
   * Check if currently in a meeting
   */
  isInMeeting(): boolean {
    return this.meetingDetector ? this.meetingDetector.isInMeeting() : false;
  }

  /**
   * Calculate audio energy for voice activity detection
   */
  private calculateAudioEnergy(audioData: Float32Array): number {
    let energy = 0;
    for (let i = 0; i < audioData.length; i++) {
      energy += audioData[i] * audioData[i];
    }
    return energy / audioData.length;
  }

  /**
   * Enable/disable action item extraction
   */
  setActionItemExtractionEnabled(enabled: boolean): void {
    this.config.enableActionItemExtraction = enabled;

    if (enabled && !this.actionItemExtractor) {
      // Initialize action item extractor if not already created
      this.actionItemExtractor = new ActionItemExtractor(this.config.actionItemExtractionConfig);
      this.setupActionItemExtractorEvents();
    } else if (this.actionItemExtractor) {
      this.actionItemExtractor.setEnabled(enabled);
    }

    console.log(`Action item extraction ${enabled ? 'enabled' : 'disabled'}`);
  }

  /**
   * Check if action item extraction is enabled
   */
  isActionItemExtractionEnabled(): boolean {
    return this.config.enableActionItemExtraction || false;
  }

  /**
   * Get all action items
   */
  getAllActionItems(): ActionItem[] {
    return this.actionItemExtractor ? this.actionItemExtractor.getAllActionItems() : [];
  }

  /**
   * Get action items for a specific session
   */
  getActionItemsForSession(sessionId: string): ActionItem[] {
    return this.actionItemExtractor ? this.actionItemExtractor.getActionItemsForSession(sessionId) : [];
  }

  /**
   * Get action items by status
   */
  getActionItemsByStatus(status: ActionItem['status']): ActionItem[] {
    return this.actionItemExtractor ? this.actionItemExtractor.getActionItemsByStatus(status) : [];
  }

  /**
   * Get action items by priority
   */
  getActionItemsByPriority(priority: ActionItem['priority']): ActionItem[] {
    return this.actionItemExtractor ? this.actionItemExtractor.getActionItemsByPriority(priority) : [];
  }

  /**
   * Get action items assigned to person
   */
  getActionItemsForPerson(personId: string): ActionItem[] {
    return this.actionItemExtractor ? this.actionItemExtractor.getActionItemsForPerson(personId) : [];
  }

  /**
   * Update action item status
   */
  updateActionItemStatus(actionItemId: string, status: ActionItem['status']): boolean {
    return this.actionItemExtractor ? this.actionItemExtractor.updateActionItemStatus(actionItemId, status) : false;
  }

  /**
   * Assign action item to person
   */
  assignActionItem(actionItemId: string, assignedTo: string): boolean {
    return this.actionItemExtractor ? this.actionItemExtractor.assignActionItem(actionItemId, assignedTo) : false;
  }

  /**
   * Process meeting session for action item extraction
   */
  extractActionItemsFromSession(session: MeetingSession): ActionItemExtractionResult | null {
    return this.actionItemExtractor ? this.actionItemExtractor.processMeetingSession(session) : null;
  }

  /**
   * Get action item extraction statistics
   */
  getActionItemStats(): ActionItemStats | null {
    return this.actionItemExtractor ? this.actionItemExtractor.getStats() : null;
  }

  /**
   * Update action item extraction configuration
   */
  updateActionItemConfig(config: Partial<ActionItemExtractionConfig>): void {
    if (this.actionItemExtractor) {
      this.actionItemExtractor.updateConfig(config);
    }
    this.config.actionItemExtractionConfig = { ...this.config.actionItemExtractionConfig, ...config };
  }

  /**
   * Clear all action items
   */
  clearActionItems(): void {
    if (this.actionItemExtractor) {
      this.actionItemExtractor.clearActionItems();
    }
    this.actionItems = [];
  }

  /**
   * Provide feedback on action item extraction accuracy
   */
  provideActionItemFeedback(actionItemId: string, isCorrect: boolean): void {
    if (this.actionItemExtractor) {
      this.actionItemExtractor.provideFeedback(actionItemId, isCorrect);
    }
  }

  /**
   * Generate summary for a completed meeting session
   */
  async generateSummaryForSession(session: MeetingSession, options?: SummaryGenerationOptions): Promise<MeetingSummary | null> {
    if (!this.summaryService || !this.config.enableMeetingSummary) {
      console.warn('Summary service not available or disabled');
      return null;
    }

    try {
      // Get action items for this session
      const sessionActionItems = this.actionItems.filter(item => item.sessionId === session.id);

      // Get speaker segments for this session
      const sessionSpeakerSegments = this.speakerSegments.filter(segment =>
        segment.timestamp >= session.startTime &&
        segment.timestamp <= (session.endTime || Date.now())
      );

      console.log(`Generating summary for session ${session.id}...`);
      const summary = await this.summaryService.generateSummary(
        session,
        sessionActionItems,
        sessionSpeakerSegments,
        options
      );

      console.log(`Summary generated successfully: ${summary.id}`);
      return summary;

    } catch (error) {
      console.error('Error generating summary for session:', error);
      throw error;
    }
  }

  /**
   * Enable/disable meeting summary generation
   */
  setMeetingSummaryEnabled(enabled: boolean): void {
    this.config.enableMeetingSummary = enabled;

    if (enabled && !this.summaryService) {
      // Initialize summary service if not already created
      this.summaryService = new MeetingSummaryService(this.config.meetingSummaryConfig);
      this.setupSummaryServiceEvents();
    } else if (this.summaryService) {
      this.summaryService.setEnabled(enabled);
    }

    console.log(`Meeting summary generation ${enabled ? 'enabled' : 'disabled'}`);
  }

  /**
   * Check if meeting summary generation is enabled
   */
  isMeetingSummaryEnabled(): boolean {
    return this.config.enableMeetingSummary || false;
  }

  /**
   * Get all meeting summaries
   */
  getAllMeetingSummaries(): MeetingSummary[] {
    return [...this.summaries];
  }

  /**
   * Get summaries for a specific session
   */
  getMeetingSummariesForSession(sessionId: string): MeetingSummary[] {
    return this.summaries.filter(summary => summary.sessionId === sessionId);
  }

  /**
   * Get recent meeting summaries
   */
  getRecentMeetingSummaries(limit: number = 10): MeetingSummary[] {
    return this.summaries
      .sort((a, b) => b.generatedAt - a.generatedAt)
      .slice(0, limit);
  }

  /**
   * Get meeting summary by ID
   */
  getMeetingSummary(summaryId: string): MeetingSummary | undefined {
    return this.summaries.find(summary => summary.id === summaryId);
  }

  /**
   * Delete meeting summary
   */
  deleteMeetingSummary(summaryId: string): boolean {
    const index = this.summaries.findIndex(summary => summary.id === summaryId);
    if (index !== -1) {
      this.summaries.splice(index, 1);
      this.emit('summary-deleted', summaryId);
      return true;
    }
    return false;
  }

  /**
   * Export meeting summary
   */
  exportMeetingSummary(summaryId: string, format: 'text' | 'json'): string {
    if (!this.summaryService) {
      throw new Error('Summary service not available');
    }

    if (format === 'text') {
      return this.summaryService.exportSummaryToText(summaryId);
    } else {
      return this.summaryService.exportSummaryToJSON(summaryId);
    }
  }

  /**
   * Get meeting summary statistics
   */
  getMeetingSummaryStats(): MeetingSummaryStats | null {
    return this.summaryService ? this.summaryService.getStats() : null;
  }

  /**
   * Update meeting summary configuration
   */
  updateMeetingSummaryConfig(config: Partial<MeetingSummaryConfig>): void {
    if (this.summaryService) {
      this.summaryService.updateConfig(config);
    }
    this.config.meetingSummaryConfig = { ...this.config.meetingSummaryConfig, ...config };
  }

  /**
   * Clear all meeting summaries
   */
  clearMeetingSummaries(): void {
    if (this.summaryService) {
      this.summaryService.clearSummaries();
    }
    this.summaries = [];
  }

  /**
   * Provide feedback on meeting summary quality
   */
  provideMeetingSummaryFeedback(summaryId: string, rating: number, feedback?: string): void {
    if (this.summaryService) {
      this.summaryService.provideFeedback(summaryId, rating, feedback);
    }
  }

  /**
   * Enable/disable sentiment analysis
   */
  setSentimentAnalysisEnabled(enabled: boolean): void {
    this.config.enableSentimentAnalysis = enabled;

    if (enabled && !this.sentimentService) {
      // Initialize sentiment service if not already created
      // this.sentimentService = new SentimentAnalysisService(this.config.sentimentAnalysisConfig);
      // this.setupSentimentServiceEvents();
      console.warn('SentimentAnalysisService not yet implemented');
      // this.sentimentService.initialize().catch(error => {
      //   console.error('Failed to initialize sentiment service:', error);
      //   this.emit('error', error);
      // });
    } else if (this.sentimentService) {
      this.sentimentService.setEnabled(enabled);
    }

    console.log(`Sentiment analysis ${enabled ? 'enabled' : 'disabled'}`);
  }

  /**
   * Check if sentiment analysis is enabled
   */
  isSentimentAnalysisEnabled(): boolean {
    return this.config.enableSentimentAnalysis || false;
  }

  /**
   * Get all sentiment segments
   */
  getAllSentimentSegments(): SentimentSegment[] {
    return this.sentimentService ? this.sentimentService.getAllSentimentSegments() : [];
  }

  /**
   * Get sentiment segments for a specific session
   */
  getSentimentSegmentsForSession(sessionId: string): SentimentSegment[] {
    return this.sentimentService ? this.sentimentService.getSentimentSegmentsForSession(sessionId) : [];
  }

  /**
   * Get sentiment segments for a specific speaker
   */
  getSentimentSegmentsForSpeaker(speakerId: string): SentimentSegment[] {
    return this.sentimentService ? this.sentimentService.getSentimentSegmentsForSpeaker(speakerId) : [];
  }

  /**
   * Get conversation mood for a session
   */
  getConversationMood(sessionId: string): ConversationMood | undefined {
    return this.sentimentService ? this.sentimentService.getConversationMood(sessionId) : undefined;
  }

  /**
   * Get all conversation moods
   */
  getAllConversationMoods(): ConversationMood[] {
    return this.sentimentService ? this.sentimentService.getAllConversationMoods() : [];
  }

  /**
   * Get recent sentiment trends
   */
  getRecentSentimentTrends(limit: number = 10): SentimentTrend[] {
    return this.sentimentService ? this.sentimentService.getRecentTrends(limit) : [];
  }

  /**
   * Get current emotional state summary
   */
  getCurrentEmotionalState(): {
    overallSentiment: number;
    dominantEmotion: keyof SentimentSegment['sentiment']['emotions'];
    arousalLevel: number;
    volatility: number;
  } {
    return this.sentimentService ? this.sentimentService.getCurrentEmotionalState() : {
      overallSentiment: 0,
      dominantEmotion: 'neutral',
      arousalLevel: 0,
      volatility: 0
    };
  }

  /**
   * Get sentiment analysis statistics
   */
  getSentimentAnalysisStats(): SentimentAnalysisStats | null {
    return this.sentimentService ? this.sentimentService.getStats() : null;
  }

  /**
   * Update sentiment analysis configuration
   */
  updateSentimentConfig(config: Partial<SentimentAnalysisConfig>): void {
    if (this.sentimentService) {
      this.sentimentService.updateConfig(config);
    }
    this.config.sentimentAnalysisConfig = { ...this.config.sentimentAnalysisConfig, ...config };
  }

  /**
   * Clear all sentiment data
   */
  clearSentimentData(): void {
    if (this.sentimentService) {
      this.sentimentService.clearSentimentData();
    }
    this.sentimentSegments = [];
    this.sentimentTrends = [];
    this.conversationMoods = [];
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

    if (this.meetingDetector) {
      this.meetingDetector.shutdown();
    }

    if (this.actionItemExtractor) {
      this.actionItemExtractor.shutdown();
    }

    if (this.summaryService) {
      this.summaryService.shutdown();
    }

    if (this.sentimentService) {
      promises.push(this.sentimentService.shutdown());
    }

    await Promise.all(promises);

    this.segments = [];
    this.speakerSegments = [];
    this.actionItems = [];
    this.summaries = [];
    this.sentimentSegments = [];
    this.sentimentTrends = [];
    this.conversationMoods = [];
    this.isInitialized = false;
    this.unifiedStats.modelLoaded = false;

    this.emit('shutdown');
  }
}