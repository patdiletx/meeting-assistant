/**
 * Action Item Extractor Test Suite (MEET-002)
 * Comprehensive tests for action item extraction functionality
 */

import { ActionItemExtractor, ActionItemExtractionConfig, ActionItem, ActionItemExtractionResult, ActionItemStats } from '../ActionItemExtractor';
import { TranscriptionSegment } from '../types';
import { MeetingSession } from '../MeetingSessionDetector';

interface TestResults {
  totalTests: number;
  passedTests: number;
  failedTests: string[];
  detailedResults: Array<{
    testName: string;
    passed: boolean;
    error?: string;
    duration: number;
    details?: any;
  }>;
}

export class ActionItemExtractorTest {
  private extractor: ActionItemExtractor | null = null;
  private testResults: TestResults = {
    totalTests: 0,
    passedTests: 0,
    failedTests: [],
    detailedResults: []
  };

  constructor() {
    console.log('🧪 Action Item Extractor Test Suite Initialized');
  }

  /**
   * Run all tests
   */
  async runAllTests(): Promise<TestResults> {
    console.log('\n🚀 Running Action Item Extractor Tests...\n');

    await this.testInitialization();
    await this.testBasicExtraction();
    await this.testPatternMatching();
    await this.testConfidenceScoring();
    await this.testPersonAssignment();
    await this.testDueDateExtraction();
    await this.testPriorityDetection();
    await this.testCategoryClassification();
    await this.testContextAnalysis();
    await this.testDeduplication();
    await this.testSessionProcessing();
    await this.testStatusManagement();
    await this.testFeedbackLearning();
    await this.testConfigurationUpdates();
    await this.testStatistics();
    await this.testErrorHandling();
    await this.testPerformance();

    this.printTestSummary();
    return this.testResults;
  }

  /**
   * Test initialization and configuration
   */
  private async testInitialization(): Promise<void> {
    await this.runTest('Basic Initialization', () => {
      const config: Partial<ActionItemExtractionConfig> = {
        enabled: true,
        confidence: 0.7,
        contextWindow: 5,
        enablePersonAssignment: true,
        enableDueDateExtraction: true
      };

      this.extractor = new ActionItemExtractor(config);

      const retrievedConfig = this.extractor.getConfig();

      if (!retrievedConfig.enabled) throw new Error('Extractor not enabled');
      if (retrievedConfig.confidence !== 0.7) throw new Error('Confidence not set correctly');
      if (retrievedConfig.contextWindow !== 5) throw new Error('Context window not set correctly');

      return { config: retrievedConfig };
    });

    await this.runTest('Configuration Updates', () => {
      if (!this.extractor) throw new Error('Extractor not initialized');

      const newConfig = {
        confidence: 0.8,
        enablePriorityDetection: true,
        maxActionItemsPerSession: 100
      };

      this.extractor.updateConfig(newConfig);
      const config = this.extractor.getConfig();

      if (config.confidence !== 0.8) throw new Error('Confidence not updated');
      if (!config.enablePriorityDetection) throw new Error('Priority detection not enabled');
      if (config.maxActionItemsPerSession !== 100) throw new Error('Max items not updated');

      return { updatedConfig: config };
    });
  }

