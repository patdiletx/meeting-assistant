/**
 * Engagement Metrics Service Test Suite
 * Comprehensive tests for engagement metrics functionality
 */

import { EngagementMetricsService, SpeakerEngagementMetrics, MeetingEngagementAnalysis } from '../EngagementMetricsService';
import { MeetingSession } from '../MeetingSessionDetector';
import { SpeakerSegment } from '../SpeakerIdentificationService';
import { TranscriptionSegment } from '../types';

// Test data generators
class TestDataGenerator {
  static createMockMeeting(participants: string[] = ['speaker_1', 'speaker_2']): MeetingSession {
    return {
      id: `test_meeting_${Date.now()}`,
      startTime: Date.now(),
      participants,
      detectionMetrics: {
        speakerCount: participants.length,
        speakerChanges: 10,
        keywordScore: 0.8,
        audioActivityRatio: 0.7,
        conversationFlow: 0.6,
        silencePatterns: 0.5,
        overallConfidence: 0.75
      },
      confidence: 0.75,
      status: 'active',
      segments: [],
      speakerSegments: [],
      keywordsDetected: [],
      meetingType: 'discussion'
    };
  }

  static createSpeakerSegment(
    speakerId: string = 'speaker_1',
    startTime: number = 0,
    duration: number = 5000, // 5 seconds
    confidence: number = 0.9
  ): SpeakerSegment {
    return {
      segmentId: `segment_${Date.now()}_${Math.random()}`,
      speakerId,
      startTime,
      endTime: startTime + duration / 1000,
      confidence,
      voiceFeatures: {
        fundamentalFrequency: 150 + Math.random() * 100,
        formants: [500, 1500, 2500, 3500],
        spectralCentroid: 2000,
        spectralRolloff: 4000,
        zeroCrossingRate: 0.1,
        mfcc: new Float32Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]),
        energy: -20,
        voicingProbability: 0.8
      }
    };
  }

  static createTranscriptionSegment(
    text: string = 'Hello everyone, how are you today?',
    start: number = 0,
    duration: number = 3000
  ): TranscriptionSegment {
    return {
      id: `transcription_${Date.now()}`,
      text,
      start,
      end: start + duration / 1000,
      confidence: 0.9,
      language: 'en',
      speaker: undefined,
      timestamp: Date.now()
    };
  }

  static createMultipleSpeakerSegments(
    speakers: string[] = ['speaker_1', 'speaker_2', 'speaker_3'],
    totalDuration: number = 300000 // 5 minutes
  ): SpeakerSegment[] {
    const segments: SpeakerSegment[] = [];
    let currentTime = 0;

    // Create alternating speaker segments
    for (let i = 0; i < 50 && currentTime < totalDuration; i++) {
      const speakerId = speakers[i % speakers.length];
      const segmentDuration = 2000 + Math.random() * 8000; // 2-10 seconds

      segments.push(this.createSpeakerSegment(
        speakerId,
        currentTime / 1000,
        segmentDuration,
        0.8 + Math.random() * 0.2
      ));

      currentTime += segmentDuration;

      // Add some gap between speakers
      currentTime += Math.random() * 1000; // 0-1 second gap
    }

    return segments;
  }
}

// Test runner class
export class EngagementMetricsServiceTest {
  private service: EngagementMetricsService;
  private testResults: Array<{ name: string; passed: boolean; error?: string; duration?: number }> = [];

  constructor() {
    this.service = new EngagementMetricsService({
      updateInterval: 1000, // Fast updates for testing
      enableRealTimeTracking: true
    });
  }

  /**
   * Run all tests
   */
  async runAllTests(): Promise<void> {
    console.log('🧪 Starting Engagement Metrics Service Tests...\n');

    const tests = [
      'testServiceInitialization',
      'testMeetingTrackingLifecycle',
      'testSpeakerSegmentProcessing',
      'testTranscriptionProcessing',
      'testSpeakingTimeCalculation',
      'testParticipationAnalysis',
      'testTurnTakingAnalysis',
      'testEngagementLevelClassification',
      'testParticipationBalance',
      'testConversationFlow',
      'testDominanceDetection',
      'testEngagementAlerts',
      'testRealTimeUpdates',
      'testConfiguration',
      'testErrorHandling',
      'testPerformance',
      'testMultipleMeetings',
      'testEdgeCases'
    ];

    for (const testName of tests) {
      await this.runTest(testName);
    }

    this.printResults();
  }

