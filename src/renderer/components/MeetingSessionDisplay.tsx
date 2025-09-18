/**
 * Meeting Session Display Component (MEET-001)
 * Shows current meeting session status and information
 */

import React, { useState, useEffect } from 'react';
import { MeetingSession, MeetingDetectionStats } from '../../audio/MeetingSessionDetector';

interface MeetingSessionDisplayProps {
  currentSession: MeetingSession | null;
  stats: MeetingDetectionStats;
  onEndSession?: () => void;
  onStartManualSession?: () => void;
  className?: string;
}

export const MeetingSessionDisplay: React.FC<MeetingSessionDisplayProps> = ({
  currentSession,
  stats,
  onEndSession,
  onStartManualSession,
  className = ''
}) => {
  const [sessionDuration, setSessionDuration] = useState<number>(0);

  // Update session duration every second
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    if (currentSession && currentSession.status === 'active') {
      interval = setInterval(() => {
        const duration = Date.now() - currentSession.startTime;
        setSessionDuration(duration);
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [currentSession]);

  const formatDuration = (ms: number): string => {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const getStatusColor = (status: MeetingSession['status']): string => {
    switch (status) {
      case 'starting': return 'text-yellow-600';
      case 'active': return 'text-green-600';
      case 'ending': return 'text-orange-600';
      case 'ended': return 'text-gray-600';
      default: return 'text-gray-600';
    }
  };

  const getStatusIcon = (status: MeetingSession['status']): string => {
    switch (status) {
      case 'starting': return '🟡';
      case 'active': return '🟢';
      case 'ending': return '🟠';
      case 'ended': return '⚪';
      default: return '⚪';
    }
  };

  const getMeetingTypeLabel = (type?: MeetingSession['meetingType']): string => {
    switch (type) {
      case 'formal': return 'Formal Meeting';
      case 'informal': return 'Informal Chat';
      case 'presentation': return 'Presentation';
      case 'discussion': return 'Discussion';
      default: return 'Meeting';
    }
  };

  return (
    <div className={`bg-white rounded-lg shadow-md p-6 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-800">Meeting Session</h3>
        <div className="flex items-center space-x-2">
          {currentSession ? (
            <button
              onClick={onEndSession}
              className="px-3 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600 transition-colors"
              title="End current session"
            >
              End Session
            </button>
          ) : (
            <button
              onClick={onStartManualSession}
              className="px-3 py-1 bg-green-500 text-white text-sm rounded hover:bg-green-600 transition-colors"
              title="Start manual session"
            >
              Start Manual
            </button>
          )}
        </div>
      </div>

      {currentSession ? (
        <div className="space-y-4">
          {/* Session Status */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="text-2xl">{getStatusIcon(currentSession.status)}</span>
              <div>
                <div className={`font-medium ${getStatusColor(currentSession.status)}`}>
                  {currentSession.status.charAt(0).toUpperCase() + currentSession.status.slice(1)}
                </div>
                <div className="text-sm text-gray-600">
                  {getMeetingTypeLabel(currentSession.meetingType)}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-lg font-mono font-semibold text-gray-800">
                {formatDuration(sessionDuration)}
              </div>
              <div className="text-xs text-gray-500">Duration</div>
            </div>
          </div>

          {/* Session Info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="text-sm text-gray-600">Participants</div>
              <div className="text-lg font-semibold text-gray-800">
                {currentSession.participants.length}
              </div>
              <div className="text-xs text-gray-500">
                {currentSession.participants.slice(0, 3).map(p =>
                  p.startsWith('speaker_') ? `Speaker ${p.split('_')[1]}` : p
                ).join(', ')}
                {currentSession.participants.length > 3 && '...'}
              </div>
            </div>

            <div className="bg-gray-50 rounded-lg p-3">
              <div className="text-sm text-gray-600">Confidence</div>
              <div className="text-lg font-semibold text-gray-800">
                {Math.round(currentSession.confidence * 100)}%
              </div>
              <div className="text-xs text-gray-500">Detection accuracy</div>
            </div>
          </div>

          {/* Detection Metrics */}
          <div className="space-y-2">
            <div className="text-sm font-medium text-gray-700">Detection Metrics</div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="bg-blue-50 rounded p-2">
                <div className="text-blue-600 font-medium">Speaker Changes</div>
                <div className="text-gray-800">{currentSession.detectionMetrics.speakerChanges}</div>
              </div>
              <div className="bg-green-50 rounded p-2">
                <div className="text-green-600 font-medium">Keywords</div>
                <div className="text-gray-800">{Math.round(currentSession.detectionMetrics.keywordScore * 100)}%</div>
              </div>
              <div className="bg-purple-50 rounded p-2">
                <div className="text-purple-600 font-medium">Activity</div>
                <div className="text-gray-800">{Math.round(currentSession.detectionMetrics.audioActivityRatio * 100)}%</div>
              </div>
            </div>
          </div>

          {/* Keywords Detected */}
          {currentSession.keywordsDetected.length > 0 && (
            <div className="space-y-2">
              <div className="text-sm font-medium text-gray-700">Keywords Detected</div>
              <div className="flex flex-wrap gap-1">
                {currentSession.keywordsDetected.slice(0, 6).map((keyword, index) => (
                  <span
                    key={index}
                    className="px-2 py-1 bg-indigo-100 text-indigo-700 text-xs rounded-full"
                  >
                    {keyword}
                  </span>
                ))}
                {currentSession.keywordsDetected.length > 6 && (
                  <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                    +{currentSession.keywordsDetected.length - 6} more
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Session ID */}
          <div className="text-xs text-gray-500 border-t pt-2">
            Session ID: {currentSession.id}
          </div>
        </div>
      ) : (
        <div className="text-center py-8">
          <div className="text-gray-400 text-4xl mb-3">💬</div>
          <div className="text-gray-600 font-medium">No Active Meeting</div>
          <div className="text-sm text-gray-500 mt-1">
            Meeting detection is monitoring for activity...
          </div>

          {/* Statistics when no active session */}
          {stats.totalSessions > 0 && (
            <div className="mt-4 pt-4 border-t">
              <div className="text-sm font-medium text-gray-700 mb-2">Recent Statistics</div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-gray-50 rounded p-2">
                  <div className="text-gray-600">Total Sessions</div>
                  <div className="text-gray-800 font-semibold">{stats.totalSessions}</div>
                </div>
                <div className="bg-gray-50 rounded p-2">
                  <div className="text-gray-600">Avg Duration</div>
                  <div className="text-gray-800 font-semibold">
                    {formatDuration(stats.averageSessionDuration)}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};