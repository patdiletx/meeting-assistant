import React from 'react';
import { AudioMetrics, VolumeStats, NoiseReductionStats, EchoCancellationStats, DynamicRangeStats, ProblemDetectionResult } from '../../audio/types';
interface LiveMetricsData {
    volumeStats?: VolumeStats;
    qualityMetrics?: AudioMetrics;
    enhancements: {
        noiseReduction?: {
            enabled: boolean;
            stats?: NoiseReductionStats;
        };
        echoCancellation?: {
            enabled: boolean;
            stats?: EchoCancellationStats;
        };
        volumeNormalization?: {
            enabled: boolean;
            stats?: VolumeStats;
        };
        dynamicRangeCompression?: {
            enabled: boolean;
            stats?: DynamicRangeStats;
        };
        packetLossRecovery?: {
            enabled: boolean;
            recoveredPackets?: number;
            totalPackets?: number;
        };
    };
    currentInputLevel?: number;
    currentOutputLevel?: number;
    peakLevel?: number;
    rmsLevel?: number;
    problems?: ProblemDetectionResult[];
}
interface LiveMetricsProps {
    data: LiveMetricsData | null;
    isStreaming: boolean;
    onDismissAlert?: (problem: string) => void;
    onAutoFix?: (problem: string) => void;
}
declare const LiveMetrics: React.FC<LiveMetricsProps>;
export default LiveMetrics;
