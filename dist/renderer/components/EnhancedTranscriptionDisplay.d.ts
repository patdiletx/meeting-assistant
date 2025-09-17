/**
 * Enhanced Transcription Display Component (AI-003)
 * Combines transcription display with speaker identification
 * Shows transcription segments with speaker labels and colors
 */
import React from 'react';
import { TranscriptionSegment } from '../../audio/types';
import { StreamingTranscriptionStats } from '../../audio/StreamingTranscriptionService';
import { SpeakerStats } from '../../audio/SpeakerIdentificationService';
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
declare const EnhancedTranscriptionDisplay: React.FC<EnhancedTranscriptionDisplayProps>;
export default EnhancedTranscriptionDisplay;