  /**
   * Test basic action item extraction
   */
  private async testBasicExtraction(): Promise<void> {
    await this.runTest('Simple Task Extraction', () => {
      if (!this.extractor) throw new Error('Extractor not initialized');

      const segment: TranscriptionSegment = {
        id: 'test_1',
        text: 'We need to finish the project by Friday',
        start: 10.0,
        end: 12.0,
        confidence: 0.9
      };

      this.extractor.processTranscriptionSegment(segment);
      const actionItems = this.extractor.getAllActionItems();

      if (actionItems.length === 0) throw new Error('No action items extracted');

      const item = actionItems[0];
      if (!item.text.toLowerCase().includes('finish')) throw new Error('Action text not captured correctly');
      if (item.category !== 'task' && item.category !== 'deadline') throw new Error('Category not classified correctly');

      return { extractedItems: actionItems.length, firstItem: item };
    });

    await this.runTest('Assignment Extraction', () => {
      if (!this.extractor) throw new Error('Extractor not initialized');

      this.extractor.clearActionItems(); // Clear previous items

      const segment: TranscriptionSegment = {
        id: 'test_2',
        text: 'Can you please send the report to the client?',
        start: 20.0,
        end: 22.0,
        confidence: 0.85
      };

      this.extractor.processTranscriptionSegment(segment);
      const actionItems = this.extractor.getAllActionItems();

      if (actionItems.length === 0) throw new Error('No action items extracted');

      const item = actionItems[0];
      if (item.category !== 'assignment') throw new Error('Assignment not classified correctly');
      if (!item.text.toLowerCase().includes('send')) throw new Error('Action not captured');

      return { extractedItems: actionItems.length, item };
    });

    await this.runTest('Follow-up Extraction', () => {
      if (!this.extractor) throw new Error('Extractor not initialized');

      this.extractor.clearActionItems();

      const segment: TranscriptionSegment = {
        id: 'test_3',
        text: 'Let\'s follow up on the meeting outcome next week',
        start: 30.0,
        end: 32.0,
        confidence: 0.9
      };

      this.extractor.processTranscriptionSegment(segment);
      const actionItems = this.extractor.getAllActionItems();

      if (actionItems.length === 0) throw new Error('No action items extracted');

      const item = actionItems[0];
      if (item.category !== 'follow_up') throw new Error('Follow-up not classified correctly');

      return { extractedItems: actionItems.length, item };
    });
  }

  /**
   * Test pattern matching algorithms
   */
  private async testPatternMatching(): Promise<void> {
    await this.runTest('Multiple Pattern Matching', () => {
      if (!this.extractor) throw new Error('Extractor not initialized');

      this.extractor.clearActionItems();

      const testSegments = [
        'Action item: update the documentation',
        'Remember to backup the database',
        'John should review the code before deployment',
        'Decision needed about the new architecture',
        'Must complete testing by tomorrow'
      ];

      testSegments.forEach((text, index) => {
        const segment: TranscriptionSegment = {
          id: `pattern_test_${index}`,
          text,
          start: index * 10,
          end: (index * 10) + 2,
          confidence: 0.8
        };
        this.extractor.processTranscriptionSegment(segment);
      });

      const actionItems = this.extractor.getAllActionItems();

      if (actionItems.length < 3) throw new Error(`Expected at least 3 items, got ${actionItems.length}`);

      const categories = actionItems.map(item => item.category);
      const hasTask = categories.includes('task');
      const hasReminder = categories.includes('reminder');
      const hasDecision = categories.includes('decision');

      if (!hasTask) throw new Error('Task pattern not detected');
      if (!hasReminder) throw new Error('Reminder pattern not detected');
      if (!hasDecision) throw new Error('Decision pattern not detected');

      return { extractedItems: actionItems.length, categories };
    });

    await this.runTest('Keyword Matching', () => {
      if (!this.extractor) throw new Error('Extractor not initialized');

      this.extractor.clearActionItems();

      const segment: TranscriptionSegment = {
        id: 'keyword_test',
        text: 'This sentence has no action keywords just normal conversation',
        start: 40.0,
        end: 42.0,
        confidence: 0.9
      };

      this.extractor.processTranscriptionSegment(segment);
      const actionItems = this.extractor.getAllActionItems();

      // Should not extract action items from normal conversation
      if (actionItems.length > 0) throw new Error('False positive: extracted items from normal conversation');

      return { extractedItems: actionItems.length };
    });
  }

