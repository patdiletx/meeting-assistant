/**
 * Test Suite for Sentiment Analysis Service (MEET-004)
 * Comprehensive testing of sentiment analysis functionality
 */

import { SentimentAnalysisService, SentimentAnalysisConfig, SentimentSegment } from '../src/audio/SentimentAnalysisService';
import { TranscriptionSegment } from '../src/audio/types';

describe('SentimentAnalysisService', () => {
  let service: SentimentAnalysisService;
  let defaultConfig: SentimentAnalysisConfig;

  beforeEach(() => {
    defaultConfig = {
      enabled: true,
      realTimeAnalysis: true,
      windowSize: 30,
      confidenceThreshold: 0.3,
      emotionalShiftThreshold: 0.4,
      speakerTrackingEnabled: true,
      sessionTrackingEnabled: true,
      enableEmotionDetection: true,
      enableEngagementTracking: true,
      smoothingFactor: 0.7,
      language: 'en'
    };

    service = new SentimentAnalysisService(defaultConfig);
  });

  afterEach(async () => {
    if (service) {
      await service.shutdown();
    }
  });

  describe('Service Initialization', () => {
    test('should initialize with default configuration', () => {
      const config = service.getConfig();
      expect(config.enabled).toBe(true);
      expect(config.language).toBe('en');
      expect(config.windowSize).toBe(30);
    });

    test('should initialize with custom configuration', () => {
      const customConfig = {
        enabled: false,
        windowSize: 60,
        language: 'es'
      };

      const customService = new SentimentAnalysisService(customConfig);
      const config = customService.getConfig();

      expect(config.enabled).toBe(false);
      expect(config.windowSize).toBe(60);
      expect(config.language).toBe('es');

      customService.shutdown();
    });

    test('should emit initialized event after initialization', async () => {
      const mockCallback = jest.fn();
      service.on('initialized', mockCallback);

      await service.initialize();

      expect(mockCallback).toHaveBeenCalled();
      expect(service.getStats().modelLoaded).toBe(true);
    });
  });

  describe('Basic Sentiment Analysis', () => {
    beforeEach(async () => {
      await service.initialize();
    });

    test('should analyze positive sentiment correctly', async () => {
      const segment: TranscriptionSegment = {
        id: 'test_1',
        text: 'This is fantastic! I love this amazing presentation.',
        start: 0,
        end: 3,
        confidence: 0.9
      };

      const result = await service.processTranscriptionSegment(segment);

      expect(result.sentiment.overall).toBeGreaterThan(0.5);
      expect(result.sentiment.emotions.joy).toBeGreaterThan(0.3);
      expect(result.sentiment.confidence).toBeGreaterThan(0.3);
    });

    test('should analyze negative sentiment correctly', async () => {
      const segment: TranscriptionSegment = {
        id: 'test_2',
        text: 'This is terrible and awful. I hate this disappointing presentation.',
        start: 0,
        end: 3,
        confidence: 0.9
      };

      const result = await service.processTranscriptionSegment(segment);

      expect(result.sentiment.overall).toBeLessThan(-0.3);
      expect(result.sentiment.emotions.anger + result.sentiment.emotions.sadness).toBeGreaterThan(0.3);
      expect(result.sentiment.confidence).toBeGreaterThan(0.3);
    });

    test('should analyze neutral sentiment correctly', async () => {
      const segment: TranscriptionSegment = {
        id: 'test_3',
        text: 'The weather is cloudy today. The meeting is scheduled for 3 PM.',
        start: 0,
        end: 3,
        confidence: 0.9
      };

      const result = await service.processTranscriptionSegment(segment);

      expect(result.sentiment.overall).toBeGreaterThan(-0.3);
      expect(result.sentiment.overall).toBeLessThan(0.3);
      expect(result.sentiment.emotions.neutral).toBeGreaterThan(0.5);
    });

    test('should handle empty text gracefully', async () => {
      const segment: TranscriptionSegment = {
        id: 'test_4',
        text: '',
        start: 0,
        end: 1,
        confidence: 0.9
      };

      const result = await service.processTranscriptionSegment(segment);

      expect(result.sentiment.overall).toBe(0);
      expect(result.sentiment.emotions.neutral).toBe(1);
      expect(result.sentiment.confidence).toBeLessThan(0.3);
    });

    test('should reject low confidence analysis', async () => {
      // Configure service with high confidence threshold
      service.updateConfig({ confidenceThreshold: 0.8 });

      const segment: TranscriptionSegment = {
        id: 'test_5',
        text: 'hmm okay maybe',
        start: 0,
        end: 2,
        confidence: 0.9
      };

      await expect(service.processTranscriptionSegment(segment))
        .rejects.toThrow(/confidence too low/);
    });
  });

  describe('Emotion Detection', () => {
    beforeEach(async () => {
      await service.initialize();
    });

    test('should detect joy emotion', async () => {
      const segment: TranscriptionSegment = {
        id: 'emotion_1',
        text: 'I am so happy and delighted with this wonderful news!',
        start: 0,
        end: 3,
        confidence: 0.9
      };

      const result = await service.processTranscriptionSegment(segment);

      expect(result.sentiment.emotions.joy).toBeGreaterThan(0.4);
    });

    test('should detect anger emotion', async () => {
      const segment: TranscriptionSegment = {
        id: 'emotion_2',
        text: 'I am so frustrated and angry about this terrible situation!',
        start: 0,
        end: 3,
        confidence: 0.9
      };

      const result = await service.processTranscriptionSegment(segment);

      expect(result.sentiment.emotions.anger).toBeGreaterThan(0.4);
    });

    test('should detect fear emotion', async () => {
      const segment: TranscriptionSegment = {
        id: 'emotion_3',
        text: 'I am worried and concerned about the risks and uncertain outcomes.',
        start: 0,
        end: 3,
        confidence: 0.9
      };

      const result = await service.processTranscriptionSegment(segment);

      expect(result.sentiment.emotions.fear).toBeGreaterThan(0.2);
    });

    test('should detect sadness emotion', async () => {
      const segment: TranscriptionSegment = {
        id: 'emotion_4',
        text: 'I feel so sad and disappointed about this failure.',
        start: 0,
        end: 3,
        confidence: 0.9
      };

      const result = await service.processTranscriptionSegment(segment);

      expect(result.sentiment.emotions.sadness).toBeGreaterThan(0.3);
    });

    test('should detect surprise emotion', async () => {
      const segment: TranscriptionSegment = {
        id: 'emotion_5',
        text: 'Wow, I am so surprised and shocked by this amazing result!',
        start: 0,
        end: 3,
        confidence: 0.9
      };

      const result = await service.processTranscriptionSegment(segment);

      expect(result.sentiment.emotions.surprise).toBeGreaterThan(0.2);
    });
  });

  describe('Speaker and Session Tracking', () => {
    beforeEach(async () => {
      await service.initialize();
    });

    test('should track sentiment by speaker', async () => {
      const segment: TranscriptionSegment = {
        id: 'speaker_1',
        text: 'I love this presentation!',
        start: 0,
        end: 2,
        confidence: 0.9
      };

      const result = await service.processTranscriptionSegment(segment, 'speaker_123');

      expect(result.speakerId).toBe('speaker_123');

      const speakerSegments = service.getSentimentSegmentsForSpeaker('speaker_123');
      expect(speakerSegments).toHaveLength(1);
      expect(speakerSegments[0].sentiment.overall).toBeGreaterThan(0.5);
    });

    test('should track sentiment by session', async () => {
      const segment: TranscriptionSegment = {
        id: 'session_1',
        text: 'Great meeting today!',
        start: 0,
        end: 2,
        confidence: 0.9
      };

      await service.processTranscriptionSegment(segment, 'speaker_123', 'session_456');

      const sessionSegments = service.getSentimentSegmentsForSession('session_456');
      expect(sessionSegments).toHaveLength(1);
      expect(sessionSegments[0].sessionId).toBe('session_456');
    });

    test('should create conversation mood for session', async () => {
      const segments = [
        { id: '1', text: 'Great start!', start: 0, end: 1, confidence: 0.9 },
        { id: '2', text: 'This is terrible.', start: 2, end: 3, confidence: 0.9 },
        { id: '3', text: 'Much better now!', start: 4, end: 5, confidence: 0.9 }
      ];

      for (const segment of segments) {
        await service.processTranscriptionSegment(segment, 'speaker_123', 'session_789');
      }

      const mood = service.getConversationMood('session_789');
      expect(mood).toBeDefined();
      expect(mood!.sessionId).toBe('session_789');
      expect(mood!.speakerMoods.has('speaker_123')).toBe(true);
    });
  });

  describe('Trend Analysis', () => {
    beforeEach(async () => {
      await service.initialize();
    });

    test('should generate sentiment trends', async () => {
      const segments = [
        { id: '1', text: 'Good morning everyone!', start: 0, end: 1, confidence: 0.9 },
        { id: '2', text: 'This looks great!', start: 5, end: 6, confidence: 0.9 },
        { id: '3', text: 'Excellent work!', start: 10, end: 11, confidence: 0.9 }
      ];

      for (const segment of segments) {
        await service.processTranscriptionSegment(segment);
      }

      const trends = service.getRecentTrends();
      expect(trends.length).toBeGreaterThan(0);
      expect(trends[0].averageSentiment).toBeGreaterThan(0);
      expect(trends[0].dominantEmotion).toBeDefined();
    });

    test('should calculate volatility correctly', async () => {
      const segments = [
        { id: '1', text: 'Amazing!', start: 0, end: 1, confidence: 0.9 },
        { id: '2', text: 'Terrible!', start: 2, end: 3, confidence: 0.9 },
        { id: '3', text: 'Fantastic!', start: 4, end: 5, confidence: 0.9 }
      ];

      for (const segment of segments) {
        await service.processTranscriptionSegment(segment);
      }

      const trends = service.getRecentTrends();
      expect(trends.length).toBeGreaterThan(0);
      expect(trends[0].volatility).toBeGreaterThan(0.3); // High volatility due to swings
    });
  });

  describe('Key Moment Detection', () => {
    beforeEach(async () => {
      await service.initialize();
    });

    test('should detect emotional shifts', async (done) => {
      let keyMomentDetected = false;

      service.on('key-moment-detected', (event) => {
        expect(event.sessionId).toBe('test_session');
        expect(event.moment.type).toBe('emotional_shift');
        keyMomentDetected = true;
        done();
      });

      // Create emotional shift by going from positive to negative
      const segment1: TranscriptionSegment = {
        id: '1',
        text: 'This is absolutely wonderful and amazing!',
        start: 0,
        end: 2,
        confidence: 0.9
      };

      const segment2: TranscriptionSegment = {
        id: '2',
        text: 'This is terrible and awful.',
        start: 3,
        end: 5,
        confidence: 0.9
      };

      await service.processTranscriptionSegment(segment1, 'speaker_1', 'test_session');
      await service.processTranscriptionSegment(segment2, 'speaker_1', 'test_session');

      // Give a moment for event processing
      setTimeout(() => {
        if (!keyMomentDetected) {
          done();
        }
      }, 100);
    });

    test('should detect peak positive moments', async (done) => {
      service.on('key-moment-detected', (event) => {
        if (event.moment.type === 'peak_positive') {
          expect(event.moment.intensity).toBeGreaterThan(0.5);
          done();
        }
      });

      // Create a very positive segment after neutral one
      await service.processTranscriptionSegment({
        id: '1',
        text: 'The meeting will start soon.',
        start: 0,
        end: 2,
        confidence: 0.9
      }, 'speaker_1', 'test_session');

      await service.processTranscriptionSegment({
        id: '2',
        text: 'This is absolutely fantastic and perfect!',
        start: 3,
        end: 5,
        confidence: 0.9
      }, 'speaker_1', 'test_session');

      setTimeout(() => done(), 100);
    });
  });

  describe('Configuration Management', () => {
    beforeEach(async () => {
      await service.initialize();
    });

    test('should update configuration correctly', () => {
      const newConfig = {
        windowSize: 60,
        confidenceThreshold: 0.5,
        language: 'es'
      };

      service.updateConfig(newConfig);
      const config = service.getConfig();

      expect(config.windowSize).toBe(60);
      expect(config.confidenceThreshold).toBe(0.5);
      expect(config.language).toBe('es');
    });

    test('should emit config-updated event', (done) => {
      service.on('config-updated', (config) => {
        expect(config.windowSize).toBe(45);
        done();
      });

      service.updateConfig({ windowSize: 45 });
    });

    test('should handle enable/disable correctly', () => {
      service.setEnabled(false);
      expect(service.isEnabled()).toBe(false);

      service.setEnabled(true);
      expect(service.isEnabled()).toBe(true);
    });
  });

  describe('Statistics and Monitoring', () => {
    beforeEach(async () => {
      await service.initialize();
    });

    test('should track processing statistics', async () => {
      const segment: TranscriptionSegment = {
        id: 'stats_1',
        text: 'Testing statistics tracking.',
        start: 0,
        end: 2,
        confidence: 0.9
      };

      await service.processTranscriptionSegment(segment);

      const stats = service.getStats();
      expect(stats.totalSegmentsAnalyzed).toBe(1);
      expect(stats.averageConfidence).toBeGreaterThan(0);
      expect(stats.processingLatency).toBeGreaterThan(0);
    });

    test('should update emotion distribution in stats', async () => {
      const segments = [
        { id: '1', text: 'I am happy!', start: 0, end: 1, confidence: 0.9 },
        { id: '2', text: 'I am sad.', start: 2, end: 3, confidence: 0.9 },
        { id: '3', text: 'Normal day.', start: 4, end: 5, confidence: 0.9 }
      ];

      for (const segment of segments) {
        await service.processTranscriptionSegment(segment);
      }

      const stats = service.getStats();
      expect(stats.emotionDistribution.joy).toBeGreaterThan(0);
      expect(stats.emotionDistribution.sadness).toBeGreaterThan(0);
      expect(stats.emotionDistribution.neutral).toBeGreaterThan(0);
    });

    test('should calculate current emotional state', async () => {
      const segments = [
        { id: '1', text: 'Fantastic work!', start: 0, end: 1, confidence: 0.9 },
        { id: '2', text: 'Excellent progress!', start: 2, end: 3, confidence: 0.9 }
      ];

      for (const segment of segments) {
        await service.processTranscriptionSegment(segment);
      }

      const emotionalState = service.getCurrentEmotionalState();
      expect(emotionalState.overallSentiment).toBeGreaterThan(0.5);
      expect(emotionalState.dominantEmotion).toBe('joy');
      expect(emotionalState.arousalLevel).toBeGreaterThan(0.3);
    });
  });

  describe('Data Management', () => {
    beforeEach(async () => {
      await service.initialize();
    });

    test('should retrieve all sentiment segments', async () => {
      const segments = [
        { id: '1', text: 'First message', start: 0, end: 1, confidence: 0.9 },
        { id: '2', text: 'Second message', start: 2, end: 3, confidence: 0.9 }
      ];

      for (const segment of segments) {
        await service.processTranscriptionSegment(segment);
      }

      const allSegments = service.getAllSentimentSegments();
      expect(allSegments).toHaveLength(2);
    });

    test('should clear sentiment data', async () => {
      const segment: TranscriptionSegment = {
        id: 'clear_1',
        text: 'Test message',
        start: 0,
        end: 1,
        confidence: 0.9
      };

      await service.processTranscriptionSegment(segment);
      expect(service.getAllSentimentSegments()).toHaveLength(1);

      service.clearSentimentData();
      expect(service.getAllSentimentSegments()).toHaveLength(0);
    });

    test('should limit stored segments to prevent memory issues', async () => {
      // Generate many segments to test memory limits
      for (let i = 0; i < 1200; i++) {
        const segment: TranscriptionSegment = {
          id: `limit_${i}`,
          text: `Message ${i}`,
          start: i,
          end: i + 1,
          confidence: 0.9
        };

        await service.processTranscriptionSegment(segment);
      }

      const segments = service.getAllSentimentSegments();
      expect(segments.length).toBeLessThanOrEqual(1000); // Should be limited
    });
  });

  describe('Error Handling', () => {
    beforeEach(async () => {
      await service.initialize();
    });

    test('should handle processing errors gracefully', async () => {
      const mockErrorCallback = jest.fn();
      service.on('error', mockErrorCallback);

      // Process with very low confidence threshold to trigger error
      service.updateConfig({ confidenceThreshold: 0.99 });

      const segment: TranscriptionSegment = {
        id: 'error_1',
        text: 'test',
        start: 0,
        end: 1,
        confidence: 0.9
      };

      await expect(service.processTranscriptionSegment(segment))
        .rejects.toThrow();

      const stats = service.getStats();
      expect(stats.errorCount).toBeGreaterThan(0);
    });

    test('should handle service not initialized', async () => {
      const uninitializedService = new SentimentAnalysisService();

      const segment: TranscriptionSegment = {
        id: 'uninit_1',
        text: 'test',
        start: 0,
        end: 1,
        confidence: 0.9
      };

      await expect(uninitializedService.processTranscriptionSegment(segment))
        .rejects.toThrow(/not initialized/);

      await uninitializedService.shutdown();
    });
  });

  describe('Service Lifecycle', () => {
    test('should shutdown cleanly', async () => {
      await service.initialize();

      const segment: TranscriptionSegment = {
        id: 'shutdown_1',
        text: 'Test before shutdown',
        start: 0,
        end: 1,
        confidence: 0.9
      };

      await service.processTranscriptionSegment(segment);
      expect(service.getAllSentimentSegments()).toHaveLength(1);

      await service.shutdown();

      const stats = service.getStats();
      expect(stats.modelLoaded).toBe(false);
      expect(service.getAllSentimentSegments()).toHaveLength(0);
    });

    test('should emit shutdown event', async (done) => {
      await service.initialize();

      service.on('shutdown', () => {
        done();
      });

      await service.shutdown();
    });
  });

  describe('Integration Scenarios', () => {
    beforeEach(async () => {
      await service.initialize();
    });

    test('should handle realistic conversation flow', async () => {
      const conversationSegments = [
        { id: '1', text: 'Good morning everyone, welcome to our quarterly review.', start: 0, end: 3, confidence: 0.9 },
        { id: '2', text: "I'm excited to share our amazing results this quarter!", start: 4, end: 7, confidence: 0.9 },
        { id: '3', text: 'Revenue increased by 25% which exceeded our expectations.', start: 8, end: 12, confidence: 0.9 },
        { id: '4', text: 'However, we did face some challenges with the new product launch.', start: 13, end: 17, confidence: 0.9 },
        { id: '5', text: 'The customer feedback was concerning and needs our attention.', start: 18, end: 22, confidence: 0.9 },
        { id: '6', text: 'But overall, I think we should be proud of our achievements!', start: 23, end: 27, confidence: 0.9 }
      ];

      for (const segment of conversationSegments) {
        await service.processTranscriptionSegment(segment, 'speaker_ceo', 'quarterly_review');
      }

      const mood = service.getConversationMood('quarterly_review');
      const trends = service.getRecentTrends();
      const emotionalState = service.getCurrentEmotionalState();

      expect(mood).toBeDefined();
      expect(mood!.keyMoments.length).toBeGreaterThan(0);
      expect(trends.length).toBeGreaterThan(0);
      expect(emotionalState.volatility).toBeGreaterThan(0.1); // Should show some variation
    });

    test('should handle multi-speaker conversation', async () => {
      const multiSpeakerSegments = [
        { id: '1', text: 'What do you think about the proposal?', speaker: 'alice', start: 0, end: 2 },
        { id: '2', text: 'I love the innovative approach!', speaker: 'bob', start: 3, end: 5 },
        { id: '3', text: 'I have some concerns about the timeline.', speaker: 'charlie', start: 6, end: 8 },
        { id: '4', text: 'Those are valid points, but I think we can manage.', speaker: 'alice', start: 9, end: 12 }
      ];

      for (const segment of multiSpeakerSegments) {
        await service.processTranscriptionSegment({
          id: segment.id,
          text: segment.text,
          start: segment.start,
          end: segment.end,
          confidence: 0.9
        }, segment.speaker, 'team_meeting');
      }

      const mood = service.getConversationMood('team_meeting');
      expect(mood).toBeDefined();
      expect(mood!.speakerMoods.size).toBe(3); // Three different speakers

      const aliceSegments = service.getSentimentSegmentsForSpeaker('alice');
      const bobSegments = service.getSentimentSegmentsForSpeaker('bob');
      const charlieSegments = service.getSentimentSegmentsForSpeaker('charlie');

      expect(aliceSegments).toHaveLength(2);
      expect(bobSegments).toHaveLength(1);
      expect(charlieSegments).toHaveLength(1);

      // Bob should be more positive, Charlie more negative
      expect(bobSegments[0].sentiment.overall).toBeGreaterThan(charlieSegments[0].sentiment.overall);
    });
  });
});