/**
 * Voice Fingerprinting and Characteristics Learning Service
 * Implements advanced voice learning for AI-005 specifications
 *
 * Features:
 * - Speaker-specific voice characteristic extraction
 * - Adaptive learning from continuous audio
 * - Voice profile management and persistence
 * - Real-time voice feature analysis
 * - Cross-session voice recognition
 */
import { EventEmitter } from 'events';
import { VoiceProfile, VoiceFeatures } from '../types';
export interface VoiceFingerprintConfig {
    enabled: boolean;
    learningRate: number;
    minLearningDuration: number;
    maxProfiles: number;
    confidenceThreshold: number;
    adaptationWindow: number;
    enableCrossTalk: boolean;
    persistProfiles: boolean;
    profileExpirationDays: number;
}
export interface VoiceIdentificationResult {
    speakerId: string | null;
    confidence: number;
    isNewSpeaker: boolean;
    voiceProfile: VoiceProfile;
    similarity: number;
    profileAge: number;
}
export interface SpeakerProfile {
    id: string;
    name?: string;
    voiceProfile: VoiceProfile;
    createdAt: number;
    lastSeen: number;
    totalSamples: number;
    confidence: number;
    dominantLanguage?: string;
    metadata: {
        averagePitch: number;
        pitchVariance: number;
        speakingRate: number;
        energyLevel: number;
        recordingQuality: number;
    };
}
export interface VoiceLearningStats {
    totalProfiles: number;
    activeLearning: boolean;
    currentSpeakerId: string | null;
    learningProgress: number;
    totalLearningTime: number;
    identificationAccuracy: number;
    averageConfidence: number;
    profileMatches: number;
    newSpeakersDetected: number;
}
/**
 * Advanced voice fingerprinting service with ML-powered speaker recognition
 */
export declare class VoiceFingerprintingService extends EventEmitter {
    private config;
    private sampleRate;
    private isActive;
    private speakerProfiles;
    private currentSpeaker;
    private currentProfile;
    private learningBuffer;
    private learningStartTime;
    private continuousLearningEnabled;
    private fftSize;
    private hopSize;
    private windowFunction;
    private melFilterBank;
    private cepstralFilters;
    private vadThreshold;
    private minVoiceSegmentLength;
    private voiceSegmentBuffer;
    private adaptationBuffer;
    private learningHistory;
    private identificationHistory;
    private stats;
    constructor(sampleRate: number, config?: Partial<VoiceFingerprintConfig>);
    /**
     * Initialize feature extraction components
     */
    private initializeFeatureExtraction;
    /**
     * Start voice fingerprinting service
     */
    start(): void;
    /**
     * Stop voice fingerprinting service
     */
    stop(): void;
    /**
     * Process audio buffer and extract voice characteristics
     */
    processAudio(audioData: Float32Array): VoiceIdentificationResult | null;
    /**
     * Extract comprehensive voice features from audio
     */
    extractVoiceFeatures(audioData: Float32Array): VoiceFeatures;
    /**
     * Identify speaker from voice features
     */
    private identifySpeaker;
    /**
     * Calculate similarity between voice features and stored profile
     */
    private calculateVoiceSimilarity;
    /**
     * Update learning with new audio data
     */
    private updateLearning;
    /**
     * Create new speaker profile
     */
    private createNewSpeakerProfile;
    /**
     * Update existing speaker profile with new data
     */
    private updateExistingSpeakerProfile;
    /**
     * Adapt voice profile with new features
     */
    private adaptVoiceProfile;
    private extractFundamentalFrequency;
    private extractFormantFrequencies;
    private extractSpectralFeatures;
    private extractMFCCFeatures;
    private extractTemporalFeatures;
    private computeSpectrum;
    private detectVoiceActivity;
    private calculateVoiceActivityProbability;
    private calculateRMSEnergy;
    private analyzeVoiceQuality;
    private estimateSpeakingRate;
    private calculateFormantSimilarity;
    private calculateMFCCSimilarity;
    private calculateSpectralSimilarity;
    private createInitialProfile;
    private generateSpeakerId;
    private createVoiceProfile;
    private createHannWindow;
    private createMelFilterBank;
    private createCepstralFilters;
    private performFFT;
    private estimateDistortion;
    private estimateFormantsFromFeatures;
    private estimateFormantFromSpectrum;
    private extractProfileMFCC;
    private calculateFeatureEnergy;
    private calculateSpectralCentroid;
    private calculateSpectralRolloff;
    private saveCurrentLearning;
    private loadPersistedProfiles;
    private persistProfiles;
    private updateStats;
    getConfig(): VoiceFingerprintConfig;
    updateConfig(newConfig: Partial<VoiceFingerprintConfig>): void;
    getStats(): VoiceLearningStats;
    getSpeakerProfiles(): SpeakerProfile[];
    getSpeakerProfile(speakerId: string): SpeakerProfile | null;
    setSpeakerName(speakerId: string, name: string): boolean;
    removeSpeakerProfile(speakerId: string): boolean;
    clearAllProfiles(): void;
    exportProfiles(): string;
    importProfiles(data: string): boolean;
}