  /**
   * Run a single test
   */
  private async runTest(testName: string): Promise<void> {
    const startTime = Date.now();

    try {
      console.log(`Running ${testName}...`);
      await (this as any)[testName]();

      const duration = Date.now() - startTime;
      this.testResults.push({ name: testName, passed: true, duration });
      console.log(`✅ ${testName} passed (${duration}ms)\n`);

    } catch (error) {
      const duration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.testResults.push({ name: testName, passed: false, error: errorMessage, duration });
      console.log(`❌ ${testName} failed: ${errorMessage} (${duration}ms)\n`);
    }

    // Reset service state between tests
    this.service.clearData();
  }

  /**
   * Test 1: Service initialization
   */
  private async testServiceInitialization(): Promise<void> {
    this.assert(this.service.isEnabled(), 'Service should be enabled by default');

    const config = this.service.getConfig();
    this.assert(config.enabled, 'Config should show enabled');
    this.assert(config.updateInterval === 1000, 'Update interval should be set correctly');

    const stats = this.service.getStats();
    this.assert(stats.totalMeetingsAnalyzed === 0, 'Should start with 0 meetings analyzed');
  }

  /**
   * Test 2: Meeting tracking lifecycle
   */
  private async testMeetingTrackingLifecycle(): Promise<void> {
    const meeting = TestDataGenerator.createMockMeeting(['speaker_1', 'speaker_2']);

    // Start tracking
    this.service.startMeetingTracking(meeting);

    let analysis = this.service.getCurrentAnalysis();
    this.assert(analysis !== null, 'Should have current analysis after starting');
    this.assert(analysis!.meetingId === meeting.id, 'Meeting ID should match');
    this.assert(analysis!.totalParticipants === 2, 'Should track 2 participants');

    // Simulate meeting duration
    meeting.duration = 180000; // 3 minutes
    meeting.endTime = meeting.startTime + meeting.duration;

    // End tracking
    const finalAnalysis = this.service.endMeetingTracking(meeting);

    this.assert(finalAnalysis !== null, 'Should return final analysis');
    this.assert(finalAnalysis!.meetingDuration === 180000, 'Duration should be recorded correctly');

    // Should clear current analysis after ending
    analysis = this.service.getCurrentAnalysis();
    this.assert(analysis === null, 'Current analysis should be null after ending');
  }

  /**
   * Test 3: Speaker segment processing
   */
  private async testSpeakerSegmentProcessing(): Promise<void> {
    const meeting = TestDataGenerator.createMockMeeting(['speaker_1', 'speaker_2']);
    this.service.startMeetingTracking(meeting);

    // Process speaker segments
    const segment1 = TestDataGenerator.createSpeakerSegment('speaker_1', 0, 5000);
    const segment2 = TestDataGenerator.createSpeakerSegment('speaker_2', 5, 3000);

    this.service.processSpeakerSegment(segment1);
    this.service.processSpeakerSegment(segment2);

    const metrics = this.service.getCurrentSpeakerMetrics();
    this.assert(metrics.length === 2, 'Should have metrics for 2 speakers');

    const speaker1Metrics = metrics.find(m => m.speakerId === 'speaker_1');
    this.assert(speaker1Metrics !== undefined, 'Should have metrics for speaker 1');
    this.assert(speaker1Metrics!.totalSpeakingTime === 5000, 'Speaking time should be calculated correctly');
    this.assert(speaker1Metrics!.turnCount === 1, 'Turn count should be tracked');
  }

