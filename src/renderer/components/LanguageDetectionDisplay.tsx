/**
 * Language Detection Display Component
 * Shows current detected language, confidence, and statistics
 * Part of AI-004 implementation
 */

import React, { useState, useEffect } from 'react';
import { LanguageDetectionResult, LanguageStats } from '../../audio/types';

interface LanguageDetectionDisplayProps {
  enabled: boolean;
  currentLanguage: string;
  confidence: number;
  stats?: LanguageStats;
  detectionHistory?: LanguageDetectionResult[];
  onToggleEnabled?: (enabled: boolean) => void;
  onConfirmDetection?: (language: string, isCorrect: boolean) => void;
  className?: string;
}

const LANGUAGE_NAMES: Record<string, string> = {
  'en': 'English',
  'es': 'Spanish',
  'fr': 'French',
  'de': 'German',
  'it': 'Italian',
  'pt': 'Portuguese',
  'ru': 'Russian',
  'zh': 'Chinese',
  'ja': 'Japanese',
  'ar': 'Arabic',
  'auto': 'Auto-detect',
  'unknown': 'Unknown'
};

const LANGUAGE_FLAGS: Record<string, string> = {
  'en': '🇺🇸',
  'es': '🇪🇸',
  'fr': '🇫🇷',
  'de': '🇩🇪',
  'it': '🇮🇹',
  'pt': '🇵🇹',
  'ru': '🇷🇺',
  'zh': '🇨🇳',
  'ja': '🇯🇵',
  'ar': '🇸🇦',
  'auto': '🌐',
  'unknown': '❓'
};

