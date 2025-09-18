/**
 * Action Item Manager Component (MEET-002)
 * Advanced management interface for action items with filtering, search, and bulk operations
 */

import React, { useState, useEffect, useMemo } from 'react';
import { ActionItem, ActionItemStats } from '../../audio/ActionItemExtractor';

interface ActionItemManagerProps {
  actionItems: ActionItem[];
  stats: ActionItemStats;
  onStatusUpdate?: (actionItemId: string, status: ActionItem['status']) => void;
  onAssign?: (actionItemId: string, assignedTo: string) => void;
  onFeedback?: (actionItemId: string, isCorrect: boolean) => void;
  onBulkUpdate?: (actionItemIds: string[], updates: Partial<ActionItem>) => void;
  onExport?: (actionItems: ActionItem[]) => void;
  className?: string;
}

export const ActionItemManager: React.FC<ActionItemManagerProps> = ({
  actionItems,
  stats,
  onStatusUpdate,
  onAssign,
  onFeedback,
  onBulkUpdate,
  onExport,
  className = ''
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<{
    status: ActionItem['status'] | 'all';
    priority: ActionItem['priority'] | 'all';
    category: ActionItem['category'] | 'all';
    assignee: string;
    dateRange: 'all' | 'today' | 'week' | 'month';
  }>({
    status: 'all',
    priority: 'all',
    category: 'all',
    assignee: '',
    dateRange: 'all'
  });
  const [sortBy, setSortBy] = useState<'timestamp' | 'priority' | 'confidence' | 'dueDate'>('timestamp');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [view, setView] = useState<'list' | 'grid' | 'timeline'>('list');

  // Filter and search logic
  const filteredItems = useMemo(() => {
    return actionItems.filter(item => {
      // Search term
      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        if (!item.text.toLowerCase().includes(searchLower) &&
            !item.originalText.toLowerCase().includes(searchLower) &&
            !(item.assignedTo?.toLowerCase().includes(searchLower))) {
          return false;
        }
      }

      // Status filter
      if (filters.status !== 'all' && item.status !== filters.status) {
        return false;
      }

      // Priority filter
      if (filters.priority !== 'all' && item.priority !== filters.priority) {
        return false;
      }

      // Category filter
      if (filters.category !== 'all' && item.category !== filters.category) {
        return false;
      }

      // Assignee filter
      if (filters.assignee && !item.assignedTo?.toLowerCase().includes(filters.assignee.toLowerCase())) {
        return false;
      }

      // Date range filter
      if (filters.dateRange !== 'all') {
        const now = new Date();
        const itemDate = new Date(item.timestamp);
        let cutoffDate = new Date();

        switch (filters.dateRange) {
          case 'today':
            cutoffDate.setHours(0, 0, 0, 0);
            break;
          case 'week':
            cutoffDate.setDate(now.getDate() - 7);
            break;
          case 'month':
            cutoffDate.setMonth(now.getMonth() - 1);
            break;
        }

        if (itemDate < cutoffDate) {
          return false;
        }
      }

      return true;
    });
  }, [actionItems, searchTerm, filters]);

  // Sort logic
  const sortedItems = useMemo(() => {
    return [...filteredItems].sort((a, b) => {
      let comparison = 0;

      switch (sortBy) {
        case 'priority':
          const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 };
          comparison = priorityOrder[b.priority] - priorityOrder[a.priority];
          break;
        case 'confidence':
          comparison = b.confidence - a.confidence;
          break;
        case 'dueDate':
          const aDate = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
          const bDate = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
          comparison = aDate - bDate;
          break;
        case 'timestamp':
        default:
          comparison = b.timestamp - a.timestamp;
          break;
      }

      return sortOrder === 'asc' ? -comparison : comparison;
    });
  }, [filteredItems, sortBy, sortOrder]);

  // Get unique values for filter options
  const uniqueAssignees = useMemo(() => {
    const assignees = new Set<string>();
    actionItems.forEach(item => {
      if (item.assignedTo) assignees.add(item.assignedTo);
    });
    return Array.from(assignees).sort();
  }, [actionItems]);

  const handleSelectAll = (): void => {
    if (selectedItems.size === sortedItems.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(sortedItems.map(item => item.id)));
    }
  };

  const handleSelectItem = (itemId: string): void => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(itemId)) {
      newSelected.delete(itemId);
    } else {
      newSelected.add(itemId);
    }
    setSelectedItems(newSelected);
  };

  const handleBulkStatusUpdate = (status: ActionItem['status']): void => {
    if (selectedItems.size > 0) {
      onBulkUpdate?.(Array.from(selectedItems), { status });
      setSelectedItems(new Set());
    }
  };

  const handleBulkAssign = (assignedTo: string): void => {
    if (selectedItems.size > 0) {
      onBulkUpdate?.(Array.from(selectedItems), { assignedTo });
      setSelectedItems(new Set());
    }
  };

  const formatDate = (date: Date): string => {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });
  };

  const getPriorityColor = (priority: ActionItem['priority']): string => {
    switch (priority) {
      case 'urgent': return 'bg-red-500';
      case 'high': return 'bg-orange-500';
      case 'medium': return 'bg-yellow-500';
      case 'low': return 'bg-gray-400';
    }
  };

  const getStatusColor = (status: ActionItem['status']): string => {
    switch (status) {
      case 'pending': return 'text-blue-600';
      case 'in_progress': return 'text-purple-600';
      case 'completed': return 'text-green-600';
      case 'cancelled': return 'text-gray-600';
    }
  };

  return (
    <div className={`bg-white rounded-lg shadow-md ${className}`}>
      {/* Header */}
      <div className="p-6 border-b">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-800">Action Item Manager</h2>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => onExport?.(sortedItems)}
              className="px-3 py-1 bg-blue-500 text-white text-sm rounded hover:bg-blue-600 transition-colors"
            >
              Export ({sortedItems.length})
            </button>
            <div className="flex bg-gray-100 rounded">
              {(['list', 'grid', 'timeline'] as const).map(viewMode => (
                <button
                  key={viewMode}
                  onClick={() => setView(viewMode)}
                  className={`px-3 py-1 text-sm rounded transition-colors ${
                    view === viewMode
                      ? 'bg-white text-gray-800 shadow'
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  {viewMode.charAt(0).toUpperCase() + viewMode.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="space-y-3">
          {/* Search */}
          <div className="flex items-center space-x-3">
            <div className="flex-1">
              <input
                type="text"
                placeholder="Search action items..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-600">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="px-2 py-1 text-sm border rounded"
              >
                <option value="timestamp">Date</option>
                <option value="priority">Priority</option>
                <option value="confidence">Confidence</option>
                <option value="dueDate">Due Date</option>
              </select>
              <button
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                className="p-1 text-gray-500 hover:text-gray-700"
              >
                {sortOrder === 'asc' ? '↑' : '↓'}
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value as typeof filters.status })}
              className="px-2 py-1 text-sm border rounded"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>

            <select
              value={filters.priority}
              onChange={(e) => setFilters({ ...filters, priority: e.target.value as typeof filters.priority })}
              className="px-2 py-1 text-sm border rounded"
            >
              <option value="all">All Priority</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            <select
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value as typeof filters.category })}
              className="px-2 py-1 text-sm border rounded"
            >
              <option value="all">All Categories</option>
              <option value="task">Tasks</option>
              <option value="assignment">Assignments</option>
              <option value="follow_up">Follow-ups</option>
              <option value="deadline">Deadlines</option>
              <option value="decision">Decisions</option>
              <option value="reminder">Reminders</option>
            </select>

            <select
              value={filters.assignee}
              onChange={(e) => setFilters({ ...filters, assignee: e.target.value })}
              className="px-2 py-1 text-sm border rounded"
            >
              <option value="">All Assignees</option>
              {uniqueAssignees.map(assignee => (
                <option key={assignee} value={assignee}>{assignee}</option>
              ))}
            </select>

            <select
              value={filters.dateRange}
              onChange={(e) => setFilters({ ...filters, dateRange: e.target.value as typeof filters.dateRange })}
              className="px-2 py-1 text-sm border rounded"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="week">Last Week</option>
              <option value="month">Last Month</option>
            </select>
          </div>
        </div>

        {/* Bulk Actions */}
        {selectedItems.size > 0 && (
          <div className="mt-3 p-3 bg-blue-50 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm text-blue-800">
                {selectedItems.size} item{selectedItems.size > 1 ? 's' : ''} selected
              </span>
              <div className="flex items-center space-x-2">
                <select
                  onChange={(e) => e.target.value && handleBulkStatusUpdate(e.target.value as ActionItem['status'])}
                  className="px-2 py-1 text-sm border rounded"
                  defaultValue=""
                >
                  <option value="">Change Status</option>
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <input
                  type="text"
                  placeholder="Assign to..."
                  onKeyPress={(e) => e.key === 'Enter' && handleBulkAssign((e.target as HTMLInputElement).value)}
                  className="px-2 py-1 text-sm border rounded w-32"
                />
                <button
                  onClick={() => setSelectedItems(new Set())}
                  className="px-2 py-1 bg-gray-500 text-white text-sm rounded hover:bg-gray-600"
                >
                  Clear
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Results Summary */}
      <div className="px-6 py-3 bg-gray-50 border-b">
        <div className="flex items-center justify-between text-sm text-gray-600">
          <div>
            Showing {sortedItems.length} of {actionItems.length} action items
          </div>
          <div className="flex items-center space-x-4">
            <span>Avg Confidence: {Math.round(stats.averageConfidence * 100)}%</span>
            <button
              onClick={handleSelectAll}
              className="text-blue-600 hover:text-blue-800"
            >
              {selectedItems.size === sortedItems.length ? 'Deselect All' : 'Select All'}
            </button>
          </div>
        </div>
      </div>

      {/* Items List */}
      <div className="p-6">
        {sortedItems.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-gray-400 text-4xl mb-3">🔍</div>
            <div className="text-gray-600 font-medium">No matching action items</div>
            <div className="text-sm text-gray-500 mt-1">
              Try adjusting your search criteria or filters
            </div>
          </div>
        ) : (
          <div className={view === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : 'space-y-3'}>
            {sortedItems.map((item) => (
              <div
                key={item.id}
                className="border rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start space-x-3">
                  <input
                    type="checkbox"
                    checked={selectedItems.has(item.id)}
                    onChange={() => handleSelectItem(item.id)}
                    className="mt-1"
                  />
                  <div className="flex-1 space-y-2">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          <div className={`w-2 h-2 rounded-full ${getPriorityColor(item.priority)}`}></div>
                          <span className="text-sm font-medium text-gray-800">{item.text}</span>
                        </div>
                        <div className="text-xs text-gray-500 mb-2">
                          {item.category} • {Math.round(item.confidence * 100)}% confidence
                        </div>
                      </div>
                      <div className="text-right text-xs text-gray-500">
                        {new Date(item.timestamp).toLocaleDateString()}
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className={`text-sm ${getStatusColor(item.status)}`}>
                          {item.status.replace('_', ' ')}
                        </span>
                        {item.assignedTo && (
                          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                            @{item.assignedTo}
                          </span>
                        )}
                        {item.dueDate && (
                          <span className={`text-xs px-2 py-1 rounded ${
                            new Date(item.dueDate) < new Date()
                              ? 'bg-red-100 text-red-700'
                              : 'bg-green-100 text-green-700'
                          }`}>
                            {formatDate(item.dueDate)}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => onFeedback?.(item.id, true)}
                          className="p-1 text-green-600 hover:bg-green-100 rounded"
                          title="Correct detection"
                        >
                          ✓
                        </button>
                        <button
                          onClick={() => onFeedback?.(item.id, false)}
                          className="p-1 text-red-600 hover:bg-red-100 rounded"
                          title="Incorrect detection"
                        >
                          ✗
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};