  /**
   * Test confidence scoring
   */
  private async testConfidenceScoring(): Promise<void> {
    await this.runTest('Confidence Calculation', () => {
      if (!this.extractor) throw new Error('Extractor not initialized');

      this.extractor.clearActionItems();

      // High confidence segment
      const highConfidenceSegment: TranscriptionSegment = {
        id: 'high_conf',
        text: 'Action item: John needs to complete the detailed project report by Friday deadline',
        start: 50.0,
        end: 55.0,
        confidence: 0.95
      };

      // Low confidence segment
      const lowConfidenceSegment: TranscriptionSegment = {
        id: 'low_conf',
        text: 'maybe we should do something',
        start: 60.0,
        end: 62.0,
        confidence: 0.5
      };

      this.extractor.processTranscriptionSegment(highConfidenceSegment);
      this.extractor.processTranscriptionSegment(lowConfidenceSegment);

      const actionItems = this.extractor.getAllActionItems();

      // Should extract high confidence item
      const highConfItem = actionItems.find(item => item.originalText.includes('detailed project report'));
      if (!highConfItem) throw new Error('High confidence item not extracted');
      if (highConfItem.confidence < 0.7) throw new Error('High confidence item has low confidence score');

      // Should not extract low confidence item (below threshold)
      const lowConfItem = actionItems.find(item => item.originalText.includes('maybe we should'));
      if (lowConfItem) throw new Error('Low confidence item should not be extracted');

      return {
        highConfidenceItem: highConfItem,
        totalItems: actionItems.length
      };
    });
  }

  /**
   * Test person assignment detection
   */
  private async testPersonAssignment(): Promise<void> {
    await this.runTest('Person Assignment Detection', () => {
      if (!this.extractor) throw new Error('Extractor not initialized');

      this.extractor.clearActionItems();

      const segments = [
        'Can you handle the deployment, Sarah?',
        'John will take care of the documentation',
        'Please review this, Mike'
      ];

      segments.forEach((text, index) => {
        const segment: TranscriptionSegment = {
          id: `assign_test_${index}`,
          text,
          start: index * 10,
          end: (index * 10) + 3,
          confidence: 0.9
        };
        this.extractor.processTranscriptionSegment(segment);
      });

      const actionItems = this.extractor.getAllActionItems();

      if (actionItems.length === 0) throw new Error('No action items extracted');

      // Check for assignments
      const assignedItems = actionItems.filter(item => item.assignedTo);
      if (assignedItems.length === 0) throw new Error('No person assignments detected');

      return {
        totalItems: actionItems.length,
        assignedItems: assignedItems.length,
        assignments: assignedItems.map(item => item.assignedTo)
      };
    });
  }

  /**
   * Test due date extraction
   */
  private async testDueDateExtraction(): Promise<void> {
    await this.runTest('Due Date Extraction', () => {
      if (!this.extractor) throw new Error('Extractor not initialized');

      this.extractor.clearActionItems();

      const dueDateSegments = [
        'Submit the report by tomorrow',
        'Complete the task by next week',
        'This is urgent and needs to be done ASAP',
        'Finish by end of month'
      ];

      dueDateSegments.forEach((text, index) => {
        const segment: TranscriptionSegment = {
          id: `date_test_${index}`,
          text,
          start: index * 10,
          end: (index * 10) + 3,
          confidence: 0.9
        };
        this.extractor.processTranscriptionSegment(segment);
      });

      const actionItems = this.extractor.getAllActionItems();

      if (actionItems.length === 0) throw new Error('No action items extracted');

      const itemsWithDates = actionItems.filter(item => item.dueDate);
      if (itemsWithDates.length === 0) throw new Error('No due dates extracted');

      // Check that dates are in the future
      const now = new Date();
      const futureDates = itemsWithDates.filter(item =>
        item.dueDate && new Date(item.dueDate) >= now
      );

      if (futureDates.length === 0) throw new Error('Due dates are not in the future');

      return {
        totalItems: actionItems.length,
        itemsWithDates: itemsWithDates.length,
        futureDates: futureDates.length
      };
    });
  }

