/**
 * Meeting Session List Component (MEET-001)
 * Shows history of completed meeting sessions
 */

import React, { useState } from 'react';
import { MeetingSession } from '../../audio/MeetingSessionDetector';

interface MeetingSessionListProps {
  sessions: MeetingSession[];
  onSelectSession?: (session: MeetingSession) => void;
  onDeleteSession?: (sessionId: string) => void;
  className?: string;
}

export const MeetingSessionList: React.FC<MeetingSessionListProps> = ({
  sessions,
  onSelectSession,
  onDeleteSession,
  className = ''
}) => {
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'date' | 'duration' | 'participants'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const formatDate = (timestamp: number): string => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDuration = (ms: number): string => {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const getMeetingTypeColor = (type?: MeetingSession['meetingType']): string => {
    switch (type) {
      case 'formal': return 'bg-blue-100 text-blue-700';
      case 'informal': return 'bg-green-100 text-green-700';
      case 'presentation': return 'bg-purple-100 text-purple-700';
      case 'discussion': return 'bg-orange-100 text-orange-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const sortedSessions = [...sessions].sort((a, b) => {
    let compareValue = 0;

    switch (sortBy) {
      case 'date':
        compareValue = a.startTime - b.startTime;
        break;
      case 'duration':
        compareValue = (a.duration || 0) - (b.duration || 0);
        break;
      case 'participants':
        compareValue = a.participants.length - b.participants.length;
        break;
    }

    return sortOrder === 'asc' ? compareValue : -compareValue;
  });

  const handleSort = (newSortBy: typeof sortBy) => {
    if (sortBy === newSortBy) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(newSortBy);
      setSortOrder('desc');
    }
  };

  const handleSessionClick = (session: MeetingSession) => {
    setSelectedSessionId(session.id === selectedSessionId ? null : session.id);
    if (onSelectSession) {
      onSelectSession(session);
    }
  };

  if (sessions.length === 0) {
    return (
      <div className={`bg-white rounded-lg shadow-md p-6 ${className}`}>
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Meeting History</h3>
        <div className="text-center py-8">
          <div className="text-gray-400 text-4xl mb-3">📋</div>
          <div className="text-gray-600 font-medium">No Meeting Sessions</div>
          <div className="text-sm text-gray-500 mt-1">
            Completed meetings will appear here
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-lg shadow-md ${className}`}>
      <div className="p-6 border-b">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-800">Meeting History</h3>
          <div className="text-sm text-gray-500">
            {sessions.length} session{sessions.length !== 1 ? 's' : ''}
          </div>
        </div>

        {/* Sort Controls */}
        <div className="flex items-center space-x-2 mt-3">
          <span className="text-sm text-gray-600">Sort by:</span>
          <button
            onClick={() => handleSort('date')}
            className={`px-2 py-1 text-xs rounded ${
              sortBy === 'date' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'
            } hover:bg-blue-50 transition-colors`}
          >
            Date {sortBy === 'date' && (sortOrder === 'asc' ? '↑' : '↓')}
          </button>
          <button
            onClick={() => handleSort('duration')}
            className={`px-2 py-1 text-xs rounded ${
              sortBy === 'duration' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'
            } hover:bg-blue-50 transition-colors`}
          >
            Duration {sortBy === 'duration' && (sortOrder === 'asc' ? '↑' : '↓')}
          </button>
          <button
            onClick={() => handleSort('participants')}
            className={`px-2 py-1 text-xs rounded ${
              sortBy === 'participants' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'
            } hover:bg-blue-50 transition-colors`}
          >
            Participants {sortBy === 'participants' && (sortOrder === 'asc' ? '↑' : '↓')}
          </button>
        </div>
      </div>

      <div className="max-h-96 overflow-y-auto">
        {sortedSessions.map((session) => (
          <div key={session.id} className="border-b last:border-b-0">
            <div
              className={`p-4 cursor-pointer hover:bg-gray-50 transition-colors ${
                selectedSessionId === session.id ? 'bg-blue-50' : ''
              }`}
              onClick={() => handleSessionClick(session)}
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-1">
                    <span className={`px-2 py-1 text-xs rounded-full ${getMeetingTypeColor(session.meetingType)}`}>
                      {session.meetingType || 'meeting'}
                    </span>
                    <span className="text-sm text-gray-600">
                      {formatDate(session.startTime)}
                    </span>
                  </div>
                  <div className="flex items-center space-x-4 text-sm text-gray-700">
                    <span>⏱️ {formatDuration(session.duration || 0)}</span>
                    <span>👥 {session.participants.length} participant{session.participants.length !== 1 ? 's' : ''}</span>
                    <span>🎯 {Math.round(session.confidence * 100)}% confidence</span>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  {onDeleteSession && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteSession(session.id);
                      }}
                      className="p-1 text-red-500 hover:bg-red-50 rounded transition-colors"
                      title="Delete session"
                    >
                      🗑️
                    </button>
                  )}
                  <span className="text-gray-400">
                    {selectedSessionId === session.id ? '▼' : '▶'}
                  </span>
                </div>
              </div>

              {/* Expanded Details */}
              {selectedSessionId === session.id && (
                <div className="mt-4 pt-4 border-t border-gray-200 space-y-3">
                  {/* Participants */}
                  <div>
                    <div className="text-sm font-medium text-gray-700 mb-1">Participants</div>
                    <div className="flex flex-wrap gap-1">
                      {session.participants.map((participant, index) => (
                        <span
                          key={index}
                          className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded"
                        >
                          {participant.startsWith('speaker_') ? `Speaker ${participant.split('_')[1]}` : participant}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Keywords */}
                  {session.keywordsDetected.length > 0 && (
                    <div>
                      <div className="text-sm font-medium text-gray-700 mb-1">Keywords Detected</div>
                      <div className="flex flex-wrap gap-1">
                        {session.keywordsDetected.slice(0, 8).map((keyword, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-indigo-100 text-indigo-700 text-xs rounded"
                          >
                            {keyword}
                          </span>
                        ))}
                        {session.keywordsDetected.length > 8 && (
                          <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                            +{session.keywordsDetected.length - 8} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Detection Metrics */}
                  <div>
                    <div className="text-sm font-medium text-gray-700 mb-2">Detection Metrics</div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                      <div className="bg-blue-50 rounded p-2">
                        <div className="text-blue-600 font-medium">Speaker Changes</div>
                        <div className="text-gray-800">{session.detectionMetrics.speakerChanges}</div>
                      </div>
                      <div className="bg-green-50 rounded p-2">
                        <div className="text-green-600 font-medium">Keyword Score</div>
                        <div className="text-gray-800">{Math.round(session.detectionMetrics.keywordScore * 100)}%</div>
                      </div>
                      <div className="bg-purple-50 rounded p-2">
                        <div className="text-purple-600 font-medium">Audio Activity</div>
                        <div className="text-gray-800">{Math.round(session.detectionMetrics.audioActivityRatio * 100)}%</div>
                      </div>
                      <div className="bg-orange-50 rounded p-2">
                        <div className="text-orange-600 font-medium">Conversation Flow</div>
                        <div className="text-gray-800">{Math.round(session.detectionMetrics.conversationFlow * 100)}%</div>
                      </div>
                    </div>
                  </div>

                  {/* Segments Info */}
                  <div className="flex items-center space-x-4 text-xs text-gray-600">
                    <span>📝 {session.segments.length} transcription segments</span>
                    <span>🎤 {session.speakerSegments.length} speaker segments</span>
                    <span>🆔 {session.id}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};