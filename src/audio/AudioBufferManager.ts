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
import { AudioBuffer, PerformanceMetrics } from './types';

export interface BufferManagerConfig {
  sampleRate: number;
  channelCount: number;
  initialBufferSize: number; // 128-512 samples
  targetLatency: number; // ms
  maxBuffers: number; // Default 3 for triple buffering
  enableAutoResize: boolean;
  memoryPoolSize: number; // Number of pre-allocated buffers
}

export interface BufferStats {
  activeBuffers: number;
  totalBuffers: number;
  memoryUsed: number; // bytes
  averageLatency: number; // ms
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

interface ManagedBuffer {
  data: Float32Array;
  timestamp: number;
  inUse: boolean;
  size: number;
  index: number;
}

export class AudioBufferManager extends EventEmitter {
  private config: BufferManagerConfig;

  // Triple buffering system
  private activeBuffers: ManagedBuffer[] = [];
  private readIndex = 0;
  private writeIndex = 0;
  private currentBufferIndex = 0;

  // Memory pool for efficient allocation
  private memoryPool: ManagedBuffer[] = [];
  private poolIndex = 0;

  // Performance monitoring
  private stats: BufferStats;
  private latencyHistory: number[] = [];
  private underrunCount = 0;
  private overrunCount = 0;

  // Auto-resize system
  private performanceMonitor: PerformanceMonitor;
  private lastResizeTime = 0;
  private readonly MIN_RESIZE_INTERVAL = 5000; // 5 seconds minimum between resizes

  // Timing and synchronization
  private isActive = false;
  private processingStartTime = 0;

  constructor(config: Partial<BufferManagerConfig> = {}) {
    super();

    this.config = {
      sampleRate: 48000,
      channelCount: 1,
      initialBufferSize: 512,
      targetLatency: 20,
      maxBuffers: 3,
      enableAutoResize: true,
      memoryPoolSize: 10,
      ...config
    };

    this.stats = {
      activeBuffers: 0,
      totalBuffers: 0,
      memoryUsed: 0,
      averageLatency: 0,
      bufferUnderruns: 0,
      bufferOverruns: 0,
      currentBufferSize: this.config.initialBufferSize
    };

    this.performanceMonitor = new PerformanceMonitor(this.config.targetLatency);

    this.initialize();
  }

  /**
   * Initialize the buffer management system
   */
  private initialize(): void {
    this.createBufferPool();
    this.setupActiveBuffers();

    // Set up performance monitoring if auto-resize is enabled
    if (this.config.enableAutoResize) {
      this.performanceMonitor.on('resize-needed', (newSize: number) => {
        this.resizeBuffers(newSize);
      });
    }

    this.emit('initialized', this.getStats());
  }

  /**
   * Create memory pool for efficient buffer allocation
   */
  private createBufferPool(): void {
    this.memoryPool = [];

    for (let i = 0; i < this.config.memoryPoolSize; i++) {
      const buffer: ManagedBuffer = {
        data: new Float32Array(this.config.initialBufferSize * this.config.channelCount),
        timestamp: 0,
        inUse: false,
        size: this.config.initialBufferSize,
        index: i
      };
      this.memoryPool.push(buffer);
    }

    this.updateMemoryStats();
  }

  /**
   * Set up the active triple buffering system
   */
  private setupActiveBuffers(): void {
    this.activeBuffers = [];

    for (let i = 0; i < this.config.maxBuffers; i++) {
      const buffer = this.allocateFromPool();
      if (buffer) {
        this.activeBuffers.push(buffer);
      }
    }

    this.readIndex = 0;
    this.writeIndex = 0;
    this.currentBufferIndex = 0;
    this.stats.activeBuffers = this.activeBuffers.length;
  }

  /**
   * Allocate a buffer from the memory pool
   */
  private allocateFromPool(): ManagedBuffer | null {
    for (let i = 0; i < this.memoryPool.length; i++) {
      const buffer = this.memoryPool[(this.poolIndex + i) % this.memoryPool.length];
      if (!buffer.inUse) {
        buffer.inUse = true;
        buffer.timestamp = performance.now();
        this.poolIndex = (this.poolIndex + i + 1) % this.memoryPool.length;
        return buffer;
      }
    }

    // Pool exhausted, create new buffer
    return this.createNewBuffer();
  }

