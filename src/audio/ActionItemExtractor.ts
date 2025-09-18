/**
 * Action Item Extraction Service (MEET-002)
 * Extracts action items from meeting transcriptions using NLP techniques
 * Integrates with MeetingSessionDetector and TranscriptionManager
 */

import { EventEmitter } from 'events';
import { TranscriptionSegment } from './types';
import { MeetingSession } from './MeetingSessionDetector';

export interface ActionItemExtractionConfig {
  enabled: boolean;
  confidence: number; // 0-1, minimum confidence to extract action item
  contextWindow: number; // number of segments to consider for context
  enablePersonAssignment: boolean; // try to assign action items to people
  enableDueDateExtraction: boolean; // extract due dates from text
  enablePriorityDetection: boolean; // detect priority levels
  maxActionItemsPerSession: number; // prevent spam detection
  requireKeywords: boolean; // require specific keywords to trigger extraction
}

export interface ActionItemKeywordCategory {
  category: string;
  keywords: string[];
  weight: number;
  requiresFollowUp: boolean; // whether this category typically requires action
}

export interface ActionItem {
  id: string;
  text: string; // the actual action item text
  originalText: string; // original transcription segment text
  assignedTo?: string; // speaker ID or name if detected
  dueDate?: Date; // extracted due date if found
  priority: 'low' | 'medium' | 'high' | 'urgent';
  confidence: number; // 0-1, confidence in this being an action item
  category: 'task' | 'follow_up' | 'decision' | 'reminder' | 'assignment' | 'deadline';
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  sessionId: string; // associated meeting session
  speakerId?: string; // who mentioned the action item
  timestamp: number; // when it was mentioned
  context: string; // surrounding conversation context
  keywords: string[]; // matched keywords that triggered detection
  relatedSegments: string[]; // IDs of related transcription segments
}

export interface ActionItemStats {
  totalExtracted: number;
  byCategory: Map<ActionItem['category'], number>;
  byPriority: Map<ActionItem['priority'], number>;
  byStatus: Map<ActionItem['status'], number>;
  averageConfidence: number;
  extractionAccuracy: number; // based on user feedback
  processingLatency: number; // ms
  lastExtracted: number; // timestamp
}

export interface ActionItemExtractionResult {
  actionItems: ActionItem[];
  processingTime: number;
  confidence: number;
  contextAnalyzed: string[];
  keywordsMatched: string[];
}

export interface ActionItemPattern {
  pattern: RegExp;
  category: ActionItem['category'];
  priority: ActionItem['priority'];
  requiresAssignment: boolean;
  examples: string[];
}

export class ActionItemExtractor extends EventEmitter {
  private config: ActionItemExtractionConfig;
  private actionItems: ActionItem[] = [];
  private stats: ActionItemStats;
  private actionItemCounter = 0;
  private keywordCategories: ActionItemKeywordCategory[];
  private extractionPatterns: ActionItemPattern[];
  private recentSegments: TranscriptionSegment[] = [];

  constructor(config: Partial<ActionItemExtractionConfig> = {}) {
    super();

    this.config = {
      enabled: true,
      confidence: 0.7,
      contextWindow: 5, // 5 segments before and after
      enablePersonAssignment: true,
      enableDueDateExtraction: true,
      enablePriorityDetection: true,
      maxActionItemsPerSession: 50,
      requireKeywords: true,
      ...config
    };

    this.stats = {
      totalExtracted: 0,
      byCategory: new Map(),
      byPriority: new Map(),
      byStatus: new Map(),
      averageConfidence: 0,
      extractionAccuracy: 0.85, // Default estimated accuracy
      processingLatency: 0,
      lastExtracted: 0
    };

    this.initializeKeywordCategories();
    this.initializeExtractionPatterns();
  }

