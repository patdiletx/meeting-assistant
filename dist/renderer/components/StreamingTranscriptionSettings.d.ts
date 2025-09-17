/**
 * Streaming Transcription Settings Component (AI-002)
 * Advanced configuration panel for streaming transcription features
 */
import React from 'react';
import { TranscriptionMode } from '../../audio/StreamingTranscriptionService';
import { TranscriptionConfig } from '../../audio/types';
interface StreamingTranscriptionConfig extends TranscriptionConfig {
    streamingBufferDuration: number;
    overlapDuration: number;
    enableVoiceActivityDetection: boolean;
    voiceActivityThreshold: number;
    adaptiveBuffering: boolean;
    minBufferDuration: number;
    maxBufferDuration: number;
    enableWordBoundaryDetection: boolean;
    speakerAdaptation: boolean;
    lowLatencyMode: boolean;
}
interface StreamingTranscriptionSettingsProps {
    config: StreamingTranscriptionConfig;
    mode: TranscriptionMode;
    onConfigChange: (config: Partial<StreamingTranscriptionConfig>) => void;
    onModeChange: (mode: TranscriptionMode) => void;
    onReset: () => void;
    onExportConfig: () => void;
    onImportConfig: (config: StreamingTranscriptionConfig) => void;
}
declare const StreamingTranscriptionSettings: React.FC<StreamingTranscriptionSettingsProps>;
export default StreamingTranscriptionSettings;
