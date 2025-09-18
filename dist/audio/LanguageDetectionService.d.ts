/**
 * Language Detection Service (AI-004)
 * Implements automatic spoken language detection for transcription
 * Based on AUDIO_PROCESSING.md specifications
 */
import { EventEmitter } from 'events';
import { AudioBuffer, TranscriptionSegment, VoiceProfile } from './types';
export interface LanguageDetectionConfig {
    enabled: boolean;
    detectionThreshold: number;
    analysisWindowDuration: number;
    minAnalysisSamples: number;
    supportedLanguages: string[];
    fallbackLanguage: string;
    adaptiveDetection: boolean;
    confidenceBoostFactor: number;
    historyWeight: number;
}
export interface LanguageDetectionResult {
    language: string;
    confidence: number;
    alternativeLanguages: LanguageAlternative[];
    detectionMethod: 'spectral' | 'phonetic' | 'hybrid' | 'historical';
    audioFeatures: AudioLanguageFeatures;
    processingTime: number;
    sampleCount: number;
}
export interface LanguageAlternative {
    language: string;
    confidence: number;
    score: number;
}
export interface AudioLanguageFeatures {
    spectralCentroid: number;
    formantFrequencies: number[];
    fundamentalFrequency: number;
    rhythmPattern: number[];
    phonemeDistribution: Map<string, number>;
    energyDistribution: number[];
    speechRate: number;
}
export interface LanguageStats {
    totalDetections: number;
    correctDetections: number;
    accuracyRate: number;
    averageConfidence: number;
    languageDistribution: Map<string, number>;
    averageProcessingTime: number;
    adaptationProgress: number;
    isAdapting: boolean;
}
export interface LanguageAdaptationData {
    language: string;
    voiceCharacteristics: VoiceProfile;
    confirmationCount: number;
    lastConfirmed: number;
    adaptationScore: number;
}
export declare class LanguageDetectionService extends EventEmitter {
    private config;
    private isInitialized;
    private stats;
    private detectionHistory;
    private audioBuffer;
    private bufferDuration;
    private adaptationData;
    private languageProfiles;
    private sessionStartTime;
    private readonly LANGUAGE_CHARACTERISTICS;
    constructor(config?: Partial<LanguageDetectionConfig>);
    /**
     * Initialize language profiles with default characteristics
     */
    private initializeLanguageProfiles;
    /**
     * Generate rhythm pattern based on language type
     */
    private generateRhythmPattern;
    /**
     * Generate energy distribution for language
     */
    private generateEnergyDistribution;
    /**
     * Get expected speech rate for language
     */
    private getExpectedSpeechRate;
    /**
     * Initialize the language detection service
     */
    initialize(): Promise<void>;
    /**
     * Process audio buffer for language detection
     */
    processAudioBuffer(audioBuffer: AudioBuffer): Promise<void>;
    /**
     * Process transcription segment for language confirmation/correction
     */
    processTranscriptionSegment(segment: TranscriptionSegment): Promise<void>;
    /**
     * Perform language detection on accumulated audio buffer
     */
    private performLanguageDetection;
    /**
     * Extract audio features for language classification
     */
    private extractAudioFeatures;
    /**
     * Calculate spectral centroid
     */
    private calculateSpectralCentroid;
    /**
     * Estimate formant frequencies
     */
    private estimateFormants;
    /**
     * Calculate fundamental frequency (F0)
     */
    private calculateF0;
    /**
     * Analyze rhythm patterns
     */
    private analyzeRhythmPattern;
    /**
     * Analyze phoneme distribution (simplified)
     */
    private analyzePhonemeDistribution;
    /**
     * Calculate energy distribution across frequency bands
     */
    private calculateEnergyDistribution;
    /**
     * Estimate speech rate
     */
    private estimateSpeechRate;
    /**
     * Calculate window energy
     */
    private calculateWindowEnergy;
    /**
     * Calculate spectral flux
     */
    private calculateSpectralFlux;
    /**
     * Calculate energy in frequency band
     */
    private calculateBandEnergy;
    /**
     * Classify language based on extracted features
     */
    private classifyLanguage;
    /**
     * Calculate formant score
     */
    private calculateFormantScore;
    /**
     * Calculate energy distribution score
     */
    private calculateEnergyScore;
    /**
     * Calculate rhythm pattern score
     */
    private calculateRhythmScore;
    /**
     * Apply historical weighting based on recent detections
     */
    private applyHistoricalWeighting;
    /**
     * Apply adaptation boost based on learned characteristics
     */
    private applyAdaptationBoost;
    /**
     * Determine detection method used
     */
    private determineDetectionMethod;
    /**
     * Detect language from transcription text (as validation)
     */
    private detectLanguageFromText;
    /**
     * Get most recent detection result
     */
    private getRecentDetection;
    /**
     * Add detection result to history
     */
    private addToHistory;
    /**
     * Update detection statistics
     */
    private updateDetectionStats;
    /**
     * Update adaptation data
     */
    private updateAdaptationData;
    /**
     * Load saved adaptation data
     */
    private loadAdaptationData;
    /**
     * Confirm language detection (user feedback)
     */
    confirmLanguageDetection(language: string, isCorrect: boolean): void;
    /**
     * Update configuration
     */
    updateConfig(newConfig: Partial<LanguageDetectionConfig>): void;
    /**
     * Get current configuration
     */
    getConfig(): LanguageDetectionConfig;
    /**
     * Get current statistics
     */
    getStats(): LanguageStats;
    /**
     * Get detection history
     */
    getDetectionHistory(): LanguageDetectionResult[];
    /**
     * Get supported languages
     */
    getSupportedLanguages(): string[];
    /**
     * Clear detection history and reset stats
     */
    clearHistory(): void;
    /**
     * Clear adaptation data
     */
    clearAdaptationData(): void;
    /**
     * Set enabled state
     */
    setEnabled(enabled: boolean): void;
    /**
     * Check if service is enabled
     */
    isEnabled(): boolean;
    /**
     * Shutdown the language detection service
     */
    shutdown(): Promise<void>;
}
