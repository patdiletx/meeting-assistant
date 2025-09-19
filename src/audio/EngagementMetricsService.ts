/**
 * Engagement Metrics Service (MEET-005)
 * Tracks speaking time and participation analysis for meeting participants
 * Integrates with MeetingSessionDetector and SpeakerIdentificationService
 */

import { EventEmitter } from 'events';
import { MeetingSession } from './MeetingSessionDetector';
import { SpeakerSegment } from './SpeakerIdentificationService';
import { TranscriptionSegment } from './types';

export interface EngagementMetricsConfig {
  enabled: boolean;
  updateInterval: number; // ms - how often to recalculate metrics
  participationThreshold: number; // seconds - minimum speaking time to be considered active
  dominanceThreshold: number; // ratio - what percentage of speaking time indicates dominance
  interactionWindowSize: number; // ms - window for analyzing turn-taking patterns
  enableRealTimeTracking: boolean; // whether to emit real-time updates
  trackSentiment: boolean; // whether to track sentiment changes
  minMeetingDuration: number; // ms - minimum meeting duration to analyze
}

export interface SpeakerEngagementMetrics {
  speakerId: string;
  speakerName: string;
  totalSpeakingTime: number; // ms
  speakingPercentage: number; // 0-100
  turnCount: number; // number of times speaker took the floor
  averageTurnDuration: number; // ms
  longestTurn: number; // ms
  shortestTurn: number; // ms
  wordsSpoken: number; // estimated word count
  averageWordsPerMinute: number;
  silencePauses: number; // number of pauses within turns
  averagePauseDuration: number; // ms
  interruptionCount: number; // times interrupted by others
  interruptionsMade: number; // times interrupted others
  engagementLevel: 'low' | 'moderate' | 'high' | 'dominant';
  participationTrend: 'increasing' | 'decreasing' | 'stable';
  lastSpeakingTime: number; // timestamp
}

export interface MeetingEngagementAnalysis {
  meetingId: string;
  meetingDuration: number; // ms
  totalParticipants: number;
  activeParticipants: number; // participants above threshold
  speakerMetrics: Map<string, SpeakerEngagementMetrics>;
  participationBalance: number; // 0-1, higher = more balanced
  conversationFlow: number; // 0-1, measure of turn-taking quality
  dominanceIndex: number; // 0-1, how dominated the conversation is
  interactionDensity: number; // interactions per minute
  engagementDistribution: {
    high: number;
    moderate: number;
    low: number;
    dominant: number;
  };
  timeSlices: EngagementTimeSlice[]; // temporal analysis
  overallEngagement: number; // 0-100 overall meeting engagement score
  recommendations: string[]; // suggestions for better engagement
}

export interface EngagementTimeSlice {
  startTime: number; // timestamp
  endTime: number; // timestamp
  activeSpeakers: string[];
  dominantSpeaker: string | null;
  participationBalance: number;
  interactionCount: number;
  totalSpeech: number; // ms of speech in this slice
}

export interface TurnTakingPattern {
  fromSpeaker: string;
  toSpeaker: string;
  transitionTime: number; // ms
  overlap: number; // ms of overlapping speech
  gapDuration: number; // ms of silence between speakers
  interruptionType: 'smooth' | 'interruption' | 'overlap' | 'long_pause';
}

export interface EngagementAlert {
  type: 'dominance' | 'silence' | 'disengagement' | 'imbalance' | 'low_participation';
  severity: 'low' | 'medium' | 'high';
  message: string;
  speakersInvolved: string[];
  timestamp: number;
  recommendation: string;
}

export interface EngagementStats {
  totalMeetingsAnalyzed: number;
  averageMeetingEngagement: number;
  averageParticipants: number;
  averageSpeakingBalance: number;
  totalSpeakingTime: number; // ms across all meetings
  processingLatency: number; // ms
  alertsGenerated: number;
  recommendationsProvided: number;
}

export class EngagementMetricsService extends EventEmitter {
  private config: EngagementMetricsConfig;
  private currentMeetingAnalysis: MeetingEngagementAnalysis | null = null;
  private turnTakingPatterns: TurnTakingPattern[] = [];
  private recentSegments: SpeakerSegment[] = [];
  private recentTranscriptions: TranscriptionSegment[] = [];
  private timeSlices: EngagementTimeSlice[] = [];
  private engagementAlerts: EngagementAlert[] = [];
  private stats: EngagementStats;
  private updateTimer: NodeJS.Timeout | null = null;
  private meetingStartTime: number = 0;
  private lastSpeakerChange: number = 0;
  private currentSpeaker: string | null = null;

