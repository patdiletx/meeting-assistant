/**
 * Action Item Extraction Demo (MEET-002)
 * Demonstrates action item extraction capabilities with sample meeting data
 */

import { ActionItemExtractor, ActionItemExtractionConfig } from '../ActionItemExtractor';
import { TranscriptionSegment } from '../types';
import { MeetingSession } from '../MeetingSessionDetector';

export class ActionItemExtractionDemo {
  private extractor: ActionItemExtractor;

  constructor() {
    const config: Partial<ActionItemExtractionConfig> = {
      enabled: true,
      confidence: 0.7,
      contextWindow: 5,
      enablePersonAssignment: true,
      enableDueDateExtraction: true,
      enablePriorityDetection: true,
      maxActionItemsPerSession: 50,
      requireKeywords: true
    };

    this.extractor = new ActionItemExtractor(config);
    this.setupEventListeners();
  }

  /**
   * Set up event listeners for demo feedback
   */
  private setupEventListeners(): void {
    this.extractor.on('action-item-detected', (event) => {
      console.log('🎯 Action Item Detected:', event.actionItems[0]?.text);
    });

    this.extractor.on('action-items-extracted', (result) => {
      console.log(`📋 Extracted ${result.actionItems.length} action items from session`);
    });

    this.extractor.on('stats-updated', (stats) => {
      console.log('📊 Stats Updated:', {
        total: stats.totalExtracted,
        avgConfidence: Math.round(stats.averageConfidence * 100) + '%'
      });
    });
  }

  /**
   * Run the complete demo
   */
  async runDemo(): Promise<void> {
    console.log('🚀 Action Item Extraction Demo');
    console.log('===============================\n');

    await this.demonstrateBasicExtraction();
    await this.demonstrateRealTimeProcessing();
    await this.demonstrateMeetingSessionProcessing();
    await this.demonstrateManagement();
    await this.showStatistics();

    console.log('\n✅ Demo completed successfully!');
  }

  /**
   * Demonstrate basic action item extraction
   */
  private async demonstrateBasicExtraction(): Promise<void> {
    console.log('📝 Basic Action Item Extraction');
    console.log('--------------------------------');

    const sampleSegments = [
      'We need to finalize the project proposal by Friday',
      'Can you please review the technical specifications, John?',
      'Action item: update the documentation with new features',
      'Remember to backup the database before deployment',
      'Follow up with the client about their feedback next week',
      'Decision needed on the new framework selection',
      'This is urgent: fix the security vulnerability immediately'
    ];

    sampleSegments.forEach((text, index) => {
      const segment: TranscriptionSegment = {
        id: `demo_seg_${index}`,
        text,
        start: index * 10,
        end: (index * 10) + 3,
        confidence: 0.85 + (Math.random() * 0.1)
      };

      console.log(`  Input: "${text}"`);
      this.extractor.processTranscriptionSegment(segment);
    });

    const actionItems = this.extractor.getAllActionItems();
    console.log(`\n  ✅ Extracted ${actionItems.length} action items:`);

    actionItems.forEach((item, index) => {
      console.log(`    ${index + 1}. [${item.priority.toUpperCase()}] ${item.text}`);
      console.log(`       Category: ${item.category}, Confidence: ${Math.round(item.confidence * 100)}%`);
      if (item.assignedTo) console.log(`       Assigned to: ${item.assignedTo}`);
      if (item.dueDate) console.log(`       Due: ${item.dueDate.toLocaleDateString()}`);
      console.log();
    });
  }

