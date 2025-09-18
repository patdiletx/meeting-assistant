/**
 * Meeting Summary Demo Application (MEET-003)
 * Demonstrates the complete meeting summary generation workflow
 */

import { MeetingSummaryService, MeetingSummaryConfig, SummaryGenerationOptions } from '../MeetingSummaryService';
import { MeetingSession } from '../MeetingSessionDetector';
import { ActionItem } from '../ActionItemExtractor';
import { SpeakerSegment } from '../SpeakerIdentificationService';
import { TranscriptionSegment } from '../types';

export class MeetingSummaryDemo {
  private summaryService: MeetingSummaryService;

  constructor() {
    const config: Partial<MeetingSummaryConfig> = {
      enabled: true,
      summaryStyle: 'detailed',
      includeActionItems: true,
      includeKeyQuotes: true,
      includeParticipants: true,
      includeTiming: true,
      includeTopics: true,
      includeSentiment: true,
      maxSummaryLength: 3000,
      minMeetingDuration: 60000, // 1 minute for demo
      confidenceThreshold: 0.6
    };

    this.summaryService = new MeetingSummaryService(config);
    this.setupEventHandlers();
  }

  /**
   * Setup event handlers for the summary service
   */
  private setupEventHandlers(): void {
    this.summaryService.on('summary-generated', (summary) => {
      console.log('\n🎉 Summary Generated Successfully!');
      console.log(`📋 Title: ${summary.title}`);
      console.log(`🆔 ID: ${summary.id}`);
      console.log(`⭐ Confidence: ${(summary.confidence * 100).toFixed(1)}%`);
      console.log(`📊 Word Count: ${summary.wordCount}`);
      console.log(`😊 Sentiment: ${summary.sentimentOverall}`);
    });

    this.summaryService.on('stats-updated', (stats) => {
      console.log('\n📈 Summary Statistics Updated:');
      console.log(`Total Summaries: ${stats.totalSummariesGenerated}`);
      console.log(`Average Confidence: ${(stats.averageConfidence * 100).toFixed(1)}%`);
      console.log(`Average Word Count: ${Math.round(stats.averageWordCount)}`);
    });

    this.summaryService.on('error', (error) => {
      console.error('\n❌ Summary Generation Error:', error.message);
    });
  }