  constructor(config: Partial<EngagementMetricsConfig> = {}) {
    super();

    this.config = {
      enabled: true,
      updateInterval: 5000, // 5 seconds
      participationThreshold: 10, // 10 seconds minimum
      dominanceThreshold: 0.6, // 60% speaking time = dominant
      interactionWindowSize: 300000, // 5 minutes for interaction analysis
      enableRealTimeTracking: true,
      trackSentiment: true,
      minMeetingDuration: 60000, // 1 minute minimum
      ...config
    };

    this.stats = {
      totalMeetingsAnalyzed: 0,
      averageMeetingEngagement: 0,
      averageParticipants: 0,
      averageSpeakingBalance: 0,
      totalSpeakingTime: 0,
      processingLatency: 0,
      alertsGenerated: 0,
      recommendationsProvided: 0
    };

    this.startUpdateTimer();
  }

  /**
   * Start tracking engagement for a meeting session
   */
  startMeetingTracking(meetingSession: MeetingSession): void {
    if (!this.config.enabled) return;

    console.log(`Starting engagement tracking for meeting: ${meetingSession.id}`);

    this.meetingStartTime = meetingSession.startTime;
    this.currentMeetingAnalysis = {
      meetingId: meetingSession.id,
      meetingDuration: 0,
      totalParticipants: meetingSession.participants.length,
      activeParticipants: 0,
      speakerMetrics: new Map(),
      participationBalance: 0,
      conversationFlow: 0,
      dominanceIndex: 0,
      interactionDensity: 0,
      engagementDistribution: { high: 0, moderate: 0, low: 0, dominant: 0 },
      timeSlices: [],
      overallEngagement: 0,
      recommendations: []
    };

    // Initialize speaker metrics for all participants
    for (const speakerId of meetingSession.participants) {
      this.initializeSpeakerMetrics(speakerId);
    }

    // Clear previous data
    this.recentSegments = [];
    this.recentTranscriptions = [];
    this.turnTakingPatterns = [];
    this.timeSlices = [];
    this.engagementAlerts = [];
    this.currentSpeaker = null;
    this.lastSpeakerChange = this.meetingStartTime;

    this.emit('meeting-tracking-started', {
      meetingId: meetingSession.id,
      participants: meetingSession.participants
    });
  }

  /**
   * Process speaker segment for engagement tracking
   */
  processSpeakerSegment(segment: SpeakerSegment): void {
    if (!this.config.enabled || !this.currentMeetingAnalysis) return;

    const startTime = Date.now();

    // Add to recent segments
    this.recentSegments.push(segment);

    // Maintain sliding window
    const cutoffTime = Date.now() - this.config.interactionWindowSize;
    this.recentSegments = this.recentSegments.filter(s =>
      s.startTime * 1000 + this.meetingStartTime > cutoffTime
    );

    // Track speaker change for turn-taking analysis
    if (this.currentSpeaker !== segment.speakerId) {
      this.trackSpeakerChange(segment);
    }

    // Update speaker metrics
    this.updateSpeakerMetrics(segment);

    // Real-time tracking
    if (this.config.enableRealTimeTracking) {
      this.emitRealTimeUpdate();
    }

    // Track processing time
    const processingTime = Date.now() - startTime;
    this.stats.processingLatency = processingTime;
  }

  /**
   * Process transcription segment for word counting and analysis
   */
  processTranscriptionSegment(segment: TranscriptionSegment): void {
    if (!this.config.enabled || !this.currentMeetingAnalysis) return;

    this.recentTranscriptions.push(segment);

    // Maintain sliding window
    const cutoffTime = Date.now() - this.config.interactionWindowSize;
    this.recentTranscriptions = this.recentTranscriptions.filter(s =>
      s.start * 1000 + this.meetingStartTime > cutoffTime
    );

    // Find matching speaker segment and update word count
    const matchingSpeakerSegment = this.findMatchingSpeakerSegment(segment);
    if (matchingSpeakerSegment) {
      this.updateWordCount(matchingSpeakerSegment.speakerId, segment.text);
    }
  }

