/**
 * Speaker Identification Display Component (AI-003)
 * Shows speaker labels, profiles, and speaker segments for multi-speaker detection
 */

import React, { useState, useEffect, useRef } from 'react';
import { SpeakerStats } from '../../audio/SpeakerIdentificationService';

// Import types from the service file
interface SpeakerProfile {
  id: string;
  name?: string;
  voiceCharacteristics: any;
  segmentCount: number;
  averageConfidence: number;
  lastSeen: number;
}

interface SpeakerSegment {
  segmentId: string;
  speakerId: string;
  startTime: number;
  endTime: number;
  confidence: number;
  text?: string;
  voiceFeatures: any;
}

interface SpeakerIdentificationDisplayProps {
  speakerProfiles: SpeakerProfile[];
  speakerSegments: SpeakerSegment[];
  stats: SpeakerStats | null;
  isEnabled: boolean;
  onToggleSpeakerIdentification?: (enabled: boolean) => void;
  onClearSpeakers?: () => void;
  onUpdateSpeakerName?: (speakerId: string, name: string) => void;
}

const SpeakerIdentificationDisplay: React.FC<SpeakerIdentificationDisplayProps> = ({
  speakerProfiles,
  speakerSegments,
  stats,
  isEnabled,
  onToggleSpeakerIdentification,
  onClearSpeakers,
  onUpdateSpeakerName
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedSpeaker, setSelectedSpeaker] = useState<string | null>(null);
  const [editingName, setEditingName] = useState<{ speakerId: string; name: string } | null>(null);
  const [showSegments, setShowSegments] = useState(true);
  const [autoScroll, setAutoScroll] = useState(true);
  const segmentsRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new segments arrive
  useEffect(() => {
    if (autoScroll && segmentsRef.current && showSegments) {
      segmentsRef.current.scrollTop = segmentsRef.current.scrollHeight;
    }
  }, [speakerSegments, autoScroll, showSegments]);

  // Get speaker color for consistent visual identification
  const getSpeakerColor = (speakerId: string): string => {
    const colors = [
      '#3B82F6', // blue
      '#10B981', // emerald
      '#F59E0B', // amber
      '#EF4444', // red
      '#8B5CF6', // violet
      '#06B6D4', // cyan
      '#84CC16', // lime
      '#F97316', // orange
      '#EC4899', // pink
      '#6366F1'  // indigo
    ];

    const hash = speakerId.split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0);
      return a & a;
    }, 0);

    return colors[Math.abs(hash) % colors.length];
  };

  // Format time for display
  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  // Format duration since last seen
  const formatTimeSince = (timestamp: number): string => {
    const secondsAgo = Math.floor((Date.now() - timestamp) / 1000);
    if (secondsAgo < 60) return `${secondsAgo}s ago`;
    const minutesAgo = Math.floor(secondsAgo / 60);
    if (minutesAgo < 60) return `${minutesAgo}m ago`;
    const hoursAgo = Math.floor(minutesAgo / 60);
    return `${hoursAgo}h ago`;
  };

  // Handle speaker name editing
  const handleNameEdit = (speakerId: string, currentName?: string) => {
    setEditingName({ speakerId, name: currentName || `Speaker ${speakerId.split('_')[1] || ''}` });
  };

  const handleNameSave = () => {
    if (editingName && onUpdateSpeakerName) {
      onUpdateSpeakerName(editingName.speakerId, editingName.name);
    }
    setEditingName(null);
  };

  const handleNameCancel = () => {
    setEditingName(null);
  };

  // Filter segments for selected speaker
  const filteredSegments = selectedSpeaker
    ? speakerSegments.filter(segment => segment.speakerId === selectedSpeaker)
    : speakerSegments;

  // Get recent segments (last 10)
  const recentSegments = filteredSegments
    .sort((a, b) => a.startTime - b.startTime)
    .slice(-10);

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Header */}
      <div
        className="p-4 border-b border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="flex items-center">
              <div className={`w-3 h-3 rounded-full mr-2 ${isEnabled ? 'bg-green-500' : 'bg-gray-400'}`}></div>
              <h3 className="text-lg font-semibold text-gray-900">Speaker Identification</h3>
            </div>
            {stats && (
              <div className="flex items-center space-x-4 text-sm text-gray-600">
                <span>{stats.totalSpeakers} speakers</span>
                <span>{stats.activeSpeakers} active</span>
                {stats.averageConfidence > 0 && (
                  <span>{Math.round(stats.averageConfidence * 100)}% confidence</span>
                )}
              </div>
            )}
          </div>
          <div className="flex items-center space-x-2">
            {isEnabled && onToggleSpeakerIdentification && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSpeakerIdentification(false);
                }}
                className="px-3 py-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors"
              >
                Disable
              </button>
            )}
            {!isEnabled && onToggleSpeakerIdentification && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSpeakerIdentification(true);
                }}
                className="px-3 py-1 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors"
              >
                Enable
              </button>
            )}
            <span className={`transform transition-transform ${isExpanded ? 'rotate-180' : ''}`}>
              ▼
            </span>
          </div>
        </div>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="p-4 space-y-4">
          {/* Stats */}
          {stats && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div className="bg-blue-50 p-3 rounded">
                <div className="text-blue-600 font-medium">Total Speakers</div>
                <div className="text-2xl font-bold text-blue-900">{stats.totalSpeakers}</div>
              </div>
              <div className="bg-green-50 p-3 rounded">
                <div className="text-green-600 font-medium">Active Speakers</div>
                <div className="text-2xl font-bold text-green-900">{stats.activeSpeakers}</div>
              </div>
              <div className="bg-purple-50 p-3 rounded">
                <div className="text-purple-600 font-medium">Segments</div>
                <div className="text-2xl font-bold text-purple-900">{stats.segmentsProcessed}</div>
              </div>
              <div className="bg-orange-50 p-3 rounded">
                <div className="text-orange-600 font-medium">Accuracy</div>
                <div className="text-2xl font-bold text-orange-900">
                  {Math.round(stats.identificationAccuracy)}%
                </div>
              </div>
            </div>
          )}

          {/* Speaker Profiles */}
          {speakerProfiles.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-medium text-gray-900">Speaker Profiles</h4>
                {onClearSpeakers && (
                  <button
                    onClick={onClearSpeakers}
                    className="px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded hover:bg-gray-200 transition-colors"
                  >
                    Clear All
                  </button>
                )}
              </div>
              <div className="grid gap-3">
                {speakerProfiles.map((profile) => (
                  <div
                    key={profile.id}
                    className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                      selectedSpeaker === profile.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => setSelectedSpeaker(selectedSpeaker === profile.id ? null : profile.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: getSpeakerColor(profile.id) }}
                        ></div>
                        <div>
                          {editingName?.speakerId === profile.id ? (
                            <div className="flex items-center space-x-2">
                              <input
                                type="text"
                                value={editingName.name}
                                onChange={(e) => setEditingName({ ...editingName, name: e.target.value })}
                                className="text-sm border border-gray-300 rounded px-2 py-1"
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleNameSave();
                                  if (e.key === 'Escape') handleNameCancel();
                                }}
                                autoFocus
                              />
                              <button
                                onClick={handleNameSave}
                                className="text-green-600 hover:text-green-700"
                              >
                                ✓
                              </button>
                              <button
                                onClick={handleNameCancel}
                                className="text-gray-400 hover:text-gray-600"
                              >
                                ✕
                              </button>
                            </div>
                          ) : (
                            <div
                              className="font-medium text-gray-900 cursor-pointer hover:text-blue-600"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleNameEdit(profile.id, profile.name);
                              }}
                            >
                              {profile.name || `Speaker ${profile.id.split('_')[1] || ''}`}
                            </div>
                          )}
                          <div className="text-xs text-gray-500">
                            {profile.segmentCount} segments • {Math.round(profile.averageConfidence * 100)}% confidence
                          </div>
                        </div>
                      </div>
                      <div className="text-xs text-gray-400">
                        {formatTimeSince(profile.lastSeen)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Speaker Segments */}
          {speakerSegments.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-medium text-gray-900">
                  Recent Segments {selectedSpeaker && `(${speakerProfiles.find(p => p.id === selectedSpeaker)?.name || selectedSpeaker})`}
                </h4>
                <div className="flex items-center space-x-2">
                  <label className="flex items-center text-xs text-gray-600">
                    <input
                      type="checkbox"
                      checked={autoScroll}
                      onChange={(e) => setAutoScroll(e.target.checked)}
                      className="mr-1"
                    />
                    Auto-scroll
                  </label>
                  <button
                    onClick={() => setShowSegments(!showSegments)}
                    className="px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded hover:bg-gray-200 transition-colors"
                  >
                    {showSegments ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              {showSegments && (
                <div
                  ref={segmentsRef}
                  className="max-h-64 overflow-y-auto space-y-2 border border-gray-200 rounded p-3 bg-gray-50"
                >
                  {recentSegments.map((segment) => {
                    const profile = speakerProfiles.find(p => p.id === segment.speakerId);
                    const speakerColor = getSpeakerColor(segment.speakerId);

                    return (
                      <div key={segment.segmentId} className="bg-white p-3 rounded border border-gray-200">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-2">
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: speakerColor }}
                            ></div>
                            <span className="font-medium text-gray-900 text-sm">
                              {profile?.name || `Speaker ${segment.speakerId.split('_')[1] || ''}`}
                            </span>
                          </div>
                          <div className="flex items-center space-x-2 text-xs text-gray-500">
                            <span>{formatTime(segment.startTime)} - {formatTime(segment.endTime)}</span>
                            <span>{Math.round(segment.confidence * 100)}%</span>
                          </div>
                        </div>
                        {segment.text && (
                          <div className="text-sm text-gray-700 italic">
                            "{segment.text}"
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {recentSegments.length === 0 && (
                    <div className="text-center text-gray-500 text-sm py-4">
                      No speaker segments yet
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* No Data State */}
          {!isEnabled && (
            <div className="text-center text-gray-500 py-8">
              <div className="text-lg font-medium mb-2">Speaker Identification Disabled</div>
              <div className="text-sm mb-4">Enable speaker identification to detect and label different speakers</div>
              {onToggleSpeakerIdentification && (
                <button
                  onClick={() => onToggleSpeakerIdentification(true)}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                >
                  Enable Speaker Identification
                </button>
              )}
            </div>
          )}

          {isEnabled && speakerProfiles.length === 0 && (
            <div className="text-center text-gray-500 py-8">
              <div className="text-lg font-medium mb-2">No Speakers Detected</div>
              <div className="text-sm">Start speaking to detect and identify speakers automatically</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SpeakerIdentificationDisplay;