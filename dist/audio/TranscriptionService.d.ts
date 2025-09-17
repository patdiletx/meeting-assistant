/**
 * Real-time Audio Transcription Service
 * Implements AI-001 specifications from AUDIO_PROCESSING.md
 * Uses local Whisper model for privacy-first transcription
 */
import { EventEmitter } from 'events';
import { TranscriptionConfig, TranscriptionResult, TranscriptionSegment, TranscriptionStats, AudioBuffer } from './types';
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
    constructor(config?: Partial<TranscriptionConfig>);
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
     * Shutdown the transcription service
     */
    shutdown(): Promise<void>;
}