  /**
   * Initialize keyword categories for action item detection
   */
  private initializeKeywordCategories(): void {
    this.keywordCategories = [
      {
        category: 'tasks',
        keywords: [
          'need to', 'have to', 'should', 'must', 'will', 'going to',
          'action item', 'task', 'todo', 'to do', 'assignment'
        ],
        weight: 1.0,
        requiresFollowUp: true
      },
      {
        category: 'assignments',
        keywords: [
          'assign', 'responsible for', 'take care of', 'handle', 'owner',
          'your job', 'you will', 'can you', 'please', 'delegate'
        ],
        weight: 0.9,
        requiresFollowUp: true
      },
      {
        category: 'follow_ups',
        keywords: [
          'follow up', 'check back', 'revisit', 'review', 'monitor',
          'track', 'update', 'report back', 'circle back'
        ],
        weight: 0.8,
        requiresFollowUp: true
      },
      {
        category: 'deadlines',
        keywords: [
          'by', 'deadline', 'due', 'before', 'until', 'end of',
          'next week', 'tomorrow', 'asap', 'urgent', 'priority'
        ],
        weight: 0.9,
        requiresFollowUp: true
      },
      {
        category: 'decisions',
        keywords: [
          'decide', 'decision', 'choose', 'pick', 'select', 'determine',
          'finalize', 'conclude', 'resolve', 'settle'
        ],
        weight: 0.7,
        requiresFollowUp: false
      },
      {
        category: 'reminders',
        keywords: [
          'remember', 'remind', 'don\'t forget', 'make sure', 'ensure',
          'note', 'keep in mind', 'important'
        ],
        weight: 0.6,
        requiresFollowUp: false
      }
    ];
  }