  /**
   * Test priority detection
   */
  private async testPriorityDetection(): Promise<void> {
    await this.runTest('Priority Level Detection', () => {
      if (!this.extractor) throw new Error('Extractor not initialized');

      this.extractor.clearActionItems();

      const prioritySegments = [
        'This is urgent: fix the critical bug immediately',
        'Important: review the security updates',
        'When possible, update the documentation',
        'Low priority: organize the file structure'
      ];

      prioritySegments.forEach((text, index) => {
        const segment: TranscriptionSegment = {
          id: `priority_test_${index}`,
          text,
          start: index * 10,
          end: (index * 10) + 3,
          confidence: 0.9
        };
        this.extractor.processTranscriptionSegment(segment);
      });

      const actionItems = this.extractor.getAllActionItems();

      if (actionItems.length === 0) throw new Error('No action items extracted');

      const priorities = actionItems.map(item => item.priority);
      const hasUrgent = priorities.includes('urgent');
      const hasHigh = priorities.includes('high');
      const hasLow = priorities.includes('low');

      if (!hasUrgent) throw new Error('Urgent priority not detected');
      if (!hasHigh) throw new Error('High priority not detected');
      if (!hasLow) throw new Error('Low priority not detected');

      return {
        totalItems: actionItems.length,
        priorities: priorities
      };
    });
  }

  /**
   * Test category classification
   */
  private async testCategoryClassification(): Promise<void> {
    await this.runTest('Category Classification', () => {
      if (!this.extractor) throw new Error('Extractor not initialized');

      this.extractor.clearActionItems();

      const categorySegments = [
        'Task: complete the implementation',
        'Follow up with the client about feedback',
        'Decision needed on the framework choice',
        'Reminder: don\'t forget the team meeting',
        'John is assigned to handle the deployment',
        'Deadline: submit by Friday'
      ];

      categorySegments.forEach((text, index) => {
        const segment: TranscriptionSegment = {
          id: `category_test_${index}`,
          text,
          start: index * 10,
          end: (index * 10) + 3,
          confidence: 0.9
        };
        this.extractor.processTranscriptionSegment(segment);
      });

      const actionItems = this.extractor.getAllActionItems();

      if (actionItems.length < 4) throw new Error(`Expected at least 4 items, got ${actionItems.length}`);

      const categories = actionItems.map(item => item.category);
      const uniqueCategories = [...new Set(categories)];

      if (uniqueCategories.length < 3) throw new Error('Not enough category diversity');

      return {
        totalItems: actionItems.length,
        categories: categories,
        uniqueCategories: uniqueCategories
      };
    });
  }

  /**
   * Test context analysis
   */
  private async testContextAnalysis(): Promise<void> {
    await this.runTest('Context Analysis', () => {
      if (!this.extractor) throw new Error('Extractor not initialized');

      this.extractor.clearActionItems();

      // Create a conversation context
      const contextSegments = [
        'We are discussing the project timeline',
        'There are several deliverables to consider',
        'The client has specific requirements',
        'We need to complete the analysis by next week',
        'This will help us move forward with implementation'
      ];

      contextSegments.forEach((text, index) => {
        const segment: TranscriptionSegment = {
          id: `context_test_${index}`,
          text,
          start: index * 5,
          end: (index * 5) + 3,
          confidence: 0.9
        };
        this.extractor.processTranscriptionSegment(segment);
      });

      const actionItems = this.extractor.getAllActionItems();

      if (actionItems.length === 0) throw new Error('No action items extracted from context');

      const actionItem = actionItems.find(item =>
        item.text.toLowerCase().includes('analysis') ||
        item.text.toLowerCase().includes('complete')
      );

      if (!actionItem) throw new Error('Context-based action item not found');
      if (!actionItem.context) throw new Error('Context not captured');

      return {
        totalItems: actionItems.length,
        contextLength: actionItem.context.length
      };
    });
  }

