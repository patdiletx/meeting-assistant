/**
 * Cross-platform virtual audio device interface
 * Implements section 4.1 from AUDIO_PROCESSING.md
 */

import { EventEmitter } from 'events';
import {
  AudioDeviceConfig,
  VirtualDeviceProperties,
  DeviceInfo,
  AudioCallback,
  DeviceHandle,
  AudioBuffer
} from './types';

export abstract class VirtualAudioDevice extends EventEmitter {
  protected config: AudioDeviceConfig;
  protected deviceHandle: DeviceHandle | null = null;
  protected isStreaming = false;
  protected audioCallback: AudioCallback | null = null;

  constructor(config: AudioDeviceConfig) {
    super();
    this.config = config;
  }

  /**
   * Initialize the virtual audio device with the given configuration
   */
  abstract initialize(): Promise<DeviceHandle>;

  /**
   * Start audio streaming with the provided callback
   */
  abstract startStreaming(callback: AudioCallback): Promise<void>;

  /**
   * Stop audio streaming
   */
  abstract stopStreaming(): Promise<void>;

  /**
   * Process audio buffer - platform-specific implementation
   */
  abstract processAudioBuffer(
    inputBuffer: Float32Array,
    outputBuffer: Float32Array,
    frameCount: number
  ): Promise<void>;

  /**
   * Shutdown and cleanup the virtual device
   */
  abstract shutdown(): Promise<void>;

  /**
   * Get device information
   */
  abstract getDeviceInfo(): DeviceInfo;

  /**
   * Set device properties
   */
  abstract setDeviceProperties(properties: Partial<VirtualDeviceProperties>): void;

  /**
   * Check if the device is currently active
   */
  isActive(): boolean {
    return this.isStreaming && this.deviceHandle !== null;
  }

  /**
   * Get current configuration
   */
  getConfig(): AudioDeviceConfig {
    return { ...this.config };
  }

  /**
   * Update configuration (requires restart if streaming)
   */
  async updateConfig(newConfig: Partial<AudioDeviceConfig>): Promise<void> {
    const wasStreaming = this.isStreaming;
    const callback = this.audioCallback;

    if (wasStreaming) {
      await this.stopStreaming();
    }

    this.config = { ...this.config, ...newConfig };

    if (wasStreaming && callback) {
      await this.startStreaming(callback);
    }

    this.emit('config-updated', this.config);
  }

  /**
   * Get supported sample rates for this device
   */
  getSupportedSampleRates(): number[] {
    return [16000, 22050, 32000, 44100, 48000];
  }

  /**
   * Get supported buffer sizes for this device
   */
  getSupportedBufferSizes(): number[] {
    return [128, 256, 512, 1024];
  }

  /**
   * Validate audio configuration
   */
  protected validateConfig(config: AudioDeviceConfig): void {
    const supportedRates = this.getSupportedSampleRates();
    const supportedBuffers = this.getSupportedBufferSizes();

    if (!supportedRates.includes(config.sampleRate)) {
      throw new Error(`Unsupported sample rate: ${config.sampleRate}`);
    }

    if (!supportedBuffers.includes(config.bufferSize)) {
      throw new Error(`Unsupported buffer size: ${config.bufferSize}`);
    }

    if (config.channelCount < 1 || config.channelCount > 2) {
      throw new Error(`Unsupported channel count: ${config.channelCount}`);
    }

    if (![16, 24].includes(config.bitDepth)) {
      throw new Error(`Unsupported bit depth: ${config.bitDepth}`);
    }
  }

  /**
   * Convert audio format between different bit depths
   */
  protected convertAudioFormat(
    input: Float32Array,
    targetBitDepth: 16 | 24
  ): Float32Array {
    // Float32 is normalized to [-1, 1], no conversion needed for internal processing
    return input;
  }

  /**
   * Create audio buffer object from raw data
   */
  protected createAudioBuffer(
    data: Float32Array,
    sampleRate: number,
    channels: number
  ): AudioBuffer {
    return {
      data,
      sampleRate,
      channels,
      frameCount: data.length / channels,
      timestamp: Date.now()
    };
  }
}