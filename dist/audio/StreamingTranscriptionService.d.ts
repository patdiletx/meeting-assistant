/**
 * Streaming Transcription Service (AI-002)
 * Implements real-time streaming transcription pipeline with minimal latency
 * Based on AUDIO_PROCESSING.md specifications
 */
import { EventEmitter } from 'events';
import { TranscriptionConfig, TranscriptionStats, AudioBuffer } from './types';
import { LanguageDetectionService } from './LanguageDetectionService';
export interface StreamingTranscriptionConfig extends TranscriptionConfig {
    streamingBufferDuration: number;
    overlapDuration: number;
    enableVoiceActivityDetection: boolean;
    voiceActivityThreshold: number;
    adaptiveBuffering: boolean;
    minBufferDuration: number;
    maxBufferDuration: number;
    enableWordBoundaryDetection: boolean;
    speakerAdaptation: boolean;
    lowLatencyMode: boolean;
}
export interface StreamingBuffer {
    data: Float32Array;
    timestamp: number;
    duration: number;
    id: string;
    isProcessing: boolean;
    voiceActivity: boolean;
}
export interface VoiceActivityResult {
    hasVoice: boolean;
    confidence: number;
    energyLevel: number;
    spectralCentroid: number;
}
export interface StreamingTranscriptionStats extends TranscriptionStats {
    streamingLatency: number;
    bufferUtilization: number;
    voiceActivityAccuracy: number;
    droppedBuffers: number;
    adaptiveBufferSize: number;
    speakerAdaptationProgress: number;
    wordBoundaryAccuracy: number;
}
export declare class StreamingTranscriptionService extends EventEmitter {
    private config;
    private pipeline;
    private streamingBuffers;
    private processingQueue;
    private isInitialized;
    private stats;
    private segmentCounter;
    private sessionStartTime;
    private speakerProfile;
    private lastProcessedTimestamp;
    private bufferIdCounter;
    private vadWindow;
    private vadWindowIndex;
    private languageDetectionService;
    private detectedLanguage;
    private languageConfidence;
    private processingTimes;
    private maxProcessingTimes;
    constructor(config?: Partial<StreamingTranscriptionConfig>);
    /**
     * Initialize language detection service
     */
    private initializeLanguageDetection;
    /**
     * Handle language detection result
     */
    private handleLanguageDetection;
    /**
     * Initialize the streaming Whisper model
     */
    initialize(): Promise<void>;
    /**
     * Process incoming audio buffer for streaming transcription
     */
    processAudioBuffer(audioBuffer: AudioBuffer): Promise<void>;
    /**
     * Perform voice activity detection on audio buffer
     */
    private performVoiceActivityDetection;
    /**
     * Calculate spectral centroid for voice detection
     */
    private calculateSpectralCentroid;
    /**
     * Update VAD analysis window
     */
    private updateVADWindow;
    /**
     * Determine if buffer should be processed based on streaming criteria
     */
    private shouldProcessBuffer;
    /**
     * Calculate adaptive threshold based on speech patterns
     */
    private calculateAdaptiveThreshold;
    /**
     * Get total duration of accumulated buffers
     */
    private getAccumulatedBufferDuration;
    /**
     * Queue buffer for processing
     */
    private queueBufferForProcessing;
    /**
     * Start the continuous processing loop
     */
    private startProcessingLoop;
    /**
     * Process the next streaming buffer in the queue
     */
    private processNextStreamingBuffer;
    /**
     * Collect audio data for streaming transcription with overlap
     */
    private collectStreamingAudioData;
    /**
     * Simulate streaming transcription for testing purposes
     */
    private simulateStreamingTranscription;
    /**
     * Calculate audio energy to detect speech activity
     */
    private calculateAudioEnergy;
    /**
     * Handle streaming transcription result and emit events
     */
    private handleStreamingTranscriptionResult;
    /**
     * Calculate confidence score for streaming transcription
     */
    private calculateStreamingConfidence;
    /**
     * Extract word-level timestamps for streaming
     */
    private extractStreamingWords;
    /**
     * Update streaming-specific statistics
     */
    private updateStreamingStats;
    /**
     * Record processing time for latency analysis
     */
    private recordProcessingTime;
    /**
     * Update buffer utilization statistics
     */
    private updateBufferUtilization;
    /**
     * Clean up old processed buffers
     */
    private cleanupOldBuffers;
    /**
     * Emit streaming statistics
     */
    private emitStreamingStats;
    /**
     * Update streaming transcription configuration
     */
    updateConfig(newConfig: Partial<StreamingTranscriptionConfig>): void;
    /**
     * Get current configuration
     */
    getConfig(): StreamingTranscriptionConfig;
    /**
     * Get current statistics
     */
    getStats(): StreamingTranscriptionStats;
    /**
     * Get streaming-specific statistics
     */
    getStreamingStats(): StreamingTranscriptionStats;
    /**
     * Force process current buffers
     */
    flushBuffers(): Promise<void>;
    /**
     * Clear all streaming buffers
     */
    clearBuffers(): void;
    /**
     * Enable/disable low latency mode
     */
    setLowLatencyMode(enabled: boolean): void;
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
     * Shutdown the streaming transcription service
     */
    shutdown(): Promise<void>;
}
