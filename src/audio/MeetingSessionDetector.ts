/**
 * Meeting Session Detector (MEET-001)
 * Auto-detects when a meeting starts and ends based on audio patterns and transcription content
 * Integrates with existing TranscriptionManager and SpeakerIdentificationService
 */

import { EventEmitter } from 'events';
import { TranscriptionSegment } from './types';
import { SpeakerSegment } from './SpeakerIdentificationService';

export interface MeetingSessionConfig {
  enabled: boolean;
  minMeetingDuration: number; // ms - minimum time to consider as meeting
  maxSilenceGap: number; // ms - maximum silence to consider meeting continues
  speakerChangeThreshold: number; // minimum speakers to indicate meeting
  keywordWeight: number; // weight for meeting keywords in detection
  audioAnalysisWindow: number; // ms - window for analyzing audio patterns
  sessionTimeout: number; // ms - time before ending session due to inactivity
  confidenceThreshold: number; // 0-1 - minimum confidence to trigger detection
}

export interface MeetingKeywordCategory {
  category: string;
  keywords: string[];
  weight: number;
}

export interface MeetingDetectionMetrics {
  speakerCount: number;
  speakerChanges: number;
  keywordScore: number;
  audioActivityRatio: number;
  conversationFlow: number;
  silencePatterns: number;
  overallConfidence: number;
}

export interface MeetingSession {
  id: string;
  startTime: number; // timestamp
  endTime?: number; // timestamp, undefined if ongoing
  duration?: number; // ms
  participants: string[]; // speaker IDs
  detectionMetrics: MeetingDetectionMetrics;
  confidence: number;
  status: 'starting' | 'active' | 'ending' | 'ended';
  segments: TranscriptionSegment[];
  speakerSegments: SpeakerSegment[];
  keywordsDetected: string[];
  meetingType?: 'formal' | 'informal' | 'presentation' | 'discussion';
}

export interface MeetingDetectionStats {
  totalSessions: number;
  averageSessionDuration: number;
  averageParticipants: number;
  detectionAccuracy: number;
  falsePositives: number;
  falseNegatives: number;
  currentSessionId?: string;
  longestSession: number;
  shortestSession: number;
}

export class MeetingSessionDetector extends EventEmitter {
  private config: MeetingSessionConfig;
  private currentSession: MeetingSession | null = null;
  private recentSegments: TranscriptionSegment[] = [];
  private recentSpeakerSegments: SpeakerSegment[] = [];
  private lastActivity: number = 0;
  private sessionCounter = 0;
  private completedSessions: MeetingSession[] = [];
  private stats: MeetingDetectionStats;
  private detectionTimer: NodeJS.Timeout | null = null;
  private meetingKeywords: MeetingKeywordCategory[];
  private audioAnalysisBuffer: Array<{ timestamp: number; hasVoice: boolean; energy: number }> = [];

  constructor(config: Partial<MeetingSessionConfig> = {}) {
    super();

    this.config = {
      enabled: true,
      minMeetingDuration: 120000, // 2 minutes
      maxSilenceGap: 30000, // 30 seconds
      speakerChangeThreshold: 2, // at least 2 speakers
      keywordWeight: 0.3,
      audioAnalysisWindow: 60000, // 1 minute
      sessionTimeout: 300000, // 5 minutes
      confidenceThreshold: 0.7,
      ...config
    };

    this.stats = {
      totalSessions: 0,
      averageSessionDuration: 0,
      averageParticipants: 0,
      detectionAccuracy: 0.85, // Default estimated accuracy
      falsePositives: 0,
      falseNegatives: 0,
      longestSession: 0,
      shortestSession: 0
    };

    this.initializeMeetingKeywords();
    this.startDetectionLoop();
  }

