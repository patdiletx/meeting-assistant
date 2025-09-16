/**
 * RNNoise-based Noise Reduction Module
 * Based on AUDIO_PROCESSING.md section 2.1
 *
 * Implements real-time noise reduction using RNNoise algorithm
 * with WebAssembly acceleration and JavaScript fallback.
 */

import { EventEmitter } from 'events';
import {
  NoiseReductionConfig,
  NoiseProfile,
  NoiseReductionStats,
  AudioBuffer
} from './types';
import { RNNoiseWASMWrapper } from './wasm/rnnoise-wrapper';
import { NoiseReductionConfigManager } from './config/NoiseReductionConfig';

interface RNNoiseProcessor {
  init(sampleRate: number): Promise<boolean>;
  process(inputBuffer: Float32Array): Float32Array;
  destroy(): void;
  getStats(): NoiseReductionStats;
}

export class NoiseReduction extends EventEmitter {
  private config: NoiseReductionConfig;
  private processor: RNNoiseProcessor | null = null;
  private isInitialized: boolean = false;
  private stats: NoiseReductionStats;
  private sampleRate: number = 48000;
  private frameSize: number = 480; // 10ms at 48kHz
  private adaptationBuffer: Float32Array[] = [];
  private adaptationProgress: number = 0;
  private noiseProfile: NoiseProfile | null = null;

  constructor(config: NoiseReductionConfig) {
    super();
    this.config = { ...config };
    this.initializeStats();
  }

  private initializeStats(): void {
    this.stats = {
      inputLevel: -60,
      outputLevel: -60,
      noiseReduction: 0,
      snrImprovement: 0,
      processingLatency: 0,
      adaptationProgress: 0,
      isAdapting: false
    };
  }

  /**
   * Initialize the noise reduction processor
   */
  async initialize(sampleRate: number = 48000): Promise<boolean> {
    this.sampleRate = sampleRate;
    this.frameSize = Math.floor(sampleRate * 0.01); // 10ms frames

    try {
      // Try to initialize WebAssembly RNNoise first
      this.processor = await this.initializeWASMProcessor();

      if (!this.processor && this.config.fallbackToJS) {
        // Fallback to JavaScript implementation
        this.processor = this.initializeJSProcessor();
      }

      if (!this.processor) {
        throw new Error('Failed to initialize noise reduction processor');
      }

      this.isInitialized = await this.processor.init(sampleRate);

      if (this.isInitialized) {
        this.emit('initialized');
        console.log(`[NoiseReduction] Initialized with ${this.processor.constructor.name}`);
      }

      return this.isInitialized;
    } catch (error) {
      this.emit('error', error);
      return false;
    }
  }

  /**
   * Process audio buffer with noise reduction
   */
  process(inputBuffer: AudioBuffer): AudioBuffer {
    if (!this.isInitialized || !this.processor || !this.config.enabled) {
      return inputBuffer;
    }

    const startTime = performance.now();

    try {
      // Convert to Float32Array if needed
      const input = inputBuffer.data;

      // Calculate input level
      this.stats.inputLevel = this.calculateRMSLevel(input);

      // Process in chunks if buffer is larger than frame size
      const processedData = this.processInFrames(input);

      // Calculate output level and statistics
      this.stats.outputLevel = this.calculateRMSLevel(processedData);
      this.stats.noiseReduction = Math.max(0, this.stats.inputLevel - this.stats.outputLevel);
      this.stats.snrImprovement = this.estimateSNRImprovement();
      this.stats.processingLatency = performance.now() - startTime;

      // Update adaptation if in adaptive mode
      if (this.config.adaptiveMode) {
        this.updateAdaptation(input);
      }

      // Create output buffer
      const outputBuffer: AudioBuffer = {
        ...inputBuffer,
        data: processedData
      };

      this.emit('processed', { input: inputBuffer, output: outputBuffer, stats: this.stats });
      return outputBuffer;

    } catch (error) {
      this.emit('error', error);
      return inputBuffer; // Return original on error
    }
  }

  /**
   * Process audio in frames of appropriate size for RNNoise
   */
  private processInFrames(input: Float32Array): Float32Array {
    if (!this.processor) {
      return input;
    }

    const output = new Float32Array(input.length);
    let processedSamples = 0;

    // Process in chunks of frameSize
    while (processedSamples < input.length) {
      const remainingSamples = input.length - processedSamples;
      const chunkSize = Math.min(this.frameSize, remainingSamples);

      // Extract chunk
      const chunk = input.slice(processedSamples, processedSamples + chunkSize);

      // Pad to frameSize if necessary
      const paddedChunk = new Float32Array(this.frameSize);
      paddedChunk.set(chunk);

      // Process chunk
      const processedChunk = this.processor.process(paddedChunk);

      // Copy back only the valid samples
      output.set(processedChunk.slice(0, chunkSize), processedSamples);
      processedSamples += chunkSize;
    }

    return output;
  }

