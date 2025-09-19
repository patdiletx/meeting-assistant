/**
 * Engagement Metrics Demo Application
 * Demonstrates the engagement metrics functionality with simulated meeting data
 */

import { EngagementMetricsService } from '../EngagementMetricsService';
import { EngagementMetricsIntegration } from '../EngagementMetricsIntegration';
import { MeetingSessionDetector } from '../MeetingSessionDetector';
import { SpeakerIdentificationService } from '../SpeakerIdentificationService';
import { SpeakerSegment } from '../SpeakerIdentificationService';
import { TranscriptionSegment } from '../types';

interface DemoScenario {
  name: string;
  description: string;
  participants: string[];
  duration: number; // milliseconds
  speechPatterns: Array<{
    speakerId: string;
    segments: Array<{
      start: number; // seconds
      duration: number; // seconds
      text?: string;
    }>;
  }>;
}

export class EngagementMetricsDemo {
  private engagementService: EngagementMetricsService;
  private meetingDetector: MeetingSessionDetector;
  private speakerIdentification: SpeakerIdentificationService;
  private integration: EngagementMetricsIntegration;
  private isRunning = false;

  constructor() {
    this.engagementService = new EngagementMetricsService({
      updateInterval: 2000, // 2 second updates for demo
      enableRealTimeTracking: true,
      participationThreshold: 5, // 5 seconds minimum for demo
      minMeetingDuration: 30000 // 30 seconds minimum for demo
    });

    this.meetingDetector = new MeetingSessionDetector({
      minMeetingDuration: 30000,
      confidenceThreshold: 0.5
    });

    this.speakerIdentification = new SpeakerIdentificationService({
      minSegmentDuration: 500
    });

    this.integration = new EngagementMetricsIntegration(
      this.engagementService,
      this.meetingDetector,
      this.speakerIdentification,
      {
        requireMinimumParticipants: 2,
        logEvents: true
      }
    );

    this.setupEventListeners();
  }

  /**
   * Set up event listeners for demo output
   */
  private setupEventListeners(): void {
    // Engagement service events
    this.engagementService.on('meeting-tracking-started', (data) => {
      console.log('\n🎯 Engagement tracking started:', data);
    });

    this.engagementService.on('real-time-engagement-update', (data) => {
      console.log('\n📊 Real-time engagement update:');
      console.log('Current speaker:', data.currentSpeaker);
      console.log('Active speakers:', data.activeSpeakers);
      if (data.speakingDistribution.length > 0) {
        console.log('Speaking distribution:');
        data.speakingDistribution.forEach(speaker => {
          const minutes = speaker.speakingTime / 60000;
          console.log(`  ${speaker.speakerId}: ${minutes.toFixed(1)}min (${speaker.turnCount} turns)`);
        });
      }
    });

    this.engagementService.on('engagement-alert', (alert) => {
      console.log('\n⚠️ Engagement Alert:');
      console.log(`Type: ${alert.type.toUpperCase()}`);
      console.log(`Severity: ${alert.severity}`);
      console.log(`Message: ${alert.message}`);
      console.log(`Recommendation: ${alert.recommendation}`);
    });

    this.engagementService.on('meeting-analysis-completed', (analysis) => {
      console.log('\n✅ Meeting Analysis Completed:');
      console.log('='.repeat(50));
      console.log(`Meeting ID: ${analysis.meetingId}`);
      console.log(`Duration: ${(analysis.meetingDuration / 60000).toFixed(1)} minutes`);
      console.log(`Participants: ${analysis.totalParticipants} (${analysis.activeParticipants} active)`);
      console.log(`Overall Engagement: ${analysis.overallEngagement.toFixed(1)}%`);
      console.log(`Participation Balance: ${(analysis.participationBalance * 100).toFixed(1)}%`);
      console.log(`Conversation Flow: ${(analysis.conversationFlow * 100).toFixed(1)}%`);
      console.log(`Dominance Index: ${(analysis.dominanceIndex * 100).toFixed(1)}%`);
      console.log(`Interaction Density: ${analysis.interactionDensity.toFixed(1)} interactions/minute`);

      console.log('\n👥 Speaker Engagement Levels:');
      analysis.speakerMetrics.forEach((speakerId, metrics) => {
        const minutes = metrics.totalSpeakingTime / 60000;
        console.log(`  ${metrics.speakerName}: ${metrics.engagementLevel.toUpperCase()} (${minutes.toFixed(1)}min, ${metrics.speakingPercentage.toFixed(1)}%)`);
      });

      console.log('\n📊 Engagement Distribution:');
      const dist = analysis.engagementDistribution;
      console.log(`  Dominant: ${dist.dominant}, High: ${dist.high}, Moderate: ${dist.moderate}, Low: ${dist.low}`);

      if (analysis.recommendations.length > 0) {
        console.log('\n💡 Recommendations:');
        analysis.recommendations.forEach((rec, index) => {
          console.log(`  ${index + 1}. ${rec}`);
        });
      }

      console.log('='.repeat(50));
    });

    // Integration events
    this.integration.on('integration-error', (error) => {
      console.log('\n❌ Integration Error:', error);
    });
  }

