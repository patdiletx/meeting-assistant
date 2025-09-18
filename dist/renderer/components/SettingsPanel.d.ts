import React from 'react';
interface EnhancementSettings {
    noiseReduction: {
        enabled: boolean;
        intensity: 'light' | 'medium' | 'aggressive';
        adaptiveMode: boolean;
    };
    volumeNormalization: {
        enabled: boolean;
        targetLevel: number;
        compressionRatio: number;
        attackTime: number;
        releaseTime: number;
    };
    echoCancellation: {
        enabled: boolean;
        filterLength: number;
        stepSize: number;
        doubletalkDetection: boolean;
        residualEchoSuppression: boolean;
    };
    packetLossRecovery: {
        enabled: boolean;
        detectionThreshold: number;
        maxGapFill: number;
        predictionModel: 'simple' | 'neural' | 'adaptive';
        mlConfig: {
            modelType: 'lstm' | 'gru' | 'transformer' | 'rnn';
            enableVoiceAdaptation: boolean;
            maxInferenceLatency: number;
            fallbackToSimple: boolean;
            enableContinuousLearning: boolean;
            confidenceThreshold: number;
        };
    };
}
interface SettingsPanelProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (settings: EnhancementSettings) => void;
    currentSettings?: EnhancementSettings;
}
declare const SettingsPanel: React.FC<SettingsPanelProps>;
export default SettingsPanel;