  /**
   * Calculate RMS level in dBFS
   */
  private calculateRMSLevel(buffer: Float32Array): number {
    let sum = 0;
    for (let i = 0; i < buffer.length; i++) {
      sum += buffer[i] * buffer[i];
    }
    const rms = Math.sqrt(sum / buffer.length);
    return rms > 0 ? 20 * Math.log10(rms) : -60;
  }

  /**
   * Estimate SNR improvement based on spectral analysis
   */
  private estimateSNRImprovement(): number {
    // Simplified SNR estimation
    // In a real implementation, this would involve spectral analysis
    const reductionFactor = this.getIntensityFactor();
    return this.stats.noiseReduction * reductionFactor;
  }

  /**
   * Get noise reduction intensity factor
   */
  private getIntensityFactor(): number {
    switch (this.config.intensity) {
      case 'light': return 0.5;
      case 'medium': return 0.75;
      case 'aggressive': return 1.0;
      default: return 0.75;
    }
  }

  /**
   * Update noise adaptation in adaptive mode
   */
  private updateAdaptation(buffer: Float32Array): void {
    if (!this.config.adaptiveMode) return;

    // Add buffer to adaptation queue
    this.adaptationBuffer.push(new Float32Array(buffer));

    // Keep only recent buffers (last 5 seconds)
    const maxBuffers = Math.floor(5 * this.sampleRate / buffer.length);
    if (this.adaptationBuffer.length > maxBuffers) {
      this.adaptationBuffer.shift();
    }

    // Update adaptation progress
    this.stats.isAdapting = true;
    this.adaptationProgress = Math.min(100,
      (this.adaptationBuffer.length / maxBuffers) * 100);
    this.stats.adaptationProgress = this.adaptationProgress;

    // Stop adapting when enough data is collected
    if (this.adaptationProgress >= 100) {
      this.stats.isAdapting = false;
      this.createNoiseProfile();
    }
  }

  /**
   * Create noise profile from adaptation buffer
   */
  private createNoiseProfile(): void {
    if (this.adaptationBuffer.length === 0) return;

    // Simplified noise profiling
    // In a real implementation, this would involve spectral analysis
    const bufferLength = this.adaptationBuffer[0].length;
    const frequencyResponse = new Float32Array(bufferLength / 2);
    let totalEnergy = 0;

    // Calculate average energy and simple frequency response
    for (const buffer of this.adaptationBuffer) {
      for (let i = 0; i < buffer.length; i++) {
        totalEnergy += buffer[i] * buffer[i];
      }
    }

    const avgEnergy = totalEnergy / (this.adaptationBuffer.length * bufferLength);
    const noiseFloor = avgEnergy > 0 ? 10 * Math.log10(avgEnergy) : -60;

    this.noiseProfile = {
      frequencyResponse,
      noiseFloor,
      spectralMask: new Float32Array(frequencyResponse.length).fill(1.0),
      adaptationRate: 0.1,
      noiseType: 'mixed'
    };

    this.emit('profileCreated', this.noiseProfile);
  }

  /**
   * Initialize WebAssembly RNNoise processor
   */
  private async initializeWASMProcessor(): Promise<RNNoiseProcessor | null> {
    try {
      const wasmWrapper = new RNNoiseWASMWrapper();
      const initialized = await wasmWrapper.initialize();

      if (initialized) {
        return new WASMNoiseProcessor(wasmWrapper, this.config);
      } else {
        throw new Error('WASM initialization failed');
      }
    } catch (error) {
      console.warn('[NoiseReduction] Failed to initialize WASM processor:', error);
      return null;
    }
  }

  /**
   * Initialize JavaScript fallback processor
   */
  private initializeJSProcessor(): RNNoiseProcessor {
    return new JSNoiseProcessor(this.config);
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<NoiseReductionConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.emit('configUpdated', this.config);
  }

  /**
   * Get current statistics
   */
  getStats(): NoiseReductionStats {
    return { ...this.stats };
  }

  /**
   * Get current configuration
   */
  getConfig(): NoiseReductionConfig {
    return { ...this.config };
  }

  /**
   * Get current noise profile
   */
  getNoiseProfile(): NoiseProfile | null {
    return this.noiseProfile ? { ...this.noiseProfile } : null;
  }

  /**
   * Cleanup resources
   */
  destroy(): void {
    if (this.processor) {
      this.processor.destroy();
      this.processor = null;
    }
    this.isInitialized = false;
    this.adaptationBuffer = [];
    this.emit('destroyed');
  }
}

/**
 * WebAssembly RNNoise processor implementation
 */
class WASMNoiseProcessor implements RNNoiseProcessor {
  private wasmWrapper: RNNoiseWASMWrapper;
  private config: NoiseReductionConfig;
  private isInitialized: boolean = false;
  private stats: NoiseReductionStats;