  /**
   * Create a realistic demo meeting session
   */
  private createDemoMeetingSession(): MeetingSession {
    const startTime = Date.now() - 2700000; // 45 minutes ago
    const endTime = Date.now() - 900000; // 15 minutes ago

    const segments: TranscriptionSegment[] = [
      {
        id: 'seg1',
        text: 'Good morning everyone, thank you for joining our quarterly product review meeting.',
        start: 0,
        end: 4,
        confidence: 0.95
      },
      {
        id: 'seg2',
        text: 'Today we\'ll be discussing our progress on the user authentication system and the new dashboard features.',
        start: 5,
        end: 11,
        confidence: 0.92
      },
      {
        id: 'seg3',
        text: 'First, let me share the current status of our authentication implementation.',
        start: 12,
        end: 16,
        confidence: 0.88
      },
      {
        id: 'seg4',
        text: 'We have successfully completed the OAuth integration and the login flow is working well.',
        start: 17,
        end: 22,
        confidence: 0.91
      },
      {
        id: 'seg5',
        text: 'However, we need to address some security vulnerabilities that were identified during the code review.',
        start: 23,
        end: 29,
        confidence: 0.89
      },
      {
        id: 'seg6',
        text: 'Sarah, can you take the lead on fixing these security issues by next Friday?',
        start: 30,
        end: 34,
        confidence: 0.93
      },
      {
        id: 'seg7',
        text: 'Absolutely, I will prioritize the security fixes and have them ready for testing.',
        start: 35,
        end: 40,
        confidence: 0.90
      },
      {
        id: 'seg8',
        text: 'Great! Now, regarding the dashboard, we have received excellent feedback from our beta users.',
        start: 41,
        end: 47,
        confidence: 0.94
      },
      {
        id: 'seg9',
        text: 'The new analytics charts are particularly popular, with a 87% satisfaction rate.',
        start: 48,
        end: 53,
        confidence: 0.86
      },
      {
        id: 'seg10',
        text: 'That\'s fantastic news! What about the performance concerns we discussed last month?',
        start: 54,
        end: 59,
        confidence: 0.88
      },
      {
        id: 'seg11',
        text: 'We have optimized the database queries and reduced the page load time by 40%.',
        start: 60,
        end: 65,
        confidence: 0.92
      },
      {
        id: 'seg12',
        text: 'However, we still need to implement caching for the real-time data updates.',
        start: 66,
        end: 71,
        confidence: 0.87
      },
      {
        id: 'seg13',
        text: 'Mike, could you work on the caching implementation? We need this completed before the public release.',
        start: 72,
        end: 78,
        confidence: 0.91
      },
      {
        id: 'seg14',
        text: 'Sure, I can start working on that immediately. I estimate it will take about two weeks.',
        start: 79,
        end: 84,
        confidence: 0.89
      },
      {
        id: 'seg15',
        text: 'Perfect. We also need to discuss the mobile app integration.',
        start: 85,
        end: 89,
        confidence: 0.93
      },
      {
        id: 'seg16',
        text: 'The mobile team has completed the API integration, but they\'re facing some challenges with the authentication flow.',
        start: 90,
        end: 97,
        confidence: 0.85
      },
      {
        id: 'seg17',
        text: 'Let\'s schedule a dedicated session with the mobile team next week to resolve these issues.',
        start: 98,
        end: 103,
        confidence: 0.90
      },
      {
        id: 'seg18',
        text: 'I think we should also consider implementing push notifications for the mobile app.',
        start: 104,
        end: 109,
        confidence: 0.88
      },
      {
        id: 'seg19',
        text: 'That\'s a great suggestion. Push notifications would significantly improve user engagement.',
        start: 110,
        end: 115,
        confidence: 0.92
      },
      {
        id: 'seg20',
        text: 'Alright, let\'s wrap up. We have made excellent progress this quarter and our next steps are clear.',
        start: 116,
        end: 122,
        confidence: 0.94
      },
      {
        id: 'seg21',
        text: 'Thank you everyone for the productive discussion. Let\'s reconvene next week for the follow-up.',
        start: 123,
        end: 128,
        confidence: 0.91
      }
    ];

    return {
      id: 'demo-session-' + Date.now(),
      startTime,
      endTime,
      duration: endTime - startTime, // 30 minutes
      participants: ['john_pm', 'sarah_dev', 'mike_backend', 'lisa_mobile'],
      detectionMetrics: {
        speakerCount: 4,
        speakerChanges: 18,
        keywordScore: 0.85,
        audioActivityRatio: 0.78,
        conversationFlow: 0.82,
        silencePatterns: 0.45,
        overallConfidence: 0.84
      },
      confidence: 0.84,
      status: 'ended',
      segments,
      speakerSegments: [],
      keywordsDetected: [
        'authentication', 'dashboard', 'security', 'performance', 'mobile',
        'api', 'integration', 'caching', 'notifications', 'beta'
      ],
      meetingType: 'formal'
    };
  }

  /**
   * Create demo speaker segments
   */
  private createDemoSpeakerSegments(session: MeetingSession): SpeakerSegment[] {
    return [
      {
        speakerId: 'john_pm',
        timestamp: session.startTime,
        duration: 4000,
        confidence: 0.95,
        features: new Float32Array([1.2, 0.8, 1.5, 0.9])
      },
      {
        speakerId: 'john_pm',
        timestamp: session.startTime + 5000,
        duration: 6000,
        confidence: 0.92,
        features: new Float32Array([1.1, 0.9, 1.4, 0.8])
      },
      {
        speakerId: 'sarah_dev',
        timestamp: session.startTime + 30000,
        duration: 5000,
        confidence: 0.93,
        features: new Float32Array([0.8, 1.3, 1.1, 1.2])
      },
      {
        speakerId: 'sarah_dev',
        timestamp: session.startTime + 35000,
        duration: 5000,
        confidence: 0.90,
        features: new Float32Array([0.9, 1.2, 1.0, 1.1])
      },
      {
        speakerId: 'mike_backend',
        timestamp: session.startTime + 72000,
        duration: 6000,
        confidence: 0.91,
        features: new Float32Array([1.4, 0.7, 1.3, 0.6])
      },
      {
        speakerId: 'mike_backend',
        timestamp: session.startTime + 79000,
        duration: 5000,
        confidence: 0.89,
        features: new Float32Array([1.3, 0.8, 1.2, 0.7])
      },
      {
        speakerId: 'lisa_mobile',
        timestamp: session.startTime + 90000,
        duration: 7000,
        confidence: 0.85,
        features: new Float32Array([0.6, 1.5, 0.9, 1.4])
      }
    ];
  }

