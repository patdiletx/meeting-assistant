/**
 * Engagement Metrics Integration Service
 * Integrates EngagementMetricsService with MeetingSessionDetector and SpeakerIdentificationService
 */

import { EventEmitter } from 'events';
import { EngagementMetricsService } from './EngagementMetricsService';
import { MeetingSessionDetector, MeetingSession } from './MeetingSessionDetector';
import { SpeakerIdentificationService, SpeakerSegment } from './SpeakerIdentificationService';
import { TranscriptionSegment } from './types';

export interface EngagementIntegrationConfig {
  enabled: boolean;
  autoStartTracking: boolean; // Start tracking when meeting is detected
  autoEndTracking: boolean; // End tracking when meeting ends
  requireMinimumParticipants: number; // Minimum participants to start tracking
  requireMinimumDuration: number; // ms - minimum meeting duration for tracking
  logEvents: boolean; // Log integration events for debugging
}

export interface IntegrationStats {
  meetingsTracked: number;
  speakerSegmentsProcessed: number;
  transcriptionSegmentsProcessed: number;
  integrationErrors: number;
  lastUpdateTime: number;
  averageProcessingTime: number;
}

export class EngagementMetricsIntegration extends EventEmitter {
  private config: EngagementIntegrationConfig;
  private engagementService: EngagementMetricsService;
  private meetingDetector: MeetingSessionDetector;
  private speakerIdentification: SpeakerIdentificationService;
  private stats: IntegrationStats;
  private isInitialized = false;
  private currentMeetingId: string | null = null;
  private isTrackingEngagement = false;

  constructor(
    engagementService: EngagementMetricsService,
    meetingDetector: MeetingSessionDetector,
    speakerIdentification: SpeakerIdentificationService,
    config: Partial<EngagementIntegrationConfig> = {}
  ) {
    super();

    this.engagementService = engagementService;
    this.meetingDetector = meetingDetector;
    this.speakerIdentification = speakerIdentification;

    this.config = {
      enabled: true,
      autoStartTracking: true,
      autoEndTracking: true,
      requireMinimumParticipants: 2,
      requireMinimumDuration: 60000, // 1 minute
      logEvents: true,
      ...config
    };

    this.stats = {
      meetingsTracked: 0,
      speakerSegmentsProcessed: 0,
      transcriptionSegmentsProcessed: 0,
      integrationErrors: 0,
      lastUpdateTime: Date.now(),
      averageProcessingTime: 0
    };

    this.setupEventListeners();
  }

  /**
   * Initialize the integration service
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      console.log('Initializing engagement metrics integration...');

      // Ensure all services are initialized
      if (!this.engagementService.isEnabled()) {
        console.log('Enabling engagement metrics service...');
        this.engagementService.setEnabled(true);
      }

      this.isInitialized = true;
      this.log('Engagement metrics integration initialized successfully');
      this.emit('initialized');

    } catch (error) {
      console.error('Failed to initialize engagement metrics integration:', error);
      this.handleError('initialization_failed', error);
      throw error;
    }
  }

  /**
   * Set up event listeners for integration
   */
  private setupEventListeners(): void {
    // Meeting session events
    this.meetingDetector.on('meeting-session-started', this.handleMeetingStarted.bind(this));
    this.meetingDetector.on('meeting-session-updated', this.handleMeetingUpdated.bind(this));
    this.meetingDetector.on('meeting-session-ended', this.handleMeetingEnded.bind(this));

    // Speaker identification events
    this.speakerIdentification.on('speaker-segment', this.handleSpeakerSegment.bind(this));
    this.speakerIdentification.on('transcription-speaker-matched', this.handleTranscriptionMatched.bind(this));

    // Engagement service events (for forwarding)
    this.engagementService.on('meeting-tracking-started', (data) => {
      this.emit('engagement-tracking-started', data);
    });

    this.engagementService.on('real-time-engagement-update', (data) => {
      this.emit('real-time-engagement-update', data);
    });

    this.engagementService.on('engagement-alert', (alert) => {
      this.emit('engagement-alert', alert);
    });

    this.engagementService.on('meeting-analysis-completed', (analysis) => {
      this.emit('meeting-analysis-completed', analysis);
    });

    this.engagementService.on('stats-updated', (stats) => {
      this.updateIntegrationStats();
      this.emit('engagement-stats-updated', stats);
    });

    this.log('Event listeners set up for engagement metrics integration');
  }