  /**
   * Initialize meeting-related keywords for detection
   */
  private initializeMeetingKeywords(): void {
    this.meetingKeywords = [
      {
        category: 'greetings',
        keywords: ['hello everyone', 'good morning', 'thanks for joining', 'welcome', 'let\'s begin', 'shall we start'],
        weight: 1.0
      },
      {
        category: 'meeting_structure',
        keywords: ['agenda', 'first item', 'next topic', 'moving on', 'action items', 'follow up', 'next steps'],
        weight: 0.9
      },
      {
        category: 'collaboration',
        keywords: ['what do you think', 'any questions', 'thoughts on', 'agree', 'disagree', 'proposal', 'decision'],
        weight: 0.8
      },
      {
        category: 'presentation',
        keywords: ['slide', 'screen share', 'presentation', 'demo', 'showing', 'chart', 'graph'],
        weight: 0.7
      },
      {
        category: 'endings',
        keywords: ['wrap up', 'closing', 'thank you all', 'end meeting', 'see you next', 'goodbye', 'take care'],
        weight: 1.0
      },
      {
        category: 'technical',
        keywords: ['can you hear me', 'audio', 'video', 'connection', 'mute', 'unmute', 'recording'],
        weight: 0.6
      }
    ];
  }

  /**
   * Process transcription segment for meeting detection
   */
  processTranscriptionSegment(segment: TranscriptionSegment): void {
    if (!this.config.enabled) return;

    this.recentSegments.push(segment);
    this.lastActivity = Date.now();

    // Maintain sliding window of recent segments
    const cutoffTime = Date.now() - this.config.audioAnalysisWindow;
    this.recentSegments = this.recentSegments.filter(s =>
      s.start * 1000 + Date.now() - this.getSessionStartTime() > cutoffTime
    );

    // Analyze for meeting indicators
    this.analyzeForMeetingPatterns();
  }

  /**
   * Process speaker segment for meeting detection
   */
  processSpeakerSegment(segment: SpeakerSegment): void {
    if (!this.config.enabled) return;

    this.recentSpeakerSegments.push(segment);

    // Maintain sliding window of recent speaker segments
    const cutoffTime = Date.now() - this.config.audioAnalysisWindow;
    this.recentSpeakerSegments = this.recentSpeakerSegments.filter(s =>
      s.timestamp > cutoffTime
    );

    // Trigger analysis when new speaker detected
    this.analyzeForMeetingPatterns();
  }

  /**
   * Process audio activity for meeting detection
   */
  processAudioActivity(hasVoice: boolean, energy: number): void {
    if (!this.config.enabled) return;

    const timestamp = Date.now();
    this.audioAnalysisBuffer.push({ timestamp, hasVoice, energy });

    // Maintain sliding window
    const cutoffTime = timestamp - this.config.audioAnalysisWindow;
    this.audioAnalysisBuffer = this.audioAnalysisBuffer.filter(a => a.timestamp > cutoffTime);

    if (hasVoice) {
      this.lastActivity = timestamp;
    }
  }

  /**
   * Analyze current patterns for meeting indicators
   */
  private analyzeForMeetingPatterns(): void {
    const metrics = this.calculateMeetingMetrics();
    const confidence = this.calculateMeetingConfidence(metrics);

    // Check if we should start a new session
    if (!this.currentSession && confidence >= this.config.confidenceThreshold) {
      this.startMeetingSession(metrics, confidence);
    }
    // Update existing session
    else if (this.currentSession) {
      this.updateMeetingSession(metrics, confidence);
    }
  }

  /**
   * Calculate meeting detection metrics
   */
  private calculateMeetingMetrics(): MeetingDetectionMetrics {
    // Speaker analysis
    const uniqueSpeakers = new Set(this.recentSpeakerSegments.map(s => s.speakerId));
    const speakerCount = uniqueSpeakers.size;

    // Speaker changes (indication of conversation)
    let speakerChanges = 0;
    for (let i = 1; i < this.recentSpeakerSegments.length; i++) {
      if (this.recentSpeakerSegments[i].speakerId !== this.recentSpeakerSegments[i-1].speakerId) {
        speakerChanges++;
      }
    }

    // Keyword analysis
    const keywordScore = this.analyzeKeywords();

    // Audio activity analysis
    const audioActivityRatio = this.calculateAudioActivityRatio();

    // Conversation flow analysis
    const conversationFlow = this.analyzeConversationFlow();

    // Silence pattern analysis
    const silencePatterns = this.analyzeSilencePatterns();

    // Calculate overall confidence
    const overallConfidence = this.calculateOverallConfidence({
      speakerCount,
      speakerChanges,
      keywordScore,
      audioActivityRatio,
      conversationFlow,
      silencePatterns
    });

    return {
      speakerCount,
      speakerChanges,
      keywordScore,
      audioActivityRatio,
      conversationFlow,
      silencePatterns,
      overallConfidence
    };
  }