  /**
   * Demonstrate real-time processing simulation
   */
  private async demonstrateRealTimeProcessing(): Promise<void> {
    console.log('\n⚡ Real-time Processing Simulation');
    console.log('-----------------------------------');

    this.extractor.clearActionItems();

    const conversationFlow = [
      "Let's discuss the project timeline",
      "We have several deliverables coming up",
      "Sarah, can you handle the frontend implementation?",
      "I think we should prioritize the authentication system",
      "John needs to review the database schema",
      "We must complete testing by next Tuesday",
      "Let's follow up on the client requirements",
      "Action item: schedule a demo for the stakeholders"
    ];

    console.log('  Simulating real-time conversation...\n');

    for (let i = 0; i < conversationFlow.length; i++) {
      const text = conversationFlow[i];
      const segment: TranscriptionSegment = {
        id: `realtime_${i}`,
        text,
        start: i * 5,
        end: (i * 5) + 3,
        confidence: 0.9
      };

      console.log(`    [${(i + 1).toString().padStart(2, '0')}] "${text}"`);

      const startTime = Date.now();
      this.extractor.processTranscriptionSegment(segment);
      const processingTime = Date.now() - startTime;

      console.log(`         Processing time: ${processingTime}ms`);

      // Simulate delay between segments
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    const realtimeItems = this.extractor.getAllActionItems();
    console.log(`\n  ✅ Real-time extraction complete: ${realtimeItems.length} action items`);
  }

  /**
   * Demonstrate meeting session processing
   */
  private async demonstrateMeetingSessionProcessing(): Promise<void> {
    console.log('\n🏢 Meeting Session Processing');
    console.log('------------------------------');

    this.extractor.clearActionItems();

    // Create a comprehensive meeting session
    const meetingSegments: TranscriptionSegment[] = [
      {
        id: 'meeting_seg_1',
        text: 'Good morning everyone, let\'s start with the agenda',
        start: 0,
        end: 3,
        confidence: 0.9
      },
      {
        id: 'meeting_seg_2',
        text: 'First item: we need to review the quarterly budget',
        start: 5,
        end: 8,
        confidence: 0.85
      },
      {
        id: 'meeting_seg_3',
        text: 'Mike, can you prepare the financial report by Thursday?',
        start: 10,
        end: 13,
        confidence: 0.9
      },
      {
        id: 'meeting_seg_4',
        text: 'We also need to decide on the new hiring strategy',
        start: 15,
        end: 18,
        confidence: 0.88
      },
      {
        id: 'meeting_seg_5',
        text: 'Action item: schedule interviews for next week',
        start: 20,
        end: 23,
        confidence: 0.92
      },
      {
        id: 'meeting_seg_6',
        text: 'Don\'t forget to follow up with the vendor about pricing',
        start: 25,
        end: 28,
        confidence: 0.87
      },
      {
        id: 'meeting_seg_7',
        text: 'This is urgent: we need to resolve the server issues ASAP',
        start: 30,
        end: 33,
        confidence: 0.93
      },
      {
        id: 'meeting_seg_8',
        text: 'Let\'s wrap up with next steps and action items',
        start: 35,
        end: 38,
        confidence: 0.9
      }
    ];

    const mockMeeting: MeetingSession = {
      id: 'demo_meeting_001',
      startTime: Date.now() - 3600000, // 1 hour ago
      participants: ['mike', 'sarah', 'john', 'moderator'],
      detectionMetrics: {
        speakerCount: 4,
        speakerChanges: 15,
        keywordScore: 0.8,
        audioActivityRatio: 0.75,
        conversationFlow: 0.7,
        silencePatterns: 0.6,
        overallConfidence: 0.8
      },
      confidence: 0.85,
      status: 'ended',
      segments: meetingSegments,
      speakerSegments: [],
      keywordsDetected: ['agenda', 'action item', 'review', 'decide', 'follow up'],
      meetingType: 'formal'
    };

    console.log('  Processing complete meeting session...');
    console.log(`  - Duration: ${mockMeeting.segments.length * 3} seconds`);
    console.log(`  - Participants: ${mockMeeting.participants.length}`);
    console.log(`  - Segments: ${mockMeeting.segments.length}`);

    const result = this.extractor.processMeetingSession(mockMeeting);

    if (result) {
      console.log(`\n  ✅ Session processing completed:`);
      console.log(`     - Processing time: ${result.processingTime}ms`);
      console.log(`     - Confidence: ${Math.round(result.confidence * 100)}%`);
      console.log(`     - Action items extracted: ${result.actionItems.length}`);
      console.log(`     - Keywords matched: ${result.keywordsMatched.length}`);

      console.log('\n  📋 Extracted Action Items:');
      result.actionItems.forEach((item, index) => {
        console.log(`    ${index + 1}. [${item.priority.toUpperCase()}] ${item.text}`);
        console.log(`       Session: ${item.sessionId}`);
        console.log(`       Category: ${item.category}`);
        if (item.assignedTo) console.log(`       Assigned: ${item.assignedTo}`);
        if (item.dueDate) console.log(`       Due: ${item.dueDate.toLocaleDateString()}`);
        console.log();
      });
    }
  }

  /**
   * Demonstrate action item management
   */
  private async demonstrateManagement(): Promise<void> {
    console.log('\n📝 Action Item Management');
    console.log('-------------------------');

    const allItems = this.extractor.getAllActionItems();

    if (allItems.length === 0) {
      console.log('  No action items to manage.');
      return;
    }

    console.log(`  Managing ${allItems.length} action items...\n`);

    // Demonstrate status updates
    const pendingItems = this.extractor.getActionItemsByStatus('pending');
    console.log(`  📌 Pending items: ${pendingItems.length}`);

    if (pendingItems.length > 0) {
      const firstItem = pendingItems[0];
      console.log(`     Updating status of: "${firstItem.text}"`);

      this.extractor.updateActionItemStatus(firstItem.id, 'in_progress');
      console.log(`     ✅ Status updated to: in_progress`);

      // Demonstrate assignment
      this.extractor.assignActionItem(firstItem.id, 'DemoUser');
      console.log(`     ✅ Assigned to: DemoUser`);
    }

    // Show items by priority
    console.log(`\n  📊 Items by priority:`);
    ['urgent', 'high', 'medium', 'low'].forEach(priority => {
      const items = this.extractor.getActionItemsByPriority(priority as any);
      console.log(`     ${priority}: ${items.length} items`);
    });

    // Show items by category
    console.log(`\n  📂 Items by category:`);
    ['task', 'assignment', 'follow_up', 'deadline', 'decision', 'reminder'].forEach(category => {
      const items = this.extractor.getAllActionItems().filter(item => item.category === category);
      console.log(`     ${category}: ${items.length} items`);
    });

    // Demonstrate feedback
    console.log(`\n  💬 Providing feedback...`);
    if (allItems.length > 0) {
      this.extractor.provideFeedback(allItems[0].id, true);
      console.log(`     ✅ Positive feedback provided for: "${allItems[0].text}"`);
    }
  }

  /**
   * Show extraction statistics
   */
  private async showStatistics(): Promise<void> {
    console.log('\n📊 Extraction Statistics');
    console.log('------------------------');

    const stats = this.extractor.getStats();

    console.log(`  Total extracted: ${stats.totalExtracted}`);
    console.log(`  Average confidence: ${Math.round(stats.averageConfidence * 100)}%`);
    console.log(`  Extraction accuracy: ${Math.round(stats.extractionAccuracy * 100)}%`);
    console.log(`  Processing latency: ${stats.processingLatency}ms`);

    if (stats.lastExtracted > 0) {
      const lastExtractedTime = new Date(stats.lastExtracted);
      console.log(`  Last extraction: ${lastExtractedTime.toLocaleTimeString()}`);
    }

    console.log('\n  📈 Category distribution:');
    stats.byCategory.forEach((count, category) => {
      const percentage = Math.round((count / stats.totalExtracted) * 100);
      console.log(`     ${category}: ${count} (${percentage}%)`);
    });

    console.log('\n  🎯 Priority distribution:');
    stats.byPriority.forEach((count, priority) => {
      const percentage = Math.round((count / stats.totalExtracted) * 100);
      console.log(`     ${priority}: ${count} (${percentage}%)`);
    });

    console.log('\n  📋 Status distribution:');
    stats.byStatus.forEach((count, status) => {
      const percentage = Math.round((count / stats.totalExtracted) * 100);
      console.log(`     ${status.replace('_', ' ')}: ${count} (${percentage}%)`);
    });
  }

  /**
   * Demonstrate advanced features
   */
  async demonstrateAdvancedFeatures(): Promise<void> {
    console.log('\n🎯 Advanced Features Demo');
    console.log('=========================\n');

    await this.demonstrateContextualExtraction();
    await this.demonstrateAdaptiveConfiguration();
    await this.demonstrateComplexScenarios();
  }

  /**
   * Demonstrate contextual extraction
   */
  private async demonstrateContextualExtraction(): Promise<void> {
    console.log('🧠 Contextual Extraction');
    console.log('-------------------------');

    this.extractor.clearActionItems();

    const contextualConversation = [
      "We're discussing the project deployment strategy",
      "There are several security considerations",
      "The client has strict compliance requirements",
      "We need to implement additional security measures",
      "Sarah should coordinate with the security team",
      "This needs to be completed before the audit"
    ];

    console.log('  Building conversation context...\n');

    contextualConversation.forEach((text, index) => {
      const segment: TranscriptionSegment = {
        id: `context_${index}`,
        text,
        start: index * 8,
        end: (index * 8) + 6,
        confidence: 0.9
      };

      console.log(`    [${index + 1}] "${text}"`);
      this.extractor.processTranscriptionSegment(segment);
    });

    const contextualItems = this.extractor.getAllActionItems();
    console.log(`\n  ✅ Contextual extraction: ${contextualItems.length} items`);

    contextualItems.forEach((item, index) => {
      console.log(`    ${index + 1}. ${item.text}`);
      console.log(`       Context relevance: ${item.context.length > 100 ? 'High' : 'Medium'}`);
      console.log(`       Keywords: ${item.keywords.join(', ')}`);
      console.log();
    });
  }

  /**
   * Demonstrate adaptive configuration
   */
  private async demonstrateAdaptiveConfiguration(): Promise<void> {
    console.log('\n⚙️ Adaptive Configuration');
    console.log('--------------------------');

    console.log('  Original configuration:');
    const originalConfig = this.extractor.getConfig();
    console.log(`    Confidence threshold: ${originalConfig.confidence}`);
    console.log(`    Person assignment: ${originalConfig.enablePersonAssignment}`);

    // Update configuration for different meeting types
    console.log('\n  Adapting for formal meeting...');
    this.extractor.updateConfig({
      confidence: 0.8,
      enablePersonAssignment: true,
      enableDueDateExtraction: true,
      requireKeywords: true
    });

    const formalSegment: TranscriptionSegment = {
      id: 'formal_test',
      text: 'Action item: John must prepare the quarterly report by Friday',
      start: 100,
      end: 104,
      confidence: 0.95
    };

    this.extractor.processTranscriptionSegment(formalSegment);

    console.log('\n  Adapting for informal discussion...');
    this.extractor.updateConfig({
      confidence: 0.6,
      enablePersonAssignment: false,
      requireKeywords: false
    });

    const informalSegment: TranscriptionSegment = {
      id: 'informal_test',
      text: 'Maybe we should think about updating the website',
      start: 110,
      end: 113,
      confidence: 0.7
    };

    this.extractor.processTranscriptionSegment(informalSegment);

    const adaptiveItems = this.extractor.getAllActionItems().slice(-2);
    console.log(`\n  ✅ Adaptive extraction results:`);
    adaptiveItems.forEach((item, index) => {
      console.log(`    ${index + 1}. ${item.text}`);
      console.log(`       Confidence: ${Math.round(item.confidence * 100)}%`);
      console.log(`       Category: ${item.category}`);
      console.log();
    });
  }

  /**
   * Demonstrate complex scenarios
   */
  private async demonstrateComplexScenarios(): Promise<void> {
    console.log('\n🎭 Complex Scenarios');
    console.log('--------------------');

    this.extractor.clearActionItems();

    const complexScenarios = [
      // Multiple action items in one segment
      'We need to update the documentation, schedule a client demo, and prepare the presentation slides by next Monday',

      // Nested assignments
      'Sarah, can you ask John to review the code and then have Mike deploy it to staging?',

      // Conditional action items
      'If the tests pass, we should deploy to production, otherwise we need to fix the bugs first',

      // Time-sensitive items
      'This is critical: the server is down and we need someone to fix it immediately before the client presentation',

      // Vague but important items
      'We really should do something about the performance issues when we have time'
    ];

    console.log('  Processing complex scenarios...\n');

    complexScenarios.forEach((text, index) => {
      const segment: TranscriptionSegment = {
        id: `complex_${index}`,
        text,
        start: index * 15,
        end: (index * 15) + 12,
        confidence: 0.85
      };

      console.log(`    Scenario ${index + 1}: "${text}"`);
      this.extractor.processTranscriptionSegment(segment);
    });

    const complexItems = this.extractor.getAllActionItems();
    console.log(`\n  ✅ Complex scenario results: ${complexItems.length} items`);

    complexItems.forEach((item, index) => {
      console.log(`    ${index + 1}. [${item.priority.toUpperCase()}] ${item.text}`);
      console.log(`       Original: "${item.originalText}"`);
      console.log(`       Category: ${item.category}`);
      console.log(`       Confidence: ${Math.round(item.confidence * 100)}%`);
      console.log();
    });
  }

  /**
   * Clean up resources
   */
  cleanup(): void {
    this.extractor.shutdown();
  }
}

// Run demo if called directly
if (require.main === module) {
  const demo = new ActionItemExtractionDemo();

  demo.runDemo()
    .then(() => demo.demonstrateAdvancedFeatures())
    .then(() => {
      console.log('\n🎉 All demos completed successfully!');
      demo.cleanup();
    })
    .catch((error) => {
      console.error('❌ Demo failed:', error);
      demo.cleanup();
      process.exit(1);
    });
}

export default ActionItemExtractionDemo;