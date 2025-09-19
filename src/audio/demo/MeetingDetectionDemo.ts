/**
 * Meeting Session Detection Demo (MEET-001)
 * Demonstrates the meeting session detection functionality
 */

import { MeetingSessionDetector, MeetingSession, MeetingDetectionStats } from '../MeetingSessionDetector';
import { TranscriptionSegment } from '../types';
import { SpeakerSegment } from '../SpeakerIdentificationService';

export class MeetingDetectionDemo {
  private detector: MeetingSessionDetector;
  private isRunning = false;
  private currentSession: MeetingSession | null = null;
  private completedSessions: MeetingSession[] = [];

  constructor() {
    // Initialize detector with demo-optimized settings
    this.detector = new MeetingSessionDetector({
      enabled: true,
      minMeetingDuration: 30000, // 30 seconds for demo
      maxSilenceGap: 10000, // 10 seconds for demo
      speakerChangeThreshold: 2,
      keywordWeight: 0.4,
      audioAnalysisWindow: 30000, // 30 seconds
      sessionTimeout: 60000, // 1 minute for demo
      confidenceThreshold: 0.6 // Lower threshold for demo
    });

    this.setupEventHandlers();
    console.log('🎬 Meeting Detection Demo Initialized');
  }

  /**
   * Set up event handlers for demo
   */
  private setupEventHandlers(): void {
    this.detector.on('meeting-session-starting', (session: MeetingSession) => {
      console.log(`🟡 Meeting session starting: ${session.id}`);
      console.log(`   Type: ${session.meetingType}`);
      console.log(`   Confidence: ${Math.round(session.confidence * 100)}%`);
    });

    this.detector.on('meeting-session-started', (session: MeetingSession) => {
      this.currentSession = session;
      console.log(`🟢 Meeting session started: ${session.id}`);
      console.log(`   Participants: ${session.participants.length}`);
      console.log(`   Keywords detected: ${session.keywordsDetected.join(', ')}`);
      this.printSessionMetrics(session);
    });

    this.detector.on('meeting-session-updated', (session: MeetingSession) => {
      this.currentSession = session;
      if (Math.random() < 0.3) { // Print updates occasionally to avoid spam
        console.log(`🔄 Meeting session updated: ${session.participants.length} participants`);
        this.printSessionMetrics(session);
      }
    });

    this.detector.on('meeting-session-ended', (session: MeetingSession) => {
      this.completedSessions.push(session);
      this.currentSession = null;
      console.log(`🔴 Meeting session ended: ${session.id}`);
      console.log(`   Duration: ${Math.round((session.duration || 0) / 1000)}s`);
      console.log(`   Final participants: ${session.participants.length}`);
      console.log(`   Keywords: ${session.keywordsDetected.join(', ')}`);
      this.printSessionMetrics(session);
    });

    this.detector.on('meeting-session-cancelled', (event) => {
      console.log(`❌ Meeting session cancelled: ${event.reason}`);
      console.log(`   Duration: ${Math.round(event.duration / 1000)}s`);
    });

    this.detector.on('stats-updated', (stats: MeetingDetectionStats) => {
      if (Math.random() < 0.1) { // Print stats occasionally
        this.printStats(stats);
      }
    });
  }

  /**
   * Print session metrics
   */
  private printSessionMetrics(session: MeetingSession): void {
    const metrics = session.detectionMetrics;
    console.log(`   📊 Metrics:`);
    console.log(`      Speaker changes: ${metrics.speakerChanges}`);
    console.log(`      Keyword score: ${Math.round(metrics.keywordScore * 100)}%`);
    console.log(`      Audio activity: ${Math.round(metrics.audioActivityRatio * 100)}%`);
    console.log(`      Conversation flow: ${Math.round(metrics.conversationFlow * 100)}%`);
    console.log(`      Overall confidence: ${Math.round(metrics.overallConfidence * 100)}%`);
  }

  /**
   * Print detection statistics
   */
  private printStats(stats: MeetingDetectionStats): void {
    console.log(`📈 Detection Stats:`);
    console.log(`   Total sessions: ${stats.totalSessions}`);
    console.log(`   Average duration: ${Math.round(stats.averageSessionDuration / 1000)}s`);
    console.log(`   Average participants: ${stats.averageParticipants.toFixed(1)}`);
    console.log(`   Detection accuracy: ${Math.round(stats.detectionAccuracy * 100)}%`);
  }