  /**
   * Analyze keywords in recent transcription segments
   */
  private analyzeKeywords(): number {
    const recentText = this.recentSegments
      .map(s => s.text.toLowerCase())
      .join(' ');

    let totalScore = 0;
    let matchCount = 0;

    for (const category of this.meetingKeywords) {
      for (const keyword of category.keywords) {
        if (recentText.includes(keyword)) {
          totalScore += category.weight;
          matchCount++;
        }
      }
    }

    // Normalize score (0-1)
    return matchCount > 0 ? Math.min(1.0, totalScore / matchCount) : 0;
  }

  /**
   * Calculate audio activity ratio
   */
  private calculateAudioActivityRatio(): number {
    if (this.audioAnalysisBuffer.length === 0) return 0;

    const activeCount = this.audioAnalysisBuffer.filter(a => a.hasVoice).length;
    return activeCount / this.audioAnalysisBuffer.length;
  }

  /**
   * Analyze conversation flow patterns
   */
  private analyzeConversationFlow(): number {
    if (this.recentSegments.length < 3) return 0;

    let flowScore = 0;
    const segments = this.recentSegments.slice(-10); // Last 10 segments

    // Check for question-answer patterns
    for (let i = 0; i < segments.length - 1; i++) {
      const current = segments[i].text.toLowerCase();
      const next = segments[i + 1].text.toLowerCase();

      // Question followed by answer
      if (current.includes('?') && !next.includes('?')) {
        flowScore += 0.2;
      }

      // Statement followed by agreement/disagreement
      if ((next.includes('yes') || next.includes('no') || next.includes('agree') || next.includes('think'))
          && !current.includes('?')) {
        flowScore += 0.1;
      }
    }

    return Math.min(1.0, flowScore);
  }

  /**
   * Analyze silence patterns
   */
  private analyzeSilencePatterns(): number {
    if (this.audioAnalysisBuffer.length < 10) return 0;

    const buffer = this.audioAnalysisBuffer.slice(-30); // Last 30 samples
    let silenceGroups = 0;
    let inSilence = false;

    for (const sample of buffer) {
      if (!sample.hasVoice && !inSilence) {
        silenceGroups++;
        inSilence = true;
      } else if (sample.hasVoice) {
        inSilence = false;
      }
    }

    // More silence groups indicate natural conversation breaks
    return Math.min(1.0, silenceGroups / 10);
  }

  /**
   * Calculate overall confidence from individual metrics
   */
  private calculateOverallConfidence(partial: Omit<MeetingDetectionMetrics, 'overallConfidence'>): number {
    const {
      speakerCount,
      speakerChanges,
      keywordScore,
      audioActivityRatio,
      conversationFlow,
      silencePatterns
    } = partial;

    // Weight factors for different indicators
    const speakerWeight = 0.3;
    const keywordWeight = this.config.keywordWeight;
    const activityWeight = 0.2;
    const flowWeight = 0.15;
    const silenceWeight = 0.05;

    // Speaker indicator (multiple speakers = higher meeting probability)
    const speakerIndicator = Math.min(1.0, speakerCount / 4) *
                           Math.min(1.0, speakerChanges / 5);

    // Activity indicator (balanced activity suggests meeting)
    const activityIndicator = audioActivityRatio > 0.3 && audioActivityRatio < 0.8 ?
                             audioActivityRatio : audioActivityRatio * 0.7;

    const confidence =
      speakerIndicator * speakerWeight +
      keywordScore * keywordWeight +
      activityIndicator * activityWeight +
      conversationFlow * flowWeight +
      silencePatterns * silenceWeight;

    return Math.min(1.0, confidence);
  }

  /**
   * Calculate meeting confidence
   */
  private calculateMeetingConfidence(metrics: MeetingDetectionMetrics): number {
    return metrics.overallConfidence;
  }