  /**
   * End meeting tracking and generate final analysis
   */
  endMeetingTracking(meetingSession: MeetingSession): MeetingEngagementAnalysis | null {
    if (!this.config.enabled || !this.currentMeetingAnalysis) return null;

    console.log(`Ending engagement tracking for meeting: ${meetingSession.id}`);

    // Update meeting duration
    this.currentMeetingAnalysis.meetingDuration = meetingSession.duration || 0;

    // Skip analysis for very short meetings
    if (this.currentMeetingAnalysis.meetingDuration < this.config.minMeetingDuration) {
      console.log('Meeting too short for engagement analysis');
      this.currentMeetingAnalysis = null;
      return null;
    }

    // Perform final calculations
    this.calculateFinalMetrics();
    this.generateRecommendations();
    this.updateStats();

    const finalAnalysis = { ...this.currentMeetingAnalysis };
    this.currentMeetingAnalysis = null;

    this.emit('meeting-analysis-completed', finalAnalysis);
    console.log(`Engagement analysis completed for meeting: ${meetingSession.id}`);

    return finalAnalysis;
  }

  /**
   * Initialize speaker metrics for a participant
   */
  private initializeSpeakerMetrics(speakerId: string): void {
    if (!this.currentMeetingAnalysis) return;

    const metrics: SpeakerEngagementMetrics = {
      speakerId,
      speakerName: `Speaker ${speakerId.split('_')[1] || speakerId}`,
      totalSpeakingTime: 0,
      speakingPercentage: 0,
      turnCount: 0,
      averageTurnDuration: 0,
      longestTurn: 0,
      shortestTurn: 0,
      wordsSpoken: 0,
      averageWordsPerMinute: 0,
      silencePauses: 0,
      averagePauseDuration: 0,
      interruptionCount: 0,
      interruptionsMade: 0,
      engagementLevel: 'low',
      participationTrend: 'stable',
      lastSpeakingTime: 0
    };

    this.currentMeetingAnalysis.speakerMetrics.set(speakerId, metrics);
  }

  /**
   * Track speaker change for turn-taking analysis
   */
  private trackSpeakerChange(segment: SpeakerSegment): void {
    const currentTime = segment.startTime * 1000 + this.meetingStartTime;

    if (this.currentSpeaker) {
      // Calculate transition pattern
      const transitionTime = currentTime - this.lastSpeakerChange;
      const gapDuration = Math.max(0, segment.startTime * 1000 - this.lastSpeakerChange);

      const pattern: TurnTakingPattern = {
        fromSpeaker: this.currentSpeaker,
        toSpeaker: segment.speakerId,
        transitionTime,
        overlap: 0, // Would need more sophisticated analysis
        gapDuration,
        interruptionType: this.classifyTransition(transitionTime, gapDuration)
      };

      this.turnTakingPatterns.push(pattern);

      // Track interruptions
      if (pattern.interruptionType === 'interruption') {
        this.incrementInterruptions(this.currentSpeaker, segment.speakerId);
      }
    }

    this.currentSpeaker = segment.speakerId;
    this.lastSpeakerChange = currentTime;

    // Update turn count
    const metrics = this.currentMeetingAnalysis?.speakerMetrics.get(segment.speakerId);
    if (metrics) {
      metrics.turnCount++;
      metrics.lastSpeakingTime = currentTime;
    }
  }

  /**
   * Classify the type of speaker transition
   */
  private classifyTransition(transitionTime: number, gapDuration: number): TurnTakingPattern['interruptionType'] {
    if (gapDuration < 200) { // Less than 200ms gap
      return 'interruption';
    } else if (gapDuration < 500) { // 200-500ms
      return 'overlap';
    } else if (gapDuration > 3000) { // More than 3 seconds
      return 'long_pause';
    } else {
      return 'smooth';
    }
  }

  /**
   * Increment interruption counters
   */
  private incrementInterruptions(interruptedSpeaker: string, interruptingSpeaker: string): void {
    if (!this.currentMeetingAnalysis) return;

    const interruptedMetrics = this.currentMeetingAnalysis.speakerMetrics.get(interruptedSpeaker);
    const interruptingMetrics = this.currentMeetingAnalysis.speakerMetrics.get(interruptingSpeaker);

    if (interruptedMetrics) {
      interruptedMetrics.interruptionCount++;
    }

    if (interruptingMetrics) {
      interruptingMetrics.interruptionsMade++;
    }
  }

