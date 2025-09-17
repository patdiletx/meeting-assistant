import React from 'react';
interface AudioMetricsData {
    cpuUsage: number;
    memoryUsage: number;
    latency: number;
    isStreaming: boolean;
    qualityScore?: number;
    signalToNoiseRatio?: number;
    bufferUnderruns?: number;
    bufferOverruns?: number;
    droppedFrames?: number;
    processingStability?: number;
    powerConsumption?: number;
    audioProcessingLoad?: number;
    cpuTrend?: 'rising' | 'stable' | 'falling';
    memoryTrend?: 'rising' | 'stable' | 'falling';
    latencyTrend?: 'rising' | 'stable' | 'falling';
    uptime?: number;
}
interface AudioMetricsProps {
    metrics: AudioMetricsData | null;
    showDetailedView?: boolean;
    onResetCounters?: () => void;
}
declare const AudioMetrics: React.FC<AudioMetricsProps>;
export default AudioMetrics;
