/**
 * Real-time Transcription Display Component
 * Shows live transcription results from the Whisper integration (AI-001)
 */
import React from 'react';
import { TranscriptionSegment, TranscriptionStats, TranscriptionConfig } from '../../audio/types';
interface TranscriptionDisplayProps {
    segments: TranscriptionSegment[];
    stats: TranscriptionStats | null;
    config: TranscriptionConfig | null;
    isActive: boolean;
    onToggleTranscription?: (enabled: boolean) => void;
    onUpdateConfig?: (config: Partial<TranscriptionConfig>) => void;
    onClearTranscripts?: () => void;
}
declare const TranscriptionDisplay: React.FC<TranscriptionDisplayProps>;
export default TranscriptionDisplay;
