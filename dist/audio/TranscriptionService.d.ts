/**
 * Real-time Audio Transcription Service
 * Implements AI-001 specifications from AUDIO_PROCESSING.md
 * Uses local Whisper model for privacy-first transcription
 */
import { EventEmitter } from 'events';
import { TranscriptionConfig, TranscriptionResult, TranscriptionSegment, TranscriptionStats, AudioBuffer } from './types';
import { LanguageDetectionService } from './LanguageDetectionService';
export interface TranscriptionEvent {
    type: 'segment' | 'result' | 'error' | 'stats';
    data: TranscriptionSegment | TranscriptionResult | Error | TranscriptionStats;
}
export declare class TranscriptionService extends EventEmitter {
    private config;
    private pipeline;
    private audioBuffer;
    private bufferDuration;
    private isInitialized;
    private isProcessing;
    private stats;
    private segmentCounter;
    private sessionStartTime;
    private languageDetectionService;
    private detectedLanguage;
    private languageConfidence;
    constructor(config?: Partial<TranscriptionConfig>);
    /**
     * Initialize language detection service
     */
    private initializeLanguageDetection;
    /**
     * Handle language detection result
     */
    private handleLanguageDetection;
    /**
     * Initialize the Whisper model
     */
    initialize(): Promise<void>;
    /**
     * Process incoming audio buffer for transcription
     */
    processAudioBuffer(audioBuffer: AudioBuffer): Promise<void>;
    /**
     * Process the accumulated audio buffer
     */
    private processBuffer;
    /**
     * Handle transcription result and emit events
     */
    private handleTranscriptionResult;
    /**
     * Simulate transcription for testing purposes
     * In production, this would be replaced with actual Whisper pipeline calls
     */
    private simulateTranscription;
    /**
     * Calculate audio energy to detect speech activity
     */
    private calculateAudioEnergy;
    /**
     * Calculate confidence score from model output
     */
    private calculateConfidence;
    /**
     * Extract word-level timestamps if available
     */
    private extractWords;
    /**
     * Update transcription statistics
     */
    private updateStats;
    /**
     * Emit current statistics
     */
    private emitStats;
    /**
     * Update transcription configuration
     */
    updateConfig(newConfig: Partial<TranscriptionConfig>): void;
    /**
     * Get current configuration
     */
    getConfig(): TranscriptionConfig;
    /**
     * Get current statistics
     */
    getStats(): TranscriptionStats;
    /**
     * Force process current buffer
     */
    flushBuffer(): Promise<void>;
    /**
     * Clear the audio buffer
     */
    clearBuffer(): void;
    /**
     * Get current detected language
     */
    getDetectedLanguage(): string;
    /**
     * Get language detection confidence
     */
    getLanguageConfidence(): number;
    /**
     * Get language detection service
     */
    getLanguageDetectionService(): LanguageDetectionService | null;
    /**
     * Confirm language detection (user feedback)
     */
    confirmLanguageDetection(language: string, isCorrect: boolean): void;
    /**
     * Enable/disable language detection
     */
    setLanguageDetectionEnabled(enabled: boolean): void;
    /**
     * Shutdown the transcription service
     */
    shutdown(): Promise<void>;
}
