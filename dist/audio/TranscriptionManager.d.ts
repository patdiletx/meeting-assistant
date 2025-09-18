/**
 * Transcription Manager (AI-002)
 * Orchestrates both batch (AI-001) and streaming (AI-002) transcription services
 * Provides unified interface for real-time transcription pipeline
 */
import { EventEmitter } from 'events';
import { TranscriptionConfig, TranscriptionSegment, TranscriptionStats, AudioBuffer } from './types';
import { StreamingTranscriptionConfig, StreamingTranscriptionStats } from './StreamingTranscriptionService';
import { SpeakerIdentificationConfig, SpeakerStats, SpeakerSegment } from './SpeakerIdentificationService';
export type TranscriptionMode = 'batch' | 'streaming' | 'hybrid';
export interface TranscriptionManagerConfig {
    mode: TranscriptionMode;
    batchConfig?: Partial<TranscriptionConfig>;
    streamingConfig?: Partial<StreamingTranscriptionConfig>;
    speakerIdentificationConfig?: Partial<SpeakerIdentificationConfig>;
    enableSpeakerIdentification?: boolean;
    hybridConfig?: {
        useStreamingForRealtime: boolean;
        useBatchForAccuracy: boolean;
        streamingLatencyThreshold: number;
        batchAccuracyThreshold: number;
    };
}
export interface UnifiedTranscriptionStats extends TranscriptionStats {
    mode: TranscriptionMode;
    streamingStats?: StreamingTranscriptionStats;
    batchStats?: TranscriptionStats;
    speakerStats?: SpeakerStats;
    hybridStats?: {
        streamingSegments: number;
        batchSegments: number;
        averageStreamingLatency: number;
        averageBatchAccuracy: number;
    };
}
export declare class TranscriptionManager extends EventEmitter {
    private config;
    private batchService;
    private streamingService;
    private speakerService;
    private currentMode;
    private isInitialized;
    private segments;
    private speakerSegments;
    private unifiedStats;
    constructor(config: TranscriptionManagerConfig);
    /**
     * Initialize transcription services based on mode
     */
    private initializeServices;
    /**
     * Set up batch service event handlers
     */
    private setupBatchServiceEvents;
    /**
     * Set up streaming service event handlers
     */
    private setupStreamingServiceEvents;
    /**
     * Set up speaker identification service event handlers
     */
    private setupSpeakerServiceEvents;
    /**
     * Handle speaker segment
     */
    private handleSpeakerSegment;
    /**
     * Handle segment from batch service
     */
    private handleBatchSegment;
    /**
     * Handle segment from streaming service
     */
    private handleStreamingSegment;
    /**
     * Add segment to internal collection
     */
    private addSegment;
    /**
     * Validate streaming result with batch processing (hybrid mode)
     */
    private validateWithBatch;
    /**
     * Queue segment for batch validation (hybrid mode)
     */
    private queueForBatchValidation;
    /**
     * Update unified statistics
     */
    private updateUnifiedStats;
    /**
     * Update hybrid mode statistics
     */
    private updateHybridStats;
    /**
     * Check if initialization is complete
     */
    private checkInitializationComplete;
    /**
     * Initialize the transcription manager
     */
    initialize(): Promise<void>;
    /**
     * Process audio buffer through active transcription services
     */
    processAudioBuffer(audioBuffer: AudioBuffer): Promise<void>;
    /**
     * Switch transcription mode
     */
    switchMode(newMode: TranscriptionMode): Promise<void>;
    /**
     * Update configuration
     */
    updateConfig(config: Partial<TranscriptionManagerConfig>): void;
    /**
     * Get current configuration
     */
    getConfig(): TranscriptionManagerConfig;
    /**
     * Get unified statistics
     */
    getStats(): UnifiedTranscriptionStats;
    /**
     * Get all segments
     */
    getSegments(): TranscriptionSegment[];
    /**
     * Clear all segments
     */
    clearSegments(): void;
    /**
     * Enable/disable transcription
     */
    setEnabled(enabled: boolean): void;
    /**
     * Check if transcription is enabled
     */
    isEnabled(): boolean;
    /**
     * Force process current buffers
     */
    flush(): Promise<void>;
    /**
     * Clear all buffers
     */
    clearBuffers(): void;
    /**
     * Enable low latency mode (streaming only)
     */
    setLowLatencyMode(enabled: boolean): void;
    /**
     * Enable/disable speaker identification
     */
    setSpeakerIdentificationEnabled(enabled: boolean): void;
    /**
     * Check if speaker identification is enabled
     */
    isSpeakerIdentificationEnabled(): boolean;
    /**
     * Get all speaker profiles
     */
    getSpeakerProfiles(): any[];
    /**
     * Get speaker profile by ID
     */
    getSpeakerProfile(speakerId: string): any | undefined;
    /**
     * Get all speaker segments
     */
    getSpeakerSegments(): SpeakerSegment[];
    /**
     * Clear all speaker data
     */
    clearSpeakers(): void;
    /**
     * Get current detected language
     */
    getDetectedLanguage(): string;
    /**
     * Get language detection confidence
     */
    getLanguageConfidence(): number;
    /**
     * Confirm language detection (user feedback)
     */
    confirmLanguageDetection(language: string, isCorrect: boolean): void;
    /**
     * Enable/disable language detection
     */
    setLanguageDetectionEnabled(enabled: boolean): void;
    /**
     * Update speaker identification configuration
     */
    updateSpeakerConfig(config: Partial<SpeakerIdentificationConfig>): void;
    /**
     * Shutdown the transcription manager
     */
    shutdown(): Promise<void>;
}