  /**
   * Update speaker metrics based on segment
   */
  private updateSpeakerMetrics(segment: SpeakerSegment): void {
    if (!this.currentMeetingAnalysis) return;

    const metrics = this.currentMeetingAnalysis.speakerMetrics.get(segment.speakerId);
    if (!metrics) return;

    const segmentDuration = (segment.endTime - segment.startTime) * 1000; // Convert to ms

    // Update speaking time
    metrics.totalSpeakingTime += segmentDuration;

    // Update turn duration statistics
    if (metrics.longestTurn === 0 || segmentDuration > metrics.longestTurn) {
      metrics.longestTurn = segmentDuration;
    }

    if (metrics.shortestTurn === 0 || segmentDuration < metrics.shortestTurn) {
      metrics.shortestTurn = segmentDuration;
    }

    if (metrics.turnCount > 0) {
      metrics.averageTurnDuration = metrics.totalSpeakingTime / metrics.turnCount;
    }
  }

  /**
   * Update word count for a speaker based on transcription
   */
  private updateWordCount(speakerId: string, text: string): void {
    if (!this.currentMeetingAnalysis) return;

    const metrics = this.currentMeetingAnalysis.speakerMetrics.get(speakerId);
    if (!metrics) return;

    // Simple word counting (split by whitespace and filter empty strings)
    const words = text.trim().split(/\s+/).filter(word => word.length > 0);
    metrics.wordsSpoken += words.length;

    // Calculate words per minute
    if (metrics.totalSpeakingTime > 0) {
      const speakingMinutes = metrics.totalSpeakingTime / 60000;
      metrics.averageWordsPerMinute = metrics.wordsSpoken / speakingMinutes;
    }
  }

  /**
   * Find matching speaker segment for transcription
   */
  private findMatchingSpeakerSegment(transcription: TranscriptionSegment): SpeakerSegment | null {
    const transcriptionStart = transcription.start * 1000 + this.meetingStartTime;
    const transcriptionEnd = transcription.end * 1000 + this.meetingStartTime;

    // Find the speaker segment that best overlaps with this transcription
    let bestMatch: SpeakerSegment | null = null;
    let bestOverlap = 0;

    for (const segment of this.recentSegments) {
      const segmentStart = segment.startTime * 1000 + this.meetingStartTime;
      const segmentEnd = segment.endTime * 1000 + this.meetingStartTime;

      // Calculate overlap
      const overlapStart = Math.max(transcriptionStart, segmentStart);
      const overlapEnd = Math.min(transcriptionEnd, segmentEnd);
      const overlap = Math.max(0, overlapEnd - overlapStart);

      if (overlap > bestOverlap) {
        bestOverlap = overlap;
        bestMatch = segment;
      }
    }

    return bestMatch;
  }

  /**
   * Calculate final engagement metrics
   */
  private calculateFinalMetrics(): void {
    if (!this.currentMeetingAnalysis) return;

    const totalMeetingTime = this.currentMeetingAnalysis.meetingDuration;
    const speakerMetrics = Array.from(this.currentMeetingAnalysis.speakerMetrics.values());

    // Calculate speaking percentages
    const totalSpeakingTime = speakerMetrics.reduce((sum, m) => sum + m.totalSpeakingTime, 0);

    for (const metrics of speakerMetrics) {
      if (totalSpeakingTime > 0) {
        metrics.speakingPercentage = (metrics.totalSpeakingTime / totalSpeakingTime) * 100;
      }

      // Determine engagement level
      metrics.engagementLevel = this.determineEngagementLevel(metrics, totalMeetingTime);

      // Determine participation trend (simplified - would need historical data)
      metrics.participationTrend = 'stable'; // Default for now
    }

    // Calculate active participants
    this.currentMeetingAnalysis.activeParticipants = speakerMetrics.filter(
      m => m.totalSpeakingTime >= this.config.participationThreshold * 1000
    ).length;

    // Calculate participation balance (0-1, higher = more balanced)
    this.currentMeetingAnalysis.participationBalance = this.calculateParticipationBalance(speakerMetrics);

    // Calculate conversation flow
    this.currentMeetingAnalysis.conversationFlow = this.calculateConversationFlow();

    // Calculate dominance index
    this.currentMeetingAnalysis.dominanceIndex = this.calculateDominanceIndex(speakerMetrics);

    // Calculate interaction density
    this.currentMeetingAnalysis.interactionDensity = this.calculateInteractionDensity();

    // Calculate engagement distribution
    this.currentMeetingAnalysis.engagementDistribution = this.calculateEngagementDistribution(speakerMetrics);

    // Calculate overall engagement score
    this.currentMeetingAnalysis.overallEngagement = this.calculateOverallEngagement();

    console.log('Final engagement metrics calculated');
  }