  /**
   * Start a new meeting session
   */
  private startMeetingSession(metrics: MeetingDetectionMetrics, confidence: number): void {
    const sessionId = `meeting_${Date.now()}_${this.sessionCounter++}`;
    const startTime = Date.now();

    this.currentSession = {
      id: sessionId,
      startTime,
      participants: Array.from(new Set(this.recentSpeakerSegments.map(s => s.speakerId))),
      detectionMetrics: metrics,
      confidence,
      status: 'starting',
      segments: [...this.recentSegments],
      speakerSegments: [...this.recentSpeakerSegments],
      keywordsDetected: this.extractDetectedKeywords(),
      meetingType: this.determineMeetingType(metrics)
    };

    // Transition to active after brief delay
    setTimeout(() => {
      if (this.currentSession && this.currentSession.id === sessionId) {
        this.currentSession.status = 'active';
        this.emit('meeting-session-started', { ...this.currentSession });
        console.log(`Meeting session started: ${sessionId} (confidence: ${confidence.toFixed(2)})`);
      }
    }, 2000);

    this.emit('meeting-session-starting', { ...this.currentSession });
  }

  /**
   * Update existing meeting session
   */
  private updateMeetingSession(metrics: MeetingDetectionMetrics, confidence: number): void {
    if (!this.currentSession) return;

    // Update session data
    this.currentSession.detectionMetrics = metrics;
    this.currentSession.confidence = confidence;
    this.currentSession.segments.push(...this.recentSegments);
    this.currentSession.speakerSegments.push(...this.recentSpeakerSegments);

    // Update participants
    const newParticipants = new Set([
      ...this.currentSession.participants,
      ...this.recentSpeakerSegments.map(s => s.speakerId)
    ]);
    this.currentSession.participants = Array.from(newParticipants);

    // Update keywords
    this.currentSession.keywordsDetected = [
      ...new Set([...this.currentSession.keywordsDetected, ...this.extractDetectedKeywords()])
    ];

    // Check if meeting should end
    const timeSinceActivity = Date.now() - this.lastActivity;
    if (timeSinceActivity > this.config.maxSilenceGap || confidence < 0.3) {
      this.endMeetingSession();
    } else {
      this.emit('meeting-session-updated', { ...this.currentSession });
    }
  }

  /**
   * End current meeting session
   */
  private endMeetingSession(): void {
    if (!this.currentSession) return;

    const endTime = Date.now();
    const duration = endTime - this.currentSession.startTime;

    this.currentSession.endTime = endTime;
    this.currentSession.duration = duration;
    this.currentSession.status = 'ending';

    // Only consider valid meetings above minimum duration
    if (duration >= this.config.minMeetingDuration) {
      this.currentSession.status = 'ended';
      this.completedSessions.push({ ...this.currentSession });
      this.updateStats();

      this.emit('meeting-session-ended', { ...this.currentSession });
      console.log(`Meeting session ended: ${this.currentSession.id} (duration: ${Math.round(duration/1000)}s)`);
    } else {
      this.emit('meeting-session-cancelled', {
        sessionId: this.currentSession.id,
        reason: 'below_minimum_duration',
        duration
      });
      console.log(`Meeting session cancelled: too short (${Math.round(duration/1000)}s)`);
    }

    this.currentSession = null;
  }

  /**
   * Extract detected keywords from recent segments
   */
  private extractDetectedKeywords(): string[] {
    const recentText = this.recentSegments
      .map(s => s.text.toLowerCase())
      .join(' ');

    const detected: string[] = [];
    for (const category of this.meetingKeywords) {
      for (const keyword of category.keywords) {
        if (recentText.includes(keyword)) {
          detected.push(keyword);
        }
      }
    }

    return detected;
  }

  /**
   * Determine meeting type based on metrics
   */
  private determineMeetingType(metrics: MeetingDetectionMetrics): MeetingSession['meetingType'] {
    const keywordsDetected = this.extractDetectedKeywords();

    if (keywordsDetected.some(k => ['presentation', 'slide', 'demo'].includes(k))) {
      return 'presentation';
    }

    if (keywordsDetected.some(k => ['agenda', 'action items', 'formal'].includes(k))) {
      return 'formal';
    }

    if (metrics.conversationFlow > 0.7) {
      return 'discussion';
    }

    return 'informal';
  }

