/**
 * Audio Capture Manager
 * Handles real-time microphone input capture for OyemeBien
 * Implements AUD-002 specifications from AUDIO_PROCESSING.md
 */
import { EventEmitter } from 'events';
import { AudioDeviceConfig, DeviceInfo, AudioBuffer, PerformanceMetrics, VolumeNormalizationConfig, VolumeStats, NoiseReductionConfig, NoiseReductionStats, EchoCancellationConfig, EchoCancellationStats, TranscriptionConfig, TranscriptionStats } from './types';
import { TranscriptionMode } from './TranscriptionManager';
export interface AudioCaptureConfig extends AudioDeviceConfig {
    deviceId?: string;
    enableMonitoring?: boolean;
    latencyTarget?: number;
    volumeNormalization?: Partial<VolumeNormalizationConfig>;
    noiseReduction?: Partial<NoiseReductionConfig>;
    echoCancellation?: Partial<EchoCancellationConfig>;
    transcription?: Partial<TranscriptionConfig>;
    transcriptionMode?: TranscriptionMode;
}
export interface CaptureSession {
    id: string;
    deviceId: string;
    config: AudioCaptureConfig;
    isActive: boolean;
    startTime: number;
    framesCaptured: number;
    bytesProcessed: number;
}
export interface CaptureStreamOptions {
    onAudioData: (buffer: AudioBuffer) => void;
    onError?: (error: Error) => void;
    onStreamEnd?: () => void;
}
export declare class AudioCaptureManager extends EventEmitter {
    private config;
    private currentSession;
    private captureStream;
    private audioContext;
    private sourceNode;
    private processorNode;
    private isCapturing;
    private performanceMetrics;
    private bufferManager;
    private volumeNormalizer;
    private noiseReduction;
    private echoCancellation;
    private transcriptionService;
    private transcriptionManager;
    constructor(config: AudioCaptureConfig);
    /**
     * Set up volume normalizer event handlers
     */
    private setupVolumeNormalizerEvents;
    /**
     * Set up noise reduction event handlers
     */
    private setupNoiseReductionEvents;
    /**
     * Set up echo cancellation event handlers
     */
    private setupEchoCancellationEvents;
    /**
     * Set up transcription manager event handlers (AI-002)
     */
    private setupTranscriptionManagerEvents;
    /**
     * Set up transcription service event handlers (AI-001 - Legacy)
     */
    private setupTranscriptionEvents;
    /**
     * Set up buffer manager event handlers
     */
    private setupBufferManagerEvents;
    /**
     * Recreate processor node with new buffer size
     */
    private recreateProcessorNode;
    /**
     * Get available input devices for capture
     */
    getAvailableInputDevices(): Promise<DeviceInfo[]>;
    /**
     * Start capturing audio from the specified device
     */
    startCapture(deviceId?: string, options?: CaptureStreamOptions): Promise<CaptureSession>;
    /**
     * Stop audio capture
     */
    stopCapture(): Promise<void>;
    /**
     * Get current capture session info
     */
    getCurrentSession(): CaptureSession | null;
    /**
     * Check if currently capturing
     */
    isActive(): boolean;
    /**
     * Get real-time performance metrics
     */
    getPerformanceMetrics(): PerformanceMetrics;
    /**
     * Update capture configuration
     */
    updateConfig(newConfig: Partial<AudioCaptureConfig>): Promise<void>;
    /**
     * Test audio capture functionality
     */
    testCapture(durationMs?: number): Promise<boolean>;
    private currentStreamOptions;
    private setupAudioProcessing;
    private updatePerformanceMetrics;
    /**
     * Get the next available audio buffer for processing
     */
    getNextBuffer(): Float32Array | null;
    /**
     * Check if new audio data is available
     */
    hasDataAvailable(): boolean;
    /**
     * Get buffer management statistics
     */
    getBufferStats(): import("./AudioBufferManager").BufferStats;
    /**
     * Get current buffer size
     */
    getCurrentBufferSize(): number;
    /**
     * Get volume normalization statistics
     */
    getVolumeStats(): VolumeStats;
    /**
     * Update volume normalization configuration
     */
    updateVolumeConfig(config: Partial<VolumeNormalizationConfig>): void;
    /**
     * Get volume normalization configuration
     */
    getVolumeConfig(): VolumeNormalizationConfig;
    /**
     * Enable/disable volume normalization
     */
    setVolumeNormalizationEnabled(enabled: boolean): void;
    /**
     * Check if volume normalization is enabled
     */
    isVolumeNormalizationEnabled(): boolean;
    /**
     * Get noise reduction statistics
     */
    getNoiseReductionStats(): NoiseReductionStats;
    /**
     * Update noise reduction configuration
     */
    updateNoiseReductionConfig(config: Partial<NoiseReductionConfig>): void;
    /**
     * Get noise reduction configuration
     */
    getNoiseReductionConfig(): NoiseReductionConfig;
    /**
     * Get current noise profile
     */
    getNoiseProfile(): import("./types").NoiseProfile | null;
    /**
     * Set noise reduction environment preset
     */
    setNoiseReductionEnvironment(environment: 'quiet' | 'office' | 'home' | 'noisy'): void;
    /**
     * Get echo cancellation statistics
     */
    getEchoCancellationStats(): EchoCancellationStats;
    /**
     * Update echo cancellation configuration
     */
    updateEchoCancellationConfig(config: Partial<EchoCancellationConfig>): void;
    /**
     * Get echo cancellation configuration
     */
    getEchoCancellationConfig(): EchoCancellationConfig;
    /**
     * Enable/disable echo cancellation
     */
    setEchoCancellationEnabled(enabled: boolean): void;
    /**
     * Check if echo cancellation is enabled
     */
    isEchoCancellationEnabled(): boolean;
    /**
     * Reset echo cancellation adaptive filter
     */
    resetEchoCancellation(): void;
    /**
     * Get echo cancellation processing latency
     */
    getEchoCancellationLatency(): number;
    /**
     * Process audio buffer for transcription (AI-001 - Legacy)
     */
    private processTranscription;
    /**
     * Process audio buffer for streaming transcription (AI-002)
     */
    private processStreamingTranscription;
    /**
     * Initialize the transcription service
     */
    initializeTranscription(): Promise<void>;
    /**
     * Enable or disable transcription
     */
    setTranscriptionEnabled(enabled: boolean): void;
    /**
     * Check if transcription is enabled
     */
    isTranscriptionEnabled(): boolean;
    /**
     * Update transcription configuration
     */
    updateTranscriptionConfig(config: Partial<TranscriptionConfig>): void;
    /**
     * Get transcription statistics
     */
    getTranscriptionStats(): TranscriptionStats;
    /**
     * Flush transcription buffer (force process current audio)
     */
    flushTranscription(): Promise<void>;
    /**
     * Clear transcription buffer
     */
    clearTranscriptionBuffer(): void;
    /**
     * Shutdown transcription service
     */
    shutdownTranscription(): Promise<void>;
    /**
     * Initialize the transcription manager
     */
    initializeTranscriptionManager(): Promise<void>;
    /**
     * Switch transcription mode (batch/streaming/hybrid)
     */
    switchTranscriptionMode(mode: TranscriptionMode): Promise<void>;
    /**
     * Enable or disable streaming transcription
     */
    setStreamingTranscriptionEnabled(enabled: boolean): void;
    /**
     * Check if streaming transcription is enabled
     */
    isStreamingTranscriptionEnabled(): boolean;
    /**
     * Update streaming transcription configuration
     */
    updateStreamingTranscriptionConfig(config: any): void;
    /**
     * Get streaming transcription statistics
     */
    getStreamingTranscriptionStats(): any;
    /**
     * Get all transcription segments
     */
    getTranscriptionSegments(): any[];
    /**
     * Clear all transcription segments
     */
    clearTranscriptionSegments(): void;
    /**
     * Flush streaming transcription buffers (force process current audio)
     */
    flushStreamingTranscription(): Promise<void>;
    /**
     * Clear streaming transcription buffers
     */
    clearStreamingTranscriptionBuffers(): void;
    /**
     * Enable/disable low latency mode for streaming transcription
     */
    setStreamingTranscriptionLowLatencyMode(enabled: boolean): void;
    /**
     * Get transcription manager configuration
     */
    getTranscriptionManagerConfig(): any;
    /**
     * Shutdown transcription manager
     */
    shutdownTranscriptionManager(): Promise<void>;
    /**
     * Get current configuration
     */
    getConfig(): AudioCaptureConfig;
    /**
     * Static factory method
     */
    static create(config?: Partial<AudioCaptureConfig>): AudioCaptureManager;
}
