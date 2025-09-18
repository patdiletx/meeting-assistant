/**
 * Meeting Summary Display Component (MEET-003)
 * Shows generated meeting summaries with detailed view and export options
 */

import React, { useState, useEffect } from 'react';
import { MeetingSummary, MeetingSummaryStats, MeetingSummarySection } from '../../audio/MeetingSummaryService';

interface MeetingSummaryDisplayProps {
  summaries: MeetingSummary[];
  stats: MeetingSummaryStats;
  onExportSummary?: (summaryId: string, format: 'text' | 'json') => void;
  onDeleteSummary?: (summaryId: string) => void;
  onProvideFeedback?: (summaryId: string, rating: number, feedback?: string) => void;
  className?: string;
}

export const MeetingSummaryDisplay: React.FC<MeetingSummaryDisplayProps> = ({
  summaries,
  stats,
  onExportSummary,
  onDeleteSummary,
  onProvideFeedback,
  className = ''
}) => {
  const [selectedSummary, setSelectedSummary] = useState<MeetingSummary | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'detail'>('list');
  const [filter, setFilter] = useState<{
    style?: MeetingSummary['style'];
    meetingType?: MeetingSummary['meetingType'];
    minConfidence?: number;
  }>({});
  const [sortBy, setSortBy] = useState<'date' | 'confidence' | 'duration' | 'participants'>('date');
  const [feedbackForm, setFeedbackForm] = useState<{
    summaryId: string;
    rating: number;
    feedback: string;
  } | null>(null);

  const filteredSummaries = summaries.filter(summary => {
    if (filter.style && summary.style !== filter.style) return false;
    if (filter.meetingType && summary.meetingType !== filter.meetingType) return false;
    if (filter.minConfidence && summary.confidence < filter.minConfidence) return false;
    return true;
  });

  const sortedSummaries = [...filteredSummaries].sort((a, b) => {
    switch (sortBy) {
      case 'confidence':
        return b.confidence - a.confidence;
      case 'duration':
        return b.duration - a.duration;
      case 'participants':
        return b.participantCount - a.participantCount;
      case 'date':
      default:
        return b.generatedAt - a.generatedAt;
    }
  });

  const getConfidenceColor = (confidence: number): string => {
    if (confidence >= 0.8) return 'text-green-600';
    if (confidence >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getSentimentIcon = (sentiment: MeetingSummary['sentimentOverall']): string => {
    switch (sentiment) {
      case 'positive': return '😊';
      case 'negative': return '😟';
      case 'neutral': return '😐';
    }
  };

  const getStyleBadgeColor = (style: MeetingSummary['style']): string => {
    switch (style) {
      case 'executive': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'detailed': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'bullet_points': return 'bg-green-100 text-green-800 border-green-200';
      case 'concise': return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getSectionIcon = (type: MeetingSummarySection['type']): string => {
    switch (type) {
      case 'overview': return '📋';
      case 'participants': return '👥';
      case 'topics': return '💬';
      case 'decisions': return '✅';
      case 'action_items': return '📝';
      case 'key_quotes': return '💬';
      case 'next_steps': return '➡️';
      default: return '📄';
    }
  };

  const formatDuration = (ms: number): string => {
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
  };

  const formatDate = (timestamp: number): string => {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  };

  const renderStatsCard = () => (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-3">Summary Statistics</h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="text-center">
          <div className="text-2xl font-bold text-blue-600">{stats.totalSummariesGenerated}</div>
          <div className="text-sm text-gray-600">Total Summaries</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-green-600">
            {(stats.averageConfidence * 100).toFixed(1)}%
          </div>
          <div className="text-sm text-gray-600">Avg Confidence</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-purple-600">{Math.round(stats.averageWordCount)}</div>
          <div className="text-sm text-gray-600">Avg Words</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-orange-600">
            {formatDuration(stats.averageDuration)}
          </div>
          <div className="text-sm text-gray-600">Avg Duration</div>
        </div>
      </div>
    </div>
  );

  const renderFilterControls = () => (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-4">
      <div className="flex flex-wrap gap-4 items-center">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Style</label>
          <select
            value={filter.style || ''}
            onChange={(e) => setFilter(prev => ({ ...prev, style: e.target.value as any || undefined }))}
            className="border border-gray-300 rounded-md px-3 py-1 text-sm"
          >
            <option value="">All Styles</option>
            <option value="concise">Concise</option>
            <option value="detailed">Detailed</option>
            <option value="bullet_points">Bullet Points</option>
            <option value="executive">Executive</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Meeting Type</label>
          <select
            value={filter.meetingType || ''}
            onChange={(e) => setFilter(prev => ({ ...prev, meetingType: e.target.value as any || undefined }))}
            className="border border-gray-300 rounded-md px-3 py-1 text-sm"
          >
            <option value="">All Types</option>
            <option value="formal">Formal</option>
            <option value="informal">Informal</option>
            <option value="presentation">Presentation</option>
            <option value="discussion">Discussion</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Min Confidence</label>
          <select
            value={filter.minConfidence || ''}
            onChange={(e) => setFilter(prev => ({ ...prev, minConfidence: parseFloat(e.target.value) || undefined }))}
            className="border border-gray-300 rounded-md px-3 py-1 text-sm"
          >
            <option value="">Any</option>
            <option value="0.8">80%+</option>
            <option value="0.6">60%+</option>
            <option value="0.4">40%+</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Sort By</label>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="border border-gray-300 rounded-md px-3 py-1 text-sm"
          >
            <option value="date">Date</option>
            <option value="confidence">Confidence</option>
            <option value="duration">Duration</option>
            <option value="participants">Participants</option>
          </select>
        </div>

        <div className="ml-auto">
          <button
            onClick={() => setViewMode(viewMode === 'list' ? 'detail' : 'list')}
            className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm transition-colors"
          >
            {viewMode === 'list' ? 'Detail View' : 'List View'}
          </button>
        </div>
      </div>
    </div>
  );

  const renderSummaryCard = (summary: MeetingSummary) => (
    <div
      key={summary.id}
      className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-4 hover:shadow-md transition-shadow cursor-pointer"
      onClick={() => {
        setSelectedSummary(summary);
        setViewMode('detail');
      }}
    >
      <div className="flex justify-between items-start mb-3">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900">{summary.title}</h3>
          <div className="flex items-center gap-2 mt-1">
            <span className={`px-2 py-1 rounded-full text-xs border ${getStyleBadgeColor(summary.style)}`}>
              {summary.style.replace('_', ' ')}
            </span>
            {summary.meetingType && (
              <span className="px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800 border border-blue-200">
                {summary.meetingType}
              </span>
            )}
            <span className="text-sm text-gray-500">
              {getSentimentIcon(summary.sentimentOverall)} {summary.sentimentOverall}
            </span>
          </div>
        </div>
        <div className="text-right">
          <div className={`text-lg font-semibold ${getConfidenceColor(summary.confidence)}`}>
            {(summary.confidence * 100).toFixed(0)}%
          </div>
          <div className="text-sm text-gray-500">confidence</div>
        </div>
      </div>

      <div className="text-gray-700 text-sm mb-3 line-clamp-2">
        {summary.overview}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
        <div>
          <span className="text-gray-500">Duration:</span>
          <span className="ml-1 font-medium">{formatDuration(summary.duration)}</span>
        </div>
        <div>
          <span className="text-gray-500">Participants:</span>
          <span className="ml-1 font-medium">{summary.participantCount}</span>
        </div>
        <div>
          <span className="text-gray-500">Topics:</span>
          <span className="ml-1 font-medium">{summary.topics.length}</span>
        </div>
        <div>
          <span className="text-gray-500">Generated:</span>
          <span className="ml-1 font-medium">{formatDate(summary.generatedAt)}</span>
        </div>
      </div>

      <div className="flex justify-between items-center mt-4 pt-3 border-t border-gray-200">
        <div className="flex gap-2">
          {summary.actionItems.length > 0 && (
            <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
              {summary.actionItems.length} actions
            </span>
          )}
          {summary.decisions.length > 0 && (
            <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
              {summary.decisions.length} decisions
            </span>
          )}
          {summary.keyQuotes.length > 0 && (
            <span className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded">
              {summary.keyQuotes.length} quotes
            </span>
          )}
        </div>
        <div className="flex gap-1">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onExportSummary?.(summary.id, 'text');
            }}
            className="text-gray-400 hover:text-gray-600 text-sm"
            title="Export as text"
          >
            📄
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onExportSummary?.(summary.id, 'json');
            }}
            className="text-gray-400 hover:text-gray-600 text-sm"
            title="Export as JSON"
          >
            💾
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setFeedbackForm({ summaryId: summary.id, rating: 3, feedback: '' });
            }}
            className="text-gray-400 hover:text-gray-600 text-sm"
            title="Provide feedback"
          >
            ⭐
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDeleteSummary?.(summary.id);
            }}
            className="text-gray-400 hover:text-red-600 text-sm"
            title="Delete summary"
          >
            🗑️
          </button>
        </div>
      </div>
    </div>
  );

  const renderDetailView = (summary: MeetingSummary) => (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      <div className="p-6 border-b border-gray-200">
        <div className="flex justify-between items-start mb-4">
          <div>
            <button
              onClick={() => setViewMode('list')}
              className="text-blue-500 hover:text-blue-600 text-sm mb-2"
            >
              ← Back to list
            </button>
            <h2 className="text-2xl font-bold text-gray-900">{summary.title}</h2>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => onExportSummary?.(summary.id, 'text')}
              className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-2 rounded text-sm transition-colors"
            >
              📄 Export Text
            </button>
            <button
              onClick={() => onExportSummary?.(summary.id, 'json')}
              className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-2 rounded text-sm transition-colors"
            >
              💾 Export JSON
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-gray-500">Meeting Duration:</span>
            <div className="font-medium">{formatDuration(summary.duration)}</div>
          </div>
          <div>
            <span className="text-gray-500">Participants:</span>
            <div className="font-medium">{summary.participantCount}</div>
          </div>
          <div>
            <span className="text-gray-500">Confidence:</span>
            <div className={`font-medium ${getConfidenceColor(summary.confidence)}`}>
              {(summary.confidence * 100).toFixed(1)}%
            </div>
          </div>
          <div>
            <span className="text-gray-500">Generated:</span>
            <div className="font-medium">{formatDate(summary.generatedAt)}</div>
          </div>
        </div>

        <div className="flex gap-2 mt-4">
          <span className={`px-3 py-1 rounded-full text-sm border ${getStyleBadgeColor(summary.style)}`}>
            {summary.style.replace('_', ' ')}
          </span>
          {summary.meetingType && (
            <span className="px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800 border border-blue-200">
              {summary.meetingType}
            </span>
          )}
          <span className="px-3 py-1 rounded-full text-sm bg-gray-100 text-gray-800 border border-gray-200">
            {getSentimentIcon(summary.sentimentOverall)} {summary.sentimentOverall}
          </span>
        </div>
      </div>

      <div className="p-6">
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">📋 Overview</h3>
          <p className="text-gray-700 leading-relaxed">{summary.overview}</p>
        </div>

        {summary.sections.map((section, index) => (
          <div key={index} className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
              {getSectionIcon(section.type)} {section.title}
              <span className={`text-sm px-2 py-1 rounded ${getConfidenceColor(section.confidence)} bg-gray-100`}>
                {(section.confidence * 100).toFixed(0)}%
              </span>
            </h3>
            <div className="text-gray-700 leading-relaxed whitespace-pre-line">
              {section.content}
            </div>
          </div>
        ))}

        {summary.topics.length > 0 && (
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">💬 Topic Analysis</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {summary.topics.map((topic, index) => (
                <div key={index} className="bg-gray-50 rounded-lg p-4">
                  <div className="flex justify-between items-center mb-2">
                    <h4 className="font-medium text-gray-900 capitalize">{topic.topic}</h4>
                    <span className="text-sm text-gray-500">
                      {formatDuration(topic.timeSpent)}
                    </span>
                  </div>
                  <div className="text-sm text-gray-600 mb-2">
                    Participants: {topic.participants.join(', ') || 'Unknown'}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-500">
                      {getSentimentIcon(topic.sentiment)} {topic.sentiment}
                    </span>
                    <span className="text-sm text-gray-500">
                      {(topic.importance * 100).toFixed(0)}% importance
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {summary.keyQuotes.length > 0 && (
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">💬 Key Quotes</h3>
            <div className="space-y-4">
              {summary.keyQuotes.slice(0, 6).map((quote, index) => (
                <div key={index} className="bg-gray-50 rounded-lg p-4 border-l-4 border-blue-200">
                  <blockquote className="text-gray-700 italic mb-2">
                    "{quote.quote}"
                  </blockquote>
                  <div className="flex justify-between items-center text-sm text-gray-500">
                    <span>— {quote.speaker}</span>
                    <span className="capitalize">{quote.type}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6 pt-6 border-t border-gray-200">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">{summary.wordCount}</div>
            <div className="text-sm text-gray-600">Words</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">
              {(summary.engagementLevel * 100).toFixed(0)}%
            </div>
            <div className="text-sm text-gray-600">Engagement</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600">
              {(summary.productivityScore * 100).toFixed(0)}%
            </div>
            <div className="text-sm text-gray-600">Productivity</div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderFeedbackModal = () => {
    if (!feedbackForm) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
          <h3 className="text-lg font-semibold mb-4">Provide Feedback</h3>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Rating (1-5 stars)
            </label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map(star => (
                <button
                  key={star}
                  onClick={() => setFeedbackForm(prev => prev ? { ...prev, rating: star } : null)}
                  className={`text-2xl ${star <= feedbackForm.rating ? 'text-yellow-400' : 'text-gray-300'}`}
                >
                  ⭐
                </button>
              ))}
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Comments (optional)
            </label>
            <textarea
              value={feedbackForm.feedback}
              onChange={(e) => setFeedbackForm(prev => prev ? { ...prev, feedback: e.target.value } : null)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              rows={3}
              placeholder="Any additional feedback..."
            />
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => {
                onProvideFeedback?.(feedbackForm.summaryId, feedbackForm.rating, feedbackForm.feedback);
                setFeedbackForm(null);
              }}
              className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-2 rounded transition-colors"
            >
              Submit
            </button>
            <button
              onClick={() => setFeedbackForm(null)}
              className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 rounded transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (summaries.length === 0) {
    return (
      <div className={`text-center py-8 ${className}`}>
        <div className="text-gray-500 text-lg mb-2">📋</div>
        <div className="text-gray-600">No meeting summaries available</div>
        <div className="text-sm text-gray-500 mt-1">
          Summaries will appear here after meetings are completed
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {renderStatsCard()}

      {viewMode === 'list' ? (
        <>
          {renderFilterControls()}
          <div className="space-y-4">
            {sortedSummaries.map(renderSummaryCard)}
          </div>
        </>
      ) : selectedSummary ? (
        renderDetailView(selectedSummary)
      ) : (
        <div className="text-center py-8 text-gray-500">
          Select a summary to view details
        </div>
      )}

      {renderFeedbackModal()}
    </div>
  );
};