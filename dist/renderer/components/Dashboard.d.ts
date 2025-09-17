import React from 'react';
import { AudioStatus } from './StatusIndicator';
import { TranscriptionSegment, TranscriptionStats, TranscriptionConfig } from '../../audio/types';
interface DashboardProps {
    status: AudioStatus;
    statusMessage: string;
    error: string | null;
    isConnected: boolean;
    isStreaming: boolean;
    deviceInfo: any;
    metrics: any;
    audioData: Float32Array | null;
    sampleRate: number;
    transcriptionSegments: TranscriptionSegment[];
    transcriptionStats: TranscriptionStats | null;
    transcriptionConfig: TranscriptionConfig | null;
    onCreateDevice: () => Promise<void>;
    onStartStreaming: () => Promise<void>;
    onStopStreaming: () => Promise<void>;
    onTestDevice: () => Promise<void>;
    onClearError: () => void;
    onResetPerformanceCounters?: () => Promise<void>;
    onToggleTranscription?: (enabled: boolean) => void;
    onUpdateTranscriptionConfig?: (config: Partial<TranscriptionConfig>) => void;
    onClearTranscripts?: () => void;
}
declare const Dashboard: React.FC<DashboardProps>;
export default Dashboard;
