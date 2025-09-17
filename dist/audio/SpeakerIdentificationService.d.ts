/**
 * Speaker Identification Service (AI-003)
 * Multi-speaker detection and labeling system
 * Integrates with the existing transcription pipeline to provide speaker diarization
 */
import { EventEmitter } from 'events';
import { SpeakerProfile, AudioBuffer, TranscriptionSegment } from './types';
export interface SpeakerIdentificationConfig {
    enabled: boolean;
    minSegmentDuration: number;
    speakerSimilarityThreshold: number;
    newSpeakerThreshold: number;
    maxSpeakers: number;
    voiceProfileUpdateRate: number;
    confidenceThreshold: number;
    speakerMemoryDuration: number;
    enableVoiceActivityDetection: boolean;
    adaptiveThresholds: boolean;
}
export interface SpeakerSegment {
    segmentId: string;
    speakerId: string;
    startTime: number;
    endTime: number;
    confidence: number;
    text?: string;
    voiceFeatures: VoiceFeatures;
}
export interface VoiceFeatures {
    fundamentalFrequency: number;
    formants: number[];
    spectralCentroid: number;
    spectralRolloff: number;
    zeroCrossingRate: number;
    mfcc: Float32Array;
    energy: number;
    voicingProbability: number;
}
export interface SpeakerStats {
    totalSpeakers: number;
    activeSpeakers: number;
    averageConfidence: number;
    segmentsProcessed: number;
    newSpeakersDetected: number;
    voiceProfileUpdates: number;
    processingLatency: number;
    identificationAccuracy: number;
}
export declare class SpeakerIdentificationService extends EventEmitter {
    private config;
    private speakerProfiles;
    private speakerSegments;
    private speakerCounter;
    private stats;
    private isInitialized;
    private lastActivityTime;
    private readonly SAMPLE_RATE;
    private readonly FRAME_SIZE;
    private readonly HOP_SIZE;
    private readonly MEL_FILTERS;
    constructor(config?: Partial<SpeakerIdentificationConfig>);
    /**
     * Initialize the speaker identification service
     */
    initialize(): Promise<void>;
    /**
     * Process audio buffer and extract voice features for speaker identification
     */
    processAudioBuffer(audioBuffer: AudioBuffer): Promise<void>;
    /**
     * Process transcription segment and associate with speaker
     */
    processTranscriptionSegment(segment: TranscriptionSegment): Promise<SpeakerSegment | null>;
    /**
     * Extract voice features from audio buffer
     */
    private extractVoiceFeatures;
    /**
     * Calculate fundamental frequency using autocorrelation
     */
    private calculateFundamentalFrequency;
    /**
     * Extract formant frequencies using simplified LPC analysis
     */
    private extractFormants;
    /**
     * Calculate spectral features
     */
    private calculateSpectralFeatures;
    /**
     * Calculate MFCC features (simplified)
     */
    private calculateMFCC;
    /**
     * Create simplified mel-scale filter bank
     */
    private createMelFilterBank;
    /**
     * Compute power spectrum using simplified FFT
     */
    private computeSpectrum;
    /**
     * Find spectral peaks
     */
    private findSpectralPeaks;
    /**
     * Calculate audio energy in dBFS
     */
    private calculateEnergy;
    /**
     * Calculate zero crossing rate
     */
    private calculateZeroCrossingRate;
    /**
     * Estimate voicing probability
     */
    private estimateVoicingProbability;
    /**
     * Detect voice activity based on features
     */
    private detectVoiceActivity;
    /**
     * Identify speaker based on voice features
     */
    private identifySpeaker;
    /**
     * Calculate similarity between voice features
     */
    private calculateVoiceSimilarity;
    /**
     * Calculate cosine similarity between two arrays
     */
    private cosineSimilarity;
    /**
     * Create a new speaker profile
     */
    private createNewSpeaker;
    /**
     * Update existing speaker profile
     */
    private updateSpeakerProfile;
    /**
     * Find matching speaker segment for transcription
     */
    private findMatchingSpeakerSegment;
    /**
     * Remove least recently used speaker to make room for new ones
     */
    private removeLeastRecentSpeaker;
    /**
     * Start cleanup timer to remove inactive speakers
     */
    private startCleanupTimer;
    /**
     * Update statistics
     */
    private updateStats;
    /**
     * Get all speaker profiles
     */
    getSpeakerProfiles(): SpeakerProfile[];
    /**
     * Get speaker profile by ID
     */
    getSpeakerProfile(speakerId: string): SpeakerProfile | undefined;
    /**
     * Get all speaker segments
     */
    getSpeakerSegments(): SpeakerSegment[];
    /**
     * Get current statistics
     */
    getStats(): SpeakerStats;
    /**
     * Update configuration
     */
    updateConfig(newConfig: Partial<SpeakerIdentificationConfig>): void;
    /**
     * Get current configuration
     */
    getConfig(): SpeakerIdentificationConfig;
    /**
     * Clear all speaker data
     */
    clearSpeakers(): void;
    /**
     * Enable/disable speaker identification
     */
    setEnabled(enabled: boolean): void;
    /**
     * Check if speaker identification is enabled
     */
    isEnabled(): boolean;
    /**
     * Shutdown the speaker identification service
     */
    shutdown(): Promise<void>;
}
