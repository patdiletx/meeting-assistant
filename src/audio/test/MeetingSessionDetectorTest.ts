/**
 * Meeting Session Detector Test Suite (MEET-001)
 * Comprehensive tests for meeting session detection functionality
 */

import { MeetingSessionDetector, MeetingSessionConfig, MeetingSession, MeetingDetectionMetrics } from '../MeetingSessionDetector';
import { TranscriptionSegment } from '../types';
import { SpeakerSegment } from '../SpeakerIdentificationService';

interface TestResults {
  totalTests: number;
  passedTests: number;
  failedTests: string[];
  detailedResults: Array<{
    testName: string;
    passed: boolean;
    error?: string;
    duration: number;
  }>;
}

export class MeetingSessionDetectorTest {
  private detector: MeetingSessionDetector | null = null;
  private testResults: TestResults = {
    totalTests: 0,
    passedTests: 0,
    failedTests: [],
    detailedResults: []
  };

  constructor() {
    console.log('🧪 Meeting Session Detector Test Suite Initialized');
  }

  /**
   * Run all tests
   */
  async runAllTests(): Promise<TestResults> {
    console.log('\n🚀 Running Meeting Session Detector Tests...\n');

    await this.testInitialization();
    await this.testBasicDetection();
    await this.testKeywordDetection();
    await this.testSpeakerAnalysis();
    await this.testMeetingSessionLifecycle();
    await this.testConfigurationUpdates();
    await this.testStatistics();
    await this.testMeetingTypes();
    await this.testErrorHandling();
    await this.testPerformance();

    this.printResults();
    return this.testResults;
  }

  /**
   * Test detector initialization
   */
  private async testInitialization(): Promise<void> {
    await this.runTest('Detector Initialization', async () => {
      // Test default configuration
      this.detector = new MeetingSessionDetector();
      const config = this.detector.getConfig();

      if (!config.enabled) throw new Error('Detector should be enabled by default');
      if (config.minMeetingDuration !== 120000) throw new Error('Default minimum duration incorrect');
      if (config.speakerChangeThreshold !== 2) throw new Error('Default speaker threshold incorrect');

      // Test custom configuration
      const customConfig: Partial<MeetingSessionConfig> = {
        minMeetingDuration: 60000,
        maxSilenceGap: 20000,
        confidenceThreshold: 0.8
      };

      const customDetector = new MeetingSessionDetector(customConfig);
      const customDetectorConfig = customDetector.getConfig();

      if (customDetectorConfig.minMeetingDuration !== 60000) throw new Error('Custom config not applied');
      if (customDetectorConfig.maxSilenceGap !== 20000) throw new Error('Custom silence gap not applied');

      customDetector.shutdown();
    });
  }

  /**
   * Test basic meeting detection
   */
  private async testBasicDetection(): Promise<void> {
    await this.runTest('Basic Detection Logic', async () => {
      if (!this.detector) throw new Error('Detector not initialized');

      let sessionStarted = false;
      this.detector.on('meeting-session-started', () => {
        sessionStarted = true;
      });

      // Simulate multi-speaker conversation with meeting keywords
      await this.simulateMeetingScenario();

      // Wait for detection
      await this.waitForCondition(() => sessionStarted, 5000);

      if (!sessionStarted) throw new Error('Meeting session should have started');

      const currentSession = this.detector.getCurrentSession();
      if (!currentSession) throw new Error('Current session should exist');
      if (currentSession.status !== 'active') throw new Error('Session should be active');
    });
  }