  /**
   * Run casual meeting demo
   */
  async runCasualMeetingDemo(): Promise<void> {
    console.log('\n🎯 Demo 1: Casual Team Meeting');
    console.log('Simulating a casual team check-in meeting...\n');

    const speakers = ['Alice', 'Bob', 'Charlie'];
    const conversation = [
      { speaker: 'Alice', text: "Hey everyone, thanks for joining today's standup" },
      { speaker: 'Bob', text: "Good morning! How's everyone doing?" },
      { speaker: 'Charlie', text: "Morning! Ready to go through our updates" },
      { speaker: 'Alice', text: "Great! Let's start with you Bob, what did you work on yesterday?" },
      { speaker: 'Bob', text: "I finished the user authentication module and started on the API integration" },
      { speaker: 'Charlie', text: "Nice work! I was working on the frontend components" },
      { speaker: 'Alice', text: "Perfect. Any blockers or issues we need to discuss?" },
      { speaker: 'Bob', text: "Actually yes, I'm having some trouble with the database connection" },
      { speaker: 'Charlie', text: "I can help with that, I've seen that issue before" },
      { speaker: 'Alice', text: "Sounds good. Let's sync up after this meeting" },
      { speaker: 'Bob', text: "Thanks! That would be really helpful" },
      { speaker: 'Alice', text: "Alright, anything else we need to cover today?" },
      { speaker: 'Charlie', text: "I think we're good for now" },
      { speaker: 'Alice', text: "Perfect! Thanks everyone, let's wrap up here" }
    ];

    await this.simulateConversation(speakers, conversation, 'informal');
  }

  /**
   * Run formal presentation demo
   */
  async runFormalPresentationDemo(): Promise<void> {
    console.log('\n🎯 Demo 2: Formal Presentation');
    console.log('Simulating a formal project presentation meeting...\n');

    const speakers = ['Presenter', 'Manager', 'Client', 'Developer'];
    const conversation = [
      { speaker: 'Manager', text: "Good morning everyone, welcome to our quarterly review presentation" },
      { speaker: 'Presenter', text: "Thank you for joining. I'll be presenting our project progress today" },
      { speaker: 'Presenter', text: "Let me share my screen to show the slides" },
      { speaker: 'Presenter', text: "As you can see on this chart, we've exceeded our initial targets" },
      { speaker: 'Client', text: "That's impressive! Can you elaborate on the user engagement metrics?" },
      { speaker: 'Presenter', text: "Absolutely. The demo shows a 40% increase in user retention" },
      { speaker: 'Developer', text: "The technical implementation has been very stable" },
      { speaker: 'Manager', text: "What's our next milestone in the project timeline?" },
      { speaker: 'Presenter', text: "The next phase will focus on mobile optimization" },
      { speaker: 'Client', text: "When can we expect the beta release?" },
      { speaker: 'Presenter', text: "Based on our current progress, we're targeting next month" },
      { speaker: 'Manager', text: "Great presentation! Any questions from the team?" },
      { speaker: 'Developer', text: "The roadmap looks solid to me" },
      { speaker: 'Manager', text: "Thank you all for your time. We'll follow up with action items" }
    ];

    await this.simulateConversation(speakers, conversation, 'presentation');
  }

  /**
   * Run brainstorming session demo
   */
  async runBrainstormingDemo(): Promise<void> {
    console.log('\n🎯 Demo 3: Brainstorming Session');
    console.log('Simulating a creative brainstorming meeting...\n');

    const speakers = ['Facilitator', 'Designer', 'Product_Manager', 'Engineer', 'Marketing'];
    const conversation = [
      { speaker: 'Facilitator', text: "Let's begin our brainstorming session for the new feature" },
      { speaker: 'Product_Manager', text: "What do you think about implementing user personalization?" },
      { speaker: 'Designer', text: "I love that idea! We could create custom dashboards" },
      { speaker: 'Engineer', text: "That's technically feasible. We'd need to track user preferences" },
      { speaker: 'Marketing', text: "From a marketing perspective, personalization increases engagement" },
      { speaker: 'Facilitator', text: "Great thoughts! What other features should we consider?" },
      { speaker: 'Designer', text: "How about social sharing capabilities?" },
      { speaker: 'Product_Manager', text: "I agree, that would help with viral growth" },
      { speaker: 'Engineer', text: "We could integrate with popular social platforms" },
      { speaker: 'Marketing', text: "Social features would definitely boost our reach" },
      { speaker: 'Facilitator', text: "Any concerns or challenges with these proposals?" },
      { speaker: 'Engineer', text: "The main challenge would be data privacy compliance" },
      { speaker: 'Product_Manager', text: "We'll need to consider GDPR requirements carefully" },
      { speaker: 'Facilitator', text: "Good point. Let's document these ideas and next steps" }
    ];

    await this.simulateConversation(speakers, conversation, 'discussion');
  }

