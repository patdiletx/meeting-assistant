/**
 * Meeting Summary Service (MEET-003)
 * Generates automatic meeting summaries from transcription data and meeting sessions
 * Integrates with MeetingSessionDetector, ActionItemExtractor, and TranscriptionManager
 */

import { EventEmitter } from 'events';
import { TranscriptionSegment } from './types';
import { MeetingSession } from './MeetingSessionDetector';
import { ActionItem } from './ActionItemExtractor';
import { SpeakerSegment } from './SpeakerIdentificationService';

export interface MeetingSummaryConfig {
  enabled: boolean;
  summaryStyle: 'concise' | 'detailed' | 'bullet_points' | 'executive';
  includeActionItems: boolean;
  includeKeyQuotes: boolean;
  includeParticipants: boolean;
  includeTiming: boolean;
  includeTopics: boolean;
  includeSentiment: boolean;
  maxSummaryLength: number; // characters
  minMeetingDuration: number; // ms - minimum duration to generate summary
  keywordWeight: number; // weight for important keywords
  confidenceThreshold: number; // minimum confidence for summary generation
  languageModel: 'basic' | 'advanced'; // summary generation complexity
}

export interface MeetingSummarySection {
  title: string;
  content: string;
  type: 'overview' | 'participants' | 'topics' | 'decisions' | 'action_items' | 'key_quotes' | 'next_steps';
  priority: number; // 1-5, higher = more important
  confidence: number; // 0-1
}

export interface MeetingTopic {
  topic: string;
  importance: number; // 0-1
  timeSpent: number; // ms
  participants: string[]; // speaker IDs involved
  keyPoints: string[];
  sentiment: 'positive' | 'neutral' | 'negative';
  confidence: number;
}

export interface MeetingDecision {
  decision: string;
  context: string;
  participants: string[]; // who was involved
  timestamp: number;
  confidence: number;
  impact: 'low' | 'medium' | 'high';
}

export interface MeetingKeyQuote {
  quote: string;
  speaker: string;
  timestamp: number;
  context: string;
  importance: number; // 0-1
  type: 'decision' | 'insight' | 'concern' | 'action' | 'question';
}

export interface MeetingSummary {
  id: string;
  sessionId: string;
  title: string;
  generatedAt: number; // timestamp
  meetingStart: number; // timestamp
  meetingEnd: number; // timestamp
  duration: number; // ms
  participants: string[]; // speaker IDs
  participantCount: number;
  confidence: number; // overall summary confidence
  style: MeetingSummaryConfig['summaryStyle'];

  // Core content
  overview: string;
  sections: MeetingSummarySection[];

  // Extracted elements
  topics: MeetingTopic[];
  decisions: MeetingDecision[];
  actionItems: ActionItem[]; // from ActionItemExtractor
  keyQuotes: MeetingKeyQuote[];

  // Metadata
  wordCount: number;
  sentimentOverall: 'positive' | 'neutral' | 'negative';
  engagementLevel: number; // 0-1, based on participation
  productivityScore: number; // 0-1, based on decisions/actions

  // Source data references
  totalSegments: number;
  keywordsDetected: string[];
  meetingType?: 'formal' | 'informal' | 'presentation' | 'discussion';
}

export interface MeetingSummaryStats {
  totalSummariesGenerated: number;
  averageConfidence: number;
  averageWordCount: number;
  averageDuration: number;
  averageParticipants: number;
  processingLatency: number; // ms
  lastGenerated: number; // timestamp
  successRate: number; // percentage of successful summaries
  userSatisfactionScore: number; // based on feedback
  byMeetingType: Map<string, number>;
  byStyle: Map<string, number>;
}

export interface SummaryGenerationOptions {
  style?: MeetingSummaryConfig['summaryStyle'];
  includeActionItems?: boolean;
  includeKeyQuotes?: boolean;
  maxLength?: number;
  focusAreas?: string[]; // topics to emphasize
  excludeParticipants?: string[]; // speakers to exclude from quotes
}

export class MeetingSummaryService extends EventEmitter {
  private config: MeetingSummaryConfig;
  private summaries: MeetingSummary[] = [];
  private stats: MeetingSummaryStats;
  private summaryCounter = 0;
  private topicKeywords: Map<string, string[]>;
  private sentimentKeywords: Map<string, string[]>;
  private decisionKeywords: string[];

  constructor(config: Partial<MeetingSummaryConfig> = {}) {
    super();

    this.config = {
      enabled: true,
      summaryStyle: 'concise',
      includeActionItems: true,
      includeKeyQuotes: true,
      includeParticipants: true,
      includeTiming: true,
      includeTopics: true,
      includeSentiment: true,
      maxSummaryLength: 2000, // characters
      minMeetingDuration: 300000, // 5 minutes
      keywordWeight: 0.3,
      confidenceThreshold: 0.6,
      languageModel: 'basic',
      ...config
    };

    this.stats = {
      totalSummariesGenerated: 0,
      averageConfidence: 0,
      averageWordCount: 0,
      averageDuration: 0,
      averageParticipants: 0,
      processingLatency: 0,
      lastGenerated: 0,
      successRate: 1.0,
      userSatisfactionScore: 0.8,
      byMeetingType: new Map(),
      byStyle: new Map()
    };

    this.initializeKeywords();
  }