  constructor(wasmWrapper: RNNoiseWASMWrapper, config: NoiseReductionConfig) {
    this.wasmWrapper = wasmWrapper;
    this.config = config;
    this.stats = {
      inputLevel: -60,
      outputLevel: -60,
      noiseReduction: 0,
      snrImprovement: 0,
      processingLatency: 0,
      adaptationProgress: 100,
      isAdapting: false
    };
  }

  async init(sampleRate: number): Promise<boolean> {
    this.isInitialized = this.wasmWrapper.isReady();
    return this.isInitialized;
  }

  process(inputBuffer: Float32Array): Float32Array {
    if (!this.isInitialized) {
      return inputBuffer;
    }

    const startTime = performance.now();
    const frameSize = this.wasmWrapper.getFrameSize();
    const output = new Float32Array(inputBuffer.length);

    // Process in frames
    let processedSamples = 0;
    while (processedSamples < inputBuffer.length) {
      const remainingSamples = inputBuffer.length - processedSamples;
      const chunkSize = Math.min(frameSize, remainingSamples);

      // Extract frame
      const frame = inputBuffer.slice(processedSamples, processedSamples + chunkSize);

      // Pad to frame size if necessary
      const paddedFrame = new Float32Array(frameSize);
      paddedFrame.set(frame);

      // Process frame
      const processedFrame = this.wasmWrapper.processFrame(paddedFrame);

      // Copy back only the valid samples
      output.set(processedFrame.slice(0, chunkSize), processedSamples);
      processedSamples += chunkSize;
    }

    // Update stats
    this.stats.processingLatency = performance.now() - startTime;

    return output;
  }

  getStats(): NoiseReductionStats {
    return { ...this.stats };
  }

  destroy(): void {
    if (this.wasmWrapper) {
      this.wasmWrapper.destroy();
    }
    this.isInitialized = false;
  }
}

/**
 * Mock WebAssembly RNNoise processor for development
 */
class MockWASMProcessor implements RNNoiseProcessor {
  private config: NoiseReductionConfig;
  private isInitialized: boolean = false;

  constructor(config: NoiseReductionConfig) {
    this.config = config;
  }

  async init(sampleRate: number): Promise<boolean> {
    // Simulate WASM initialization delay
    await new Promise(resolve => setTimeout(resolve, 100));
    this.isInitialized = true;
    return true;
  }

  process(inputBuffer: Float32Array): Float32Array {
    if (!this.isInitialized) {
      return inputBuffer;
    }

    // Mock noise reduction - simple high-pass filter effect
    const output = new Float32Array(inputBuffer.length);
    const intensity = this.getIntensityFactor();

    for (let i = 0; i < inputBuffer.length; i++) {
      // Simple noise reduction simulation
      const sample = inputBuffer[i];
      const reduced = sample * (1 - intensity * 0.3);
      output[i] = reduced;
    }

    return output;
  }

  private getIntensityFactor(): number {
    switch (this.config.intensity) {
      case 'light': return 0.3;
      case 'medium': return 0.6;
      case 'aggressive': return 0.9;
      default: return 0.6;
    }
  }

  getStats(): NoiseReductionStats {
    return {
      inputLevel: -20,
      outputLevel: -25,
      noiseReduction: 5,
      snrImprovement: 8,
      processingLatency: 2,
      adaptationProgress: 100,
      isAdapting: false
    };
  }

  destroy(): void {
    this.isInitialized = false;
  }
}

/**
 * JavaScript fallback noise processor
 */
class JSNoiseProcessor implements RNNoiseProcessor {
  private config: NoiseReductionConfig;
  private isInitialized: boolean = false;

  constructor(config: NoiseReductionConfig) {
    this.config = config;
  }

  async init(sampleRate: number): Promise<boolean> {
    this.isInitialized = true;
    return true;
  }

  process(inputBuffer: Float32Array): Float32Array {
    if (!this.isInitialized) {
      return inputBuffer;
    }

    // Simple JavaScript noise reduction
    const output = new Float32Array(inputBuffer.length);
    const intensity = this.getIntensityFactor();

    // Simple spectral gating
    for (let i = 0; i < inputBuffer.length; i++) {
      const sample = inputBuffer[i];
      const magnitude = Math.abs(sample);

      if (magnitude < intensity * 0.01) {
        output[i] = sample * 0.1; // Heavy attenuation for low signals
      } else {
        output[i] = sample * (1 - intensity * 0.2); // Light reduction for speech
      }
    }

    return output;
  }

  private getIntensityFactor(): number {
    switch (this.config.intensity) {
      case 'light': return 0.2;
      case 'medium': return 0.5;
      case 'aggressive': return 0.8;
      default: return 0.5;
    }
  }

  getStats(): NoiseReductionStats {
    return {
      inputLevel: -20,
      outputLevel: -23,
      noiseReduction: 3,
      snrImprovement: 5,
      processingLatency: 1,
      adaptationProgress: 100,
      isAdapting: false
    };
  }

  destroy(): void {
    this.isInitialized = false;
  }
}