  /**
   * Create demo action items
   */
  private createDemoActionItems(session: MeetingSession): ActionItem[] {
    return [
      {
        id: 'action-1',
        text: 'Fix security vulnerabilities in authentication system',
        originalText: 'Sarah, can you take the lead on fixing these security issues by next Friday?',
        assignedTo: 'sarah_dev',
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Next Friday
        priority: 'urgent',
        confidence: 0.93,
        category: 'task',
        status: 'pending',
        sessionId: session.id,
        speakerId: 'john_pm',
        timestamp: session.startTime + 30000,
        context: 'Discussion about security vulnerabilities found during code review',
        keywords: ['security', 'vulnerabilities', 'authentication'],
        relatedSegments: ['seg6']
      },
      {
        id: 'action-2',
        text: 'Implement caching for real-time data updates',
        originalText: 'Mike, could you work on the caching implementation?',
        assignedTo: 'mike_backend',
        dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // Two weeks
        priority: 'high',
        confidence: 0.91,
        category: 'task',
        status: 'pending',
        sessionId: session.id,
        speakerId: 'john_pm',
        timestamp: session.startTime + 72000,
        context: 'Performance optimization discussion for dashboard',
        keywords: ['caching', 'performance', 'real-time'],
        relatedSegments: ['seg13']
      },
      {
        id: 'action-3',
        text: 'Schedule session with mobile team for authentication flow issues',
        originalText: 'Let\'s schedule a dedicated session with the mobile team next week',
        priority: 'medium',
        confidence: 0.90,
        category: 'follow_up',
        status: 'pending',
        sessionId: session.id,
        speakerId: 'john_pm',
        timestamp: session.startTime + 98000,
        context: 'Mobile app integration challenges discussion',
        keywords: ['mobile', 'authentication', 'session'],
        relatedSegments: ['seg17']
      },
      {
        id: 'action-4',
        text: 'Consider implementing push notifications for mobile app',
        originalText: 'I think we should also consider implementing push notifications',
        priority: 'low',
        confidence: 0.88,
        category: 'decision',
        status: 'pending',
        sessionId: session.id,
        speakerId: 'lisa_mobile',
        timestamp: session.startTime + 104000,
        context: 'Discussion about improving user engagement',
        keywords: ['push', 'notifications', 'mobile', 'engagement'],
        relatedSegments: ['seg18']
      }
    ];
  }