  /**
   * Create a new buffer when pool is exhausted
   */
  private createNewBuffer(): ManagedBuffer {
    const buffer: ManagedBuffer = {
      data: new Float32Array(this.stats.currentBufferSize * this.config.channelCount),
      timestamp: performance.now(),
      inUse: true,
      size: this.stats.currentBufferSize,
      index: this.memoryPool.length
    };

    this.memoryPool.push(buffer);
    this.updateMemoryStats();

    return buffer;
  }

  /**
   * Return a buffer to the pool
   */
  private releaseToPool(buffer: ManagedBuffer): void {
    buffer.inUse = false;
    buffer.timestamp = 0;

    // Clear the buffer data for security
    buffer.data.fill(0);
  }

  /**
   * Start the buffer management system
   */
  start(): void {
    if (this.isActive) {
      return;
    }

    this.isActive = true;
    this.processingStartTime = performance.now();
    this.performanceMonitor.start();

    this.emit('started');
  }

  /**
   * Stop the buffer management system
   */
  stop(): void {
    if (!this.isActive) {
      return;
    }

    this.isActive = false;
    this.performanceMonitor.stop();

    // Release all active buffers
    this.activeBuffers.forEach(buffer => this.releaseToPool(buffer));
    this.activeBuffers = [];

    this.emit('stopped');
  }

  /**
   * Write audio data to the next available buffer
   */
  writeBuffer(audioData: Float32Array, timestamp?: number): boolean {
    if (!this.isActive) {
      return false;
    }

    const writeBuffer = this.activeBuffers[this.writeIndex];
    if (!writeBuffer) {
      this.overrunCount++;
      this.stats.bufferOverruns = this.overrunCount;
      this.emit('buffer-overrun');
      return false;
    }

    // Check for buffer overrun (trying to write when buffer is still being read)
    if (writeBuffer.inUse && this.writeIndex === this.readIndex) {
      this.overrunCount++;
      this.stats.bufferOverruns = this.overrunCount;
      this.emit('buffer-overrun');
      return false;
    }

    // Copy audio data to buffer
    const dataLength = Math.min(audioData.length, writeBuffer.data.length);
    writeBuffer.data.set(audioData.subarray(0, dataLength));
    writeBuffer.timestamp = timestamp || performance.now();
    writeBuffer.inUse = true;

    // Advance write index
    this.writeIndex = (this.writeIndex + 1) % this.config.maxBuffers;

    // Update performance metrics
    this.updateLatencyMetrics();

    this.emit('buffer-written', {
      buffer: writeBuffer.data,
      timestamp: writeBuffer.timestamp,
      index: writeBuffer.index,
      channelCount: this.config.channelCount
    });

    return true;
  }

  /**
   * Read audio data from the next available buffer
   */
  readBuffer(): Float32Array | null {
    if (!this.isActive) {
      return null;
    }

    // Check if we have data to read
    if (this.readIndex === this.writeIndex) {
      this.underrunCount++;
      this.stats.bufferUnderruns = this.underrunCount;
      this.emit('buffer-underrun');
      return null;
    }

    const readBuffer = this.activeBuffers[this.readIndex];
    if (!readBuffer || !readBuffer.inUse) {
      return null;
    }

    // Create a copy of the buffer data
    const outputData = new Float32Array(readBuffer.data);

    // Release the buffer back to pool
    this.releaseToPool(readBuffer);

    // Advance read index
    this.readIndex = (this.readIndex + 1) % this.config.maxBuffers;

    this.emit('buffer-read', {
      buffer: outputData,
      timestamp: readBuffer.timestamp,
      index: readBuffer.index,
      channelCount: this.config.channelCount
    });

    return outputData;
  }

  /**
   * Check if buffer data is available for reading
   */
  hasDataAvailable(): boolean {
    return this.isActive && this.readIndex !== this.writeIndex;
  }

  /**
   * Get the current buffer size
   */
  getBufferSize(): number {
    return this.stats.currentBufferSize;
  }