  /**
   * Test deduplication
   */
  private async testDeduplication(): Promise<void> {
    await this.runTest('Duplicate Detection', () => {
      if (!this.extractor) throw new Error('Extractor not initialized');

      this.extractor.clearActionItems();

      // Add similar action items
      const duplicateSegments = [
        'We need to update the documentation',
        'We should update the documentation files',
        'Documentation needs to be updated',
        'Complete a different task entirely'
      ];

      duplicateSegments.forEach((text, index) => {
        const segment: TranscriptionSegment = {
          id: `dup_test_${index}`,
          text,
          start: index * 10,
          end: (index * 10) + 3,
          confidence: 0.9
        };
        this.extractor.processTranscriptionSegment(segment);
      });

      const actionItems = this.extractor.getAllActionItems();

      // Should have fewer items due to deduplication
      if (actionItems.length >= duplicateSegments.length) {
        throw new Error('Deduplication not working - too many similar items');
      }

      // Should have at least one item for the different task
      if (actionItems.length === 0) throw new Error('All items were deduplicated');

      return {
        originalSegments: duplicateSegments.length,
        finalItems: actionItems.length
      };
    });
  }

  /**
   * Test session processing
   */
  private async testSessionProcessing(): Promise<void> {
    await this.runTest('Meeting Session Processing', () => {
      if (!this.extractor) throw new Error('Extractor not initialized');

      this.extractor.clearActionItems();

      // Create a mock meeting session
      const mockSession: MeetingSession = {
        id: 'test_session_1',
        startTime: Date.now() - 3600000, // 1 hour ago
        participants: ['speaker_1', 'speaker_2'],
        detectionMetrics: {
          speakerCount: 2,
          speakerChanges: 10,
          keywordScore: 0.8,
          audioActivityRatio: 0.7,
          conversationFlow: 0.6,
          silencePatterns: 0.5,
          overallConfidence: 0.75
        },
        confidence: 0.8,
        status: 'ended' as const,
        segments: [
          {
            id: 'seg_1',
            text: 'We need to finalize the budget proposal',
            start: 10.0,
            end: 13.0,
            confidence: 0.9
          },
          {
            id: 'seg_2',
            text: 'John should review the technical specifications',
            start: 20.0,
            end: 23.0,
            confidence: 0.85
          },
          {
            id: 'seg_3',
            text: 'Let\'s follow up on this next week',
            start: 30.0,
            end: 32.0,
            confidence: 0.8
          }
        ],
        speakerSegments: [],
        keywordsDetected: ['finalize', 'review', 'follow up'],
        meetingType: 'formal'
      };

      const result = this.extractor.processMeetingSession(mockSession);

      if (!result) throw new Error('No extraction result returned');
      if (result.actionItems.length === 0) throw new Error('No action items extracted from session');

      const sessionItems = this.extractor.getActionItemsForSession(mockSession.id);
      if (sessionItems.length !== result.actionItems.length) {
        throw new Error('Session item count mismatch');
      }

      return {
        extractedItems: result.actionItems.length,
        processingTime: result.processingTime,
        confidence: result.confidence
      };
    });
  }

  /**
   * Test status management
   */
  private async testStatusManagement(): Promise<void> {
    await this.runTest('Status Management', () => {
      if (!this.extractor) throw new Error('Extractor not initialized');

      this.extractor.clearActionItems();

      const segment: TranscriptionSegment = {
        id: 'status_test',
        text: 'We need to implement the new feature',
        start: 10.0,
        end: 12.0,
        confidence: 0.9
      };

      this.extractor.processTranscriptionSegment(segment);
      const actionItems = this.extractor.getAllActionItems();

      if (actionItems.length === 0) throw new Error('No action items extracted');

      const item = actionItems[0];
      const itemId = item.id;

      // Test status updates
      let success = this.extractor.updateActionItemStatus(itemId, 'in_progress');
      if (!success) throw new Error('Status update failed');

      let updatedItems = this.extractor.getActionItemsByStatus('in_progress');
      if (updatedItems.length !== 1) throw new Error('Status filter not working');

      // Test assignment
      success = this.extractor.assignActionItem(itemId, 'TestUser');
      if (!success) throw new Error('Assignment failed');

      const assignedItems = this.extractor.getActionItemsForPerson('TestUser');
      if (assignedItems.length !== 1) throw new Error('Assignment filter not working');

      return {
        statusUpdated: true,
        assigned: true,
        finalStatus: assignedItems[0].status,
        assignedTo: assignedItems[0].assignedTo
      };
    });
  }