export const LanguageDetectionDisplay: React.FC<LanguageDetectionDisplayProps> = ({
  enabled,
  currentLanguage,
  confidence,
  stats,
  detectionHistory,
  onToggleEnabled,
  onConfirmDetection,
  className = ''
}) => {
  const [showDetails, setShowDetails] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const languageName = LANGUAGE_NAMES[currentLanguage] || currentLanguage;
  const languageFlag = LANGUAGE_FLAGS[currentLanguage] || '🌍';

  const getConfidenceColor = (conf: number): string => {
    if (conf >= 0.8) return 'text-green-600';
    if (conf >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getConfidenceBackground = (conf: number): string => {
    if (conf >= 0.8) return 'bg-green-100';
    if (conf >= 0.6) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  const formatPercentage = (value: number): string => {
    return `${Math.round(value * 100)}%`;
  };

  const handleConfirmCorrect = () => {
    if (onConfirmDetection) {
      onConfirmDetection(currentLanguage, true);
    }
  };

  const handleConfirmIncorrect = () => {
    if (onConfirmDetection) {
      onConfirmDetection(currentLanguage, false);
    }
  };

  return (
    <div className={`language-detection ${className}`}>
      {/* Main Language Display */}
      <div className="flex items-center space-x-3 p-4 bg-white rounded-lg shadow-sm border">
        <div className="flex items-center space-x-2">
          <span className="text-2xl">{languageFlag}</span>
          <div>
            <div className="font-medium text-gray-900">
              {languageName}
            </div>
            <div className={`text-sm ${getConfidenceColor(confidence)}`}>
              {formatPercentage(confidence)} confidence
            </div>
          </div>
        </div>

        <div className="flex-1" />

        {/* Toggle Button */}
        <button
          onClick={() => onToggleEnabled?.(!enabled)}
          className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
            enabled
              ? 'bg-green-100 text-green-800 hover:bg-green-200'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          {enabled ? 'Auto-detect ON' : 'Auto-detect OFF'}
        </button>

        {/* Details Toggle */}
        <button
          onClick={() => setShowDetails(!showDetails)}
          className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded"
          title="Show details"
        >
          <svg className={`w-4 h-4 transition-transform ${showDetails ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      {/* Detailed Information */}
      {showDetails && (
        <div className="mt-3 space-y-3">
          {/* Confidence Bar */}
          <div className="p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Detection Confidence</span>
              <span className={`text-sm font-medium ${getConfidenceColor(confidence)}`}>
                {formatPercentage(confidence)}
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all duration-300 ${
                  confidence >= 0.8 ? 'bg-green-500' :
                  confidence >= 0.6 ? 'bg-yellow-500' : 'bg-red-500'
                }`}
                style={{ width: `${confidence * 100}%` }}
              />
            </div>
          </div>

          {/* Feedback Buttons */}
          {enabled && currentLanguage !== 'unknown' && (
            <div className="p-3 bg-blue-50 rounded-lg">
              <div className="text-sm font-medium text-gray-700 mb-2">
                Is this language detection correct?
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={handleConfirmCorrect}
                  className="px-3 py-1 bg-green-500 text-white text-sm rounded hover:bg-green-600 transition-colors"
                >
                  ✓ Correct
                </button>
                <button
                  onClick={handleConfirmIncorrect}
                  className="px-3 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600 transition-colors"
                >
                  ✗ Wrong
                </button>
              </div>
            </div>
          )}

          {/* Statistics */}
          {stats && (
            <div className="p-3 bg-gray-50 rounded-lg">
              <div className="text-sm font-medium text-gray-700 mb-2">Statistics</div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-gray-600">Total Detections:</span>
                  <span className="ml-1 font-medium">{stats.totalDetections}</span>
                </div>
                <div>
                  <span className="text-gray-600">Accuracy:</span>
                  <span className="ml-1 font-medium">{stats.accuracyRate.toFixed(1)}%</span>
                </div>
                <div>
                  <span className="text-gray-600">Avg Confidence:</span>
                  <span className="ml-1 font-medium">{formatPercentage(stats.averageConfidence)}</span>
                </div>
                <div>
                  <span className="text-gray-600">Processing Time:</span>
                  <span className="ml-1 font-medium">{stats.averageProcessingTime.toFixed(0)}ms</span>
                </div>
              </div>

              {/* Language Distribution */}
              {stats.languageDistribution.size > 0 && (
                <div className="mt-3">
                  <div className="text-xs font-medium text-gray-600 mb-1">Language Distribution</div>
                  <div className="space-y-1">
                    {Array.from(stats.languageDistribution.entries())
                      .sort(([,a], [,b]) => b - a)
                      .slice(0, 3)
                      .map(([lang, count]) => (
                        <div key={lang} className="flex items-center justify-between text-xs">
                          <span className="flex items-center space-x-1">
                            <span>{LANGUAGE_FLAGS[lang] || '🌍'}</span>
                            <span>{LANGUAGE_NAMES[lang] || lang}</span>
                          </span>
                          <span className="font-medium">{count}</span>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Recent Detection History */}
          {detectionHistory && detectionHistory.length > 0 && (
            <div className="p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">Recent Detections</span>
                <button
                  onClick={() => setShowHistory(!showHistory)}
                  className="text-xs text-blue-600 hover:text-blue-800"
                >
                  {showHistory ? 'Hide' : 'Show'} History
                </button>
              </div>

              {showHistory && (
                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {detectionHistory.slice(-10).reverse().map((detection, index) => (
                    <div key={index} className="flex items-center justify-between text-xs p-2 bg-white rounded">
                      <div className="flex items-center space-x-2">
                        <span>{LANGUAGE_FLAGS[detection.language] || '🌍'}</span>
                        <span className="font-medium">
                          {LANGUAGE_NAMES[detection.language] || detection.language}
                        </span>
                        <span className={`px-1 rounded text-xs ${getConfidenceBackground(detection.confidence)} ${getConfidenceColor(detection.confidence)}`}>
                          {formatPercentage(detection.confidence)}
                        </span>
                      </div>
                      <span className="text-gray-500">
                        {detection.detectionMethod}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default LanguageDetectionDisplay;