  /**
   * Manually resize buffers (if auto-resize is disabled)
   */
  resizeBuffers(newSize: number): void {
    if (newSize < 128 || newSize > 512 || !this.isPowerOfTwo(newSize)) {
      throw new Error('Buffer size must be a power of 2 between 128 and 512');
    }

    const now = performance.now();
    if (now - this.lastResizeTime < this.MIN_RESIZE_INTERVAL) {
      return; // Too soon since last resize
    }

    this.lastResizeTime = now;
    this.stats.currentBufferSize = newSize;

    // Resize memory pool
    this.memoryPool.forEach(buffer => {
      if (!buffer.inUse) {
        buffer.data = new Float32Array(newSize * this.config.channelCount);
        buffer.size = newSize;
      }
    });

    this.updateMemoryStats();
    this.emit('buffers-resized', newSize);
  }

  /**
   * Get current buffer statistics
   */
  getStats(): BufferStats {
    return { ...this.stats };
  }

  /**
   * Get configuration
   */
  getConfig(): BufferManagerConfig {
    return { ...this.config };
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<BufferManagerConfig>): void {
    const oldConfig = { ...this.config };
    this.config = { ...this.config, ...newConfig };

    // Handle buffer size change
    if (newConfig.initialBufferSize && newConfig.initialBufferSize !== oldConfig.initialBufferSize) {
      this.resizeBuffers(newConfig.initialBufferSize);
    }

    this.emit('config-updated', this.config);
  }

  // Private helper methods

  private updateLatencyMetrics(): void {
    const currentTime = performance.now();
    const latency = currentTime - this.processingStartTime;

    this.latencyHistory.push(latency);
    if (this.latencyHistory.length > 100) {
      this.latencyHistory.shift();
    }

    this.stats.averageLatency = this.latencyHistory.reduce((a, b) => a + b, 0) / this.latencyHistory.length;

    // Feed latency info to performance monitor
    if (this.config.enableAutoResize) {
      this.performanceMonitor.recordLatency(latency);
    }
  }

  private updateMemoryStats(): void {
    let totalMemory = 0;
    let buffersInUse = 0;

    this.memoryPool.forEach(buffer => {
      totalMemory += buffer.data.length * 4; // Float32 = 4 bytes
      if (buffer.inUse) buffersInUse++;
    });

    this.stats.memoryUsed = totalMemory;
    this.stats.totalBuffers = this.memoryPool.length;
    this.stats.activeBuffers = buffersInUse;
  }

  private isPowerOfTwo(n: number): boolean {
    return n > 0 && (n & (n - 1)) === 0;
  }
}

/**
 * Performance monitor for automatic buffer size adjustment
 */
class PerformanceMonitor extends EventEmitter {
  private targetLatency: number;
  private latencyHistory: number[] = [];
  private monitoringInterval: NodeJS.Timeout | null = null;
  private isMonitoring = false;

  constructor(targetLatency: number) {
    super();
    this.targetLatency = targetLatency;
  }

  start(): void {
    if (this.isMonitoring) return;

    this.isMonitoring = true;
    this.monitoringInterval = setInterval(() => {
      this.analyzePerformance();
    }, 2000); // Check every 2 seconds
  }

  stop(): void {
    if (!this.isMonitoring) return;

    this.isMonitoring = false;
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
  }

  recordLatency(latency: number): void {
    this.latencyHistory.push(latency);
    if (this.latencyHistory.length > 20) {
      this.latencyHistory.shift();
    }
  }

  private analyzePerformance(): void {
    if (this.latencyHistory.length < 10) return;

    const avgLatency = this.latencyHistory.reduce((a, b) => a + b, 0) / this.latencyHistory.length;
    const latencyVariance = this.calculateVariance(this.latencyHistory);

    // Determine if we need to adjust buffer size
    if (avgLatency > this.targetLatency * 1.5) {
      // Latency too high, increase buffer size
      this.emit('resize-needed', this.getNextBufferSize(true));
    } else if (avgLatency < this.targetLatency * 0.7 && latencyVariance < 2) {
      // Latency low and stable, try smaller buffer size
      this.emit('resize-needed', this.getNextBufferSize(false));
    }
  }

  private calculateVariance(values: number[]): number {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const squaredDiffs = values.map(value => Math.pow(value - mean, 2));
    return squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
  }

  private getNextBufferSize(increase: boolean): number {
    const validSizes = [128, 256, 512];
    const currentIndex = validSizes.findIndex(size => size === 256); // Default fallback

    if (increase && currentIndex < validSizes.length - 1) {
      return validSizes[currentIndex + 1];
    } else if (!increase && currentIndex > 0) {
      return validSizes[currentIndex - 1];
    }

    return validSizes[currentIndex];
  }
}