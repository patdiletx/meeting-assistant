/**
 * Enhanced Transcription Display Component (AI-003)
 * Combines transcription display with speaker identification
 * Shows transcription segments with speaker labels and colors
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  TranscriptionSegment,
  TranscriptionStats
} from '../../audio/types';
import { StreamingTranscriptionStats } from '../../audio/StreamingTranscriptionService';
import { SpeakerStats } from '../../audio/SpeakerIdentificationService';

// Types for speaker integration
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

interface EnhancedTranscriptionSegment extends TranscriptionSegment {
  speakerId?: string;
  speakerName?: string;
  speakerConfidence?: number;
}

interface EnhancedTranscriptionDisplayProps {
  transcriptionSegments: TranscriptionSegment[];
  speakerSegments: SpeakerSegment[];
  speakerProfiles: SpeakerProfile[];
  transcriptionStats: StreamingTranscriptionStats | null;
  speakerStats: SpeakerStats | null;
  isTranscriptionActive: boolean;
  isSpeakerIdentificationActive: boolean;
  onToggleTranscription?: (enabled: boolean) => void;
  onToggleSpeakerIdentification?: (enabled: boolean) => void;
  onClearTranscripts?: () => void;
  onUpdateSpeakerName?: (speakerId: string, name: string) => void;
}

const EnhancedTranscriptionDisplay: React.FC<EnhancedTranscriptionDisplayProps> = ({
  transcriptionSegments,
  speakerSegments,
  speakerProfiles,
  transcriptionStats,
  speakerStats,
  isTranscriptionActive,
  isSpeakerIdentificationActive,
  onToggleTranscription,
  onToggleSpeakerIdentification,
  onClearTranscripts,
  onUpdateSpeakerName
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [autoScroll, setAutoScroll] = useState(true);
  const [showSpeakerLabels, setShowSpeakerLabels] = useState(true);
  const [showConfidence, setShowConfidence] = useState(false);
  const [showTimestamps, setShowTimestamps] = useState(false);
  const [filterBySpeaker, setFilterBySpeaker] = useState<string | null>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);

  // Get speaker color for consistent visual identification
  const getSpeakerColor = (speakerId: string): string => {
    const colors = [
      '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
      '#06B6D4', '#84CC16', '#F97316', '#EC4899', '#6366F1'
    ];

    const hash = speakerId.split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0);
      return a & a;
    }, 0);

    return colors[Math.abs(hash) % colors.length];
  };

  // Match transcription segments with speaker segments
  const enhancedSegments: EnhancedTranscriptionSegment[] = transcriptionSegments.map(transcription => {
    // Find overlapping speaker segment
    const matchingSpeaker = speakerSegments.find(speaker => {
      const transcriptionStart = transcription.start;
      const transcriptionEnd = transcription.end;
      const speakerStart = speaker.startTime;
      const speakerEnd = speaker.endTime;

      // Check for temporal overlap
      return (speakerStart <= transcriptionEnd && speakerEnd >= transcriptionStart);
    });

    if (matchingSpeaker) {
      const profile = speakerProfiles.find(p => p.id === matchingSpeaker.speakerId);
      return {
        ...transcription,
        speakerId: matchingSpeaker.speakerId,
        speakerName: profile?.name || `Speaker ${matchingSpeaker.speakerId.split('_')[1] || ''}`,
        speakerConfidence: matchingSpeaker.confidence
      };
    }

    return transcription;
  });

  // Filter segments by speaker if selected
  const filteredSegments = filterBySpeaker
    ? enhancedSegments.filter(segment => segment.speakerId === filterBySpeaker)
    : enhancedSegments;

  // Auto-scroll to bottom when new segments arrive
  useEffect(() => {
    if (autoScroll && transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
    }
  }, [filteredSegments, autoScroll]);

  // Format time for display
  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  // Group consecutive segments by speaker
  const groupedSegments = filteredSegments.reduce((groups, segment, index) => {
    const prevSegment = filteredSegments[index - 1];
    const shouldGroup = prevSegment &&
                       segment.speakerId &&
                       prevSegment.speakerId === segment.speakerId &&
                       (segment.start - prevSegment.end) < 2; // Group if less than 2 seconds apart

    if (shouldGroup && groups.length > 0) {
      // Add to previous group
      const lastGroup = groups[groups.length - 1];
      lastGroup.segments.push(segment);
      lastGroup.endTime = segment.end;
    } else {
      // Create new group
      groups.push({
        speakerId: segment.speakerId,
        speakerName: segment.speakerName,
        speakerConfidence: segment.speakerConfidence,
        startTime: segment.start,
        endTime: segment.end,
        segments: [segment]
      });
    }

    return groups;
  }, [] as Array<{
    speakerId?: string;
    speakerName?: string;
    speakerConfidence?: number;
    startTime: number;
    endTime: number;
    segments: EnhancedTranscriptionSegment[];
  }>);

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
              <div className={`w-3 h-3 rounded-full mr-2 ${
                isTranscriptionActive ? 'bg-green-500' : 'bg-gray-400'
              }`}></div>
              <h3 className="text-lg font-semibold text-gray-900">Live Transcription</h3>
              {isSpeakerIdentificationActive && (
                <span className="ml-2 px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded">
                  With Speaker ID
                </span>
              )}
            </div>
            {transcriptionStats && (
              <div className="flex items-center space-x-4 text-sm text-gray-600">
                <span>{transcriptionStats.totalSegments} segments</span>
                {transcriptionStats.averageConfidence > 0 && (
                  <span>{Math.round(transcriptionStats.averageConfidence * 100)}% confidence</span>
                )}
                {transcriptionStats.streamingLatency && (
                  <span>{transcriptionStats.streamingLatency}ms latency</span>
                )}
              </div>
            )}
          </div>
          <div className="flex items-center space-x-2">
            <span className={`transform transition-transform ${isExpanded ? 'rotate-180' : ''}`}>
              ▼
            </span>
          </div>
        </div>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="p-4 space-y-4">
          {/* Controls */}
          <div className="flex flex-wrap items-center gap-3 text-sm">
            {/* Transcription controls */}
            <div className="flex items-center space-x-2">
              {onToggleTranscription && (
                <button
                  onClick={() => onToggleTranscription(!isTranscriptionActive)}
                  className={`px-3 py-1 text-xs rounded transition-colors ${
                    isTranscriptionActive
                      ? 'bg-red-100 text-red-700 hover:bg-red-200'
                      : 'bg-green-100 text-green-700 hover:bg-green-200'
                  }`}
                >
                  {isTranscriptionActive ? 'Stop' : 'Start'} Transcription
                </button>
              )}
              {onToggleSpeakerIdentification && (
                <button
                  onClick={() => onToggleSpeakerIdentification(!isSpeakerIdentificationActive)}
                  className={`px-3 py-1 text-xs rounded transition-colors ${
                    isSpeakerIdentificationActive
                      ? 'bg-red-100 text-red-700 hover:bg-red-200'
                      : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                  }`}
                >
                  {isSpeakerIdentificationActive ? 'Disable' : 'Enable'} Speaker ID
                </button>
              )}
            </div>

            {/* Display options */}
            <div className="flex items-center space-x-2 border-l border-gray-300 pl-3">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={showSpeakerLabels}
                  onChange={(e) => setShowSpeakerLabels(e.target.checked)}
                  className="mr-1"
                />
                Speaker Labels
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={showConfidence}
                  onChange={(e) => setShowConfidence(e.target.checked)}
                  className="mr-1"
                />
                Confidence
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={showTimestamps}
                  onChange={(e) => setShowTimestamps(e.target.checked)}
                  className="mr-1"
                />
                Timestamps
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={autoScroll}
                  onChange={(e) => setAutoScroll(e.target.checked)}
                  className="mr-1"
                />
                Auto-scroll
              </label>
            </div>

            {/* Speaker filter */}
            {isSpeakerIdentificationActive && speakerProfiles.length > 0 && (
              <div className="flex items-center space-x-2 border-l border-gray-300 pl-3">
                <label className="text-xs text-gray-600">Filter by speaker:</label>
                <select
                  value={filterBySpeaker || ''}
                  onChange={(e) => setFilterBySpeaker(e.target.value || null)}
                  className="text-xs border border-gray-300 rounded px-2 py-1"
                >
                  <option value="">All speakers</option>
                  {speakerProfiles.map(profile => (
                    <option key={profile.id} value={profile.id}>
                      {profile.name || `Speaker ${profile.id.split('_')[1] || ''}`}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Clear button */}
            {onClearTranscripts && (
              <button
                onClick={onClearTranscripts}
                className="px-3 py-1 text-xs bg-gray-100 text-gray-600 rounded hover:bg-gray-200 transition-colors border-l border-gray-300 pl-3"
              >
                Clear
              </button>
            )}
          </div>

          {/* Transcription Display */}
          <div
            ref={transcriptRef}
            className="max-h-96 overflow-y-auto space-y-3 border border-gray-200 rounded p-4 bg-gray-50"
          >
            {groupedSegments.map((group, groupIndex) => (
              <div key={groupIndex} className="bg-white rounded-lg p-4 border border-gray-200">
                {/* Speaker header */}
                {showSpeakerLabels && group.speakerId && (
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-100">
                    <div className="flex items-center space-x-2">
                      <div
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: getSpeakerColor(group.speakerId) }}
                      ></div>
                      <span className="font-medium text-gray-900">
                        {group.speakerName}
                      </span>
                      {showConfidence && group.speakerConfidence && (
                        <span className="text-xs text-gray-500">
                          ({Math.round(group.speakerConfidence * 100)}% confidence)
                        </span>
                      )}
                    </div>
                    {showTimestamps && (
                      <span className="text-xs text-gray-500">
                        {formatTime(group.startTime)} - {formatTime(group.endTime)}
                      </span>
                    )}
                  </div>
                )}

                {/* Transcription text */}
                <div className="space-y-2">
                  {group.segments.map((segment, segmentIndex) => (
                    <div key={segment.id} className="flex items-start space-x-2">
                      {showTimestamps && (
                        <span className="text-xs text-gray-400 mt-0.5 min-w-0 flex-shrink-0">
                          {formatTime(segment.start)}
                        </span>
                      )}
                      <div className="flex-1">
                        <span className="text-gray-900">{segment.text}</span>
                        {showConfidence && (
                          <span className="text-xs text-gray-500 ml-2">
                            ({Math.round(segment.confidence * 100)}%)
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {filteredSegments.length === 0 && (
              <div className="text-center text-gray-500 py-8">
                <div className="text-lg font-medium mb-2">
                  {isTranscriptionActive ? 'Listening...' : 'Transcription Stopped'}
                </div>
                <div className="text-sm">
                  {isTranscriptionActive
                    ? 'Start speaking to see live transcription'
                    : 'Start transcription to see live results'}
                </div>
              </div>
            )}
          </div>

          {/* Stats Summary */}
          {(transcriptionStats || speakerStats) && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm border-t border-gray-200 pt-4">
              {transcriptionStats && (
                <>
                  <div className="bg-blue-50 p-3 rounded">
                    <div className="text-blue-600 font-medium">Segments</div>
                    <div className="text-2xl font-bold text-blue-900">
                      {transcriptionStats.totalSegments}
                    </div>
                  </div>
                  <div className="bg-green-50 p-3 rounded">
                    <div className="text-green-600 font-medium">WPM</div>
                    <div className="text-2xl font-bold text-green-900">
                      {transcriptionStats.wordsPerMinute}
                    </div>
                  </div>
                </>
              )}
              {speakerStats && (
                <>
                  <div className="bg-purple-50 p-3 rounded">
                    <div className="text-purple-600 font-medium">Speakers</div>
                    <div className="text-2xl font-bold text-purple-900">
                      {speakerStats.activeSpeakers}
                    </div>
                  </div>
                  <div className="bg-orange-50 p-3 rounded">
                    <div className="text-orange-600 font-medium">ID Accuracy</div>
                    <div className="text-2xl font-bold text-orange-900">
                      {Math.round(speakerStats.identificationAccuracy)}%
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default EnhancedTranscriptionDisplay;