  /**
   * Initialize extraction patterns for different types of action items
   */
  private initializeExtractionPatterns(): void {
    this.extractionPatterns = [
      {
        pattern: /(?:need to|have to|should|must)\s+(.+?)(?:\.|$|,|\s+by\s+|\s+before\s+)/gi,
        category: 'task',
        priority: 'medium',
        requiresAssignment: false,
        examples: ['need to finish the report', 'have to call the client']
      },
      {
        pattern: /(?:can you|please|could you)\s+(.+?)(?:\.|$|,|\?)/gi,
        category: 'assignment',
        priority: 'medium',
        requiresAssignment: true,
        examples: ['can you send the document', 'please review the proposal']
      },
      {
        pattern: /(?:follow up|check back|circle back)\s+(?:on|with|about)?\s*(.+?)(?:\.|$|,)/gi,
        category: 'follow_up',
        priority: 'low',
        requiresAssignment: false,
        examples: ['follow up on the meeting', 'check back with the team']
      },
      {
        pattern: /(.+?)\s+(?:by|before|until)\s+(.+?)(?:\.|$|,)/gi,
        category: 'deadline',
        priority: 'high',
        requiresAssignment: false,
        examples: ['complete the project by Friday', 'submit report before EOD']
      },
      {
        pattern: /(?:action item|todo|task):\s*(.+?)(?:\.|$|,)/gi,
        category: 'task',
        priority: 'medium',
        requiresAssignment: false,
        examples: ['action item: update the documentation', 'task: test the feature']
      },
      {
        pattern: /(?:urgent|asap|priority|critical):\s*(.+?)(?:\.|$|,)/gi,
        category: 'task',
        priority: 'urgent',
        requiresAssignment: false,
        examples: ['urgent: fix the bug', 'priority: call the client']
      },
      {
        pattern: /(?:decide|decision needed)\s+(?:on|about)\s+(.+?)(?:\.|$|,)/gi,
        category: 'decision',
        priority: 'medium',
        requiresAssignment: false,
        examples: ['decide on the approach', 'decision needed about the budget']
      },
      {
        pattern: /(?:remember to|don't forget|make sure)\s+(.+?)(?:\.|$|,)/gi,
        category: 'reminder',
        priority: 'low',
        requiresAssignment: false,
        examples: ['remember to backup the data', 'don\'t forget the meeting']
      }
    ];
  }

  /**
   * Process transcription segment for action item extraction
   */
  processTranscriptionSegment(segment: TranscriptionSegment): void {
    if (!this.config.enabled) return;

    this.recentSegments.push(segment);

    // Maintain sliding window of recent segments
    if (this.recentSegments.length > this.config.contextWindow * 2) {
      this.recentSegments = this.recentSegments.slice(-this.config.contextWindow);
    }

    // Analyze for action items
    this.analyzeForActionItems(segment);
  }

  /**
   * Process entire meeting session for action item extraction
   */
  processMeetingSession(session: MeetingSession): ActionItemExtractionResult {
    const startTime = Date.now();
    const actionItems: ActionItem[] = [];
    const keywordsMatched: string[] = [];
    const contextAnalyzed: string[] = [];

    // Process all segments in the session
    for (let i = 0; i < session.segments.length; i++) {
      const segment = session.segments[i];
      const context = this.buildContext(session.segments, i);

      const extractedItems = this.extractActionItemsFromSegment(
        segment,
        context,
        session.id,
        session.speakerSegments
      );

      actionItems.push(...extractedItems);

      // Track keywords and context
      const segmentKeywords = this.getMatchedKeywords(segment.text);
      keywordsMatched.push(...segmentKeywords);
      contextAnalyzed.push(segment.text);
    }

    // Remove duplicates and low-confidence items
    const filteredItems = this.filterAndDeduplicateActionItems(actionItems);

    const processingTime = Date.now() - startTime;
    const confidence = filteredItems.length > 0 ?
      filteredItems.reduce((sum, item) => sum + item.confidence, 0) / filteredItems.length : 0;

    // Add to internal collection
    this.actionItems.push(...filteredItems);
    this.updateStats(filteredItems, processingTime);

    const result: ActionItemExtractionResult = {
      actionItems: filteredItems,
      processingTime,
      confidence,
      contextAnalyzed: [...new Set(contextAnalyzed)],
      keywordsMatched: [...new Set(keywordsMatched)]
    };

    this.emit('action-items-extracted', result);
    return result;
  }

  /**
   * Analyze individual segment for action items
   */
  private analyzeForActionItems(segment: TranscriptionSegment): void {
    const context = this.buildContext(this.recentSegments, this.recentSegments.length - 1);
    const actionItems = this.extractActionItemsFromSegment(segment, context);

    if (actionItems.length > 0) {
      this.actionItems.push(...actionItems);
      this.emit('action-item-detected', { segment, actionItems });
    }
  }

  /**
   * Extract action items from a single segment with context
   */
  private extractActionItemsFromSegment(
    segment: TranscriptionSegment,
    context: string,
    sessionId?: string,
    speakerSegments?: any[]
  ): ActionItem[] {
    const actionItems: ActionItem[] = [];
    const text = segment.text.toLowerCase();

    // Check if text contains action item keywords
    if (this.config.requireKeywords && !this.containsActionItemKeywords(text)) {
      return actionItems;
    }

    // Apply extraction patterns
    for (const pattern of this.extractionPatterns) {
      const matches = text.matchAll(pattern.pattern);

      for (const match of matches) {
        const actionText = match[1]?.trim();
        if (!actionText || actionText.length < 5) continue;

        const confidence = this.calculateActionItemConfidence(
          segment,
          context,
          pattern,
          actionText
        );

        if (confidence < this.config.confidence) continue;

        const actionItem: ActionItem = {
          id: `action_${Date.now()}_${this.actionItemCounter++}`,
          text: this.cleanActionItemText(actionText),
          originalText: segment.text,
          priority: this.detectPriority(text, pattern.priority),
          confidence,
          category: pattern.category,
          status: 'pending',
          sessionId: sessionId || 'unknown',
          speakerId: this.extractSpeakerId(segment, speakerSegments),
          timestamp: segment.start * 1000 + Date.now() - this.getSessionStartTime(),
          context: context,
          keywords: this.getMatchedKeywords(segment.text),
          relatedSegments: [segment.id]
        };

        // Extract assignment if pattern requires it
        if (pattern.requiresAssignment && this.config.enablePersonAssignment) {
          actionItem.assignedTo = this.extractAssignee(text, speakerSegments);
        }

        // Extract due date if enabled
        if (this.config.enableDueDateExtraction) {
          actionItem.dueDate = this.extractDueDate(text);
        }

        actionItems.push(actionItem);
      }
    }

    return actionItems;
  }

  /**
   * Build context string from surrounding segments
   */
  private buildContext(segments: TranscriptionSegment[], currentIndex: number): string {
    const windowSize = this.config.contextWindow;
    const start = Math.max(0, currentIndex - windowSize);
    const end = Math.min(segments.length, currentIndex + windowSize + 1);

    return segments.slice(start, end)
      .map(s => s.text)
      .join(' ');
  }

  /**
   * Check if text contains action item keywords
   */
  private containsActionItemKeywords(text: string): boolean {
    for (const category of this.keywordCategories) {
      for (const keyword of category.keywords) {
        if (text.includes(keyword)) {
          return true;
        }
      }
    }
    return false;
  }

  /**
   * Get matched keywords from text
   */
  private getMatchedKeywords(text: string): string[] {
    const matched: string[] = [];
    const lowerText = text.toLowerCase();

    for (const category of this.keywordCategories) {
      for (const keyword of category.keywords) {
        if (lowerText.includes(keyword)) {
          matched.push(keyword);
        }
      }
    }

    return matched;
  }

  /**
   * Calculate confidence score for an action item
   */
  private calculateActionItemConfidence(
    segment: TranscriptionSegment,
    context: string,
    pattern: ActionItemPattern,
    actionText: string
  ): number {
    let confidence = segment.confidence || 0.8; // Base on transcription confidence

    // Keyword weight
    const keywords = this.getMatchedKeywords(segment.text);
    const keywordWeight = keywords.length * 0.1;
    confidence += keywordWeight;

    // Pattern specificity
    confidence += pattern.requiresAssignment ? 0.1 : 0.05;

    // Action text length (longer items tend to be more specific)
    const lengthWeight = Math.min(0.2, actionText.length / 100);
    confidence += lengthWeight;

    // Context relevance (if surrounded by meeting-related content)
    const contextScore = this.analyzeContextRelevance(context);
    confidence += contextScore * 0.15;

    // Presence of specific markers
    if (actionText.includes('by ') || actionText.includes('before ')) {
      confidence += 0.1; // Has time constraint
    }
    if (actionText.includes('will ') || actionText.includes('should ')) {
      confidence += 0.05; // Future action
    }

    return Math.min(1.0, confidence);
  }

  /**
   * Analyze context relevance for action item detection
   */
  private analyzeContextRelevance(context: string): number {
    const meetingKeywords = [
      'meeting', 'agenda', 'action', 'follow up', 'next steps',
      'task', 'assignment', 'decision', 'deadline'
    ];

    let relevanceScore = 0;
    const lowerContext = context.toLowerCase();

    for (const keyword of meetingKeywords) {
      if (lowerContext.includes(keyword)) {
        relevanceScore += 0.1;
      }
    }

    return Math.min(1.0, relevanceScore);
  }

  /**
   * Clean and normalize action item text
   */
  private cleanActionItemText(text: string): string {
    return text
      .replace(/^\s*(to\s+)?/, '') // Remove leading "to"
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim()
      .replace(/^(i|we|you|they)\s+/, '') // Remove pronouns at start
      .charAt(0).toUpperCase() + text.slice(1); // Capitalize first letter
  }

  /**
   * Detect priority level from text and pattern
   */
  private detectPriority(text: string, defaultPriority: ActionItem['priority']): ActionItem['priority'] {
    if (!this.config.enablePriorityDetection) {
      return defaultPriority;
    }

    const urgentKeywords = ['urgent', 'asap', 'immediately', 'critical', 'emergency'];
    const highKeywords = ['important', 'priority', 'deadline', 'soon'];
    const lowKeywords = ['when possible', 'eventually', 'sometime', 'low priority'];

    for (const keyword of urgentKeywords) {
      if (text.includes(keyword)) return 'urgent';
    }
    for (const keyword of highKeywords) {
      if (text.includes(keyword)) return 'high';
    }
    for (const keyword of lowKeywords) {
      if (text.includes(keyword)) return 'low';
    }

    return defaultPriority;
  }

  /**
   * Extract speaker ID from segment and speaker segments
   */
  private extractSpeakerId(segment: TranscriptionSegment, speakerSegments?: any[]): string | undefined {
    if (!speakerSegments) return undefined;

    // Find speaker segment that matches this transcription segment
    const speakerSegment = speakerSegments.find(ss =>
      Math.abs(ss.timestamp - (segment.start * 1000 + Date.now() - this.getSessionStartTime())) < 5000
    );

    return speakerSegment?.speakerId;
  }

  /**
   * Extract assignee from text
   */
  private extractAssignee(text: string, speakerSegments?: any[]): string | undefined {
    // Look for direct assignments
    const assignmentPatterns = [
      /(?:can you|could you|please)\s+(\w+)/gi,
      /(\w+)\s+(?:will|should|needs to)/gi,
      /assign(?:ed)?\s+to\s+(\w+)/gi
    ];

    for (const pattern of assignmentPatterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        return match[1];
      }
    }

    return undefined;
  }