  /**
   * Initialize keyword dictionaries for topic detection and sentiment analysis
   */
  private initializeKeywords(): void {
    this.topicKeywords = new Map([
      ['technical', [
        'code', 'development', 'programming', 'software', 'system', 'architecture',
        'database', 'api', 'framework', 'library', 'deployment', 'testing',
        'bug', 'feature', 'technical', 'implementation', 'integration'
      ]],
      ['business', [
        'revenue', 'profit', 'budget', 'cost', 'investment', 'roi', 'market',
        'customer', 'client', 'sales', 'marketing', 'strategy', 'growth',
        'competition', 'opportunity', 'risk', 'business', 'commercial'
      ]],
      ['project', [
        'project', 'timeline', 'deadline', 'milestone', 'deliverable', 'scope',
        'requirements', 'planning', 'execution', 'progress', 'status',
        'resource', 'team', 'coordination', 'management', 'workflow'
      ]],
      ['product', [
        'product', 'feature', 'user', 'experience', 'design', 'interface',
        'functionality', 'usability', 'feedback', 'improvement', 'enhancement',
        'launch', 'release', 'version', 'roadmap', 'specification'
      ]],
      ['operations', [
        'process', 'procedure', 'workflow', 'efficiency', 'optimization',
        'automation', 'monitoring', 'maintenance', 'support', 'operations',
        'infrastructure', 'security', 'compliance', 'governance'
      ]],
      ['strategy', [
        'strategy', 'vision', 'mission', 'goals', 'objectives', 'planning',
        'direction', 'initiative', 'priority', 'focus', 'alignment',
        'execution', 'transformation', 'innovation', 'competitive'
      ]]
    ]);

    this.sentimentKeywords = new Map([
      ['positive', [
        'great', 'excellent', 'good', 'awesome', 'fantastic', 'amazing',
        'success', 'achieve', 'accomplish', 'progress', 'improvement',
        'opportunity', 'excited', 'happy', 'satisfied', 'pleased',
        'agree', 'support', 'love', 'like', 'appreciate', 'thanks'
      ]],
      ['negative', [
        'problem', 'issue', 'concern', 'worry', 'difficult', 'challenge',
        'bad', 'terrible', 'awful', 'disappointed', 'frustrated', 'angry',
        'disagree', 'oppose', 'reject', 'fail', 'failure', 'mistake',
        'error', 'bug', 'broken', 'wrong', 'impossible', 'stuck'
      ]],
      ['neutral', [
        'discuss', 'consider', 'review', 'analyze', 'evaluate', 'assess',
        'think', 'maybe', 'perhaps', 'possibly', 'potentially', 'suggest',
        'recommend', 'propose', 'option', 'alternative', 'approach'
      ]]
    ]);

    this.decisionKeywords = [
      'decide', 'decision', 'chosen', 'selected', 'approved', 'agreed',
      'finalized', 'concluded', 'resolved', 'settled', 'determined',
      'go with', 'move forward', 'proceed with', 'accept', 'reject'
    ];
  }

  /**
   * Generate summary for a completed meeting session
   */
  async generateSummary(
    session: MeetingSession,
    actionItems: ActionItem[] = [],
    speakerSegments: SpeakerSegment[] = [],
    options: SummaryGenerationOptions = {}
  ): Promise<MeetingSummary> {
    if (!this.config.enabled) {
      throw new Error('Meeting summary service is disabled');
    }

    if (!session.endTime || !session.duration) {
      throw new Error('Cannot generate summary for incomplete session');
    }

    if (session.duration < this.config.minMeetingDuration) {
      throw new Error(`Meeting too short for summary (${session.duration}ms < ${this.config.minMeetingDuration}ms)`);
    }

    const startTime = Date.now();
    console.log(`Generating summary for meeting session: ${session.id}`);

    try {
      // Merge config with options
      const summaryOptions = {
        style: options.style || this.config.summaryStyle,
        includeActionItems: options.includeActionItems ?? this.config.includeActionItems,
        includeKeyQuotes: options.includeKeyQuotes ?? this.config.includeKeyQuotes,
        maxLength: options.maxLength || this.config.maxSummaryLength,
        focusAreas: options.focusAreas || [],
        excludeParticipants: options.excludeParticipants || []
      };

      // Analyze meeting content
      const topics = this.extractTopics(session.segments, speakerSegments);
      const decisions = this.extractDecisions(session.segments, speakerSegments);
      const keyQuotes = summaryOptions.includeKeyQuotes ?
        this.extractKeyQuotes(session.segments, speakerSegments, summaryOptions.excludeParticipants) : [];

      // Calculate engagement and productivity metrics
      const engagementLevel = this.calculateEngagementLevel(session, speakerSegments);
      const productivityScore = this.calculateProductivityScore(decisions, actionItems);
      const sentimentOverall = this.calculateOverallSentiment(session.segments);

      // Generate title
      const title = this.generateMeetingTitle(session, topics);

      // Generate overview
      const overview = this.generateOverview(session, topics, decisions, summaryOptions);

      // Generate sections based on style
      const sections = this.generateSections(
        session,
        topics,
        decisions,
        actionItems,
        keyQuotes,
        summaryOptions
      );

      // Calculate confidence
      const confidence = this.calculateSummaryConfidence(session, topics, decisions, actionItems);

      if (confidence < this.config.confidenceThreshold) {
        console.warn(`Summary confidence ${confidence} below threshold ${this.config.confidenceThreshold}`);
      }

      const summary: MeetingSummary = {
        id: `summary_${Date.now()}_${this.summaryCounter++}`,
        sessionId: session.id,
        title,
        generatedAt: Date.now(),
        meetingStart: session.startTime,
        meetingEnd: session.endTime,
        duration: session.duration,
        participants: session.participants,
        participantCount: session.participants.length,
        confidence,
        style: summaryOptions.style,
        overview,
        sections,
        topics,
        decisions,
        actionItems: summaryOptions.includeActionItems ? actionItems : [],
        keyQuotes,
        wordCount: this.calculateWordCount(overview, sections),
        sentimentOverall,
        engagementLevel,
        productivityScore,
        totalSegments: session.segments.length,
        keywordsDetected: session.keywordsDetected,
        meetingType: session.meetingType
      };

      // Store summary
      this.summaries.push(summary);
      this.updateStats(summary, Date.now() - startTime);

      this.emit('summary-generated', summary);
      console.log(`Summary generated for session ${session.id} in ${Date.now() - startTime}ms`);

      return summary;

    } catch (error) {
      console.error('Error generating meeting summary:', error);
      this.emit('error', error);
      throw error;
    }
  }

