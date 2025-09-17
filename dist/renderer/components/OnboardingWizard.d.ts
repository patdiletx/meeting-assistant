import React from 'react';
interface OnboardingData {
    selectedInputDevice?: string;
    selectedOutputDevice?: string;
    microphonePermission: boolean;
    enhancementsEnabled: {
        noiseReduction: boolean;
        volumeNormalization: boolean;
        echoCancellation: boolean;
        packetLossRecovery: boolean;
    };
    audioTest: {
        completed: boolean;
        qualityScore?: number;
    };
}
interface OnboardingWizardProps {
    isOpen: boolean;
    onComplete: (data: OnboardingData) => void;
    onSkip: () => void;
}
declare const OnboardingWizard: React.FC<OnboardingWizardProps>;
export default OnboardingWizard;