  /**
   * Determine engagement level for a speaker
   */
  private determineEngagementLevel(metrics: SpeakerEngagementMetrics, totalMeetingTime: number): SpeakerEngagementMetrics['engagementLevel'] {
    const speakingRatio = metrics.totalSpeakingTime / totalMeetingTime;

    if (speakingRatio >= this.config.dominanceThreshold) {
      return 'dominant';
    } else if (speakingRatio >= 0.25) { // 25% or more
      return 'high';
    } else if (speakingRatio >= 0.1) { // 10% or more
      return 'moderate';
    } else {
      return 'low';
    }
  }

  /**
   * Calculate participation balance (higher = more balanced)
   */
  private calculateParticipationBalance(speakerMetrics: SpeakerEngagementMetrics[]): number {
    if (speakerMetrics.length <= 1) return 1.0;

    const speakingTimes = speakerMetrics.map(m => m.totalSpeakingTime);
    const totalTime = speakingTimes.reduce((sum, time) => sum + time, 0);

    if (totalTime === 0) return 1.0;

    // Calculate Gini coefficient (0 = perfect equality, 1 = perfect inequality)
    const sortedTimes = speakingTimes.sort((a, b) => a - b);
    const n = sortedTimes.length;
    const meanTime = totalTime / n;

    let giniSum = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        giniSum += Math.abs(sortedTimes[i] - sortedTimes[j]);
      }
    }

    const giniCoefficient = giniSum / (2 * n * n * meanTime);

    // Convert to balance score (0 = unbalanced, 1 = perfectly balanced)
    return Math.max(0, 1 - giniCoefficient);
  }

  /**
   * Calculate conversation flow quality
   */
  private calculateConversationFlow(): number {
    if (this.turnTakingPatterns.length === 0) return 0;

    const smoothTransitions = this.turnTakingPatterns.filter(p =>
      p.interruptionType === 'smooth' || p.interruptionType === 'overlap'
    ).length;

    return smoothTransitions / this.turnTakingPatterns.length;
  }

  /**
   * Calculate dominance index
   */
  private calculateDominanceIndex(speakerMetrics: SpeakerEngagementMetrics[]): number {
    if (speakerMetrics.length === 0) return 0;

    const maxSpeakingPercentage = Math.max(...speakerMetrics.map(m => m.speakingPercentage));
    return maxSpeakingPercentage / 100;
  }

  /**
   * Calculate interaction density (interactions per minute)
   */
  private calculateInteractionDensity(): number {
    if (!this.currentMeetingAnalysis) return 0;

    const meetingMinutes = this.currentMeetingAnalysis.meetingDuration / 60000;
    return meetingMinutes > 0 ? this.turnTakingPatterns.length / meetingMinutes : 0;
  }

  /**
   * Calculate engagement distribution
   */
  private calculateEngagementDistribution(speakerMetrics: SpeakerEngagementMetrics[]): MeetingEngagementAnalysis['engagementDistribution'] {
    const distribution = { high: 0, moderate: 0, low: 0, dominant: 0 };

    for (const metrics of speakerMetrics) {
      distribution[metrics.engagementLevel]++;
    }

    return distribution;
  }

  /**
   * Calculate overall engagement score (0-100)
   */
  private calculateOverallEngagement(): number {
    if (!this.currentMeetingAnalysis) return 0;

    const balanceScore = this.currentMeetingAnalysis.participationBalance * 30; // 30% weight
    const flowScore = this.currentMeetingAnalysis.conversationFlow * 25; // 25% weight
    const activityScore = (this.currentMeetingAnalysis.activeParticipants / this.currentMeetingAnalysis.totalParticipants) * 25; // 25% weight
    const interactionScore = Math.min(1, this.currentMeetingAnalysis.interactionDensity / 10) * 20; // 20% weight, normalize to interactions per minute

    return balanceScore + flowScore + activityScore + interactionScore;
  }

  /**
   * Generate recommendations for better engagement
   */
  private generateRecommendations(): void {
    if (!this.currentMeetingAnalysis) return;

    const recommendations: string[] = [];
    const speakerMetrics = Array.from(this.currentMeetingAnalysis.speakerMetrics.values());

    // Check for dominance
    if (this.currentMeetingAnalysis.dominanceIndex > 0.7) {
      const dominantSpeaker = speakerMetrics.find(m => m.engagementLevel === 'dominant');
      if (dominantSpeaker) {
        recommendations.push(`Consider encouraging other participants to speak more. ${dominantSpeaker.speakerName} dominated ${dominantSpeaker.speakingPercentage.toFixed(1)}% of the conversation.`);
      }
    }

    // Check for low participation
    const lowParticipants = speakerMetrics.filter(m => m.engagementLevel === 'low');
    if (lowParticipants.length > 0) {
      recommendations.push(`${lowParticipants.length} participant(s) had minimal speaking time. Consider directly asking for their input.`);
    }

    // Check for poor conversation flow
    if (this.currentMeetingAnalysis.conversationFlow < 0.5) {
      recommendations.push('The meeting had frequent interruptions. Consider establishing clearer speaking protocols.');
    }

    // Check for low interaction density
    if (this.currentMeetingAnalysis.interactionDensity < 2) {
      recommendations.push('The conversation had few speaker changes. Consider using more interactive discussion formats.');
    }

    // Check for imbalanced participation
    if (this.currentMeetingAnalysis.participationBalance < 0.4) {
      recommendations.push('Speaking time was unevenly distributed. Try to encourage more balanced participation.');
    }

    this.currentMeetingAnalysis.recommendations = recommendations;
    this.stats.recommendationsProvided += recommendations.length;
  }

  /**
   * Emit real-time engagement update
   */
  private emitRealTimeUpdate(): void {
    if (!this.currentMeetingAnalysis) return;

    const currentMetrics = {
      meetingId: this.currentMeetingAnalysis.meetingId,
      currentSpeaker: this.currentSpeaker,
      activeSpeakers: this.recentSegments.map(s => s.speakerId),
      speakingDistribution: Array.from(this.currentMeetingAnalysis.speakerMetrics.entries()).map(([id, metrics]) => ({
        speakerId: id,
        speakingTime: metrics.totalSpeakingTime,
        turnCount: metrics.turnCount
      }))
    };

    this.emit('real-time-engagement-update', currentMetrics);
  }

  /**
   * Start update timer for periodic calculations
   */
  private startUpdateTimer(): void {
    if (this.updateTimer) {
      clearInterval(this.updateTimer);
    }

    this.updateTimer = setInterval(() => {
      if (this.currentMeetingAnalysis && this.config.enableRealTimeTracking) {
        this.emitRealTimeUpdate();
        this.checkForEngagementAlerts();
      }
    }, this.config.updateInterval);
  }

  /**
   * Check for engagement issues and generate alerts
   */
  private checkForEngagementAlerts(): void {
    if (!this.currentMeetingAnalysis) return;

    const currentTime = Date.now();
    const speakerMetrics = Array.from(this.currentMeetingAnalysis.speakerMetrics.values());

    // Check for dominance
    const dominantSpeakers = speakerMetrics.filter(m => m.engagementLevel === 'dominant');
    if (dominantSpeakers.length > 0) {
      this.generateAlert('dominance', 'medium',
        `${dominantSpeakers[0].speakerName} is dominating the conversation (${dominantSpeakers[0].speakingPercentage.toFixed(1)}%)`,
        [dominantSpeakers[0].speakerId],
        'Encourage other participants to share their thoughts'
      );
    }

    // Check for silence periods
    const timeSinceLastSpeech = currentTime - this.lastSpeakerChange;
    if (timeSinceLastSpeech > 30000) { // 30 seconds of silence
      this.generateAlert('silence', 'low',
        'Extended silence detected in the meeting',
        [],
        'Consider asking a question or changing topics'
      );
    }

    // Check for low participation
    const activeParticipants = speakerMetrics.filter(m => m.totalSpeakingTime > 5000); // 5 seconds
    if (activeParticipants.length < this.currentMeetingAnalysis.totalParticipants * 0.5) {
      this.generateAlert('low_participation', 'medium',
        'Less than half of participants are actively speaking',
        speakerMetrics.filter(m => m.totalSpeakingTime <= 5000).map(m => m.speakerId),
        'Try to engage quieter participants with direct questions'
      );
    }
  }

  /**
   * Generate an engagement alert
   */
  private generateAlert(type: EngagementAlert['type'], severity: EngagementAlert['severity'],
                       message: string, speakersInvolved: string[], recommendation: string): void {
    const alert: EngagementAlert = {
      type,
      severity,
      message,
      speakersInvolved,
      timestamp: Date.now(),
      recommendation
    };

    this.engagementAlerts.push(alert);
    this.stats.alertsGenerated++;

    this.emit('engagement-alert', alert);
  }

  /**
   * Update statistics
   */
  private updateStats(): void {
    if (!this.currentMeetingAnalysis) return;

    this.stats.totalMeetingsAnalyzed++;

    const speakerMetrics = Array.from(this.currentMeetingAnalysis.speakerMetrics.values());
    const totalSpeakingTime = speakerMetrics.reduce((sum, m) => sum + m.totalSpeakingTime, 0);

    // Update cumulative statistics using exponential moving average
    const alpha = 0.1; // Smoothing factor
    this.stats.averageMeetingEngagement =
      this.stats.averageMeetingEngagement * (1 - alpha) +
      this.currentMeetingAnalysis.overallEngagement * alpha;

    this.stats.averageParticipants =
      this.stats.averageParticipants * (1 - alpha) +
      this.currentMeetingAnalysis.totalParticipants * alpha;

    this.stats.averageSpeakingBalance =
      this.stats.averageSpeakingBalance * (1 - alpha) +
      this.currentMeetingAnalysis.participationBalance * alpha;

    this.stats.totalSpeakingTime += totalSpeakingTime;

    this.emit('stats-updated', this.getStats());
  }

  /**
   * Get current engagement analysis
   */
  getCurrentAnalysis(): MeetingEngagementAnalysis | null {
    return this.currentMeetingAnalysis ? { ...this.currentMeetingAnalysis } : null;
  }

  /**
   * Get speaker metrics for current meeting
   */
  getCurrentSpeakerMetrics(): SpeakerEngagementMetrics[] {
    if (!this.currentMeetingAnalysis) return [];
    return Array.from(this.currentMeetingAnalysis.speakerMetrics.values());
  }

  /**
   * Get current engagement alerts
   */
  getCurrentAlerts(): EngagementAlert[] {
    return [...this.engagementAlerts];
  }

  /**
   * Get turn-taking patterns
   */
  getTurnTakingPatterns(): TurnTakingPattern[] {
    return [...this.turnTakingPatterns];
  }

  /**
   * Get current statistics
   */
  getStats(): EngagementStats {
    return { ...this.stats };
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<EngagementMetricsConfig>): void {
    this.config = { ...this.config, ...newConfig };

    // Restart timer if interval changed
    if (newConfig.updateInterval !== undefined) {
      this.startUpdateTimer();
    }

    console.log('Engagement metrics config updated:', this.config);
    this.emit('config-updated', this.config);
  }

  /**
   * Get current configuration
   */
  getConfig(): EngagementMetricsConfig {
    return { ...this.config };
  }

  /**
   * Clear all engagement data
   */
  clearData(): void {
    this.currentMeetingAnalysis = null;
    this.recentSegments = [];
    this.recentTranscriptions = [];
    this.turnTakingPatterns = [];
    this.timeSlices = [];
    this.engagementAlerts = [];
    this.currentSpeaker = null;
    this.lastSpeakerChange = 0;
    this.meetingStartTime = 0;

    this.emit('data-cleared');
  }

  /**
   * Enable/disable engagement tracking
   */
  setEnabled(enabled: boolean): void {
    this.config.enabled = enabled;

    if (!enabled) {
      this.clearData();
    }

    console.log(`Engagement metrics ${enabled ? 'enabled' : 'disabled'}`);
    this.emit('enabled-changed', enabled);
  }

  /**
   * Check if engagement tracking is enabled
   */
  isEnabled(): boolean {
    return this.config.enabled;
  }

  /**
   * Shutdown the service
   */
  shutdown(): void {
    console.log('Shutting down engagement metrics service...');

    if (this.updateTimer) {
      clearInterval(this.updateTimer);
      this.updateTimer = null;
    }

    this.clearData();
    this.emit('shutdown');
  }
}