  /**
   * Extract due date from text
   */
  private extractDueDate(text: string): Date | undefined {
    const now = new Date();

    // Common date patterns
    const datePatterns = [
      { pattern: /by\s+tomorrow/gi, days: 1 },
      { pattern: /by\s+next\s+week/gi, days: 7 },
      { pattern: /by\s+friday/gi, days: this.getDaysUntilDay(5) },
      { pattern: /by\s+monday/gi, days: this.getDaysUntilDay(1) },
      { pattern: /by\s+end\s+of\s+week/gi, days: this.getDaysUntilDay(5) },
      { pattern: /by\s+end\s+of\s+month/gi, days: this.getDaysUntilEndOfMonth() },
      { pattern: /(?:asap|immediately)/gi, days: 0 }
    ];

    for (const { pattern, days } of datePatterns) {
      if (pattern.test(text)) {
        const dueDate = new Date(now);
        dueDate.setDate(dueDate.getDate() + days);
        return dueDate;
      }
    }

    return undefined;
  }

  /**
   * Get days until specific day of week
   */
  private getDaysUntilDay(targetDay: number): number {
    const today = new Date().getDay();
    const days = (targetDay - today + 7) % 7;
    return days === 0 ? 7 : days; // If today is the target day, assume next week
  }

  /**
   * Get days until end of current month
   */
  private getDaysUntilEndOfMonth(): number {
    const now = new Date();
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return lastDay.getDate() - now.getDate();
  }

