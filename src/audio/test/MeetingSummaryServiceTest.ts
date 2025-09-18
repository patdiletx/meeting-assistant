/**
 * Meeting Summary Service Test Suite (MEET-003)
 * Comprehensive tests for meeting summary generation functionality
 */

import { MeetingSummaryService, MeetingSummaryConfig, MeetingSummary, SummaryGenerationOptions } from '../MeetingSummaryService';
import { MeetingSession } from '../MeetingSessionDetector';
import { ActionItem } from '../ActionItemExtractor';
import { SpeakerSegment } from '../SpeakerIdentificationService';
import { TranscriptionSegment } from '../types';

describe('MeetingSummaryService', () => {
  let summaryService: MeetingSummaryService;
  let mockSession: MeetingSession;
  let mockSegments: TranscriptionSegment[];
  let mockSpeakerSegments: SpeakerSegment[];
  let mockActionItems: ActionItem[];

  beforeEach(() => {
    const config: Partial<MeetingSummaryConfig> = {
      enabled: true,
      summaryStyle: 'concise',
      includeActionItems: true,
      includeKeyQuotes: true,
      maxSummaryLength: 2000,
      minMeetingDuration: 60000, // 1 minute for testing
      confidenceThreshold: 0.5
    };

    summaryService = new MeetingSummaryService(config);

    // Mock meeting session
    mockSession = {
      id: 'test-session-1',
      startTime: Date.now() - 1800000, // 30 minutes ago
      endTime: Date.now() - 600000, // 10 minutes ago
      duration: 1200000, // 20 minutes
      participants: ['speaker1', 'speaker2', 'speaker3'],
      detectionMetrics: {
        speakerCount: 3,
        speakerChanges: 15,
        keywordScore: 0.8,
        audioActivityRatio: 0.7,
        conversationFlow: 0.6,
        silencePatterns: 0.4,
        overallConfidence: 0.8
      },
      confidence: 0.8,
      status: 'ended',
      segments: [],
      speakerSegments: [],
      keywordsDetected: ['meeting', 'agenda', 'action items', 'next steps'],
      meetingType: 'formal'
    };

    // Mock transcription segments
    mockSegments = [
      {
        id: 'seg1',
        text: 'Hello everyone, thanks for joining our product planning meeting today.',
        start: 0,
        end: 3,
        confidence: 0.9
      },
      {
        id: 'seg2',
        text: 'We need to decide on the roadmap for the next quarter.',
        start: 4,
        end: 7,
        confidence: 0.85
      },
      {
        id: 'seg3',
        text: 'I think we should prioritize the user authentication feature.',
        start: 8,
        end: 12,
        confidence: 0.9
      },
      {
        id: 'seg4',
        text: 'Good point. Can you take the lead on that, Sarah?',
        start: 13,
        end: 16,
        confidence: 0.8
      },
      {
        id: 'seg5',
        text: 'Yes, I will handle the authentication implementation.',
        start: 17,
        end: 20,
        confidence: 0.9
      },
      {
        id: 'seg6',
        text: 'We also need to address the database performance issues.',
        start: 21,
        end: 25,
        confidence: 0.85
      },
      {
        id: 'seg7',
        text: 'That is critical for our user experience.',
        start: 26,
        end: 29,
        confidence: 0.8
      },
      {
        id: 'seg8',
        text: 'Let us schedule a follow-up meeting for next week.',
        start: 30,
        end: 33,
        confidence: 0.9
      },
      {
        id: 'seg9',
        text: 'Thanks everyone. This was a productive discussion.',
        start: 34,
        end: 37,
        confidence: 0.85
      }
    ];

    mockSession.segments = mockSegments;

    // Mock speaker segments
    mockSpeakerSegments = [
      {
        speakerId: 'speaker1',
        timestamp: mockSession.startTime,
        duration: 3000,
        confidence: 0.9,
        features: new Float32Array([1, 2, 3])
      },
      {
        speakerId: 'speaker2',
        timestamp: mockSession.startTime + 4000,
        duration: 4000,
        confidence: 0.85,
        features: new Float32Array([4, 5, 6])
      },
      {
        speakerId: 'speaker3',
        timestamp: mockSession.startTime + 8000,
        duration: 5000,
        confidence: 0.9,
        features: new Float32Array([7, 8, 9])
      }
    ];

    // Mock action items
    mockActionItems = [
      {
        id: 'action1',
        text: 'Implement user authentication feature',
        originalText: 'Can you take the lead on that, Sarah?',
        assignedTo: 'speaker2',
        priority: 'high',
        confidence: 0.85,
        category: 'task',
        status: 'pending',
        sessionId: mockSession.id,
        speakerId: 'speaker1',
        timestamp: mockSession.startTime + 13000,
        context: 'Discussion about authentication feature implementation',
        keywords: ['authentication', 'feature', 'implement'],
        relatedSegments: ['seg4']
      },
      {
        id: 'action2',
        text: 'Address database performance issues',
        originalText: 'We also need to address the database performance issues.',
        priority: 'high',
        confidence: 0.8,
        category: 'task',
        status: 'pending',
        sessionId: mockSession.id,
        speakerId: 'speaker2',
        timestamp: mockSession.startTime + 21000,
        context: 'Discussing critical performance improvements',
        keywords: ['database', 'performance', 'issues'],
        relatedSegments: ['seg6']
      }
    ];
  });

  afterEach(() => {
    summaryService.shutdown();
  });

  describe('Configuration', () => {
    test('should initialize with default configuration', () => {
      const service = new MeetingSummaryService();
      const config = service.getConfig();

      expect(config.enabled).toBe(true);
      expect(config.summaryStyle).toBe('concise');
      expect(config.includeActionItems).toBe(true);
      expect(config.includeKeyQuotes).toBe(true);
      expect(config.maxSummaryLength).toBe(2000);
      expect(config.minMeetingDuration).toBe(300000); // 5 minutes
      expect(config.confidenceThreshold).toBe(0.6);
    });

    test('should update configuration', () => {
      const newConfig = {
        summaryStyle: 'detailed' as const,
        maxSummaryLength: 3000,
        includeActionItems: false
      };

      summaryService.updateConfig(newConfig);
      const config = summaryService.getConfig();

      expect(config.summaryStyle).toBe('detailed');
      expect(config.maxSummaryLength).toBe(3000);
      expect(config.includeActionItems).toBe(false);
    });

    test('should enable/disable service', () => {
      summaryService.setEnabled(false);
      expect(summaryService.getConfig().enabled).toBe(false);

      summaryService.setEnabled(true);
      expect(summaryService.getConfig().enabled).toBe(true);
    });
  });

  describe('Summary Generation', () => {
    test('should generate basic summary successfully', async () => {
      const summary = await summaryService.generateSummary(
        mockSession,
        mockActionItems,
        mockSpeakerSegments
      );

      expect(summary).toBeDefined();
      expect(summary.sessionId).toBe(mockSession.id);
      expect(summary.title).toContain('Meeting');
      expect(summary.overview).toBeTruthy();
      expect(summary.participants).toEqual(mockSession.participants);
      expect(summary.duration).toBe(mockSession.duration);
      expect(summary.confidence).toBeGreaterThan(0);
      expect(summary.sections).toBeInstanceOf(Array);
      expect(summary.topics).toBeInstanceOf(Array);
      expect(summary.decisions).toBeInstanceOf(Array);
      expect(summary.actionItems).toEqual(mockActionItems);
    });

    test('should generate summary with different styles', async () => {
      const styles: Array<MeetingSummaryConfig['summaryStyle']> = [
        'concise', 'detailed', 'bullet_points', 'executive'
      ];

      for (const style of styles) {
        const options: SummaryGenerationOptions = { style };
        const summary = await summaryService.generateSummary(
          mockSession,
          mockActionItems,
          mockSpeakerSegments,
          options
        );

        expect(summary.style).toBe(style);
        expect(summary.overview).toBeTruthy();
      }
    });

    test('should respect include options', async () => {
      const optionsWithoutActionItems: SummaryGenerationOptions = {
        includeActionItems: false,
        includeKeyQuotes: false
      };

      const summary = await summaryService.generateSummary(
        mockSession,
        mockActionItems,
        mockSpeakerSegments,
        optionsWithoutActionItems
      );

      expect(summary.actionItems).toHaveLength(0);
      expect(summary.keyQuotes).toHaveLength(0);
    });

    test('should extract topics from meeting content', async () => {
      const summary = await summaryService.generateSummary(
        mockSession,
        mockActionItems,
        mockSpeakerSegments
      );

      expect(summary.topics.length).toBeGreaterThan(0);

      const topics = summary.topics.map(t => t.topic);
      expect(topics).toContain('product'); // from "product planning meeting"
    });

    test('should extract decisions from meeting content', async () => {
      // Add decision-related segments
      const decisionSegments = [
        ...mockSegments,
        {
          id: 'decision1',
          text: 'We have decided to proceed with the authentication feature.',
          start: 40,
          end: 43,
          confidence: 0.9
        }
      ];

      const sessionWithDecisions = {
        ...mockSession,
        segments: decisionSegments
      };

      const summary = await summaryService.generateSummary(
        sessionWithDecisions,
        mockActionItems,
        mockSpeakerSegments
      );

      expect(summary.decisions.length).toBeGreaterThan(0);
      expect(summary.decisions[0].decision).toContain('authentication');
    });

    test('should extract key quotes from meeting', async () => {
      const summary = await summaryService.generateSummary(
        mockSession,
        mockActionItems,
        mockSpeakerSegments
      );

      expect(summary.keyQuotes.length).toBeGreaterThan(0);

      const quotes = summary.keyQuotes.map(q => q.quote);
      expect(quotes.some(quote => quote.includes('critical'))).toBe(true);
    });

    test('should calculate engagement and productivity scores', async () => {
      const summary = await summaryService.generateSummary(
        mockSession,
        mockActionItems,
        mockSpeakerSegments
      );

      expect(summary.engagementLevel).toBeGreaterThanOrEqual(0);
      expect(summary.engagementLevel).toBeLessThanOrEqual(1);
      expect(summary.productivityScore).toBeGreaterThanOrEqual(0);
      expect(summary.productivityScore).toBeLessThanOrEqual(1);
    });

    test('should assign confidence scores to summary elements', async () => {
      const summary = await summaryService.generateSummary(
        mockSession,
        mockActionItems,
        mockSpeakerSegments
      );

      expect(summary.confidence).toBeGreaterThan(0);
      expect(summary.confidence).toBeLessThanOrEqual(1);

      summary.sections.forEach(section => {
        expect(section.confidence).toBeGreaterThanOrEqual(0);
        expect(section.confidence).toBeLessThanOrEqual(1);
      });

      summary.topics.forEach(topic => {
        expect(topic.confidence).toBeGreaterThanOrEqual(0);
        expect(topic.confidence).toBeLessThanOrEqual(1);
      });
    });

    test('should reject meetings below minimum duration', async () => {
      const shortSession = {
        ...mockSession,
        duration: 30000 // 30 seconds
      };

      await expect(
        summaryService.generateSummary(shortSession, [], [])
      ).rejects.toThrow('too short');
    });

    test('should reject incomplete sessions', async () => {
      const incompleteSession = {
        ...mockSession,
        endTime: undefined,
        duration: undefined
      };

      await expect(
        summaryService.generateSummary(incompleteSession, [], [])
      ).rejects.toThrow('incomplete session');
    });

    test('should respect max length limitation', async () => {
      const options: SummaryGenerationOptions = {
        maxLength: 500
      };

      const summary = await summaryService.generateSummary(
        mockSession,
        mockActionItems,
        mockSpeakerSegments,
        options
      );

      // Word count should be reasonable for the max length
      expect(summary.wordCount).toBeLessThan(150); // Rough estimate for 500 characters
    });
  });

  describe('Summary Management', () => {
    test('should store and retrieve summaries', async () => {
      const summary = await summaryService.generateSummary(
        mockSession,
        mockActionItems,
        mockSpeakerSegments
      );

      const retrieved = summaryService.getSummary(summary.id);
      expect(retrieved).toEqual(summary);

      const allSummaries = summaryService.getAllSummaries();
      expect(allSummaries).toContain(summary);
    });

    test('should get summaries for specific session', async () => {
      const summary = await summaryService.generateSummary(
        mockSession,
        mockActionItems,
        mockSpeakerSegments
      );

      const sessionSummaries = summaryService.getSummariesForSession(mockSession.id);
      expect(sessionSummaries).toContain(summary);

      const otherSessionSummaries = summaryService.getSummariesForSession('other-session');
      expect(otherSessionSummaries).toHaveLength(0);
    });

    test('should get recent summaries', async () => {
      const summary1 = await summaryService.generateSummary(
        mockSession,
        mockActionItems,
        mockSpeakerSegments
      );

      // Wait a bit to ensure different timestamps
      await new Promise(resolve => setTimeout(resolve, 10));

      const session2 = { ...mockSession, id: 'session2' };
      const summary2 = await summaryService.generateSummary(
        session2,
        [],
        []
      );

      const recent = summaryService.getRecentSummaries(5);
      expect(recent).toHaveLength(2);
      expect(recent[0]).toEqual(summary2); // Most recent first
      expect(recent[1]).toEqual(summary1);
    });

    test('should delete summaries', async () => {
      const summary = await summaryService.generateSummary(
        mockSession,
        mockActionItems,
        mockSpeakerSegments
      );

      const deleted = summaryService.deleteSummary(summary.id);
      expect(deleted).toBe(true);

      const retrieved = summaryService.getSummary(summary.id);
      expect(retrieved).toBeUndefined();

      // Try to delete non-existent summary
      const notDeleted = summaryService.deleteSummary('non-existent');
      expect(notDeleted).toBe(false);
    });

    test('should clear all summaries', async () => {
      await summaryService.generateSummary(
        mockSession,
        mockActionItems,
        mockSpeakerSegments
      );

      const session2 = { ...mockSession, id: 'session2' };
      await summaryService.generateSummary(session2, [], []);

      expect(summaryService.getAllSummaries()).toHaveLength(2);

      summaryService.clearSummaries();
      expect(summaryService.getAllSummaries()).toHaveLength(0);
    });
  });

  describe('Export Functionality', () => {
    test('should export summary to text format', async () => {
      const summary = await summaryService.generateSummary(
        mockSession,
        mockActionItems,
        mockSpeakerSegments
      );

      const textExport = summaryService.exportSummaryToText(summary.id);

      expect(textExport).toContain(summary.title);
      expect(textExport).toContain(summary.overview);
      expect(textExport).toContain('Generated:');
      expect(textExport).toContain('Meeting Duration:');
      expect(textExport).toContain('Participants:');
    });

    test('should export summary to JSON format', async () => {
      const summary = await summaryService.generateSummary(
        mockSession,
        mockActionItems,
        mockSpeakerSegments
      );

      const jsonExport = summaryService.exportSummaryToJSON(summary.id);
      const parsedSummary = JSON.parse(jsonExport);

      expect(parsedSummary.id).toBe(summary.id);
      expect(parsedSummary.title).toBe(summary.title);
      expect(parsedSummary.overview).toBe(summary.overview);
      expect(parsedSummary.actionItems).toEqual(summary.actionItems);
    });

    test('should throw error for non-existent summary export', () => {
      expect(() => {
        summaryService.exportSummaryToText('non-existent');
      }).toThrow('Summary not found');

      expect(() => {
        summaryService.exportSummaryToJSON('non-existent');
      }).toThrow('Summary not found');
    });
  });

  describe('Statistics and Feedback', () => {
    test('should track statistics', async () => {
      const initialStats = summaryService.getStats();
      expect(initialStats.totalSummariesGenerated).toBe(0);

      await summaryService.generateSummary(
        mockSession,
        mockActionItems,
        mockSpeakerSegments
      );

      const updatedStats = summaryService.getStats();
      expect(updatedStats.totalSummariesGenerated).toBe(1);
      expect(updatedStats.averageConfidence).toBeGreaterThan(0);
      expect(updatedStats.averageWordCount).toBeGreaterThan(0);
      expect(updatedStats.lastGenerated).toBeGreaterThan(initialStats.lastGenerated);
    });

    test('should handle user feedback', async () => {
      const summary = await summaryService.generateSummary(
        mockSession,
        mockActionItems,
        mockSpeakerSegments
      );

      const initialStats = summaryService.getStats();
      const initialSatisfaction = initialStats.userSatisfactionScore;

      summaryService.provideFeedback(summary.id, 5); // 5-star rating

      const updatedStats = summaryService.getStats();
      expect(updatedStats.userSatisfactionScore).toBeGreaterThanOrEqual(initialSatisfaction);
    });

    test('should update stats by meeting type and style', async () => {
      await summaryService.generateSummary(
        mockSession,
        mockActionItems,
        mockSpeakerSegments
      );

      const stats = summaryService.getStats();
      expect(stats.byMeetingType.get('formal')).toBe(1);
      expect(stats.byStyle.get('concise')).toBe(1);
    });
  });

  describe('Event Handling', () => {
    test('should emit summary-generated event', async () => {
      let emittedSummary: MeetingSummary | null = null;

      summaryService.on('summary-generated', (summary) => {
        emittedSummary = summary;
      });

      const summary = await summaryService.generateSummary(
        mockSession,
        mockActionItems,
        mockSpeakerSegments
      );

      expect(emittedSummary).toEqual(summary);
    });

    test('should emit config-updated event', () => {
      let emittedConfig: any = null;

      summaryService.on('config-updated', (config) => {
        emittedConfig = config;
      });

      const newConfig = { summaryStyle: 'detailed' as const };
      summaryService.updateConfig(newConfig);

      expect(emittedConfig).toMatchObject(newConfig);
    });

    test('should emit enabled-changed event', () => {
      let emittedEnabled: boolean | null = null;

      summaryService.on('enabled-changed', (enabled) => {
        emittedEnabled = enabled;
      });

      summaryService.setEnabled(false);
      expect(emittedEnabled).toBe(false);

      summaryService.setEnabled(true);
      expect(emittedEnabled).toBe(true);
    });

    test('should emit feedback-received event', async () => {
      let emittedFeedback: any = null;

      summaryService.on('feedback-received', (feedback) => {
        emittedFeedback = feedback;
      });

      const summary = await summaryService.generateSummary(
        mockSession,
        mockActionItems,
        mockSpeakerSegments
      );

      summaryService.provideFeedback(summary.id, 4, 'Great summary!');

      expect(emittedFeedback).toBeDefined();
      expect(emittedFeedback.summaryId).toBe(summary.id);
      expect(emittedFeedback.rating).toBe(4);
      expect(emittedFeedback.feedback).toBe('Great summary!');
    });
  });

  describe('Error Handling', () => {
    test('should throw error when service is disabled', async () => {
      summaryService.setEnabled(false);

      await expect(
        summaryService.generateSummary(mockSession, [], [])
      ).rejects.toThrow('disabled');
    });

    test('should handle empty meeting content gracefully', async () => {
      const emptySession = {
        ...mockSession,
        segments: [],
        participants: []
      };

      const summary = await summaryService.generateSummary(
        emptySession,
        [],
        []
      );

      expect(summary).toBeDefined();
      expect(summary.topics).toHaveLength(0);
      expect(summary.decisions).toHaveLength(0);
      expect(summary.keyQuotes).toHaveLength(0);
    });

    test('should handle malformed transcription segments', async () => {
      const malformedSession = {
        ...mockSession,
        segments: [
          {
            id: 'malformed',
            text: '', // Empty text
            start: 0,
            end: 1,
            confidence: 0.5
          }
        ]
      };

      const summary = await summaryService.generateSummary(
        malformedSession,
        [],
        []
      );

      expect(summary).toBeDefined();
      expect(summary.confidence).toBeGreaterThan(0);
    });
  });

  describe('Performance', () => {
    test('should generate summary within reasonable time', async () => {
      const startTime = Date.now();

      await summaryService.generateSummary(
        mockSession,
        mockActionItems,
        mockSpeakerSegments
      );

      const processingTime = Date.now() - startTime;
      expect(processingTime).toBeLessThan(5000); // Should complete within 5 seconds
    });

    test('should handle large meetings efficiently', async () => {
      // Create a large meeting with many segments
      const largeSegments: TranscriptionSegment[] = [];
      for (let i = 0; i < 100; i++) {
        largeSegments.push({
          id: `seg${i}`,
          text: `This is segment number ${i} discussing important topics.`,
          start: i * 2,
          end: (i * 2) + 1.5,
          confidence: 0.8 + Math.random() * 0.2
        });
      }

      const largeSession = {
        ...mockSession,
        segments: largeSegments,
        duration: 3600000 // 1 hour
      };

      const startTime = Date.now();
      const summary = await summaryService.generateSummary(
        largeSession,
        mockActionItems,
        mockSpeakerSegments
      );

      const processingTime = Date.now() - startTime;
      expect(processingTime).toBeLessThan(10000); // Should complete within 10 seconds
      expect(summary).toBeDefined();
      expect(summary.totalSegments).toBe(100);
    });
  });
});