  /**
   * Handle meeting session started
   */
  private handleMeetingStarted(meetingSession: MeetingSession): void {
    try {
      this.log(`Meeting started: ${meetingSession.id} with ${meetingSession.participants.length} participants`);

      if (!this.config.enabled || !this.config.autoStartTracking) {
        this.log('Auto-tracking disabled, skipping engagement tracking');
        return;
      }

      // Check minimum participants requirement
      if (meetingSession.participants.length < this.config.requireMinimumParticipants) {
        this.log(`Meeting has ${meetingSession.participants.length} participants, minimum required: ${this.config.requireMinimumParticipants}`);
        return;
      }

      // Start engagement tracking
      this.startEngagementTracking(meetingSession);

    } catch (error) {
      this.handleError('meeting_start_failed', error);
    }
  }

  /**
   * Handle meeting session updated
   */
  private handleMeetingUpdated(meetingSession: MeetingSession): void {
    try {
      // If we're not currently tracking but should be, start tracking
      if (!this.isTrackingEngagement && this.shouldTrackMeeting(meetingSession)) {
        this.startEngagementTracking(meetingSession);
      }

      // Update current meeting context if tracking
      if (this.isTrackingEngagement && this.currentMeetingId === meetingSession.id) {
        this.log(`Meeting updated: ${meetingSession.id}`);
        // The engagement service will receive speaker segments and transcriptions separately
      }

    } catch (error) {
      this.handleError('meeting_update_failed', error);
    }
  }

  /**
   * Handle meeting session ended
   */
  private handleMeetingEnded(meetingSession: MeetingSession): void {
    try {
      this.log(`Meeting ended: ${meetingSession.id}, duration: ${meetingSession.duration}ms`);

      if (this.isTrackingEngagement && this.currentMeetingId === meetingSession.id) {
        // Check if meeting meets minimum duration requirement
        if (meetingSession.duration && meetingSession.duration >= this.config.requireMinimumDuration) {
          this.endEngagementTracking(meetingSession);
        } else {
          this.log(`Meeting too short (${meetingSession.duration}ms), minimum: ${this.config.requireMinimumDuration}ms`);
          this.cancelEngagementTracking('meeting_too_short');
        }
      }

    } catch (error) {
      this.handleError('meeting_end_failed', error);
    }
  }

  /**
   * Handle speaker segment from SpeakerIdentificationService
   */
  private handleSpeakerSegment(segment: SpeakerSegment): void {
    if (!this.isTrackingEngagement) return;

    try {
      const startTime = Date.now();

      // Forward to engagement metrics service
      this.engagementService.processSpeakerSegment(segment);

      // Update stats
      this.stats.speakerSegmentsProcessed++;
      this.updateProcessingTime(Date.now() - startTime);

      this.log(`Processed speaker segment: ${segment.speakerId} (${segment.confidence.toFixed(2)})`);

    } catch (error) {
      this.handleError('speaker_segment_processing_failed', error);
    }
  }

  /**
   * Handle transcription matched with speaker
   */
  private handleTranscriptionMatched(data: { transcriptionSegment: TranscriptionSegment; speakerSegment: SpeakerSegment }): void {
    if (!this.isTrackingEngagement) return;

    try {
      const startTime = Date.now();

      // Forward transcription to engagement metrics service
      this.engagementService.processTranscriptionSegment(data.transcriptionSegment);

      // Update stats
      this.stats.transcriptionSegmentsProcessed++;
      this.updateProcessingTime(Date.now() - startTime);

      this.log(`Processed transcription: "${data.transcriptionSegment.text.substring(0, 50)}..."`);

    } catch (error) {
      this.handleError('transcription_processing_failed', error);
    }
  }