  /**
   * Extract topics from meeting segments
   */
  private extractTopics(segments: TranscriptionSegment[], speakerSegments: SpeakerSegment[]): MeetingTopic[] {
    const topics: Map<string, MeetingTopic> = new Map();
    const topicTimeTracking: Map<string, number[]> = new Map();

    // Analyze each segment for topic keywords
    segments.forEach((segment, index) => {
      const text = segment.text.toLowerCase();
      const segmentStart = segment.start * 1000;
      const segmentDuration = (segment.end - segment.start) * 1000;

      // Find speakers for this segment
      const relevantSpeakers = speakerSegments
        .filter(ss => Math.abs(ss.timestamp - segmentStart) < 5000)
        .map(ss => ss.speakerId);

      // Check for topic keywords
      for (const [topicCategory, keywords] of this.topicKeywords) {
        const matches = keywords.filter(keyword => text.includes(keyword));

        if (matches.length > 0) {
          if (!topics.has(topicCategory)) {
            topics.set(topicCategory, {
              topic: topicCategory,
              importance: 0,
              timeSpent: 0,
              participants: [],
              keyPoints: [],
              sentiment: 'neutral',
              confidence: 0
            });
            topicTimeTracking.set(topicCategory, []);
          }

          const topic = topics.get(topicCategory)!;
          topic.timeSpent += segmentDuration;
          topic.participants = [...new Set([...topic.participants, ...relevantSpeakers])];
          topic.keyPoints.push(...matches);
          topicTimeTracking.get(topicCategory)!.push(segmentStart);

          // Update importance based on frequency and speaker engagement
          topic.importance += matches.length * 0.1 + relevantSpeakers.length * 0.05;
        }
      }
    });

    // Calculate final metrics for each topic
    const topicList = Array.from(topics.values()).map(topic => {
      // Normalize importance (0-1)
      topic.importance = Math.min(1.0, topic.importance);

      // Calculate sentiment for this topic
      topic.sentiment = this.calculateTopicSentiment(segments, topic.topic);

      // Calculate confidence based on keyword matches and time spent
      const keywordCount = topic.keyPoints.length;
      const timeRatio = topic.timeSpent / (segments.length * 1000); // rough estimate
      topic.confidence = Math.min(1.0, (keywordCount * 0.1 + timeRatio * 0.5 + topic.participants.length * 0.1));

      // Remove duplicate key points
      topic.keyPoints = [...new Set(topic.keyPoints)];

      return topic;
    });

    // Sort by importance and return top topics
    return topicList
      .sort((a, b) => b.importance - a.importance)
      .slice(0, 8); // Max 8 topics
  }