  /**
   * Run all demo scenarios
   */
  async runAllDemos(): Promise<void> {
    console.log('🎭 Starting Engagement Metrics Demo\n');

    await this.integration.initialize();

    const scenarios = this.getDemoScenarios();

    for (let i = 0; i < scenarios.length; i++) {
      const scenario = scenarios[i];
      console.log(`\n${'='.repeat(60)}`);
      console.log(`🎬 Demo ${i + 1}: ${scenario.name}`);
      console.log(`📝 ${scenario.description}`);
      console.log(`👥 Participants: ${scenario.participants.join(', ')}`);
      console.log(`⏱️ Duration: ${(scenario.duration / 60000).toFixed(1)} minutes`);
      console.log('='.repeat(60));

      await this.runScenario(scenario);

      if (i < scenarios.length - 1) {
        console.log('\n⏸️ Waiting 3 seconds before next demo...');
        await this.sleep(3000);
      }
    }

    console.log('\n🎉 All demos completed!');
  }

  /**
   * Run a specific demo scenario
   */
  async runScenario(scenario: DemoScenario): Promise<void> {
    this.isRunning = true;

    try {
      // Create mock meeting session
      const meetingSession = {
        id: `demo_meeting_${Date.now()}`,
        startTime: Date.now(),
        participants: scenario.participants,
        detectionMetrics: {
          speakerCount: scenario.participants.length,
          speakerChanges: 15,
          keywordScore: 0.8,
          audioActivityRatio: 0.7,
          conversationFlow: 0.6,
          silencePatterns: 0.4,
          overallConfidence: 0.8
        },
        confidence: 0.8,
        status: 'active' as const,
        segments: [],
        speakerSegments: [],
        keywordsDetected: ['meeting', 'discussion', 'agenda'],
        meetingType: 'discussion' as const
      };

      // Start tracking
      this.engagementService.startMeetingTracking(meetingSession);

      // Simulate the meeting
      const startTime = Date.now();
      await this.simulateMeetingFromScenario(scenario, startTime);

      // End the meeting
      (meetingSession as any).duration = scenario.duration;
      (meetingSession as any).endTime = startTime + scenario.duration;
      (meetingSession as any).status = 'ended';

      this.engagementService.endMeetingTracking(meetingSession);

      // Wait a moment for any final processing
      await this.sleep(1000);

    } catch (error) {
      console.error('❌ Error running scenario:', error);
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Simulate meeting from scenario data
   */
  private async simulateMeetingFromScenario(scenario: DemoScenario, startTime: number): Promise<void> {
    // Create timeline of all speech events
    const events: Array<{
      time: number;
      speakerId: string;
      duration: number;
      text?: string;
    }> = [];

    scenario.speechPatterns.forEach(pattern => {
      pattern.segments.forEach(segment => {
        events.push({
          time: segment.start * 1000, // Convert to milliseconds
          speakerId: pattern.speakerId,
          duration: segment.duration * 1000,
          text: segment.text
        });
      });
    });

    // Sort events by time
    events.sort((a, b) => a.time - b.time);

    console.log(`\n🎪 Simulating ${events.length} speech events...`);

    // Process events with realistic timing
    for (const event of events) {
      if (!this.isRunning) break;

      // Wait until it's time for this event
      const eventTime = startTime + event.time;
      const waitTime = eventTime - Date.now();

      if (waitTime > 0) {
        await this.sleep(Math.min(waitTime, 2000)); // Max 2 second wait for demo speed
      }

      // Create speaker segment
      const speakerSegment = this.createMockSpeakerSegment(
        event.speakerId,
        event.time / 1000, // Convert back to seconds
        event.duration,
        0.8 + Math.random() * 0.2
      );

      // Process speaker segment
      this.engagementService.processSpeakerSegment(speakerSegment);

      // Process transcription if available
      if (event.text) {
        const transcription = this.createMockTranscription(
          event.text,
          event.time / 1000,
          event.duration
        );
        this.engagementService.processTranscriptionSegment(transcription);
      }

      console.log(`🗣️ ${event.speakerId}: ${(event.duration / 1000).toFixed(1)}s${event.text ? ` - "${event.text.substring(0, 30)}..."` : ''}`);
    }
  }

  /**
   * Create mock speaker segment
   */
  private createMockSpeakerSegment(
    speakerId: string,
    startTime: number,
    duration: number,
    confidence: number
  ): SpeakerSegment {
    return {
      segmentId: `segment_${Date.now()}_${Math.random()}`,
      speakerId,
      startTime,
      endTime: startTime + duration / 1000,
      timestamp: startTime,
      duration: duration / 1000,
      confidence,
      voiceFeatures: {
        fundamentalFrequency: 100 + Math.random() * 200,
        formants: [500, 1500, 2500, 3500],
        spectralCentroid: 2000 + Math.random() * 1000,
        spectralRolloff: 4000 + Math.random() * 1000,
        zeroCrossingRate: 0.05 + Math.random() * 0.1,
        mfcc: new Float32Array(Array(13).fill(0).map(() => Math.random() * 2 - 1)),
        energy: -30 + Math.random() * 20,
        voicingProbability: 0.7 + Math.random() * 0.3
      }
    };
  }

  /**
   * Create mock transcription segment
   */
  private createMockTranscription(
    text: string,
    start: number,
    duration: number
  ): TranscriptionSegment {
    return {
      id: `transcription_${Date.now()}`,
      text,
      start,
      end: start + duration / 1000,
      confidence: 0.9
    };
  }

  /**
   * Get demo scenarios
   */
  private getDemoScenarios(): DemoScenario[] {
    return [
      {
        name: 'Balanced Team Discussion',
        description: 'A well-balanced meeting where all participants contribute equally',
        participants: ['alice', 'bob', 'charlie'],
        duration: 120000, // 2 minutes
        speechPatterns: [
          {
            speakerId: 'alice',
            segments: [
              { start: 5, duration: 15, text: 'Good morning everyone! Let\'s start with our agenda for today. I think we should discuss the project timeline first.' },
              { start: 45, duration: 12, text: 'That\'s a great point Bob. I agree we should prioritize the user interface improvements.' },
              { start: 85, duration: 10, text: 'Thank you both for your input. Let\'s wrap up and schedule our next meeting.' }
            ]
          },
          {
            speakerId: 'bob',
            segments: [
              { start: 25, duration: 18, text: 'Thanks Alice. I\'ve been working on the backend integration and I think we need to consider the API limitations.' },
              { start: 65, duration: 15, text: 'Charlie makes a good point about testing. We should allocate more time for quality assurance.' }
            ]
          },
          {
            speakerId: 'charlie',
            segments: [
              { start: 20, duration: 8, text: 'I have the latest test results if you\'d like to review them.' },
              { start: 50, duration: 12, text: 'Before we move forward, I think we should address the testing strategy. We found several edge cases.' },
              { start: 90, duration: 8, text: 'Sounds good! I\'ll prepare the test plan for next time.' }
            ]
          }
        ]
      },
      {
        name: 'Dominant Speaker Scenario',
        description: 'A meeting where one participant dominates the conversation',
        participants: ['manager', 'dev1', 'dev2'],
        duration: 180000, // 3 minutes
        speechPatterns: [
          {
            speakerId: 'manager',
            segments: [
              { start: 5, duration: 25, text: 'Welcome to our weekly sync. I want to go through all the major updates and changes for this sprint.' },
              { start: 35, duration: 30, text: 'Let me explain the new requirements from the client. They want significant changes to the user flow and design.' },
              { start: 70, duration: 20, text: 'I understand there are concerns but we need to deliver this by the deadline. Let me break down the priorities.' },
              { start: 95, duration: 25, text: 'Here\'s what I need from each of you this week. Make sure to update the task board daily and send me progress reports.' },
              { start: 135, duration: 30, text: 'Any questions about the new timeline? Remember we have the client presentation next Friday so everything needs to be perfect.' }
            ]
          },
          {
            speakerId: 'dev1',
            segments: [
              { start: 120, duration: 6, text: 'I have a question about the database changes...' },
              { start: 170, duration: 4, text: 'Okay, understood.' }
            ]
          },
          {
            speakerId: 'dev2',
            segments: [
              { start: 32, duration: 3, text: 'Wait, but—' },
              { start: 175, duration: 5, text: 'Got it, thanks.' }
            ]
          }
        ]
      },
      {
        name: 'Low Participation Meeting',
        description: 'A meeting where some participants barely speak',
        participants: ['presenter', 'attendee1', 'attendee2', 'attendee3'],
        duration: 150000, // 2.5 minutes
        speechPatterns: [
          {
            speakerId: 'presenter',
            segments: [
              { start: 5, duration: 40, text: 'Today I\'ll be presenting our quarterly results and the roadmap for next quarter. Let me start with the key metrics.' },
              { start: 50, duration: 35, text: 'As you can see from these charts, we\'ve exceeded our targets in most areas. The user engagement is up 25% from last quarter.' },
              { start: 90, duration: 30, text: 'Moving forward, our focus will be on mobile optimization and expanding to new markets. Here are the specific initiatives.' },
              { start: 125, duration: 20, text: 'That concludes the presentation. Are there any questions or feedback you\'d like to share?' }
            ]
          },
          {
            speakerId: 'attendee1',
            segments: [
              { start: 48, duration: 2, text: 'This looks great!' },
              { start: 147, duration: 3, text: 'No questions from me.' }
            ]
          },
          {
            speakerId: 'attendee2',
            segments: [
              { start: 122, duration: 2, text: 'Very impressive numbers.' }
            ]
          },
          {
            speakerId: 'attendee3',
            segments: [
              { start: 87, duration: 1, text: 'Mm-hmm.' }
            ]
          }
        ]
      },
      {
        name: 'Rapid-Fire Brainstorming',
        description: 'An interactive brainstorming session with frequent speaker changes',
        participants: ['facilitator', 'creative1', 'creative2', 'creative3'],
        duration: 180000, // 3 minutes
        speechPatterns: [
          {
            speakerId: 'facilitator',
            segments: [
              { start: 2, duration: 8, text: 'Let\'s brainstorm ideas for the marketing campaign. All ideas welcome!' },
              { start: 30, duration: 3, text: 'Great idea! What else?' },
              { start: 60, duration: 4, text: 'I love that concept. Keep them coming!' },
              { start: 90, duration: 5, text: 'Excellent! Any thoughts on the visual elements?' },
              { start: 120, duration: 6, text: 'These are all fantastic. Let\'s prioritize the top three.' },
              { start: 150, duration: 8, text: 'Perfect! I think we have a solid foundation for the campaign.' }
            ]
          },
          {
            speakerId: 'creative1',
            segments: [
              { start: 12, duration: 8, text: 'What about a social media challenge with user-generated content?' },
              { start: 35, duration: 6, text: 'We could partner with influencers in our target demographic.' },
              { start: 70, duration: 5, text: 'Bright colors, maybe neon themes to appeal to younger audiences.' },
              { start: 105, duration: 7, text: 'Video content performs really well, especially short-form videos.' },
              { start: 140, duration: 4, text: 'I vote for the influencer partnership.' }
            ]
          },
          {
            speakerId: 'creative2',
            segments: [
              { start: 22, duration: 6, text: 'Email marketing with personalized recommendations!' },
              { start: 45, duration: 8, text: 'What if we create an interactive quiz to engage users?' },
              { start: 80, duration: 7, text: 'Minimalist design might work better for our brand image.' },
              { start: 115, duration: 5, text: 'Podcasts are trending too. Maybe sponsored content?' },
              { start: 130, duration: 6, text: 'The quiz idea has potential for viral sharing.' }
            ]
          },
          {
            speakerId: 'creative3',
            segments: [
              { start: 18, duration: 4, text: 'Gamification elements!' },
              { start: 40, duration: 3, text: 'Or augmented reality features!' },
              { start: 55, duration: 4, text: 'Cross-platform integration!' },
              { start: 75, duration: 3, text: 'Retro aesthetic could be unique!' },
              { start: 100, duration: 4, text: 'Live streaming events!' },
              { start: 125, duration: 3, text: 'Community building focus!' },
              { start: 145, duration: 4, text: 'All three ideas work together!' }
            ]
          }
        ]
      },
      {
        name: 'Interrupted Conversation',
        description: 'A meeting with frequent interruptions and overlapping speech',
        participants: ['speaker1', 'speaker2', 'speaker3'],
        duration: 120000, // 2 minutes
        speechPatterns: [
          {
            speakerId: 'speaker1',
            segments: [
              { start: 5, duration: 8, text: 'I think we should consider the budget implications of—' },
              { start: 25, duration: 4, text: 'But that\'s exactly what I—' },
              { start: 45, duration: 6, text: 'If you let me finish, I was saying—' },
              { start: 65, duration: 10, text: 'The budget analysis shows we need to reduce costs by at least—' },
              { start: 85, duration: 3, text: 'No, that\'s not—' },
              { start: 105, duration: 8, text: 'Can everyone please let me complete my thought?' }
            ]
          },
          {
            speakerId: 'speaker2',
            segments: [
              { start: 12, duration: 7, text: 'Wait, did you include the quarterly adjustments?' },
              { start: 30, duration: 8, text: 'The numbers don\'t add up if we exclude overhead costs.' },
              { start: 52, duration: 6, text: 'I disagree with that assumption completely.' },
              { start: 75, duration: 5, text: 'Twenty percent, not fifteen!' },
              { start: 95, duration: 4, text: 'That\'s still too high!' }
            ]
          },
          {
            speakerId: 'speaker3',
            segments: [
              { start: 20, duration: 3, text: 'Actually, I—' },
              { start: 40, duration: 4, text: 'Can I just say—' },
              { start: 60, duration: 3, text: 'Fifteen percent!' },
              { start: 90, duration: 3, text: 'Excuse me—' },
              { start: 115, duration: 5, text: 'Maybe we should table this discussion.' }
            ]
          }
        ]
      }
    ];
  }

  /**
   * Sleep utility
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Stop the demo
   */
  stop(): void {
    this.isRunning = false;
  }

  /**
   * Get service statistics
   */
  getStats() {
    return {
      engagement: this.engagementService.getStats(),
      integration: this.integration.getStats()
    };
  }
}

// Export for running the demo
export const runEngagementMetricsDemo = async (): Promise<void> => {
  const demo = new EngagementMetricsDemo();
  await demo.runAllDemos();
};

// Command line interface
if (require.main === module) {
  runEngagementMetricsDemo().catch(console.error);
}