  /**
   * Filter and deduplicate action items
   */
  private filterAndDeduplicateActionItems(actionItems: ActionItem[]): ActionItem[] {
    // Sort by confidence
    const sorted = actionItems.sort((a, b) => b.confidence - a.confidence);

    // Remove duplicates based on similar text
    const filtered: ActionItem[] = [];
    for (const item of sorted) {
      const isDuplicate = filtered.some(existing =>
        this.calculateTextSimilarity(item.text, existing.text) > 0.8
      );

      if (!isDuplicate && filtered.length < this.config.maxActionItemsPerSession) {
        filtered.push(item);
      }
    }

    return filtered;
  }

  /**
   * Calculate text similarity between two strings
   */
  private calculateTextSimilarity(text1: string, text2: string): number {
    const words1 = text1.toLowerCase().split(/\s+/);
    const words2 = text2.toLowerCase().split(/\s+/);
    const intersection = words1.filter(word => words2.includes(word));
    const union = [...new Set([...words1, ...words2])];

    return intersection.length / union.length;
  }

  /**
   * Update statistics
   */
  private updateStats(actionItems: ActionItem[], processingTime: number): void {
    this.stats.totalExtracted += actionItems.length;
    this.stats.processingLatency = processingTime;
    this.stats.lastExtracted = Date.now();

    if (actionItems.length > 0) {
      const totalConfidence = actionItems.reduce((sum, item) => sum + item.confidence, 0);
      this.stats.averageConfidence = totalConfidence / actionItems.length;

      // Update category/priority/status counts
      actionItems.forEach(item => {
        this.stats.byCategory.set(item.category, (this.stats.byCategory.get(item.category) || 0) + 1);
        this.stats.byPriority.set(item.priority, (this.stats.byPriority.get(item.priority) || 0) + 1);
        this.stats.byStatus.set(item.status, (this.stats.byStatus.get(item.status) || 0) + 1);
      });
    }

    this.emit('stats-updated', { ...this.stats });
  }

