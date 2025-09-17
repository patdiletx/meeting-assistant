import React from 'react';
interface AudioMetricsData {
    cpuUsage: number;
    memoryUsage: number;
    latency: number;
    isStreaming: boolean;
    qualityScore?: number;
    signalToNoiseRatio?: number;
    bufferUnderruns?: number;
}
interface AudioMetricsProps {
    metrics: AudioMetricsData | null;
}
declare const AudioMetrics: React.FC<AudioMetricsProps>;
export default AudioMetrics;