  /**
   * Simulate a conversation
   */
  private async simulateConversation(
    speakers: string[],
    conversation: Array<{ speaker: string; text: string }>,
    expectedType: string
  ): Promise<void> {
    let timestamp = Date.now();

    for (const line of conversation) {
      // Create transcription segment
      const segment: TranscriptionSegment = {
        id: `demo_${timestamp}_${Math.random()}`,
        text: line.text,
        start: timestamp / 1000,
        end: (timestamp + 3000) / 1000,
        confidence: 0.85 + Math.random() * 0.15
      };

      // Create speaker segment
      const speakerSegment: SpeakerSegment = {
        segmentId: `speaker_${timestamp}`,
        speakerId: line.speaker.toLowerCase().replace(/\s+/g, '_'),
        startTime: timestamp / 1000,
        endTime: (timestamp + 2500) / 1000,
        timestamp,
        duration: 2500,
        confidence: 0.9,
        voiceFeatures: {
          fundamentalFrequency: 100 + Math.random() * 200,
          formants: [500, 1500, 2500, 3500],
          spectralCentroid: 2000,
          spectralRolloff: 4000,
          zeroCrossingRate: 0.1,
          mfcc: new Float32Array([Math.random(), Math.random(), Math.random()]),
          energy: -20,
          voicingProbability: 0.9
        }
      };

      // Process both segments
      this.detector.processTranscriptionSegment(segment);
      this.detector.processSpeakerSegment(speakerSegment);

      // Simulate audio activity
      this.detector.processAudioActivity(true, 0.3 + Math.random() * 0.4);

      console.log(`🎤 ${line.speaker}: "${line.text}"`);

      // Simulate natural speaking pace
      await new Promise(resolve => setTimeout(resolve, 1500 + Math.random() * 1000));
      timestamp = Date.now();
    }

    // Wait a bit for final processing
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Add some silence to potentially end the meeting
    for (let i = 0; i < 5; i++) {
      this.detector.processAudioActivity(false, 0.01);
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    console.log(`\n✅ ${expectedType} meeting simulation completed\n`);
  }

  /**
   * Run quick detection test
   */
  async runQuickDetectionTest(): Promise<void> {
    console.log('\n🎯 Demo 4: Quick Detection Test');
    console.log('Testing rapid meeting detection with key phrases...\n');

    const quickPhrases = [
      "Hello everyone, thanks for joining",
      "Let's go through the agenda",
      "What do you think about this?",
      "I agree with that approach",
      "Let's wrap up the meeting"
    ];

    const speakers = ['speaker_1', 'speaker_2', 'speaker_3'];

    for (let i = 0; i < quickPhrases.length; i++) {
      const speakerId = speakers[i % speakers.length];

      // Transcription
      this.detector.processTranscriptionSegment({
        id: `quick_${i}`,
        text: quickPhrases[i],
        start: Date.now() / 1000,
        end: (Date.now() + 2000) / 1000,
        confidence: 0.9
      });

      // Speaker
      this.detector.processSpeakerSegment({
        segmentId: `quick_speaker_${i}`,
        speakerId,
        startTime: Date.now() / 1000,
        endTime: (Date.now() + 1500) / 1000,
        timestamp: Date.now(),
        duration: 1500,
        confidence: 0.85,
        voiceFeatures: {
          fundamentalFrequency: 100 + Math.random() * 200,
          formants: [500, 1500, 2500, 3500],
          spectralCentroid: 2000,
          spectralRolloff: 4000,
          zeroCrossingRate: 0.1,
          mfcc: new Float32Array([0.1, 0.2, 0.3]),
          energy: -20,
          voicingProbability: 0.9
        }
      });

      // Audio activity
      this.detector.processAudioActivity(true, 0.5);

      console.log(`💬 Quick phrase ${i + 1}: "${quickPhrases[i]}"`);
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    await new Promise(resolve => setTimeout(resolve, 3000));
    console.log('\n✅ Quick detection test completed\n');
  }

  /**
   * Run performance benchmark
   */
  async runPerformanceBenchmark(): Promise<void> {
    console.log('\n🎯 Demo 5: Performance Benchmark');
    console.log('Testing detection performance with high-frequency events...\n');

    const startTime = Date.now();
    const iterations = 500;

    console.log(`Processing ${iterations} segments rapidly...`);

    for (let i = 0; i < iterations; i++) {
      // Rapid transcription processing
      this.detector.processTranscriptionSegment({
        id: `perf_${i}`,
        text: `Performance test segment ${i} with meeting content`,
        start: Date.now() / 1000,
        end: (Date.now() + 1000) / 1000,
        confidence: 0.8
      });

      // Rapid speaker processing
      if (i % 3 === 0) {
        this.detector.processSpeakerSegment({
          segmentId: `perf_speaker_${i}`,
          speakerId: `speaker_${i % 4}`,
          startTime: Date.now() / 1000,
          endTime: (Date.now() + 1000) / 1000,
          timestamp: Date.now(),
          duration: 1000,
          confidence: 0.8,
          voiceFeatures: {
            fundamentalFrequency: 100 + Math.random() * 200,
            formants: [500, 1500, 2500, 3500],
            spectralCentroid: 2000,
            spectralRolloff: 4000,
            zeroCrossingRate: 0.1,
            mfcc: new Float32Array([0.1, 0.2, 0.3]),
            energy: -20,
            voicingProbability: 0.9
          }
        });
      }

      // Rapid audio activity
      this.detector.processAudioActivity(i % 2 === 0, Math.random() * 0.5);
    }

    const duration = Date.now() - startTime;
    const processingRate = iterations / (duration / 1000);

    console.log(`✅ Processed ${iterations} segments in ${duration}ms`);
    console.log(`📊 Processing rate: ${processingRate.toFixed(1)} segments/second`);
    console.log('✅ Performance benchmark completed\n');
  }

  /**
   * Run all demos
   */
  async runAllDemos(): Promise<void> {
    console.log('🚀 Starting Meeting Detection Demo Suite\n');

    try {
      await this.runCasualMeetingDemo();
      await this.runFormalPresentationDemo();
      await this.runBrainstormingDemo();
      await this.runQuickDetectionTest();
      await this.runPerformanceBenchmark();

      this.printDemoSummary();
    } catch (error) {
      console.error('❌ Demo failed:', error);
    }
  }

  /**
   * Print demo summary
   */
  private printDemoSummary(): void {
    console.log('📋 Demo Summary:');
    console.log(`   Completed sessions: ${this.completedSessions.length}`);
    console.log(`   Current session: ${this.currentSession ? 'Active' : 'None'}`);

    if (this.completedSessions.length > 0) {
      const avgDuration = this.completedSessions.reduce((sum, s) => sum + (s.duration || 0), 0) / this.completedSessions.length;
      const avgParticipants = this.completedSessions.reduce((sum, s) => sum + s.participants.length, 0) / this.completedSessions.length;

      console.log(`   Average duration: ${Math.round(avgDuration / 1000)}s`);
      console.log(`   Average participants: ${avgParticipants.toFixed(1)}`);

      console.log('\n   Session Types:');
      const types = this.completedSessions.map(s => s.meetingType);
      const typeCount = types.reduce((acc, type) => {
        acc[type || 'unknown'] = (acc[type || 'unknown'] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      Object.entries(typeCount).forEach(([type, count]) => {
        console.log(`      ${type}: ${count}`);
      });
    }

    const stats = this.detector.getStats();
    console.log(`\n📊 Final Statistics:`);
    console.log(`   Total sessions detected: ${stats.totalSessions}`);
    console.log(`   Detection accuracy: ${Math.round(stats.detectionAccuracy * 100)}%`);

    console.log('\n🎉 Meeting Detection Demo Completed Successfully!');
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    this.detector.shutdown();
    console.log('🧹 Demo cleanup completed');
  }
}

/**
 * Run the demo
 */
export async function runMeetingDetectionDemo(): Promise<void> {
  const demo = new MeetingDetectionDemo();

  try {
    await demo.runAllDemos();
  } finally {
    demo.cleanup();
  }
}

// Auto-run demo if this file is executed directly
if (require.main === module) {
  runMeetingDetectionDemo()
    .then(() => {
      console.log('\n✨ Demo completed successfully!');
      process.exit(0);
    })
    .catch(error => {
      console.error('❌ Demo failed:', error);
      process.exit(1);
    });
}