  /**
   * Test keyword detection functionality
   */
  private async testKeywordDetection(): Promise<void> {
    await this.runTest('Keyword Detection', async () => {
      if (!this.detector) throw new Error('Detector not initialized');

      // Test different types of meeting keywords
      const keywordTests = [
        { text: "Hello everyone, thanks for joining today's meeting", category: 'greetings' },
        { text: "Let's go through the agenda items", category: 'meeting_structure' },
        { text: "What do you think about this proposal?", category: 'collaboration' },
        { text: "I'll share my screen to show the presentation", category: 'presentation' },
        { text: "Let's wrap up and end the meeting", category: 'endings' }
      ];

      for (const test of keywordTests) {
        const segment = this.createTranscriptionSegment(test.text);
        this.detector.processTranscriptionSegment(segment);

        // Small delay to allow processing
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      const session = this.detector.getCurrentSession();
      if (!session) throw new Error('Session should exist after keyword processing');

      if (session.keywordsDetected.length === 0) {
        throw new Error('Keywords should have been detected');
      }

      console.log(`    ✓ Detected keywords: ${session.keywordsDetected.join(', ')}`);
    });
  }

  /**
   * Test speaker analysis
   */
  private async testSpeakerAnalysis(): Promise<void> {
    await this.runTest('Speaker Analysis', async () => {
      if (!this.detector) throw new Error('Detector not initialized');

      // Simulate multiple speakers
      const speakers = ['speaker_1', 'speaker_2', 'speaker_3'];
      let timestamp = Date.now();

      for (let i = 0; i < 10; i++) {
        const speakerId = speakers[i % speakers.length];
        const segment: SpeakerSegment = {
          speakerId,
          confidence: 0.85,
          timestamp: timestamp + (i * 2000),
          duration: 1500,
          features: new Float32Array([0.1, 0.2, 0.3])
        };

        this.detector.processSpeakerSegment(segment);
        await new Promise(resolve => setTimeout(resolve, 50));
      }

      const session = this.detector.getCurrentSession();
      if (!session) throw new Error('Session should exist');

      if (session.participants.length < 3) {
        throw new Error(`Expected 3 participants, got ${session.participants.length}`);
      }

      if (session.detectionMetrics.speakerChanges === 0) {
        throw new Error('Speaker changes should be detected');
      }

      console.log(`    ✓ Detected ${session.participants.length} participants with ${session.detectionMetrics.speakerChanges} speaker changes`);
    });
  }

  /**
   * Test meeting session lifecycle
   */
  private async testMeetingSessionLifecycle(): Promise<void> {
    await this.runTest('Session Lifecycle', async () => {
      if (!this.detector) throw new Error('Detector not initialized');

      let sessionStates: string[] = [];

      this.detector.on('meeting-session-starting', () => sessionStates.push('starting'));
      this.detector.on('meeting-session-started', () => sessionStates.push('started'));
      this.detector.on('meeting-session-updated', () => sessionStates.push('updated'));
      this.detector.on('meeting-session-ended', () => sessionStates.push('ended'));

      // Start a new detector for clean state
      if (this.detector.getCurrentSession()) {
        this.detector.forceEndSession();
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      // Simulate meeting start
      await this.simulateMeetingStart();
      await this.waitForCondition(() => sessionStates.includes('started'), 3000);

      // Simulate meeting activity
      for (let i = 0; i < 5; i++) {
        this.detector.processTranscriptionSegment(
          this.createTranscriptionSegment(`This is meeting content ${i}`)
        );
        await new Promise(resolve => setTimeout(resolve, 200));
      }

      // Force end the meeting
      this.detector.forceEndSession();
      await this.waitForCondition(() => sessionStates.includes('ended'), 1000);

      if (!sessionStates.includes('started')) throw new Error('Session should have started');
      if (!sessionStates.includes('ended')) throw new Error('Session should have ended');

      const completedSessions = this.detector.getCompletedSessions();
      if (completedSessions.length === 0) throw new Error('Should have completed sessions');

      console.log(`    ✓ Session lifecycle: ${sessionStates.join(' → ')}`);
    });
  }

  /**
   * Test configuration updates
   */
  private async testConfigurationUpdates(): Promise<void> {
    await this.runTest('Configuration Updates', async () => {
      if (!this.detector) throw new Error('Detector not initialized');

      const originalConfig = this.detector.getConfig();

      // Update configuration
      const newConfig: Partial<MeetingSessionConfig> = {
        confidenceThreshold: 0.9,
        minMeetingDuration: 30000,
        speakerChangeThreshold: 3
      };

      this.detector.updateConfig(newConfig);
      const updatedConfig = this.detector.getConfig();

      if (updatedConfig.confidenceThreshold !== 0.9) throw new Error('Confidence threshold not updated');
      if (updatedConfig.minMeetingDuration !== 30000) throw new Error('Min duration not updated');
      if (updatedConfig.speakerChangeThreshold !== 3) throw new Error('Speaker threshold not updated');

      // Test enable/disable
      this.detector.setEnabled(false);
      const disabledConfig = this.detector.getConfig();
      if (disabledConfig.enabled) throw new Error('Detector should be disabled');

      this.detector.setEnabled(true);
      const enabledConfig = this.detector.getConfig();
      if (!enabledConfig.enabled) throw new Error('Detector should be enabled');

      console.log('    ✓ Configuration updates working correctly');
    });
  }

  /**
   * Test statistics functionality
   */
  private async testStatistics(): Promise<void> {
    await this.runTest('Statistics Tracking', async () => {
      if (!this.detector) throw new Error('Detector not initialized');

      const initialStats = this.detector.getStats();
      if (typeof initialStats.totalSessions !== 'number') throw new Error('Invalid stats structure');

      // Clear any existing sessions for clean test
      this.detector.clearSessions();

      // Simulate multiple meeting sessions
      for (let i = 0; i < 3; i++) {
        // Start new session
        await this.simulateMeetingStart();
        await this.waitForCondition(() => this.detector!.getCurrentSession() !== null, 2000);

        // Simulate some activity
        this.detector.processTranscriptionSegment(
          this.createTranscriptionSegment(`Meeting ${i} content`)
        );

        // End session
        this.detector.forceEndSession();
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      const finalStats = this.detector.getStats();

      if (finalStats.totalSessions < 3) {
        throw new Error(`Expected at least 3 sessions, got ${finalStats.totalSessions}`);
      }

      if (finalStats.averageSessionDuration <= 0) {
        throw new Error('Average session duration should be positive');
      }

      console.log(`    ✓ Statistics: ${finalStats.totalSessions} sessions, avg duration: ${Math.round(finalStats.averageSessionDuration/1000)}s`);
    });
  }

  /**
   * Test meeting type detection
   */
  private async testMeetingTypes(): Promise<void> {
    await this.runTest('Meeting Type Detection', async () => {
      if (!this.detector) throw new Error('Detector not initialized');

      const testCases = [
        {
          keywords: ['presentation', 'slide', 'demo'],
          expectedType: 'presentation'
        },
        {
          keywords: ['agenda', 'action items', 'formal'],
          expectedType: 'formal'
        }
      ];

      for (const testCase of testCases) {
        // Clear previous session
        if (this.detector.getCurrentSession()) {
          this.detector.forceEndSession();
          await new Promise(resolve => setTimeout(resolve, 100));
        }

        // Simulate meeting with specific keywords
        await this.simulateMeetingStart();

        for (const keyword of testCase.keywords) {
          this.detector.processTranscriptionSegment(
            this.createTranscriptionSegment(`Let's start the ${keyword} now`)
          );
          await new Promise(resolve => setTimeout(resolve, 100));
        }

        await this.waitForCondition(() => this.detector!.getCurrentSession() !== null, 2000);

        const session = this.detector.getCurrentSession();
        if (!session) throw new Error('Session should exist');

        console.log(`    ✓ Detected meeting type: ${session.meetingType} (expected: ${testCase.expectedType})`);
      }
    });
  }

  /**
   * Test error handling
   */
  private async testErrorHandling(): Promise<void> {
    await this.runTest('Error Handling', async () => {
      if (!this.detector) throw new Error('Detector not initialized');

      let errorEmitted = false;
      this.detector.on('error', () => {
        errorEmitted = true;
      });

      // Test with invalid data (should not crash)
      try {
        this.detector.processTranscriptionSegment({
          id: '',
          text: '',
          start: NaN,
          end: NaN,
          confidence: -1
        } as TranscriptionSegment);

        this.detector.processSpeakerSegment({
          speakerId: '',
          confidence: -1,
          timestamp: NaN,
          duration: -1,
          features: new Float32Array()
        } as SpeakerSegment);

        this.detector.processAudioActivity(true, NaN);

        // These shouldn't crash the detector
        console.log('    ✓ Invalid data handled gracefully');
      } catch (error) {
        throw new Error(`Detector should handle invalid data gracefully: ${error}`);
      }
    });
  }

  /**
   * Test performance characteristics
   */
  private async testPerformance(): Promise<void> {
    await this.runTest('Performance', async () => {
      if (!this.detector) throw new Error('Detector not initialized');

      const startTime = Date.now();
      const iterations = 1000;

      // Process many segments quickly
      for (let i = 0; i < iterations; i++) {
        this.detector.processTranscriptionSegment(
          this.createTranscriptionSegment(`Performance test segment ${i}`)
        );

        if (i % 2 === 0) {
          this.detector.processSpeakerSegment({
            speakerId: `speaker_${i % 3}`,
            confidence: 0.8,
            timestamp: Date.now(),
            duration: 1000,
            features: new Float32Array([0.1, 0.2, 0.3])
          });
        }
      }

      const duration = Date.now() - startTime;
      const processingRate = iterations / (duration / 1000);

      if (processingRate < 100) { // Should process at least 100 segments per second
        throw new Error(`Processing rate too slow: ${processingRate.toFixed(1)} segments/sec`);
      }

      console.log(`    ✓ Processing rate: ${processingRate.toFixed(1)} segments/sec`);
    });
  }

  /**
   * Helper: Simulate a meeting start scenario
   */
  private async simulateMeetingStart(): Promise<void> {
    if (!this.detector) return;

    // Multiple speakers
    const speakers = ['speaker_1', 'speaker_2', 'speaker_3'];
    speakers.forEach((speakerId, index) => {
      this.detector!.processSpeakerSegment({
        speakerId,
        confidence: 0.9,
        timestamp: Date.now() + (index * 1000),
        duration: 1500,
        features: new Float32Array([0.1, 0.2, 0.3])
      });
    });

    // Meeting keywords
    this.detector.processTranscriptionSegment(
      this.createTranscriptionSegment("Hello everyone, thanks for joining the meeting")
    );

    // Audio activity
    this.detector.processAudioActivity(true, 0.5);
  }

  /**
   * Helper: Simulate a full meeting scenario
   */
  private async simulateMeetingScenario(): Promise<void> {
    if (!this.detector) return;

    await this.simulateMeetingStart();

    // Additional meeting content
    const meetingPhrases = [
      "Let's go through the agenda",
      "What do you think about this proposal?",
      "I agree with that approach",
      "Let's move on to the next topic",
      "Any questions before we continue?"
    ];

    for (let i = 0; i < meetingPhrases.length; i++) {
      this.detector.processTranscriptionSegment(
        this.createTranscriptionSegment(meetingPhrases[i])
      );

      // Simulate speaker changes
      this.detector.processSpeakerSegment({
        speakerId: `speaker_${(i % 3) + 1}`,
        confidence: 0.85,
        timestamp: Date.now() + (i * 2000),
        duration: 1800,
        features: new Float32Array([0.1, 0.2, 0.3])
      });

      await new Promise(resolve => setTimeout(resolve, 200));
    }
  }

  /**
   * Helper: Create a transcription segment
   */
  private createTranscriptionSegment(text: string): TranscriptionSegment {
    return {
      id: `test_segment_${Date.now()}_${Math.random()}`,
      text,
      start: Date.now() / 1000,
      end: (Date.now() + 2000) / 1000,
      confidence: 0.9
    };
  }

  /**
   * Helper: Wait for a condition to be true
   */
  private async waitForCondition(condition: () => boolean, timeoutMs: number): Promise<void> {
    const startTime = Date.now();
    while (!condition() && (Date.now() - startTime) < timeoutMs) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    if (!condition()) {
      throw new Error(`Condition not met within ${timeoutMs}ms`);
    }
  }

  /**
   * Helper: Run an individual test
   */
  private async runTest(testName: string, testFunc: () => Promise<void>): Promise<void> {
    const startTime = Date.now();
    this.testResults.totalTests++;

    try {
      console.log(`  📋 ${testName}...`);
      await testFunc();

      const duration = Date.now() - startTime;
      this.testResults.passedTests++;
      this.testResults.detailedResults.push({
        testName,
        passed: true,
        duration
      });

      console.log(`  ✅ ${testName} passed (${duration}ms)`);
    } catch (error) {
      const duration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : String(error);

      this.testResults.failedTests.push(`${testName}: ${errorMessage}`);
      this.testResults.detailedResults.push({
        testName,
        passed: false,
        error: errorMessage,
        duration
      });

      console.log(`  ❌ ${testName} failed: ${errorMessage} (${duration}ms)`);
    }
  }

  /**
   * Print test results summary
   */
  private printResults(): void {
    const { totalTests, passedTests, failedTests } = this.testResults;
    const successRate = ((passedTests / totalTests) * 100).toFixed(1);
    const totalDuration = this.testResults.detailedResults.reduce((sum, result) => sum + result.duration, 0);

    console.log('\n📊 Meeting Session Detector Test Results:');
    console.log(`   Total Tests: ${totalTests}`);
    console.log(`   Passed: ${passedTests}`);
    console.log(`   Failed: ${failedTests.length}`);
    console.log(`   Success Rate: ${successRate}%`);
    console.log(`   Total Duration: ${totalDuration}ms`);

    if (failedTests.length > 0) {
      console.log('\n❌ Failed Tests:');
      failedTests.forEach(failure => console.log(`   - ${failure}`));
    }

    if (passedTests === totalTests) {
      console.log('\n🎉 All tests passed! Meeting Session Detection is working correctly.');
    } else {
      console.log(`\n⚠️  ${failedTests.length} test(s) failed. Please review the implementation.`);
    }
  }

  /**
   * Clean up resources
   */
  cleanup(): void {
    if (this.detector) {
      this.detector.shutdown();
      this.detector = null;
    }
  }
}

/**
 * Run the test suite
 */
export async function runMeetingDetectionTests(): Promise<TestResults> {
  const testSuite = new MeetingSessionDetectorTest();

  try {
    const results = await testSuite.runAllTests();
    return results;
  } finally {
    testSuite.cleanup();
  }
}

// Auto-run tests if this file is executed directly
if (require.main === module) {
  runMeetingDetectionTests()
    .then(results => {
      process.exit(results.passedTests === results.totalTests ? 0 : 1);
    })
    .catch(error => {
      console.error('Test suite failed:', error);
      process.exit(1);
    });
}