  /**
   * Test 4: Transcription processing
   */
  private async testTranscriptionProcessing(): Promise<void> {
    const meeting = TestDataGenerator.createMockMeeting(['speaker_1']);
    this.service.startMeetingTracking(meeting);

    // Process speaker segment first
    const speakerSegment = TestDataGenerator.createSpeakerSegment('speaker_1', 0, 5000);
    this.service.processSpeakerSegment(speakerSegment);

    // Process matching transcription
    const transcription = TestDataGenerator.createTranscriptionSegment(
      'Hello everyone, this is a test message with multiple words', 0, 3000
    );
    this.service.processTranscriptionSegment(transcription);

    const metrics = this.service.getCurrentSpeakerMetrics();
    const speaker1Metrics = metrics.find(m => m.speakerId === 'speaker_1');

    this.assert(speaker1Metrics!.wordsSpoken > 0, 'Words should be counted from transcription');
    this.assert(speaker1Metrics!.averageWordsPerMinute > 0, 'Words per minute should be calculated');
  }

  /**
   * Test 5: Speaking time calculation
   */
  private async testSpeakingTimeCalculation(): Promise<void> {
    const meeting = TestDataGenerator.createMockMeeting(['speaker_1', 'speaker_2']);
    this.service.startMeetingTracking(meeting);

    // Create segments with known durations
    const segments = [
      TestDataGenerator.createSpeakerSegment('speaker_1', 0, 10000), // 10 seconds
      TestDataGenerator.createSpeakerSegment('speaker_2', 10, 5000), // 5 seconds
      TestDataGenerator.createSpeakerSegment('speaker_1', 15, 8000), // 8 seconds
    ];

    segments.forEach(segment => this.service.processSpeakerSegment(segment));

    const metrics = this.service.getCurrentSpeakerMetrics();
    const speaker1 = metrics.find(m => m.speakerId === 'speaker_1');
    const speaker2 = metrics.find(m => m.speakerId === 'speaker_2');

    this.assert(speaker1!.totalSpeakingTime === 18000, 'Speaker 1 should have 18 seconds total');
    this.assert(speaker2!.totalSpeakingTime === 5000, 'Speaker 2 should have 5 seconds total');

    // Check percentages
    const totalTime = 23000; // 18 + 5
    this.assert(
      Math.abs(speaker1!.speakingPercentage - (18000 / totalTime * 100)) < 0.1,
      'Speaker 1 percentage should be calculated correctly'
    );
  }

  /**
   * Test 6: Participation analysis
   */
  private async testParticipationAnalysis(): Promise<void> {
    const meeting = TestDataGenerator.createMockMeeting(['speaker_1', 'speaker_2', 'speaker_3']);
    this.service.startMeetingTracking(meeting);

    // Create uneven participation
    const segments = [
      ...Array(10).fill(0).map((_, i) =>
        TestDataGenerator.createSpeakerSegment('speaker_1', i * 3, 2000) // Dominant speaker
      ),
      ...Array(3).fill(0).map((_, i) =>
        TestDataGenerator.createSpeakerSegment('speaker_2', 30 + i * 3, 2000) // Moderate speaker
      ),
      TestDataGenerator.createSpeakerSegment('speaker_3', 40, 1000) // Low participation
    ];

    segments.forEach(segment => this.service.processSpeakerSegment(segment));

    const metrics = this.service.getCurrentSpeakerMetrics();
    const speaker1 = metrics.find(m => m.speakerId === 'speaker_1');
    const speaker2 = metrics.find(m => m.speakerId === 'speaker_2');
    const speaker3 = metrics.find(m => m.speakerId === 'speaker_3');

    this.assert(speaker1!.engagementLevel === 'dominant', 'Speaker 1 should be classified as dominant');
    this.assert(speaker2!.engagementLevel === 'moderate' || speaker2!.engagementLevel === 'high', 'Speaker 2 should be moderate/high');
    this.assert(speaker3!.engagementLevel === 'low', 'Speaker 3 should be low engagement');
  }

