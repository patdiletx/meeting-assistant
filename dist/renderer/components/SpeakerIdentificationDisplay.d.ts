/**
 * Speaker Identification Display Component (AI-003)
 * Shows speaker labels, profiles, and speaker segments for multi-speaker detection
 */
import React from 'react';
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
interface SpeakerIdentificationDisplayProps {
    speakerProfiles: SpeakerProfile[];
    speakerSegments: SpeakerSegment[];
    stats: SpeakerStats | null;
    isEnabled: boolean;
    onToggleSpeakerIdentification?: (enabled: boolean) => void;
    onClearSpeakers?: () => void;
    onUpdateSpeakerName?: (speakerId: string, name: string) => void;
}
declare const SpeakerIdentificationDisplay: React.FC<SpeakerIdentificationDisplayProps>;
export default SpeakerIdentificationDisplay;
