/**
 * Streaming Transcription Display Component (AI-002)
 * Enhanced real-time transcription display with streaming capabilities
 * Shows live transcription results with minimal latency
 */
import React from 'react';
import { TranscriptionSegment, TranscriptionConfig } from '../../audio/types';
import { StreamingTranscriptionStats, TranscriptionMode } from '../../audio/StreamingTranscriptionService';
interface StreamingTranscriptionDisplayProps {
    segments: TranscriptionSegment[];
    stats: StreamingTranscriptionStats | null;
    config: TranscriptionConfig | null;
    isActive: boolean;
    mode: TranscriptionMode;
    onToggleTranscription?: (enabled: boolean) => void;
    onUpdateConfig?: (config: Partial<TranscriptionConfig>) => void;
    onClearTranscripts?: () => void;
    onSwitchMode?: (mode: TranscriptionMode) => void;
    onSetLowLatencyMode?: (enabled: boolean) => void;
}
declare const StreamingTranscriptionDisplay: React.FC<StreamingTranscriptionDisplayProps>;
export default StreamingTranscriptionDisplay;
