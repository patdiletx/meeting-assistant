/**
 * Action Item Display Component (MEET-002)
 * Shows extracted action items with status management and filtering
 */

import React, { useState, useEffect } from 'react';
import { ActionItem, ActionItemStats } from '../../audio/ActionItemExtractor';

interface ActionItemDisplayProps {
  actionItems: ActionItem[];
  stats: ActionItemStats;
  onStatusUpdate?: (actionItemId: string, status: ActionItem['status']) => void;
  onAssign?: (actionItemId: string, assignedTo: string) => void;
  onFeedback?: (actionItemId: string, isCorrect: boolean) => void;
  className?: string;
}

export const ActionItemDisplay: React.FC<ActionItemDisplayProps> = ({
  actionItems,
  stats,
  onStatusUpdate,
  onAssign,
  onFeedback,
  className = ''
}) => {
  const [filter, setFilter] = useState<{
    status?: ActionItem['status'];
    priority?: ActionItem['priority'];
    category?: ActionItem['category'];
  }>({});
  const [sortBy, setSortBy] = useState<'timestamp' | 'priority' | 'confidence'>('timestamp');
  const [showCompleted, setShowCompleted] = useState(false);
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  const filteredItems = actionItems.filter(item => {
    if (!showCompleted && item.status === 'completed') return false;
    if (filter.status && item.status !== filter.status) return false;
    if (filter.priority && item.priority !== filter.priority) return false;
    if (filter.category && item.category !== filter.category) return false;
    return true;
  });

  const sortedItems = [...filteredItems].sort((a, b) => {
    switch (sortBy) {
      case 'priority':
        const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 };
        return priorityOrder[b.priority] - priorityOrder[a.priority];
      case 'confidence':
        return b.confidence - a.confidence;
      case 'timestamp':
      default:
        return b.timestamp - a.timestamp;
    }
  });

  const getPriorityColor = (priority: ActionItem['priority']): string => {
    switch (priority) {
      case 'urgent': return 'bg-red-100 text-red-800 border-red-200';
      case 'high': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getCategoryIcon = (category: ActionItem['category']): string => {
    switch (category) {
      case 'task': return '📋';
      case 'assignment': return '👤';
      case 'follow_up': return '🔄';
      case 'deadline': return '⏰';
      case 'decision': return '🤔';
      case 'reminder': return '💡';
      default: return '📝';
    }
  };

  const getStatusColor = (status: ActionItem['status']): string => {
    switch (status) {
      case 'pending': return 'bg-blue-100 text-blue-800';
      case 'in_progress': return 'bg-purple-100 text-purple-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-gray-100 text-gray-800';
    }
  };

  const formatTimestamp = (timestamp: number): string => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDueDate = (dueDate?: Date): string => {
    if (!dueDate) return '';
    const now = new Date();
    const diffMs = dueDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return 'Overdue';
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    if (diffDays <= 7) return `${diffDays} days`;
    return dueDate.toLocaleDateString();
  };

  const toggleExpanded = (itemId: string): void => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(itemId)) {
      newExpanded.delete(itemId);
    } else {
      newExpanded.add(itemId);
    }
    setExpandedItems(newExpanded);
  };

  return (
    <div className={`bg-white rounded-lg shadow-md p-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <h3 className="text-lg font-semibold text-gray-800">Action Items</h3>
          <span className="px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">
            {filteredItems.length}
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowCompleted(!showCompleted)}
            className={`px-3 py-1 text-sm rounded transition-colors ${
              showCompleted
                ? 'bg-green-100 text-green-800 hover:bg-green-200'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {showCompleted ? 'Hide' : 'Show'} Completed
          </button>
        </div>
      </div>

      {/* Statistics Summary */}
      {stats.totalExtracted > 0 && (
        <div className="grid grid-cols-4 gap-3 mb-6">
          <div className="bg-blue-50 rounded-lg p-3">
            <div className="text-sm text-blue-600">Total</div>
            <div className="text-lg font-semibold text-gray-800">{stats.totalExtracted}</div>
          </div>
          <div className="bg-purple-50 rounded-lg p-3">
            <div className="text-sm text-purple-600">Pending</div>
            <div className="text-lg font-semibold text-gray-800">
              {stats.byStatus.get('pending') || 0}
            </div>
          </div>
          <div className="bg-green-50 rounded-lg p-3">
            <div className="text-sm text-green-600">Completed</div>
            <div className="text-lg font-semibold text-gray-800">
              {stats.byStatus.get('completed') || 0}
            </div>
          </div>
          <div className="bg-orange-50 rounded-lg p-3">
            <div className="text-sm text-orange-600">Avg Confidence</div>
            <div className="text-lg font-semibold text-gray-800">
              {Math.round(stats.averageConfidence * 100)}%
            </div>
          </div>
        </div>
      )}

      {/* Filters and Sort */}
      <div className="flex flex-wrap items-center gap-3 mb-4 p-3 bg-gray-50 rounded-lg">
        <div className="flex items-center space-x-2">
          <label className="text-sm text-gray-600">Status:</label>
          <select
            value={filter.status || ''}
            onChange={(e) => setFilter({ ...filter, status: e.target.value as ActionItem['status'] || undefined })}
            className="px-2 py-1 text-sm border rounded"
          >
            <option value="">All</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="flex items-center space-x-2">
          <label className="text-sm text-gray-600">Priority:</label>
          <select
            value={filter.priority || ''}
            onChange={(e) => setFilter({ ...filter, priority: e.target.value as ActionItem['priority'] || undefined })}
            className="px-2 py-1 text-sm border rounded"
          >
            <option value="">All</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        <div className="flex items-center space-x-2">
          <label className="text-sm text-gray-600">Sort by:</label>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-2 py-1 text-sm border rounded"
          >
            <option value="timestamp">Time</option>
            <option value="priority">Priority</option>
            <option value="confidence">Confidence</option>
          </select>
        </div>
      </div>

      {/* Action Items List */}
      <div className="space-y-3">
        {sortedItems.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-gray-400 text-4xl mb-3">📋</div>
            <div className="text-gray-600 font-medium">No Action Items</div>
            <div className="text-sm text-gray-500 mt-1">
              {actionItems.length === 0
                ? 'Action items will appear here when detected in meetings'
                : 'Try adjusting your filters to see more items'
              }
            </div>
          </div>
        ) : (
          sortedItems.map((item) => (
            <div
              key={item.id}
              className="border rounded-lg p-4 hover:shadow-md transition-shadow"
            >
              {/* Item Header */}
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-start space-x-3 flex-1">
                  <span className="text-xl">{getCategoryIcon(item.category)}</span>
                  <div className="flex-1">
                    <div className="text-gray-800 font-medium">{item.text}</div>
                    <div className="flex items-center space-x-3 mt-1">
                      <span className={`px-2 py-1 text-xs rounded border ${getPriorityColor(item.priority)}`}>
                        {item.priority.toUpperCase()}
                      </span>
                      <span className={`px-2 py-1 text-xs rounded ${getStatusColor(item.status)}`}>
                        {item.status.replace('_', ' ').toUpperCase()}
                      </span>
                      <span className="text-xs text-gray-500">
                        {formatTimestamp(item.timestamp)}
                      </span>
                      {item.confidence && (
                        <span className="text-xs text-gray-500">
                          {Math.round(item.confidence * 100)}% confidence
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  {item.dueDate && (
                    <span className={`px-2 py-1 text-xs rounded ${
                      new Date(item.dueDate) < new Date()
                        ? 'bg-red-100 text-red-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {formatDueDate(item.dueDate)}
                    </span>
                  )}
                  <button
                    onClick={() => toggleExpanded(item.id)}
                    className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    {expandedItems.has(item.id) ? '▼' : '▶'}
                  </button>
                </div>
              </div>

              {/* Assignment */}
              {item.assignedTo && (
                <div className="text-sm text-gray-600 mb-2">
                  <span className="font-medium">Assigned to:</span> {item.assignedTo}
                </div>
              )}

              {/* Expanded Details */}
              {expandedItems.has(item.id) && (
                <div className="mt-3 pt-3 border-t space-y-3">
                  {/* Original Text */}
                  <div>
                    <div className="text-sm font-medium text-gray-700 mb-1">Original Context:</div>
                    <div className="text-sm text-gray-600 bg-gray-50 rounded p-2">
                      "{item.originalText}"
                    </div>
                  </div>

                  {/* Keywords */}
                  {item.keywords.length > 0 && (
                    <div>
                      <div className="text-sm font-medium text-gray-700 mb-1">Matched Keywords:</div>
                      <div className="flex flex-wrap gap-1">
                        {item.keywords.map((keyword, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-indigo-100 text-indigo-700 text-xs rounded"
                          >
                            {keyword}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    {/* Status Update */}
                    <select
                      value={item.status}
                      onChange={(e) => onStatusUpdate?.(item.id, e.target.value as ActionItem['status'])}
                      className="px-2 py-1 text-sm border rounded"
                    >
                      <option value="pending">Pending</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>

                    {/* Assignment Input */}
                    <input
                      type="text"
                      placeholder="Assign to..."
                      value={item.assignedTo || ''}
                      onChange={(e) => onAssign?.(item.id, e.target.value)}
                      className="px-2 py-1 text-sm border rounded flex-1 max-w-40"
                    />

                    {/* Feedback Buttons */}
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => onFeedback?.(item.id, true)}
                        className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded hover:bg-green-200 transition-colors"
                        title="Mark as correctly detected"
                      >
                        ✓ Correct
                      </button>
                      <button
                        onClick={() => onFeedback?.(item.id, false)}
                        className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded hover:bg-red-200 transition-colors"
                        title="Mark as incorrectly detected"
                      >
                        ✗ Wrong
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};