  /**
   * Run the complete demo workflow
   */
  async runDemo(): Promise<void> {
    console.log('🚀 Starting Meeting Summary Demo\n');

    try {
      // Create demo data
      console.log('📊 Creating demo meeting data...');
      const session = this.createDemoMeetingSession();
      const speakerSegments = this.createDemoSpeakerSegments(session);
      const actionItems = this.createDemoActionItems(session);

      console.log(`📅 Meeting Session: ${session.id}`);
      console.log(`⏱️  Duration: ${Math.round(session.duration! / 60000)} minutes`);
      console.log(`👥 Participants: ${session.participants.length}`);
      console.log(`💬 Segments: ${session.segments.length}`);
      console.log(`📝 Action Items: ${actionItems.length}\n`);

      // Test different summary styles
      const styles: Array<MeetingSummaryConfig['summaryStyle']> = [
        'concise', 'detailed', 'bullet_points', 'executive'
      ];

      for (const style of styles) {
        console.log(`\n📋 Generating ${style.toUpperCase()} summary...`);

        const options: SummaryGenerationOptions = {
          style,
          includeActionItems: true,
          includeKeyQuotes: true,
          maxLength: style === 'detailed' ? 4000 : 2000
        };

        const summary = await this.summaryService.generateSummary(
          session,
          actionItems,
          speakerSegments,
          options
        );

        this.displaySummary(summary);

        // Add a small delay between generations
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      // Demonstrate export functionality
      console.log('\n📤 Testing Export Functionality...');
      const summaries = this.summaryService.getAllSummaries();
      if (summaries.length > 0) {
        const summary = summaries[0];

        console.log('\n📄 Text Export Preview:');
        const textExport = this.summaryService.exportSummaryToText(summary.id);
        console.log(textExport.substring(0, 300) + '...\n');

        console.log('💾 JSON Export (metadata only):');
        const jsonExport = this.summaryService.exportSummaryToJSON(summary.id);
        const parsed = JSON.parse(jsonExport);
        console.log({
          id: parsed.id,
          title: parsed.title,
          confidence: parsed.confidence,
          wordCount: parsed.wordCount,
          style: parsed.style,
          sentimentOverall: parsed.sentimentOverall
        });
      }

      // Test feedback system
      console.log('\n⭐ Testing Feedback System...');
      if (summaries.length > 0) {
        this.summaryService.provideFeedback(summaries[0].id, 5, 'Excellent summary!');
        this.summaryService.provideFeedback(summaries[1].id, 4, 'Very good, could be more concise');
      }

      // Display final statistics
      console.log('\n📈 Final Statistics:');
      const stats = this.summaryService.getStats();
      console.log(`Total Summaries Generated: ${stats.totalSummariesGenerated}`);
      console.log(`Average Confidence: ${(stats.averageConfidence * 100).toFixed(1)}%`);
      console.log(`Average Word Count: ${Math.round(stats.averageWordCount)}`);
      console.log(`User Satisfaction: ${(stats.userSatisfactionScore * 100).toFixed(1)}%`);
      console.log(`Processing Time: ${stats.processingLatency}ms`);

      console.log('\n✅ Demo completed successfully!');

    } catch (error) {
      console.error('\n❌ Demo failed:', error);
    } finally {
      this.summaryService.shutdown();
    }
  }

  /**
   * Display a formatted summary
   */
  private displaySummary(summary: any): void {
    console.log('\n' + '='.repeat(60));
    console.log(`📋 ${summary.title}`);
    console.log('='.repeat(60));
    console.log(`🆔 ID: ${summary.id}`);
    console.log(`📅 Generated: ${new Date(summary.generatedAt).toLocaleString()}`);
    console.log(`⭐ Confidence: ${(summary.confidence * 100).toFixed(1)}%`);
    console.log(`📊 Word Count: ${summary.wordCount}`);
    console.log(`😊 Sentiment: ${summary.sentimentOverall}`);
    console.log(`🎨 Style: ${summary.style}`);

    console.log('\n📖 Overview:');
    console.log(summary.overview);

    if (summary.topics.length > 0) {
      console.log('\n💬 Key Topics:');
      summary.topics.slice(0, 3).forEach((topic: any, index: number) => {
        console.log(`${index + 1}. ${topic.topic.charAt(0).toUpperCase() + topic.topic.slice(1)} (${(topic.importance * 100).toFixed(0)}% importance)`);
      });
    }

    if (summary.decisions.length > 0) {
      console.log('\n✅ Key Decisions:');
      summary.decisions.slice(0, 2).forEach((decision: any, index: number) => {
        console.log(`${index + 1}. ${decision.decision}`);
      });
    }

    if (summary.actionItems.length > 0) {
      console.log('\n📝 Action Items:');
      summary.actionItems.slice(0, 3).forEach((item: any, index: number) => {
        const assignee = item.assignedTo ? ` (${item.assignedTo})` : '';
        const due = item.dueDate ? ` - Due: ${new Date(item.dueDate).toLocaleDateString()}` : '';
        console.log(`${index + 1}. ${item.text}${assignee}${due}`);
      });
    }

    if (summary.keyQuotes.length > 0) {
      console.log('\n💬 Key Quote:');
      const quote = summary.keyQuotes[0];
      console.log(`"${quote.quote}" - ${quote.speaker}`);
    }

    console.log('\n📊 Metrics:');
    console.log(`Engagement Level: ${(summary.engagementLevel * 100).toFixed(0)}%`);
    console.log(`Productivity Score: ${(summary.productivityScore * 100).toFixed(0)}%`);
  }
}

// Run the demo if this file is executed directly
if (require.main === module) {
  const demo = new MeetingSummaryDemo();
  demo.runDemo().catch(console.error);
}