/**
 * Action Item Summary Component (MEET-002)
 * Shows a compact summary of action items for dashboard display
 */

import React from 'react';
import { ActionItem, ActionItemStats } from '../../audio/ActionItemExtractor';

interface ActionItemSummaryProps {
  actionItems: ActionItem[];
  stats: ActionItemStats;
  onViewAll?: () => void;
  className?: string;
}

export const ActionItemSummary: React.FC<ActionItemSummaryProps> = ({
  actionItems,
  stats,
  onViewAll,
  className = ''
}) => {
  const pendingItems = actionItems.filter(item => item.status === 'pending');
  const urgentItems = actionItems.filter(item =>
    item.priority === 'urgent' && item.status !== 'completed' && item.status !== 'cancelled'
  );
  const overdueItems = actionItems.filter(item =>
    item.dueDate &&
    new Date(item.dueDate) < new Date() &&
    item.status !== 'completed' &&
    item.status !== 'cancelled'
  );

  const getPriorityIcon = (priority: ActionItem['priority']): string => {
    switch (priority) {
      case 'urgent': return '🔴';
      case 'high': return '🟠';
      case 'medium': return '🟡';
      case 'low': return '⚪';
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

  const getTimeAgo = (timestamp: number): string => {
    const diffMs = Date.now() - timestamp;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${Math.floor(diffHours / 24)}d ago`;
  };

  const recentItems = actionItems
    .filter(item => item.status !== 'completed' && item.status !== 'cancelled')
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 5);

  return (
    <div className={`bg-white rounded-lg shadow-md p-4 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-800">Action Items</h3>
        <button
          onClick={onViewAll}
          className="text-sm text-blue-600 hover:text-blue-800 transition-colors"
        >
          View All
        </button>
      </div>

      {stats.totalExtracted === 0 ? (
        <div className="text-center py-6">
          <div className="text-gray-400 text-3xl mb-2">📋</div>
          <div className="text-gray-600 text-sm">No action items yet</div>
          <div className="text-gray-500 text-xs mt-1">
            Start a meeting to extract action items
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Quick Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="text-center">
              <div className="text-lg font-semibold text-gray-800">{pendingItems.length}</div>
              <div className="text-xs text-gray-600">Pending</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-semibold text-orange-600">{urgentItems.length}</div>
              <div className="text-xs text-gray-600">Urgent</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-semibold text-red-600">{overdueItems.length}</div>
              <div className="text-xs text-gray-600">Overdue</div>
            </div>
          </div>

          {/* Urgent Items Alert */}
          {urgentItems.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <div className="flex items-center space-x-2 mb-2">
                <span className="text-red-600">🚨</span>
                <span className="text-sm font-medium text-red-800">
                  {urgentItems.length} Urgent Item{urgentItems.length > 1 ? 's' : ''}
                </span>
              </div>
              <div className="space-y-1">
                {urgentItems.slice(0, 2).map(item => (
                  <div key={item.id} className="text-xs text-red-700 truncate">
                    • {item.text}
                  </div>
                ))}
                {urgentItems.length > 2 && (
                  <div className="text-xs text-red-600">
                    +{urgentItems.length - 2} more urgent items
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Overdue Items Alert */}
          {overdueItems.length > 0 && (
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
              <div className="flex items-center space-x-2 mb-2">
                <span className="text-orange-600">⏰</span>
                <span className="text-sm font-medium text-orange-800">
                  {overdueItems.length} Overdue Item{overdueItems.length > 1 ? 's' : ''}
                </span>
              </div>
              <div className="space-y-1">
                {overdueItems.slice(0, 2).map(item => (
                  <div key={item.id} className="text-xs text-orange-700 truncate">
                    • {item.text}
                  </div>
                ))}
                {overdueItems.length > 2 && (
                  <div className="text-xs text-orange-600">
                    +{overdueItems.length - 2} more overdue items
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Recent Items */}
          {recentItems.length > 0 && (
            <div>
              <div className="text-sm font-medium text-gray-700 mb-2">Recent Items</div>
              <div className="space-y-2">
                {recentItems.map(item => (
                  <div key={item.id} className="flex items-start space-x-2 p-2 bg-gray-50 rounded">
                    <span className="text-sm">{getCategoryIcon(item.category)}</span>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm text-gray-800 truncate">{item.text}</div>
                      <div className="flex items-center space-x-2 mt-1">
                        <span className="text-xs">{getPriorityIcon(item.priority)}</span>
                        <span className="text-xs text-gray-500">{getTimeAgo(item.timestamp)}</span>
                        {item.assignedTo && (
                          <span className="text-xs text-blue-600">@{item.assignedTo}</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Statistics */}
          <div className="pt-3 border-t">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-gray-600">Total Extracted</div>
                <div className="text-gray-800 font-semibold">{stats.totalExtracted}</div>
              </div>
              <div>
                <div className="text-gray-600">Avg Confidence</div>
                <div className="text-gray-800 font-semibold">
                  {Math.round(stats.averageConfidence * 100)}%
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};