  /**
   * Test 7: Turn-taking analysis
   */
  private async testTurnTakingAnalysis(): Promise<void> {
    const meeting = TestDataGenerator.createMockMeeting(['speaker_1', 'speaker_2']);
    this.service.startMeetingTracking(meeting);

    // Create alternating speakers with different gap patterns
    const segments = [
      TestDataGenerator.createSpeakerSegment('speaker_1', 0, 3000),
      TestDataGenerator.createSpeakerSegment('speaker_2', 3.5, 2000), // 500ms gap - smooth
      TestDataGenerator.createSpeakerSegment('speaker_1', 5.1, 2000), // 100ms gap - interruption
      TestDataGenerator.createSpeakerSegment('speaker_2', 10, 2000), // 4.9s gap - long pause
    ];

    segments.forEach(segment => this.service.processSpeakerSegment(segment));

    const patterns = this.service.getTurnTakingPatterns();
    this.assert(patterns.length === 3, 'Should have 3 turn-taking patterns');

    // Check for different transition types
    const hasSmooth = patterns.some(p => p.interruptionType === 'smooth');
    const hasInterruption = patterns.some(p => p.interruptionType === 'interruption');
    const hasLongPause = patterns.some(p => p.interruptionType === 'long_pause');

    this.assert(hasSmooth || hasInterruption || hasLongPause, 'Should detect different transition types');
  }

  /**
   * Test 8: Engagement level classification
   */
  private async testEngagementLevelClassification(): Promise<void> {
    const meeting = TestDataGenerator.createMockMeeting(['speaker_1', 'speaker_2', 'speaker_3', 'speaker_4']);
    meeting.duration = 300000; // 5 minutes
    this.service.startMeetingTracking(meeting);

    // Create different engagement patterns
    const segments = [
      // Dominant speaker (60% of time)
      ...Array(18).fill(0).map((_, i) =>
        TestDataGenerator.createSpeakerSegment('speaker_1', i * 10, 10000)
      ),
      // High engagement (25% of time)
      ...Array(7).fill(0).map((_, i) =>
        TestDataGenerator.createSpeakerSegment('speaker_2', 200 + i * 10, 10000)
      ),
      // Moderate engagement (10% of time)
      ...Array(3).fill(0).map((_, i) =>
        TestDataGenerator.createSpeakerSegment('speaker_3', 280 + i * 5, 10000)
      ),
      // Low engagement (5% of time)
      TestDataGenerator.createSpeakerSegment('speaker_4', 295, 5000)
    ];

    segments.forEach(segment => this.service.processSpeakerSegment(segment));

    // End meeting to get final analysis
    const analysis = this.service.endMeetingTracking(meeting);

    this.assert(analysis !== null, 'Should have final analysis');

    const distribution = analysis!.engagementDistribution;
    this.assert(distribution.dominant >= 1, 'Should have at least 1 dominant speaker');
    this.assert(distribution.high >= 1, 'Should have at least 1 high engagement speaker');
    this.assert(distribution.moderate >= 1, 'Should have at least 1 moderate engagement speaker');
    this.assert(distribution.low >= 1, 'Should have at least 1 low engagement speaker');
  }

  /**
   * Test 9: Participation balance
   */
  private async testParticipationBalance(): Promise<void> {
    const meeting = TestDataGenerator.createMockMeeting(['speaker_1', 'speaker_2']);
    meeting.duration = 60000; // 1 minute
    this.service.startMeetingTracking(meeting);

    // Test perfectly balanced participation
    const balancedSegments = [
      TestDataGenerator.createSpeakerSegment('speaker_1', 0, 30000), // 30 seconds
      TestDataGenerator.createSpeakerSegment('speaker_2', 30, 30000), // 30 seconds
    ];

    balancedSegments.forEach(segment => this.service.processSpeakerSegment(segment));

    const balancedAnalysis = this.service.endMeetingTracking(meeting);
    this.assert(balancedAnalysis!.participationBalance > 0.9, 'Balanced participation should have high balance score');

    // Test unbalanced participation
    this.service.clearData();
    const meeting2 = TestDataGenerator.createMockMeeting(['speaker_1', 'speaker_2']);
    meeting2.duration = 60000;
    this.service.startMeetingTracking(meeting2);

    const unbalancedSegments = [
      TestDataGenerator.createSpeakerSegment('speaker_1', 0, 55000), // 55 seconds
      TestDataGenerator.createSpeakerSegment('speaker_2', 55, 5000), // 5 seconds
    ];

    unbalancedSegments.forEach(segment => this.service.processSpeakerSegment(segment));

    const unbalancedAnalysis = this.service.endMeetingTracking(meeting2);
    this.assert(unbalancedAnalysis!.participationBalance < 0.5, 'Unbalanced participation should have low balance score');
  }