  /**
   * Get session start time for calculations
   */
  private getSessionStartTime(): number {
    return this.currentSession ? this.currentSession.startTime : Date.now();
  }

  /**
   * Update statistics
   */
  private updateStats(): void {
    const sessions = this.completedSessions;
    if (sessions.length === 0) return;

    this.stats.totalSessions = sessions.length;

    const durations = sessions.map(s => s.duration || 0);
    this.stats.averageSessionDuration = durations.reduce((sum, d) => sum + d, 0) / durations.length;
    this.stats.longestSession = Math.max(...durations);
    this.stats.shortestSession = Math.min(...durations);

    const participantCounts = sessions.map(s => s.participants.length);
    this.stats.averageParticipants = participantCounts.reduce((sum, c) => sum + c, 0) / participantCounts.length;

    this.emit('stats-updated', { ...this.stats });
  }

  /**
   * Start detection loop
   */
  private startDetectionLoop(): void {
    this.detectionTimer = setInterval(() => {
      // Check for session timeout
      if (this.currentSession) {
        const timeSinceActivity = Date.now() - this.lastActivity;
        if (timeSinceActivity > this.config.sessionTimeout) {
          console.log('Meeting session timed out due to inactivity');
          this.endMeetingSession();
        }
      }

      // Clean up old data
      this.cleanupOldData();
    }, 10000); // Check every 10 seconds
  }

  /**
   * Clean up old data to prevent memory leaks
   */
  private cleanupOldData(): void {
    const cutoffTime = Date.now() - (this.config.audioAnalysisWindow * 2);

    this.audioAnalysisBuffer = this.audioAnalysisBuffer.filter(a => a.timestamp > cutoffTime);

    // Keep only recent completed sessions
    if (this.completedSessions.length > 100) {
      this.completedSessions = this.completedSessions.slice(-50);
    }
  }

  /**
   * Force end current session
   */
  forceEndSession(): void {
    if (this.currentSession) {
      console.log('Force ending current meeting session');
      this.endMeetingSession();
    }
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<MeetingSessionConfig>): void {
    this.config = { ...this.config, ...newConfig };
    console.log('Meeting session detector config updated:', this.config);
  }

  /**
   * Get current configuration
   */
  getConfig(): MeetingSessionConfig {
    return { ...this.config };
  }

  /**
   * Get current session
   */
  getCurrentSession(): MeetingSession | null {
    return this.currentSession ? { ...this.currentSession } : null;
  }

  /**
   * Get all completed sessions
   */
  getCompletedSessions(): MeetingSession[] {
    return [...this.completedSessions];
  }

  /**
   * Get detection statistics
   */
  getStats(): MeetingDetectionStats {
    return {
      ...this.stats,
      currentSessionId: this.currentSession?.id
    };
  }

  /**
   * Check if currently in a meeting
   */
  isInMeeting(): boolean {
    return this.currentSession !== null &&
           (this.currentSession.status === 'active' || this.currentSession.status === 'starting');
  }

  /**
   * Enable/disable meeting detection
   */
  setEnabled(enabled: boolean): void {
    this.config.enabled = enabled;

    if (!enabled && this.currentSession) {
      this.forceEndSession();
    }

    console.log(`Meeting session detection ${enabled ? 'enabled' : 'disabled'}`);
  }

  /**
   * Clear all session data
   */
  clearSessions(): void {
    this.completedSessions = [];
    this.currentSession = null;
    this.recentSegments = [];
    this.recentSpeakerSegments = [];
    this.audioAnalysisBuffer = [];

    this.stats = {
      totalSessions: 0,
      averageSessionDuration: 0,
      averageParticipants: 0,
      detectionAccuracy: 0.85,
      falsePositives: 0,
      falseNegatives: 0,
      longestSession: 0,
      shortestSession: 0
    };

    this.emit('sessions-cleared');
  }

  /**
   * Shutdown the detector
   */
  shutdown(): void {
    console.log('Shutting down meeting session detector...');

    if (this.detectionTimer) {
      clearInterval(this.detectionTimer);
      this.detectionTimer = null;
    }

    if (this.currentSession) {
      this.endMeetingSession();
    }

    this.emit('shutdown');
  }
}