  /**
   * Test feedback learning
   */
  private async testFeedbackLearning(): Promise<void> {
    await this.runTest('Feedback Learning', () => {
      if (!this.extractor) throw new Error('Extractor not initialized');

      this.extractor.clearActionItems();

      const segment: TranscriptionSegment = {
        id: 'feedback_test',
        text: 'We should probably update the website',
        start: 10.0,
        end: 12.0,
        confidence: 0.9
      };

      this.extractor.processTranscriptionSegment(segment);
      const actionItems = this.extractor.getAllActionItems();

      if (actionItems.length === 0) throw new Error('No action items extracted');

      const item = actionItems[0];

      // Provide feedback
      this.extractor.provideFeedback(item.id, true);
      this.extractor.provideFeedback(item.id, false);

      // Test that feedback doesn't break the system
      const stats = this.extractor.getStats();
      if (!stats) throw new Error('Stats not available after feedback');

      return {
        feedbackProvided: true,
        statsAvailable: true
      };
    });
  }

  /**
   * Test configuration updates
   */
  private async testConfigurationUpdates(): Promise<void> {
    await this.runTest('Configuration Updates', () => {
      if (!this.extractor) throw new Error('Extractor not initialized');

      const originalConfig = this.extractor.getConfig();

      const updates = {
        confidence: 0.9,
        enablePersonAssignment: false,
        maxActionItemsPerSession: 20
      };

      this.extractor.updateConfig(updates);
      const newConfig = this.extractor.getConfig();

      if (newConfig.confidence !== 0.9) throw new Error('Confidence not updated');
      if (newConfig.enablePersonAssignment !== false) throw new Error('Person assignment not disabled');
      if (newConfig.maxActionItemsPerSession !== 20) throw new Error('Max items not updated');

      return {
        originalConfidence: originalConfig.confidence,
        newConfidence: newConfig.confidence,
        configUpdated: true
      };
    });
  }

  /**
   * Test statistics
   */
  private async testStatistics(): Promise<void> {
    await this.runTest('Statistics Tracking', () => {
      if (!this.extractor) throw new Error('Extractor not initialized');

      this.extractor.clearActionItems();

      // Add some action items
      const segments = [
        'High priority: complete the urgent task',
        'Follow up with the team',
        'Decision needed on the approach'
      ];

      segments.forEach((text, index) => {
        const segment: TranscriptionSegment = {
          id: `stats_test_${index}`,
          text,
          start: index * 10,
          end: (index * 10) + 3,
          confidence: 0.9
        };
        this.extractor.processTranscriptionSegment(segment);
      });

      const stats = this.extractor.getStats();

      if (!stats) throw new Error('No statistics available');
      if (stats.totalExtracted < 1) throw new Error('Statistics not tracking extractions');
      if (stats.averageConfidence <= 0) throw new Error('Average confidence not calculated');

      return {
        totalExtracted: stats.totalExtracted,
        averageConfidence: stats.averageConfidence,
        categories: stats.byCategory.size,
        priorities: stats.byPriority.size
      };
    });
  }

  /**
   * Test error handling
   */
  private async testErrorHandling(): Promise<void> {
    await this.runTest('Error Handling', () => {
      if (!this.extractor) throw new Error('Extractor not initialized');

      // Test with invalid segment
      try {
        const invalidSegment = {
          id: '',
          text: '',
          start: -1,
          end: -1,
          confidence: -1
        } as TranscriptionSegment;

        this.extractor.processTranscriptionSegment(invalidSegment);

        // Should not throw error, but also should not extract items
        const items = this.extractor.getAllActionItems();
        // Previous items might exist, so we just verify it doesn't crash

      } catch (error) {
        throw new Error(`Error handling failed: ${error}`);
      }

      // Test invalid status update
      const invalidUpdate = this.extractor.updateActionItemStatus('invalid_id', 'completed');
      if (invalidUpdate) throw new Error('Invalid status update should return false');

      return {
        errorHandlingWorking: true,
        invalidUpdateHandled: !invalidUpdate
      };
    });
  }