  /**
   * Get session start time (placeholder - should be injected)
   */
  private getSessionStartTime(): number {
    return Date.now(); // This should be provided by the meeting session
  }

  /**
   * Update action item status
   */
  updateActionItemStatus(actionItemId: string, status: ActionItem['status']): boolean {
    const actionItem = this.actionItems.find(item => item.id === actionItemId);
    if (actionItem) {
      const oldStatus = actionItem.status;
      actionItem.status = status;

      // Update statistics
      this.stats.byStatus.set(oldStatus, (this.stats.byStatus.get(oldStatus) || 1) - 1);
      this.stats.byStatus.set(status, (this.stats.byStatus.get(status) || 0) + 1);

      this.emit('action-item-updated', actionItem);
      return true;
    }
    return false;
  }

  /**
   * Assign action item to person
   */
  assignActionItem(actionItemId: string, assignedTo: string): boolean {
    const actionItem = this.actionItems.find(item => item.id === actionItemId);
    if (actionItem) {
      actionItem.assignedTo = assignedTo;
      this.emit('action-item-assigned', actionItem);
      return true;
    }
    return false;
  }

  /**
   * Get action items for a specific session
   */
  getActionItemsForSession(sessionId: string): ActionItem[] {
    return this.actionItems.filter(item => item.sessionId === sessionId);
  }

  /**
   * Get all action items
   */
  getAllActionItems(): ActionItem[] {
    return [...this.actionItems];
  }

  /**
   * Get action items by status
   */
  getActionItemsByStatus(status: ActionItem['status']): ActionItem[] {
    return this.actionItems.filter(item => item.status === status);
  }

  /**
   * Get action items by priority
   */
  getActionItemsByPriority(priority: ActionItem['priority']): ActionItem[] {
    return this.actionItems.filter(item => item.priority === priority);
  }

  /**
   * Get action items assigned to person
   */
  getActionItemsForPerson(personId: string): ActionItem[] {
    return this.actionItems.filter(item => item.assignedTo === personId);
  }

  /**
   * Get extraction statistics
   */
  getStats(): ActionItemStats {
    return { ...this.stats };
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<ActionItemExtractionConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.emit('config-updated', this.config);
  }

  /**
   * Get current configuration
   */
  getConfig(): ActionItemExtractionConfig {
    return { ...this.config };
  }

  /**
   * Enable/disable action item extraction
   */
  setEnabled(enabled: boolean): void {
    this.config.enabled = enabled;
    this.emit('enabled-changed', enabled);
  }

  /**
   * Clear all action items
   */
  clearActionItems(): void {
    this.actionItems = [];
    this.stats = {
      totalExtracted: 0,
      byCategory: new Map(),
      byPriority: new Map(),
      byStatus: new Map(),
      averageConfidence: 0,
      extractionAccuracy: 0.85,
      processingLatency: 0,
      lastExtracted: 0
    };
    this.emit('action-items-cleared');
  }

  /**
   * Provide user feedback on extraction accuracy
   */
  provideFeedback(actionItemId: string, isCorrect: boolean): void {
    const actionItem = this.actionItems.find(item => item.id === actionItemId);
    if (actionItem) {
      // Update accuracy statistics based on feedback
      // This would be used to improve the extraction algorithm over time
      this.emit('feedback-received', { actionItemId, isCorrect, actionItem });
    }
  }

  /**
   * Shutdown the extractor
   */
  shutdown(): void {
    this.clearActionItems();
    this.recentSegments = [];
    this.emit('shutdown');
  }
}