  /**
   * Test 10: Dominance detection
   */
  private async testDominanceDetection(): Promise<void> {
    const meeting = TestDataGenerator.createMockMeeting(['speaker_1', 'speaker_2']);
    meeting.duration = 100000;
    this.service.startMeetingTracking(meeting);

    // Create clear dominance pattern (80% vs 20%)
    const segments = [
      ...Array(16).fill(0).map((_, i) =>
        TestDataGenerator.createSpeakerSegment('speaker_1', i * 5, 5000) // 80 seconds
      ),
      ...Array(4).fill(0).map((_, i) =>
        TestDataGenerator.createSpeakerSegment('speaker_2', 80 + i * 5, 5000) // 20 seconds
      )
    ];

    segments.forEach(segment => this.service.processSpeakerSegment(segment));

    const analysis = this.service.endMeetingTracking(meeting);

    this.assert(analysis!.dominanceIndex > 0.7, 'Should detect high dominance index');

    const speakerMetrics = Array.from(analysis!.speakerMetrics.values());
    const dominantSpeaker = speakerMetrics.find(s => s.engagementLevel === 'dominant');
    this.assert(dominantSpeaker !== undefined, 'Should classify one speaker as dominant');
    this.assert(dominantSpeaker!.speakerId === 'speaker_1', 'Correct speaker should be dominant');
  }

  /**
   * Test 11: Engagement alerts
   */
  private async testEngagementAlerts(): Promise<void> {
    const meeting = TestDataGenerator.createMockMeeting(['speaker_1', 'speaker_2']);
    this.service.startMeetingTracking(meeting);

    // Create dominance scenario that should trigger alert
    const segments = Array(10).fill(0).map((_, i) =>
      TestDataGenerator.createSpeakerSegment('speaker_1', i * 3, 2000)
    );

    segments.forEach(segment => this.service.processSpeakerSegment(segment));

    // Wait for potential alerts to be generated
    await new Promise(resolve => setTimeout(resolve, 1100)); // Wait for update interval

    const alerts = this.service.getCurrentAlerts();

    // Should have some alerts due to dominance
    this.assert(alerts.length > 0, 'Should generate alerts for engagement issues');

    const dominanceAlert = alerts.find(a => a.type === 'dominance');
    if (dominanceAlert) {
      this.assert(dominanceAlert.severity !== undefined, 'Alert should have severity level');
      this.assert(dominanceAlert.recommendation.length > 0, 'Alert should have recommendation');
    }
  }

  /**
   * Test 12: Real-time updates
   */
  private async testRealTimeUpdates(): Promise<void> {
    let updateReceived = false;

    // Listen for real-time updates
    this.service.on('real-time-engagement-update', () => {
      updateReceived = true;
    });

    const meeting = TestDataGenerator.createMockMeeting(['speaker_1']);
    this.service.startMeetingTracking(meeting);

    // Process a segment
    const segment = TestDataGenerator.createSpeakerSegment('speaker_1', 0, 3000);
    this.service.processSpeakerSegment(segment);

    // Wait for update interval
    await new Promise(resolve => setTimeout(resolve, 1100));

    this.assert(updateReceived, 'Should receive real-time updates');
  }

