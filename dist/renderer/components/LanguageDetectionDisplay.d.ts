/**
 * Language Detection Display Component
 * Shows current detected language, confidence, and statistics
 * Part of AI-004 implementation
 */
import React from 'react';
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
export declare const LanguageDetectionDisplay: React.FC<LanguageDetectionDisplayProps>;
export default LanguageDetectionDisplay;