  /**
   * Start engagement tracking for a meeting
   */
  private startEngagementTracking(meetingSession: MeetingSession): void {
    try {
      this.log(`Starting engagement tracking for meeting: ${meetingSession.id}`);

      this.currentMeetingId = meetingSession.id;
      this.isTrackingEngagement = true;

      // Start tracking in the engagement service
      this.engagementService.startMeetingTracking(meetingSession);

      this.stats.meetingsTracked++;
      this.updateIntegrationStats();

      this.emit('engagement-tracking-started', {
        meetingId: meetingSession.id,
        participants: meetingSession.participants
      });

    } catch (error) {
      this.handleError('engagement_tracking_start_failed', error);
    }
  }

  /**
   * End engagement tracking for a meeting
   */
  private endEngagementTracking(meetingSession: MeetingSession): void {
    try {
      this.log(`Ending engagement tracking for meeting: ${meetingSession.id}`);

      // End tracking in the engagement service
      const analysis = this.engagementService.endMeetingTracking(meetingSession);

      this.currentMeetingId = null;
      this.isTrackingEngagement = false;

      this.updateIntegrationStats();

      this.emit('engagement-tracking-ended', {
        meetingId: meetingSession.id,
        analysis
      });

    } catch (error) {
      this.handleError('engagement_tracking_end_failed', error);
    }
  }

  /**
   * Cancel engagement tracking
   */
  private cancelEngagementTracking(reason: string): void {
    try {
      this.log(`Canceling engagement tracking: ${reason}`);

      // Clear engagement service data
      this.engagementService.clearData();

      this.currentMeetingId = null;
      this.isTrackingEngagement = false;

      this.emit('engagement-tracking-cancelled', { reason });

    } catch (error) {
      this.handleError('engagement_tracking_cancel_failed', error);
    }
  }

  /**
   * Check if we should track engagement for a meeting
   */
  private shouldTrackMeeting(meetingSession: MeetingSession): boolean {
    return (
      this.config.enabled &&
      this.config.autoStartTracking &&
      meetingSession.participants.length >= this.config.requireMinimumParticipants &&
      (meetingSession.status === 'active' || meetingSession.status === 'starting')
    );
  }

  /**
   * Update processing time statistics
   */
  private updateProcessingTime(processingTime: number): void {
    if (this.stats.averageProcessingTime === 0) {
      this.stats.averageProcessingTime = processingTime;
    } else {
      // Exponential moving average
      this.stats.averageProcessingTime = this.stats.averageProcessingTime * 0.9 + processingTime * 0.1;
    }
  }

  /**
   * Update integration statistics
   */
  private updateIntegrationStats(): void {
    this.stats.lastUpdateTime = Date.now();
    this.emit('integration-stats-updated', this.getStats());
  }

  /**
   * Handle errors in integration
   */
  private handleError(type: string, error: any): void {
    this.stats.integrationErrors++;
    this.updateIntegrationStats();

    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`Engagement metrics integration error (${type}):`, errorMessage);

