/**
 * Meeting Summary Manager Component (MEET-003)
 * Manages meeting summary generation, configuration, and organization
 */

import React, { useState, useEffect } from 'react';
import {
  MeetingSummary,
  MeetingSummaryConfig,
  MeetingSummaryStats,
  SummaryGenerationOptions
} from '../../audio/MeetingSummaryService';
import { MeetingSession } from '../../audio/MeetingSessionDetector';
import { ActionItem } from '../../audio/ActionItemExtractor';

interface MeetingSummaryManagerProps {
  summaries: MeetingSummary[];
  stats: MeetingSummaryStats;
  config: MeetingSummaryConfig;
  recentSessions: MeetingSession[];
  onGenerateSummary?: (sessionId: string, options?: SummaryGenerationOptions) => void;
  onUpdateConfig?: (config: Partial<MeetingSummaryConfig>) => void;
  onDeleteSummary?: (summaryId: string) => void;
  onClearSummaries?: () => void;
  className?: string;
}

export const MeetingSummaryManager: React.FC<MeetingSummaryManagerProps> = ({
  summaries,
  stats,
  config,
  recentSessions,
  onGenerateSummary,
  onUpdateConfig,
  onDeleteSummary,
  onClearSummaries,
  className = ''
}) => {
  const [activeTab, setActiveTab] = useState<'generate' | 'settings' | 'batch'>('generate');
  const [selectedSession, setSelectedSession] = useState<string>('');
  const [generationOptions, setGenerationOptions] = useState<SummaryGenerationOptions>({
    style: config.summaryStyle,
    includeActionItems: config.includeActionItems,
    includeKeyQuotes: config.includeKeyQuotes,
    maxLength: config.maxSummaryLength
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [batchSelection, setBatchSelection] = useState<Set<string>>(new Set());

  // Filter sessions that don't have summaries yet
  const unprocessedSessions = recentSessions.filter(session =>
    session.endTime && !summaries.some(summary => summary.sessionId === session.id)
  );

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

  const handleGenerateSummary = async (sessionId: string) => {
    setIsGenerating(true);
    try {
      await onGenerateSummary?.(sessionId, generationOptions);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleBatchGenerate = async () => {
    setIsGenerating(true);
    try {
      for (const sessionId of Array.from(batchSelection)) {
        await onGenerateSummary?.(sessionId, generationOptions);
      }
      setBatchSelection(new Set());
    } finally {
      setIsGenerating(false);
    }
  };

  const renderGenerateTab = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Generate Summary</h3>

        {unprocessedSessions.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-gray-500 text-lg mb-2">✅</div>
            <div className="text-gray-600">All recent meetings have summaries</div>
            <div className="text-sm text-gray-500 mt-1">
              New summaries will appear here after meetings end
            </div>
          </div>
        ) : (
          <>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Meeting Session
              </label>
              <select
                value={selectedSession}
                onChange={(e) => setSelectedSession(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2"
              >
                <option value="">Choose a meeting session...</option>
                {unprocessedSessions.map(session => (
                  <option key={session.id} value={session.id}>
                    {formatDate(session.startTime)} - {formatDuration(session.duration || 0)}
                    ({session.participants.length} participants)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Summary Style
                </label>
                <select
                  value={generationOptions.style}
                  onChange={(e) => setGenerationOptions(prev => ({
                    ...prev,
                    style: e.target.value as any
                  }))}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                >
                  <option value="concise">Concise</option>
                  <option value="detailed">Detailed</option>
                  <option value="bullet_points">Bullet Points</option>
                  <option value="executive">Executive</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Max Length (characters)
                </label>
                <input
                  type="number"
                  value={generationOptions.maxLength}
                  onChange={(e) => setGenerationOptions(prev => ({
                    ...prev,
                    maxLength: parseInt(e.target.value) || 2000
                  }))}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                  min="500"
                  max="10000"
                  step="250"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={generationOptions.includeActionItems}
                  onChange={(e) => setGenerationOptions(prev => ({
                    ...prev,
                    includeActionItems: e.target.checked
                  }))}
                  className="mr-2"
                />
                Include Action Items
              </label>

              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={generationOptions.includeKeyQuotes}
                  onChange={(e) => setGenerationOptions(prev => ({
                    ...prev,
                    includeKeyQuotes: e.target.checked
                  }))}
                  className="mr-2"
                />
                Include Key Quotes
              </label>
            </div>

            <button
              onClick={() => selectedSession && handleGenerateSummary(selectedSession)}
              disabled={!selectedSession || isGenerating}
              className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white py-3 rounded-md font-medium transition-colors"
            >
              {isGenerating ? 'Generating Summary...' : 'Generate Summary'}
            </button>
          </>
        )}
      </div>

      {selectedSession && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h4 className="text-md font-semibold text-gray-900 mb-3">Session Preview</h4>
          {(() => {
            const session = unprocessedSessions.find(s => s.id === selectedSession);
            if (!session) return null;

            return (
              <div className="space-y-2 text-sm">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-gray-500">Start:</span>
                    <span className="ml-2">{formatDate(session.startTime)}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Duration:</span>
                    <span className="ml-2">{formatDuration(session.duration || 0)}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Participants:</span>
                    <span className="ml-2">{session.participants.length}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Type:</span>
                    <span className="ml-2 capitalize">{session.meetingType || 'Unknown'}</span>
                  </div>
                </div>
                <div>
                  <span className="text-gray-500">Segments:</span>
                  <span className="ml-2">{session.segments.length} transcription segments</span>
                </div>
                <div>
                  <span className="text-gray-500">Keywords:</span>
                  <span className="ml-2">{session.keywordsDetected.join(', ') || 'None detected'}</span>
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );

  const renderBatchTab = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Batch Processing</h3>
          <div className="flex gap-2">
            <button
              onClick={() => setBatchSelection(new Set(unprocessedSessions.map(s => s.id)))}
              className="text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1 rounded transition-colors"
            >
              Select All
            </button>
            <button
              onClick={() => setBatchSelection(new Set())}
              className="text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1 rounded transition-colors"
            >
              Clear All
            </button>
          </div>
        </div>

        {unprocessedSessions.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-gray-500 text-lg mb-2">✅</div>
            <div className="text-gray-600">No sessions available for batch processing</div>
          </div>
        ) : (
          <>
            <div className="space-y-2 mb-6 max-h-60 overflow-y-auto">
              {unprocessedSessions.map(session => (
                <label
                  key={session.id}
                  className="flex items-center p-3 bg-gray-50 rounded-md hover:bg-gray-100 cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={batchSelection.has(session.id)}
                    onChange={(e) => {
                      const newSelection = new Set(batchSelection);
                      if (e.target.checked) {
                        newSelection.add(session.id);
                      } else {
                        newSelection.delete(session.id);
                      }
                      setBatchSelection(newSelection);
                    }}
                    className="mr-3"
                  />
                  <div className="flex-1">
                    <div className="font-medium">{formatDate(session.startTime)}</div>
                    <div className="text-sm text-gray-600">
                      {formatDuration(session.duration || 0)} • {session.participants.length} participants • {session.segments.length} segments
                    </div>
                  </div>
                  <div className="text-sm text-gray-500 capitalize">
                    {session.meetingType || 'Unknown'}
                  </div>
                </label>
              ))}
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-4">
              <div className="flex">
                <div className="text-yellow-400 mr-2">⚠️</div>
                <div className="text-sm text-yellow-800">
                  <p className="font-medium">Batch Processing Notes:</p>
                  <ul className="mt-1 list-disc list-inside space-y-1">
                    <li>Processing multiple summaries may take several minutes</li>
                    <li>All summaries will use the same generation options</li>
                    <li>You can continue using the app while processing runs</li>
                  </ul>
                </div>
              </div>
            </div>

            <button
              onClick={handleBatchGenerate}
              disabled={batchSelection.size === 0 || isGenerating}
              className="w-full bg-purple-500 hover:bg-purple-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white py-3 rounded-md font-medium transition-colors"
            >
              {isGenerating
                ? `Processing ${batchSelection.size} summaries...`
                : `Generate ${batchSelection.size} Summaries`
              }
            </button>
          </>
        )}
      </div>
    </div>
  );

  const renderSettingsTab = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Summary Configuration</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Default Summary Style
            </label>
            <select
              value={config.summaryStyle}
              onChange={(e) => onUpdateConfig?.({ summaryStyle: e.target.value as any })}
              className="w-full border border-gray-300 rounded-md px-3 py-2"
            >
              <option value="concise">Concise</option>
              <option value="detailed">Detailed</option>
              <option value="bullet_points">Bullet Points</option>
              <option value="executive">Executive</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Max Summary Length (characters)
            </label>
            <input
              type="number"
              value={config.maxSummaryLength}
              onChange={(e) => onUpdateConfig?.({ maxSummaryLength: parseInt(e.target.value) || 2000 })}
              className="w-full border border-gray-300 rounded-md px-3 py-2"
              min="500"
              max="10000"
              step="250"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Min Meeting Duration (minutes)
            </label>
            <input
              type="number"
              value={config.minMeetingDuration / 60000}
              onChange={(e) => onUpdateConfig?.({ minMeetingDuration: (parseInt(e.target.value) || 5) * 60000 })}
              className="w-full border border-gray-300 rounded-md px-3 py-2"
              min="1"
              max="60"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Confidence Threshold (%)
            </label>
            <input
              type="number"
              value={config.confidenceThreshold * 100}
              onChange={(e) => onUpdateConfig?.({ confidenceThreshold: (parseInt(e.target.value) || 60) / 100 })}
              className="w-full border border-gray-300 rounded-md px-3 py-2"
              min="0"
              max="100"
            />
          </div>
        </div>

        <div className="space-y-3 mb-6">
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={config.includeActionItems}
              onChange={(e) => onUpdateConfig?.({ includeActionItems: e.target.checked })}
              className="mr-2"
            />
            Include Action Items by default
          </label>

          <label className="flex items-center">
            <input
              type="checkbox"
              checked={config.includeKeyQuotes}
              onChange={(e) => onUpdateConfig?.({ includeKeyQuotes: e.target.checked })}
              className="mr-2"
            />
            Include Key Quotes by default
          </label>

          <label className="flex items-center">
            <input
              type="checkbox"
              checked={config.includeParticipants}
              onChange={(e) => onUpdateConfig?.({ includeParticipants: e.target.checked })}
              className="mr-2"
            />
            Include Participant Information
          </label>

          <label className="flex items-center">
            <input
              type="checkbox"
              checked={config.includeTiming}
              onChange={(e) => onUpdateConfig?.({ includeTiming: e.target.checked })}
              className="mr-2"
            />
            Include Timing Information
          </label>

          <label className="flex items-center">
            <input
              type="checkbox"
              checked={config.includeTopics}
              onChange={(e) => onUpdateConfig?.({ includeTopics: e.target.checked })}
              className="mr-2"
            />
            Include Topic Analysis
          </label>

          <label className="flex items-center">
            <input
              type="checkbox"
              checked={config.includeSentiment}
              onChange={(e) => onUpdateConfig?.({ includeSentiment: e.target.checked })}
              className="mr-2"
            />
            Include Sentiment Analysis
          </label>
        </div>

        <div className="flex justify-between">
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) => onUpdateConfig?.({ enabled: e.target.checked })}
              className="mr-2"
            />
            <span className="font-medium">Enable Summary Generation</span>
          </label>

          <button
            onClick={onClearSummaries}
            className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded text-sm transition-colors"
          >
            Clear All Summaries
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h4 className="text-md font-semibold text-gray-900 mb-3">Current Statistics</h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div className="text-center">
            <div className="text-lg font-bold text-blue-600">{stats.totalSummariesGenerated}</div>
            <div className="text-gray-600">Total Generated</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-green-600">
              {(stats.averageConfidence * 100).toFixed(1)}%
            </div>
            <div className="text-gray-600">Avg Confidence</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-purple-600">{Math.round(stats.averageWordCount)}</div>
            <div className="text-gray-600">Avg Words</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-orange-600">{stats.processingLatency}ms</div>
            <div className="text-gray-600">Last Processing Time</div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className={`space-y-6 ${className}`}>
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'generate', label: 'Generate', icon: '📝' },
              { id: 'batch', label: 'Batch Process', icon: '⚡' },
              { id: 'settings', label: 'Settings', icon: '⚙️' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'generate' && renderGenerateTab()}
          {activeTab === 'batch' && renderBatchTab()}
          {activeTab === 'settings' && renderSettingsTab()}
        </div>
      </div>
    </div>
  );
};