  /**
   * Test performance
   */
  private async testPerformance(): Promise<void> {
    await this.runTest('Performance', () => {
      if (!this.extractor) throw new Error('Extractor not initialized');

      this.extractor.clearActionItems();

      const startTime = Date.now();

      // Process many segments
      for (let i = 0; i < 100; i++) {
        const segment: TranscriptionSegment = {
          id: `perf_test_${i}`,
          text: `Task ${i}: complete the item number ${i} with various keywords like need to, should, must, follow up`,
          start: i * 2,
          end: (i * 2) + 1.5,
          confidence: 0.8 + (Math.random() * 0.2)
        };
        this.extractor.processTranscriptionSegment(segment);
      }

      const processingTime = Date.now() - startTime;
      const actionItems = this.extractor.getAllActionItems();

      if (processingTime > 5000) { // 5 seconds threshold
        throw new Error(`Performance too slow: ${processingTime}ms for 100 segments`);
      }

      return {
        processingTime,
        itemsExtracted: actionItems.length,
        avgTimePerSegment: processingTime / 100
      };
    });
  }

  /**
   * Helper method to run individual tests
   */
  private async runTest(testName: string, testFunction: () => any): Promise<void> {
    const startTime = Date.now();
    this.testResults.totalTests++;

    try {
      const result = await testFunction();
      const duration = Date.now() - startTime;

      this.testResults.passedTests++;
      this.testResults.detailedResults.push({
        testName,
        passed: true,
        duration,
        details: result
      });

      console.log(`✅ ${testName} - Passed (${duration}ms)`);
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

      console.log(`❌ ${testName} - Failed: ${errorMessage} (${duration}ms)`);
    }
  }

  /**
   * Print test summary
   */
  private printTestSummary(): void {
    console.log('\n📊 Action Item Extractor Test Summary');
    console.log('=====================================');
    console.log(`Total Tests: ${this.testResults.totalTests}`);
    console.log(`Passed: ${this.testResults.passedTests}`);
    console.log(`Failed: ${this.testResults.totalTests - this.testResults.passedTests}`);
    console.log(`Success Rate: ${((this.testResults.passedTests / this.testResults.totalTests) * 100).toFixed(1)}%`);

    if (this.testResults.failedTests.length > 0) {
      console.log('\n❌ Failed Tests:');
      this.testResults.failedTests.forEach(failure => {
        console.log(`  - ${failure}`);
      });
    }

    const totalDuration = this.testResults.detailedResults.reduce((sum, result) => sum + result.duration, 0);
    console.log(`\nTotal Duration: ${totalDuration}ms`);
    console.log(`Average Test Duration: ${(totalDuration / this.testResults.totalTests).toFixed(1)}ms`);
  }

  /**
   * Run performance benchmarks
   */
  async runBenchmarks(): Promise<void> {
    console.log('\n🏃‍♂️ Running Action Item Extractor Benchmarks...\n');

    if (!this.extractor) {
      this.extractor = new ActionItemExtractor();
    }

    // Benchmark: Large session processing
    await this.benchmarkLargeSession();

    // Benchmark: Real-time processing simulation
    await this.benchmarkRealTimeProcessing();

    // Benchmark: Memory usage
    await this.benchmarkMemoryUsage();
  }