  /**
   * Extract decisions from meeting segments
   */
  private extractDecisions(segments: TranscriptionSegment[], speakerSegments: SpeakerSegment[]): MeetingDecision[] {
    const decisions: MeetingDecision[] = [];

    segments.forEach(segment => {
      const text = segment.text.toLowerCase();
      const segmentStart = segment.start * 1000;

      // Check for decision keywords
      const decisionKeywordMatch = this.decisionKeywords.find(keyword => text.includes(keyword));

      if (decisionKeywordMatch) {
        // Find context around the decision
        const segmentIndex = segments.indexOf(segment);
        const contextSegments = segments.slice(
          Math.max(0, segmentIndex - 2),
          Math.min(segments.length, segmentIndex + 3)
        );
        const context = contextSegments.map(s => s.text).join(' ');

        // Find participants involved
        const relevantSpeakers = speakerSegments
          .filter(ss => Math.abs(ss.timestamp - segmentStart) < 10000)
          .map(ss => ss.speakerId);

        // Calculate impact based on keywords and participants
        const impactKeywords = ['critical', 'important', 'major', 'significant', 'key'];
        const hasHighImpact = impactKeywords.some(keyword => text.includes(keyword));
        const impact = hasHighImpact ? 'high' :
                      relevantSpeakers.length > 2 ? 'medium' : 'low';

        // Calculate confidence
        const confidence = Math.min(1.0,
          0.5 + // Base confidence
          (relevantSpeakers.length * 0.1) + // More speakers = higher confidence
          (hasHighImpact ? 0.2 : 0) + // Impact keywords boost confidence
          (segment.confidence || 0.8) * 0.3 // Transcription confidence
        );

        const decision: MeetingDecision = {
          decision: this.extractDecisionText(segment.text, decisionKeywordMatch),
          context,
          participants: [...new Set(relevantSpeakers)],
          timestamp: segmentStart,
          confidence,
          impact: impact as MeetingDecision['impact']
        };

        decisions.push(decision);
      }
    });

    // Remove duplicates and sort by confidence
    return decisions
      .filter((decision, index, array) =>
        array.findIndex(d => this.calculateTextSimilarity(d.decision, decision.decision) > 0.7) === index
      )
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 10); // Max 10 decisions
  }

  /**
   * Extract key quotes from meeting segments
   */
  private extractKeyQuotes(
    segments: TranscriptionSegment[],
    speakerSegments: SpeakerSegment[],
    excludeParticipants: string[] = []
  ): MeetingKeyQuote[] {
    const quotes: MeetingKeyQuote[] = [];

    segments.forEach(segment => {
      const text = segment.text;
      const segmentStart = segment.start * 1000;

      // Skip short segments
      if (text.length < 20) return;

      // Find speaker
      const speakerSegment = speakerSegments.find(ss =>
        Math.abs(ss.timestamp - segmentStart) < 3000
      );

      if (!speakerSegment || excludeParticipants.includes(speakerSegment.speakerId)) {
        return;
      }

      // Calculate importance based on various factors
      let importance = 0;

      // Check for important patterns
      if (text.includes('?')) importance += 0.2; // Questions are often important
      if (text.includes('!')) importance += 0.1; // Exclamations show emphasis
      if (text.match(/\b(key|important|critical|significant|main)\b/i)) importance += 0.3;
      if (text.match(/\b(decision|conclude|agree|disagree)\b/i)) importance += 0.3;
      if (text.match(/\b(action|next|follow|todo)\b/i)) importance += 0.2;
      if (text.match(/\b(concern|issue|problem|risk)\b/i)) importance += 0.2;

      // Length factor (longer quotes often more substantial)
      importance += Math.min(0.3, text.length / 200);

      // Transcription confidence
      importance += (segment.confidence || 0.8) * 0.2;

      // Only include quotes above threshold
      if (importance < 0.4) return;

      // Determine quote type
      let type: MeetingKeyQuote['type'] = 'insight';
      if (text.match(/\b(decision|decide|choose|select)\b/i)) type = 'decision';
      if (text.match(/\b(action|will|should|need to)\b/i)) type = 'action';
      if (text.match(/\b(concern|worry|issue|problem)\b/i)) type = 'concern';
      if (text.includes('?')) type = 'question';

      // Build context
      const segmentIndex = segments.indexOf(segment);
      const contextSegments = segments.slice(
        Math.max(0, segmentIndex - 1),
        Math.min(segments.length, segmentIndex + 2)
      );
      const context = contextSegments.map(s => s.text).join(' ');

      const quote: MeetingKeyQuote = {
        quote: text,
        speaker: speakerSegment.speakerId,
        timestamp: segmentStart,
        context,
        importance: Math.min(1.0, importance),
        type
      };

      quotes.push(quote);
    });

    // Sort by importance and return top quotes
    return quotes
      .sort((a, b) => b.importance - a.importance)
      .slice(0, 12); // Max 12 key quotes
  }

  /**
   * Generate meeting title based on content analysis
   */
  private generateMeetingTitle(session: MeetingSession, topics: MeetingTopic[]): string {
    // Start with default based on meeting type
    let title = '';

    switch (session.meetingType) {
      case 'presentation':
        title = 'Presentation Session';
        break;
      case 'formal':
        title = 'Formal Meeting';
        break;
      case 'discussion':
        title = 'Team Discussion';
        break;
      default:
        title = 'Meeting Session';
    }

    // Enhance with top topic if available
    if (topics.length > 0) {
      const topTopic = topics[0];
      const topicName = topTopic.topic.charAt(0).toUpperCase() + topTopic.topic.slice(1);
      title = `${topicName} ${title}`;
    }

    // Add date for uniqueness
    const date = new Date(session.startTime);
    const dateStr = date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });

    return `${title} - ${dateStr}`;
  }

  /**
   * Generate overview section
   */
  private generateOverview(
    session: MeetingSession,
    topics: MeetingTopic[],
    decisions: MeetingDecision[],
    options: SummaryGenerationOptions
  ): string {
    const duration = this.formatDuration(session.duration || 0);
    const participantCount = session.participants.length;
    const topicCount = topics.length;
    const decisionCount = decisions.length;

    let overview = '';

    if (options.style === 'executive') {
      overview = `Executive Summary: ${participantCount}-person meeting covering ${topicCount} key topics over ${duration}. `;
      if (decisionCount > 0) {
        overview += `${decisionCount} decisions reached. `;
      }
      if (topics.length > 0) {
        overview += `Primary focus: ${topics[0].topic}.`;
      }
    } else if (options.style === 'bullet_points') {
      overview = `Meeting Overview:\n`;
      overview += `• Duration: ${duration}\n`;
      overview += `• Participants: ${participantCount}\n`;
      overview += `• Topics discussed: ${topicCount}\n`;
      if (decisionCount > 0) {
        overview += `• Decisions made: ${decisionCount}\n`;
      }
    } else {
      // concise or detailed
      overview = `This ${duration} meeting involved ${participantCount} participants discussing ${topicCount} main topics. `;

      if (decisionCount > 0) {
        overview += `${decisionCount} key decisions were made. `;
      }

      if (topics.length > 0) {
        const topTopics = topics.slice(0, 2).map(t => t.topic).join(' and ');
        overview += `The discussion primarily focused on ${topTopics}.`;
      }

      if (options.style === 'detailed' && session.meetingType) {
        overview += ` The meeting was characterized as a ${session.meetingType} session.`;
      }
    }

    return overview;
  }

  /**
   * Generate summary sections based on style
   */
  private generateSections(
    session: MeetingSession,
    topics: MeetingTopic[],
    decisions: MeetingDecision[],
    actionItems: ActionItem[],
    keyQuotes: MeetingKeyQuote[],
    options: SummaryGenerationOptions
  ): MeetingSummarySection[] {
    const sections: MeetingSummarySection[] = [];

    // Participants section
    if (this.config.includeParticipants && session.participants.length > 0) {
      sections.push({
        title: 'Participants',
        content: this.generateParticipantsSection(session.participants),
        type: 'participants',
        priority: 3,
        confidence: 1.0
      });
    }

    // Topics section
    if (this.config.includeTopics && topics.length > 0) {
      sections.push({
        title: 'Topics Discussed',
        content: this.generateTopicsSection(topics, options),
        type: 'topics',
        priority: 5,
        confidence: topics.reduce((sum, t) => sum + t.confidence, 0) / topics.length
      });
    }

    // Decisions section
    if (decisions.length > 0) {
      sections.push({
        title: 'Key Decisions',
        content: this.generateDecisionsSection(decisions, options),
        type: 'decisions',
        priority: 5,
        confidence: decisions.reduce((sum, d) => sum + d.confidence, 0) / decisions.length
      });
    }

    // Action Items section
    if (options.includeActionItems && actionItems.length > 0) {
      sections.push({
        title: 'Action Items',
        content: this.generateActionItemsSection(actionItems, options),
        type: 'action_items',
        priority: 4,
        confidence: actionItems.reduce((sum, a) => sum + a.confidence, 0) / actionItems.length
      });
    }

    // Key Quotes section
    if (options.includeKeyQuotes && keyQuotes.length > 0) {
      sections.push({
        title: 'Key Quotes',
        content: this.generateKeyQuotesSection(keyQuotes, options),
        type: 'key_quotes',
        priority: 2,
        confidence: keyQuotes.reduce((sum, q) => sum + q.importance, 0) / keyQuotes.length
      });
    }

    // Next Steps section (if there are action items)
    if (actionItems.length > 0) {
      const nextSteps = this.generateNextStepsSection(actionItems, decisions);
      if (nextSteps) {
        sections.push({
          title: 'Next Steps',
          content: nextSteps,
          type: 'next_steps',
          priority: 4,
          confidence: 0.8
        });
      }
    }

    // Sort by priority (highest first)
    return sections.sort((a, b) => b.priority - a.priority);
  }

  /**
   * Generate participants section content
   */
  private generateParticipantsSection(participants: string[]): string {
    if (participants.length === 0) return 'No participants identified.';

    return `Meeting included ${participants.length} participants: ${participants.join(', ')}.`;
  }

  /**
   * Generate topics section content
   */
  private generateTopicsSection(topics: MeetingTopic[], options: SummaryGenerationOptions): string {
    if (options.style === 'bullet_points') {
      return topics.map(topic =>
        `• ${topic.topic.charAt(0).toUpperCase() + topic.topic.slice(1)}: ${this.formatDuration(topic.timeSpent)} discussion`
      ).join('\n');
    }

    const topTopics = topics.slice(0, 5);
    let content = `The meeting covered ${topics.length} main topics. `;

    if (topTopics.length > 0) {
      content += 'Key areas of discussion included: ';
      content += topTopics.map(topic => {
        const name = topic.topic.charAt(0).toUpperCase() + topic.topic.slice(1);
        return `${name} (${this.formatDuration(topic.timeSpent)})`;
      }).join(', ') + '.';
    }

    return content;
  }

  /**
   * Generate decisions section content
   */
  private generateDecisionsSection(decisions: MeetingDecision[], options: SummaryGenerationOptions): string {
    if (options.style === 'bullet_points') {
      return decisions.map((decision, index) =>
        `• ${decision.decision}`
      ).join('\n');
    }

    let content = `${decisions.length} key decisions were made during the meeting:\n\n`;

    decisions.forEach((decision, index) => {
      content += `${index + 1}. ${decision.decision}`;
      if (decision.participants.length > 0) {
        content += ` (involving ${decision.participants.join(', ')})`;
      }
      content += '\n';
    });

    return content.trim();
  }

  /**
   * Generate action items section content
   */
  private generateActionItemsSection(actionItems: ActionItem[], options: SummaryGenerationOptions): string {
    if (options.style === 'bullet_points') {
      return actionItems.map(item => {
        let line = `• ${item.text}`;
        if (item.assignedTo) line += ` (${item.assignedTo})`;
        if (item.dueDate) line += ` - Due: ${item.dueDate.toLocaleDateString()}`;
        return line;
      }).join('\n');
    }

    let content = `${actionItems.length} action items were identified:\n\n`;

    actionItems.forEach((item, index) => {
      content += `${index + 1}. ${item.text}`;
      if (item.assignedTo) content += ` (Assigned to: ${item.assignedTo})`;
      if (item.dueDate) content += ` - Due: ${item.dueDate.toLocaleDateString()}`;
      content += `\n`;
    });

    return content.trim();
  }

  /**
   * Generate key quotes section content
   */
  private generateKeyQuotesSection(keyQuotes: MeetingKeyQuote[], options: SummaryGenerationOptions): string {
    const topQuotes = keyQuotes.slice(0, 6); // Limit to top 6 quotes

    if (options.style === 'bullet_points') {
      return topQuotes.map(quote =>
        `• "${quote.quote}" - ${quote.speaker}`
      ).join('\n');
    }

    let content = 'Notable quotes from the meeting:\n\n';

    topQuotes.forEach(quote => {
      content += `"${quote.quote}"\n— ${quote.speaker}\n\n`;
    });

    return content.trim();
  }

  /**
   * Generate next steps section content
   */
  private generateNextStepsSection(actionItems: ActionItem[], decisions: MeetingDecision[]): string {
    const urgentItems = actionItems.filter(item => item.priority === 'urgent' || item.priority === 'high');
    const upcomingDeadlines = actionItems.filter(item =>
      item.dueDate && item.dueDate.getTime() - Date.now() < 7 * 24 * 60 * 60 * 1000 // within 7 days
    );

    if (urgentItems.length === 0 && upcomingDeadlines.length === 0) {
      return '';
    }

    let content = 'Immediate next steps:\n';

    if (urgentItems.length > 0) {
      content += `\nHigh priority items:\n`;
      urgentItems.forEach(item => {
        content += `- ${item.text}`;
        if (item.assignedTo) content += ` (${item.assignedTo})`;
        content += '\n';
      });
    }

    if (upcomingDeadlines.length > 0) {
      content += `\nUpcoming deadlines:\n`;
      upcomingDeadlines.forEach(item => {
        content += `- ${item.text} - Due: ${item.dueDate!.toLocaleDateString()}`;
        if (item.assignedTo) content += ` (${item.assignedTo})`;
        content += '\n';
      });
    }

    return content.trim();
  }

  /**
   * Calculate engagement level based on speaker participation
   */
  private calculateEngagementLevel(session: MeetingSession, speakerSegments: SpeakerSegment[]): number {
    if (session.participants.length === 0) return 0;

    // Calculate speaking time distribution
    const speakingTime: Map<string, number> = new Map();
    speakerSegments.forEach(segment => {
      const current = speakingTime.get(segment.speakerId) || 0;
      speakingTime.set(segment.speakerId, current + (segment.duration || 1000));
    });

    // Calculate balance of participation
    const totalTime = Array.from(speakingTime.values()).reduce((sum, time) => sum + time, 0);
    if (totalTime === 0) return 0;

    const participantRatios = Array.from(speakingTime.values()).map(time => time / totalTime);

    // Higher engagement when participation is more balanced
    const maxRatio = Math.max(...participantRatios);
    const minRatio = Math.min(...participantRatios);
    const balance = 1 - (maxRatio - minRatio);

    // Factor in number of participants who spoke
    const activeSpeakers = speakingTime.size;
    const participationRatio = activeSpeakers / session.participants.length;

    return Math.min(1.0, balance * 0.6 + participationRatio * 0.4);
  }

  /**
   * Calculate productivity score based on decisions and actions
   */
  private calculateProductivityScore(decisions: MeetingDecision[], actionItems: ActionItem[]): number {
    let score = 0;

    // Base score from decisions
    score += Math.min(0.4, decisions.length * 0.1);

    // Score from action items
    score += Math.min(0.4, actionItems.length * 0.05);

    // Bonus for high-impact decisions
    const highImpactDecisions = decisions.filter(d => d.impact === 'high').length;
    score += highImpactDecisions * 0.1;

    // Bonus for urgent/high priority action items
    const urgentActions = actionItems.filter(a => a.priority === 'urgent' || a.priority === 'high').length;
    score += urgentActions * 0.05;

    // Bonus for assigned action items (shows ownership)
    const assignedActions = actionItems.filter(a => a.assignedTo).length;
    score += assignedActions * 0.02;

    return Math.min(1.0, score);
  }

  /**
   * Calculate overall sentiment from segments
   */
  private calculateOverallSentiment(segments: TranscriptionSegment[]): 'positive' | 'neutral' | 'negative' {
    let positiveScore = 0;
    let negativeScore = 0;

    segments.forEach(segment => {
      const text = segment.text.toLowerCase();

      // Check positive keywords
      const positiveWords = this.sentimentKeywords.get('positive') || [];
      positiveScore += positiveWords.filter(word => text.includes(word)).length;

      // Check negative keywords
      const negativeWords = this.sentimentKeywords.get('negative') || [];
      negativeScore += negativeWords.filter(word => text.includes(word)).length;
    });

    if (positiveScore > negativeScore * 1.2) return 'positive';
    if (negativeScore > positiveScore * 1.2) return 'negative';
    return 'neutral';
  }

  /**
   * Calculate topic-specific sentiment
   */
  private calculateTopicSentiment(segments: TranscriptionSegment[], topic: string): 'positive' | 'neutral' | 'negative' {
    const topicKeywords = this.topicKeywords.get(topic) || [];
    let positiveScore = 0;
    let negativeScore = 0;

    segments.forEach(segment => {
      const text = segment.text.toLowerCase();

      // Only analyze segments that mention this topic
      const hasTopic = topicKeywords.some(keyword => text.includes(keyword));
      if (!hasTopic) return;

      // Check sentiment in topic-related segments
      const positiveWords = this.sentimentKeywords.get('positive') || [];
      positiveScore += positiveWords.filter(word => text.includes(word)).length;

      const negativeWords = this.sentimentKeywords.get('negative') || [];
      negativeScore += negativeWords.filter(word => text.includes(word)).length;
    });

    if (positiveScore > negativeScore) return 'positive';
    if (negativeScore > positiveScore) return 'negative';
    return 'neutral';
  }

  /**
   * Calculate summary confidence score
   */
  private calculateSummaryConfidence(
    session: MeetingSession,
    topics: MeetingTopic[],
    decisions: MeetingDecision[],
    actionItems: ActionItem[]
  ): number {
    let confidence = 0.5; // Base confidence

    // Transcription quality factor
    const avgTranscriptionConfidence = session.segments.reduce(
      (sum, s) => sum + (s.confidence || 0.8), 0
    ) / session.segments.length;
    confidence += avgTranscriptionConfidence * 0.2;

    // Content richness factor
    confidence += Math.min(0.1, topics.length * 0.02);
    confidence += Math.min(0.1, decisions.length * 0.03);
    confidence += Math.min(0.1, actionItems.length * 0.02);

    // Meeting duration factor (longer meetings generally have more content)
    const durationFactor = Math.min(0.1, (session.duration || 0) / (60 * 60 * 1000)); // 1 hour = max factor
    confidence += durationFactor;

    // Participant engagement factor
    confidence += Math.min(0.1, session.participants.length * 0.02);

    return Math.min(1.0, confidence);
  }

  /**
   * Extract decision text from a segment
   */
  private extractDecisionText(text: string, keyword: string): string {
    const sentences = text.split(/[.!?]+/);
    const decisionSentence = sentences.find(s => s.toLowerCase().includes(keyword));

    if (decisionSentence) {
      return decisionSentence.trim();
    }

    // Fallback: return text around the keyword
    const keywordIndex = text.toLowerCase().indexOf(keyword);
    if (keywordIndex !== -1) {
      const start = Math.max(0, keywordIndex - 50);
      const end = Math.min(text.length, keywordIndex + 100);
      return text.substring(start, end).trim();
    }

    return text;
  }

  /**
   * Calculate text similarity for deduplication
   */
  private calculateTextSimilarity(text1: string, text2: string): number {
    const words1 = text1.toLowerCase().split(/\s+/);
    const words2 = text2.toLowerCase().split(/\s+/);
    const intersection = words1.filter(word => words2.includes(word));
    const union = [...new Set([...words1, ...words2])];

    return intersection.length / union.length;
  }

  /**
   * Calculate word count for summary
   */
  private calculateWordCount(overview: string, sections: MeetingSummarySection[]): number {
    const allText = overview + ' ' + sections.map(s => s.content).join(' ');
    return allText.split(/\s+/).length;
  }

  /**
   * Format duration for display
   */
  private formatDuration(ms: number): string {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else if (minutes > 0) {
      return `${minutes}m`;
    } else {
      return `${totalSeconds}s`;
    }
  }

  /**
   * Update statistics after generating a summary
   */
  private updateStats(summary: MeetingSummary, processingTime: number): void {
    this.stats.totalSummariesGenerated++;
    this.stats.processingLatency = processingTime;
    this.stats.lastGenerated = Date.now();

    // Update averages
    const total = this.stats.totalSummariesGenerated;
    this.stats.averageConfidence = (this.stats.averageConfidence * (total - 1) + summary.confidence) / total;
    this.stats.averageWordCount = (this.stats.averageWordCount * (total - 1) + summary.wordCount) / total;
    this.stats.averageDuration = (this.stats.averageDuration * (total - 1) + summary.duration) / total;
    this.stats.averageParticipants = (this.stats.averageParticipants * (total - 1) + summary.participantCount) / total;

    // Update counters
    if (summary.meetingType) {
      this.stats.byMeetingType.set(
        summary.meetingType,
        (this.stats.byMeetingType.get(summary.meetingType) || 0) + 1
      );
    }

    this.stats.byStyle.set(
      summary.style,
      (this.stats.byStyle.get(summary.style) || 0) + 1
    );

    this.emit('stats-updated', { ...this.stats });
  }

  /**
   * Get summary by ID
   */
  getSummary(summaryId: string): MeetingSummary | undefined {
    return this.summaries.find(s => s.id === summaryId);
  }

  /**
   * Get summaries for a session
   */
  getSummariesForSession(sessionId: string): MeetingSummary[] {
    return this.summaries.filter(s => s.sessionId === sessionId);
  }

  /**
   * Get all summaries
   */
  getAllSummaries(): MeetingSummary[] {
    return [...this.summaries];
  }

  /**
   * Get recent summaries
   */
  getRecentSummaries(limit: number = 10): MeetingSummary[] {
    return this.summaries
      .sort((a, b) => b.generatedAt - a.generatedAt)
      .slice(0, limit);
  }

  /**
   * Delete summary
   */
  deleteSummary(summaryId: string): boolean {
    const index = this.summaries.findIndex(s => s.id === summaryId);
    if (index !== -1) {
      this.summaries.splice(index, 1);
      this.emit('summary-deleted', summaryId);
      return true;
    }
    return false;
  }

  /**
   * Export summary to text format
   */
  exportSummaryToText(summaryId: string): string {
    const summary = this.getSummary(summaryId);
    if (!summary) {
      throw new Error(`Summary not found: ${summaryId}`);
    }

    let text = `${summary.title}\n`;
    text += `${'='.repeat(summary.title.length)}\n\n`;

    text += `Generated: ${new Date(summary.generatedAt).toLocaleString()}\n`;
    text += `Meeting Duration: ${this.formatDuration(summary.duration)}\n`;
    text += `Participants: ${summary.participantCount}\n`;
    text += `Confidence: ${(summary.confidence * 100).toFixed(1)}%\n\n`;

    text += `Overview\n--------\n${summary.overview}\n\n`;

    summary.sections.forEach(section => {
      text += `${section.title}\n${'-'.repeat(section.title.length)}\n`;
      text += `${section.content}\n\n`;
    });

    return text;
  }

  /**
   * Export summary to JSON format
   */
  exportSummaryToJSON(summaryId: string): string {
    const summary = this.getSummary(summaryId);
    if (!summary) {
      throw new Error(`Summary not found: ${summaryId}`);
    }

    return JSON.stringify(summary, null, 2);
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<MeetingSummaryConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.emit('config-updated', this.config);
  }

  /**
   * Get current configuration
   */
  getConfig(): MeetingSummaryConfig {
    return { ...this.config };
  }

  /**
   * Get statistics
   */
  getStats(): MeetingSummaryStats {
    return { ...this.stats };
  }

  /**
   * Enable/disable summary generation
   */
  setEnabled(enabled: boolean): void {
    this.config.enabled = enabled;
    this.emit('enabled-changed', enabled);
  }

  /**
   * Clear all summaries
   */
  clearSummaries(): void {
    this.summaries = [];
    this.stats = {
      totalSummariesGenerated: 0,
      averageConfidence: 0,
      averageWordCount: 0,
      averageDuration: 0,
      averageParticipants: 0,
      processingLatency: 0,
      lastGenerated: 0,
      successRate: 1.0,
      userSatisfactionScore: 0.8,
      byMeetingType: new Map(),
      byStyle: new Map()
    };
    this.emit('summaries-cleared');
  }

  /**
   * Provide user feedback on summary quality
   */
  provideFeedback(summaryId: string, rating: number, feedback?: string): void {
    const summary = this.getSummary(summaryId);
    if (summary) {
      // Update user satisfaction score
      const currentTotal = this.stats.totalSummariesGenerated;
      this.stats.userSatisfactionScore =
        (this.stats.userSatisfactionScore * (currentTotal - 1) + rating) / currentTotal;

      this.emit('feedback-received', { summaryId, rating, feedback, summary });
    }
  }

  /**
   * Shutdown the service
   */
  shutdown(): void {
    console.log('Shutting down meeting summary service...');
    this.clearSummaries();
    this.emit('shutdown');
  }
}