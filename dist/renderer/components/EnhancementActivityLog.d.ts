import React from 'react';
interface EnhancementActivityLogProps {
    isStreaming: boolean;
    enhancements: {
        noiseReduction?: {
            enabled: boolean;
            stats?: {
                noiseReduction: number;
                snrImprovement: number;
                adaptationProgress: number;
                isAdapting: boolean;
            };
        };
        echoCancellation?: {
            enabled: boolean;
            stats?: {
                erleLevel: number;
                doubletalkDetected: boolean;
                filterConverged: boolean;
            };
        };
        volumeNormalization?: {
            enabled: boolean;
            stats?: {
                inputLevel: number;
                outputLevel: number;
                gainReduction: number;
                makeupGain: number;
            };
        };
        dynamicRangeCompression?: {
            enabled: boolean;
            stats?: {
                inputLevel: number;
                outputLevel: number;
                gainReduction: number;
                compressionRatio: number;
                compressionMode: string;
            };
        };
        packetLossRecovery?: {
            enabled: boolean;
            recoveredPackets?: number;
            totalPackets?: number;
        };
    };
    problems?: Array<{
        problem: string;
        severity: string;
        confidence: number;
        suggestedAction: string;
    }>;
}
declare const EnhancementActivityLog: React.FC<EnhancementActivityLogProps>;
export default EnhancementActivityLog;