    this.emit('integration-error', {
      type,
      message: errorMessage,
      timestamp: Date.now()
    });
  }

  /**
   * Log integration events
   */
  private log(message: string): void {
    if (this.config.logEvents) {
      console.log(`[EngagementIntegration] ${message}`);
    }
  }

  /**
   * Manually start engagement tracking
   */
  async startManualTracking(): Promise<void> {
    try {
      const currentSession = this.meetingDetector.getCurrentSession();
      if (!currentSession) {
        throw new Error('No active meeting session to track');
      }

      if (this.isTrackingEngagement) {
        throw new Error('Engagement tracking is already active');
      }

      this.startEngagementTracking(currentSession);

    } catch (error) {
      this.handleError('manual_start_failed', error);
      throw error;
    }
  }

  /**
   * Manually stop engagement tracking
   */
  async stopManualTracking(): Promise<void> {
    try {
      if (!this.isTrackingEngagement) {
        throw new Error('No engagement tracking is currently active');
      }

      const currentSession = this.meetingDetector.getCurrentSession();
      if (currentSession) {
        this.endEngagementTracking(currentSession);
      } else {
        this.cancelEngagementTracking('manual_stop');
      }

    } catch (error) {
      this.handleError('manual_stop_failed', error);
      throw error;
    }
  }

  /**
   * Process transcription segment directly (for external transcription sources)
   */
  processExternalTranscription(segment: TranscriptionSegment): void {
    if (!this.isTrackingEngagement) return;

    try {
      this.engagementService.processTranscriptionSegment(segment);
      this.stats.transcriptionSegmentsProcessed++;
      this.updateIntegrationStats();

    } catch (error) {
      this.handleError('external_transcription_failed', error);
    }
  }

  /**
   * Process speaker segment directly (for external speaker sources)
   */
  processExternalSpeakerSegment(segment: SpeakerSegment): void {
    if (!this.isTrackingEngagement) return;

    try {
      this.engagementService.processSpeakerSegment(segment);
      this.stats.speakerSegmentsProcessed++;
      this.updateIntegrationStats();

    } catch (error) {
      this.handleError('external_speaker_segment_failed', error);
    }
  }

  /**
   * Get current engagement analysis
   */
  getCurrentAnalysis() {
    return this.engagementService.getCurrentAnalysis();
  }

  /**
   * Get current speaker metrics
   */
  getCurrentSpeakerMetrics() {
    return this.engagementService.getCurrentSpeakerMetrics();
  }

  /**
   * Get current alerts
   */
  getCurrentAlerts() {
    return this.engagementService.getCurrentAlerts();
  }

  /**
   * Get turn-taking patterns
   */
  getTurnTakingPatterns() {
    return this.engagementService.getTurnTakingPatterns();
  }

  /**
   * Get engagement service statistics
   */
  getEngagementStats() {
    return this.engagementService.getStats();
  }

  /**
   * Get integration statistics
   */
  getStats(): IntegrationStats {
    return { ...this.stats };
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<EngagementIntegrationConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.log('Integration configuration updated');
    this.emit('config-updated', this.config);
  }

  /**
   * Get current configuration
   */
  getConfig(): EngagementIntegrationConfig {
    return { ...this.config };
  }

  /**
   * Update engagement service configuration
   */
  updateEngagementConfig(config: any): void {
    this.engagementService.updateConfig(config);
  }

  /**
   * Get engagement service configuration
   */
  getEngagementConfig() {
    return this.engagementService.getConfig();
  }

  /**
   * Check if integration is enabled
   */
  isEnabled(): boolean {
    return this.config.enabled;
  }

  /**
   * Check if currently tracking engagement
   */
  isTracking(): boolean {
    return this.isTrackingEngagement;
  }

  /**
   * Get current meeting ID being tracked
   */
  getCurrentMeetingId(): string | null {
    return this.currentMeetingId;
  }

  /**
   * Enable/disable integration
   */
  setEnabled(enabled: boolean): void {
    this.config.enabled = enabled;

    if (!enabled && this.isTrackingEngagement) {
      this.cancelEngagementTracking('integration_disabled');
    }

    this.log(`Integration ${enabled ? 'enabled' : 'disabled'}`);
    this.emit('enabled-changed', enabled);
  }

  /**
   * Clear all engagement data
   */
  clearData(): void {
    this.engagementService.clearData();
    this.currentMeetingId = null;
    this.isTrackingEngagement = false;

    this.emit('data-cleared');
  }

  /**
   * Get comprehensive state for UI
   */
  getState() {
    return {
      isEnabled: this.isEnabled(),
      isTracking: this.isTracking(),
      currentMeetingId: this.getCurrentMeetingId(),
      currentAnalysis: this.getCurrentAnalysis(),
      speakerMetrics: this.getCurrentSpeakerMetrics(),
      alerts: this.getCurrentAlerts(),
      turnTakingPatterns: this.getTurnTakingPatterns(),
      engagementStats: this.getEngagementStats(),
      integrationStats: this.getStats(),
      config: this.getConfig(),
      engagementConfig: this.getEngagementConfig(),
      isInMeeting: this.meetingDetector.isInMeeting()
    };
  }

  /**
   * Shutdown the integration service
   */
  async shutdown(): Promise<void> {
    console.log('Shutting down engagement metrics integration...');

    if (this.isTrackingEngagement) {
      this.cancelEngagementTracking('shutdown');
    }

    this.isInitialized = false;
    this.emit('shutdown');
  }
}