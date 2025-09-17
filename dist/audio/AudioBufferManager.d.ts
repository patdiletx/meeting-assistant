/**
 * Audio Buffer Management System
 * Implements AUD-003 specifications from AUDIO_PROCESSING.md
 *
 * Features:
 * - Triple buffering for glitch-free operation
 * - Circular buffer implementation for continuous processing
 * - Automatic buffer size adjustment based on system performance
 * - Memory pool management for temporary buffers
 * - Latency optimization and monitoring
 */
import { EventEmitter } from 'events';
export interface BufferManagerConfig {
    sampleRate: number;
    channelCount: number;
    initialBufferSize: number;
    targetLatency: number;
    maxBuffers: number;
    enableAutoResize: boolean;
    memoryPoolSize: number;
}
export interface BufferStats {
    activeBuffers: number;
    totalBuffers: number;
    memoryUsed: number;
    averageLatency: number;
    bufferUnderruns: number;
    bufferOverruns: number;
    currentBufferSize: number;
}
export interface BufferEvent {
    buffer: Float32Array;
    timestamp: number;
    index: number;
    channelCount: number;
}
export declare class AudioBufferManager extends EventEmitter {
    private config;
    private activeBuffers;
    private readIndex;
    private writeIndex;
    private currentBufferIndex;
    private memoryPool;
    private poolIndex;
    private stats;
    private latencyHistory;
    private underrunCount;
    private overrunCount;
    private performanceMonitor;
    private lastResizeTime;
    private readonly MIN_RESIZE_INTERVAL;
    private isActive;
    private processingStartTime;
    constructor(config?: Partial<BufferManagerConfig>);
    /**
     * Initialize the buffer management system
     */
    private initialize;
    /**
     * Create memory pool for efficient buffer allocation
     */
    private createBufferPool;
    /**
     * Set up the active triple buffering system
     */
    private setupActiveBuffers;
    /**
     * Allocate a buffer from the memory pool
     */
    private allocateFromPool;
    /**
     * Create a new buffer when pool is exhausted
     */
    private createNewBuffer;
    /**
     * Return a buffer to the pool
     */
    private releaseToPool;
    /**
     * Start the buffer management system
     */
    start(): void;
    /**
     * Stop the buffer management system
     */
    stop(): void;
    /**
     * Write audio data to the next available buffer
     */
    writeBuffer(audioData: Float32Array, timestamp?: number): boolean;
    /**
     * Read audio data from the next available buffer
     */
    readBuffer(): Float32Array | null;
    /**
     * Check if buffer data is available for reading
     */
    hasDataAvailable(): boolean;
    /**
     * Get the current buffer size
     */
    getBufferSize(): number;
    /**
     * Manually resize buffers (if auto-resize is disabled)
     */
    resizeBuffers(newSize: number): void;
    /**
     * Get current buffer statistics
     */
    getStats(): BufferStats;
    /**
     * Get configuration
     */
    getConfig(): BufferManagerConfig;
    /**
     * Update configuration
     */
    updateConfig(newConfig: Partial<BufferManagerConfig>): void;
    private updateLatencyMetrics;
    private updateMemoryStats;
    private isPowerOfTwo;
}