  private async benchmarkLargeSession(): Promise<void> {
    console.log('📈 Benchmark: Large Session Processing');

    const segments: TranscriptionSegment[] = [];
    for (let i = 0; i < 1000; i++) {
      segments.push({
        id: `bench_seg_${i}`,
        text: `This is segment ${i} where we need to complete task ${i} and follow up with the team about item ${i}`,
        start: i * 5,
        end: (i * 5) + 4,
        confidence: 0.8 + (Math.random() * 0.2)
      });
    }

    const mockSession: MeetingSession = {
      id: 'benchmark_session',
      startTime: Date.now() - 7200000,
      participants: ['speaker_1', 'speaker_2', 'speaker_3'],
      detectionMetrics: {
        speakerCount: 3,
        speakerChanges: 100,
        keywordScore: 0.8,
        audioActivityRatio: 0.7,
        conversationFlow: 0.6,
        silencePatterns: 0.5,
        overallConfidence: 0.75
      },
      confidence: 0.8,
      status: 'ended' as const,
      segments,
      speakerSegments: [],
      keywordsDetected: ['complete', 'follow up', 'task'],
      meetingType: 'formal'
    };

    const startTime = Date.now();
    const result = this.extractor!.processMeetingSession(mockSession);
    const duration = Date.now() - startTime;

    console.log(`  - Processed ${segments.length} segments in ${duration}ms`);
    console.log(`  - Extracted ${result?.actionItems.length} action items`);
    console.log(`  - Average time per segment: ${(duration / segments.length).toFixed(2)}ms`);
  }

  private async benchmarkRealTimeProcessing(): Promise<void> {
    console.log('📈 Benchmark: Real-time Processing Simulation');

    this.extractor!.clearActionItems();

    const segments = [
      'We need to implement the new authentication system',
      'Can you review the security protocols, Sarah?',
      'Action item: update the deployment scripts',
      'Follow up with the client about their feedback',
      'Decision needed on the database migration strategy'
    ];

    const startTime = Date.now();

    for (let i = 0; i < segments.length; i++) {
      const segment: TranscriptionSegment = {
        id: `realtime_${i}`,
        text: segments[i],
        start: i * 10,
        end: (i * 10) + 3,
        confidence: 0.9
      };

      const segmentStart = Date.now();
      this.extractor!.processTranscriptionSegment(segment);
      const segmentDuration = Date.now() - segmentStart;

      console.log(`  - Segment ${i + 1}: ${segmentDuration}ms`);
    }

    const totalDuration = Date.now() - startTime;
    const actionItems = this.extractor!.getAllActionItems();

    console.log(`  - Total processing time: ${totalDuration}ms`);
    console.log(`  - Items extracted: ${actionItems.length}`);
    console.log(`  - Average per segment: ${(totalDuration / segments.length).toFixed(2)}ms`);
  }

  private async benchmarkMemoryUsage(): Promise<void> {
    console.log('📈 Benchmark: Memory Usage');

    const initialMemory = process.memoryUsage();

    // Create many action items
    for (let i = 0; i < 500; i++) {
      const segment: TranscriptionSegment = {
        id: `memory_test_${i}`,
        text: `Task ${i}: This is a detailed task description that should use some memory to test the memory footprint of the action item extractor when processing many segments`,
        start: i * 2,
        end: (i * 2) + 1.8,
        confidence: 0.85
      };
      this.extractor!.processTranscriptionSegment(segment);
    }

    const finalMemory = process.memoryUsage();
    const actionItems = this.extractor!.getAllActionItems();

    console.log(`  - Processed segments: 500`);
    console.log(`  - Extracted items: ${actionItems.length}`);
    console.log(`  - Memory increase: ${((finalMemory.heapUsed - initialMemory.heapUsed) / 1024 / 1024).toFixed(2)} MB`);
    console.log(`  - Memory per item: ${((finalMemory.heapUsed - initialMemory.heapUsed) / actionItems.length / 1024).toFixed(2)} KB`);
  }

  /**
   * Clean up resources
   */
  cleanup(): void {
    if (this.extractor) {
      this.extractor.shutdown();
      this.extractor = null;
    }
  }
}

// Export for use in other test files
export default ActionItemExtractorTest;