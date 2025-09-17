import React from 'react';
export type AudioStatus = 'inactive' | 'active' | 'error' | 'streaming';
interface AudioQualityMetrics {
    overallScore?: number;
    signalToNoiseRatio?: number;
    spectralClarity?: number;
    temporalStability?: number;
    distortionLevel?: number;
    dynamicRange?: number;
    voiceActivity?: number;
}
interface StatusIndicatorProps {
    status: AudioStatus;
    message: string;
    error?: string | null;
    qualityMetrics?: AudioQualityMetrics;
    onClearError?: () => void;
}
declare const StatusIndicator: React.FC<StatusIndicatorProps>;
export default StatusIndicator;