  /**
   * Test 13: Configuration
   */
  private async testConfiguration(): Promise<void> {
    const originalConfig = this.service.getConfig();

    // Update configuration
    this.service.updateConfig({
      participationThreshold: 20,
      dominanceThreshold: 0.8
    });

    const updatedConfig = this.service.getConfig();
    this.assert(updatedConfig.participationThreshold === 20, 'Participation threshold should be updated');
    this.assert(updatedConfig.dominanceThreshold === 0.8, 'Dominance threshold should be updated');

    // Test enable/disable
    this.service.setEnabled(false);
    this.assert(!this.service.isEnabled(), 'Service should be disabled');

    this.service.setEnabled(true);
    this.assert(this.service.isEnabled(), 'Service should be enabled again');
  }

  /**
   * Test 14: Error handling
   */
  private async testErrorHandling(): Promise<void> {
    // Test processing without active meeting
    const segment = TestDataGenerator.createSpeakerSegment('speaker_1', 0, 3000);

    // Should not throw error when no meeting is active
    try {
      this.service.processSpeakerSegment(segment);
      this.service.processTranscriptionSegment(TestDataGenerator.createTranscriptionSegment());
    } catch (error) {
      throw new Error('Should not throw error when processing without active meeting');
    }

    // Test ending meeting that wasn't started
    const meeting = TestDataGenerator.createMockMeeting();
    const result = this.service.endMeetingTracking(meeting);
    this.assert(result === null, 'Should return null when ending non-existent meeting');
  }

  /**
   * Test 15: Performance
   */
  private async testPerformance(): Promise<void> {
    const meeting = TestDataGenerator.createMockMeeting(['speaker_1', 'speaker_2', 'speaker_3']);
    this.service.startMeetingTracking(meeting);

    // Generate large number of segments
    const segments = TestDataGenerator.createMultipleSpeakerSegments(['speaker_1', 'speaker_2', 'speaker_3'], 600000);

    const startTime = Date.now();

    // Process all segments
    segments.forEach(segment => this.service.processSpeakerSegment(segment));

    const processingTime = Date.now() - startTime;
    const segmentsPerSecond = segments.length / (processingTime / 1000);

    console.log(`Processed ${segments.length} segments in ${processingTime}ms (${segmentsPerSecond.toFixed(1)} segments/sec)`);

    this.assert(segmentsPerSecond > 100, 'Should process at least 100 segments per second');
    this.assert(processingTime < 5000, 'Should process segments within 5 seconds');
  }

  /**
   * Test 16: Multiple meetings
   */
  private async testMultipleMeetings(): Promise<void> {
    // Test first meeting
    const meeting1 = TestDataGenerator.createMockMeeting(['speaker_1', 'speaker_2']);
    meeting1.duration = 120000;
    this.service.startMeetingTracking(meeting1);

    const segments1 = Array(5).fill(0).map((_, i) =>
      TestDataGenerator.createSpeakerSegment('speaker_1', i * 10, 10000)
    );
    segments1.forEach(segment => this.service.processSpeakerSegment(segment));

    const analysis1 = this.service.endMeetingTracking(meeting1);
    this.assert(analysis1 !== null, 'Should complete first meeting analysis');

    // Test second meeting
    const meeting2 = TestDataGenerator.createMockMeeting(['speaker_3', 'speaker_4']);
    meeting2.duration = 180000;
    this.service.startMeetingTracking(meeting2);

    const segments2 = Array(5).fill(0).map((_, i) =>
      TestDataGenerator.createSpeakerSegment('speaker_3', i * 10, 10000)
    );
    segments2.forEach(segment => this.service.processSpeakerSegment(segment));

    const analysis2 = this.service.endMeetingTracking(meeting2);
    this.assert(analysis2 !== null, 'Should complete second meeting analysis');

    // Check stats
    const stats = this.service.getStats();
    this.assert(stats.totalMeetingsAnalyzed === 2, 'Should track 2 meetings');
  }

  /**
   * Test 17: Edge cases
   */
  private async testEdgeCases(): Promise<void> {
    // Test very short meeting
    const shortMeeting = TestDataGenerator.createMockMeeting(['speaker_1']);
    shortMeeting.duration = 30000; // 30 seconds - below default minimum
    this.service.startMeetingTracking(shortMeeting);

    const shortSegment = TestDataGenerator.createSpeakerSegment('speaker_1', 0, 5000);
    this.service.processSpeakerSegment(shortSegment);

    const shortAnalysis = this.service.endMeetingTracking(shortMeeting);
    this.assert(shortAnalysis === null, 'Should not analyze very short meetings');

    // Test single participant meeting
    const soloMeeting = TestDataGenerator.createMockMeeting(['speaker_1']);
    soloMeeting.duration = 120000;
    this.service.startMeetingTracking(soloMeeting);

    const soloSegments = Array(5).fill(0).map((_, i) =>
      TestDataGenerator.createSpeakerSegment('speaker_1', i * 10, 10000)
    );
    soloSegments.forEach(segment => this.service.processSpeakerSegment(segment));

    const soloAnalysis = this.service.endMeetingTracking(soloMeeting);
    this.assert(soloAnalysis !== null, 'Should analyze single participant meetings');
    this.assert(soloAnalysis!.participationBalance === 1.0, 'Single participant should have perfect balance');

    // Test empty transcription
    const emptyTranscription = TestDataGenerator.createTranscriptionSegment('', 0, 1000);
    this.service.processTranscriptionSegment(emptyTranscription);

    // Should not throw error for empty transcription
    this.assert(true, 'Should handle empty transcription gracefully');
  }

  /**
   * Test 18: Edge cases (additional)
   */
  private async testAdditionalEdgeCases(): Promise<void> {
    const meeting = TestDataGenerator.createMockMeeting(['speaker_1', 'speaker_2']);
    this.service.startMeetingTracking(meeting);

    // Test overlapping segments
    const overlappingSegments = [
      TestDataGenerator.createSpeakerSegment('speaker_1', 0, 5000),
      TestDataGenerator.createSpeakerSegment('speaker_2', 2, 3000), // Overlaps with first
    ];
    overlappingSegments.forEach(segment => this.service.processSpeakerSegment(segment));

    // Test very long segments
    const longSegment = TestDataGenerator.createSpeakerSegment('speaker_1', 10, 300000); // 5 minutes
    this.service.processSpeakerSegment(longSegment);

    // Test segments with very low confidence
    const lowConfidenceSegment = TestDataGenerator.createSpeakerSegment('speaker_2', 320, 2000, 0.1);
    this.service.processSpeakerSegment(lowConfidenceSegment);

    const metrics = this.service.getCurrentSpeakerMetrics();
    this.assert(metrics.length === 2, 'Should handle various edge case segments');
  }

  /**
   * Assertion helper
   */
  private assert(condition: boolean, message: string): void {
    if (!condition) {
      throw new Error(`Assertion failed: ${message}`);
    }
  }

  /**
   * Print test results
   */
  private printResults(): void {
    const totalTests = this.testResults.length;
    const passedTests = this.testResults.filter(r => r.passed).length;
    const failedTests = totalTests - passedTests;

    console.log('\n' + '='.repeat(60));
    console.log('🧪 ENGAGEMENT METRICS SERVICE TEST RESULTS');
    console.log('='.repeat(60));
    console.log(`Total Tests: ${totalTests}`);
    console.log(`✅ Passed: ${passedTests}`);
    console.log(`❌ Failed: ${failedTests}`);
    console.log(`Success Rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`);

    const totalDuration = this.testResults.reduce((sum, r) => sum + (r.duration || 0), 0);
    console.log(`Total Duration: ${totalDuration}ms`);
    console.log('='.repeat(60));

    if (failedTests > 0) {
      console.log('\n❌ FAILED TESTS:');
      this.testResults
        .filter(r => !r.passed)
        .forEach(r => {
          console.log(`- ${r.name}: ${r.error}`);
        });
    }

    console.log('\n📊 PERFORMANCE SUMMARY:');
    this.testResults.forEach(r => {
      const status = r.passed ? '✅' : '❌';
      console.log(`${status} ${r.name}: ${r.duration}ms`);
    });
  }
}

// Export for running tests
export const runEngagementMetricsTests = async (): Promise<void> => {
  const testSuite = new EngagementMetricsServiceTest();
  await testSuite.runAllTests();
};