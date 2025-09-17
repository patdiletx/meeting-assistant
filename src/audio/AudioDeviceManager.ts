/**
 * Cross-platform Audio Device Manager
 * Factory and management interface for virtual audio devices
 * Based on AUDIO_PROCESSING.md specifications
 */

import { EventEmitter } from 'events';
import { VirtualAudioDevice } from './VirtualAudioDevice';
import { WindowsVirtualDevice } from './platform/WindowsVirtualDevice';
import { MacOSVirtualDevice } from './platform/MacOSVirtualDevice';
import { LinuxVirtualDevice } from './platform/LinuxVirtualDevice';
import { PerformanceMonitor } from './PerformanceMonitor';
import {
  AudioDeviceConfig,
  VirtualDeviceProperties,
  DeviceInfo,
  AudioCallback,
  DeviceHandle,
  PerformanceMetrics
} from './types';

export type Platform = 'windows' | 'macos' | 'linux';

export interface AudioDeviceManagerConfig {
  platform?: Platform;
  defaultConfig: AudioDeviceConfig;
  enablePerformanceMonitoring?: boolean;
}

export class AudioDeviceManager extends EventEmitter {
  private config: AudioDeviceManagerConfig;
  private currentDevice: VirtualAudioDevice | null = null;
  private platform: Platform;
  private performanceMonitorInstance: PerformanceMonitor | null = null;

  constructor(config: AudioDeviceManagerConfig) {
    super();
    this.config = config;
    this.platform = config.platform || this.detectPlatform();

    // Initialize performance monitor if enabled
    if (config.enablePerformanceMonitoring) {
      this.performanceMonitorInstance = new PerformanceMonitor(1000, 300);
      this.setupPerformanceMonitorEvents();
    }
  }

  /**
   * Create and initialize a virtual audio device
   */
  async createVirtualDevice(config?: Partial<AudioDeviceConfig>): Promise<DeviceHandle> {
    try {
      const deviceConfig = { ...this.config.defaultConfig, ...config };

      // Create platform-specific device
      this.currentDevice = this.createPlatformDevice(deviceConfig);

      // Set up event forwarding
      this.setupEventForwarding();

      // Initialize the device
      const handle = await this.currentDevice.initialize();

      // Start performance monitoring if enabled
      if (this.config.enablePerformanceMonitoring && this.performanceMonitorInstance) {
        this.performanceMonitorInstance.start();
      }

      this.emit('device-created', handle);
      return handle;

    } catch (error) {
      this.emit('device-error', error);
      throw new Error(`Failed to create virtual device: ${error}`);
    }
  }

  /**
   * Start audio streaming with processing callback
   */
  async startStreaming(callback: AudioCallback): Promise<void> {
    if (!this.currentDevice) {
      throw new Error('No virtual device created');
    }

    try {
      // Wrap the callback to measure performance
      const wrappedCallback: AudioCallback = (inputBuffer, outputBuffer) => {
        const startTime = performance.now();

        // Record input timestamp for latency measurement
        if (this.performanceMonitorInstance) {
          this.performanceMonitorInstance.recordLatencyMeasurement(
            inputBuffer.timestamp,
            performance.now(),
            inputBuffer.frameCount
          );
        }

        // Execute original callback
        callback(inputBuffer, outputBuffer);

        // Record processing time
        const processingTime = performance.now() - startTime;
        if (this.performanceMonitorInstance) {
          this.performanceMonitorInstance.recordAudioProcessingTime(processingTime);
        }
      };

      await this.currentDevice.startStreaming(wrappedCallback);
      this.emit('streaming-started');
    } catch (error) {
      this.emit('streaming-error', error);
      throw error;
    }
  }

  /**
   * Stop audio streaming
   */
  async stopStreaming(): Promise<void> {
    if (!this.currentDevice) {
      return;
    }

    try {
      await this.currentDevice.stopStreaming();
      this.emit('streaming-stopped');
    } catch (error) {
      this.emit('streaming-error', error);
      throw error;
    }
  }

  /**
   * Shutdown and cleanup virtual device
   */
  async shutdown(): Promise<void> {
    try {
      // Stop performance monitoring
      if (this.performanceMonitorInstance) {
        this.performanceMonitorInstance.stop();
        this.performanceMonitorInstance = null;
      }

      // Shutdown device
      if (this.currentDevice) {
        await this.currentDevice.shutdown();
        this.currentDevice = null;
      }

      this.emit('device-shutdown');

    } catch (error) {
      this.emit('device-error', error);
      throw error;
    }
  }

  /**
   * Get current device information
   */
  getDeviceInfo(): DeviceInfo | null {
    return this.currentDevice ? this.currentDevice.getDeviceInfo() : null;
  }

  /**
   * Update device configuration
   */
  async updateDeviceConfig(config: Partial<AudioDeviceConfig>): Promise<void> {
    if (!this.currentDevice) {
      throw new Error('No virtual device created');
    }

    try {
      await this.currentDevice.updateConfig(config);
      this.emit('config-updated', config);
    } catch (error) {
      this.emit('config-error', error);
      throw error;
    }
  }

  /**
   * Set device properties
   */
  setDeviceProperties(properties: Partial<VirtualDeviceProperties>): void {
    if (!this.currentDevice) {
      throw new Error('No virtual device created');
    }

    this.currentDevice.setDeviceProperties(properties);
  }

  /**
   * Get current performance metrics
   */
  getPerformanceMetrics(): PerformanceMetrics {
    if (this.performanceMonitorInstance) {
      return this.performanceMonitorInstance.getCurrentMetrics();
    }

    // Fallback to default metrics if performance monitoring is disabled
    return {
      cpuUsage: 0,
      memoryUsage: 0,
      audioLatency: 0,
      qualityImprovement: 0,
      processingStability: 100,
      powerConsumption: 0
    };
  }

  /**
   * Check if device is currently streaming
   */
  isStreaming(): boolean {
    return this.currentDevice ? this.currentDevice.isActive() : false;
  }

  /**
   * Get current platform
   */
  getPlatform(): Platform {
    return this.platform;
  }

  /**
   * Get supported sample rates for current platform
   */
  getSupportedSampleRates(): number[] {
    if (!this.currentDevice) {
      return [16000, 22050, 32000, 44100, 48000];
    }
    return this.currentDevice.getSupportedSampleRates();
  }

  /**
   * Get supported buffer sizes for current platform
   */
  getSupportedBufferSizes(): number[] {
    if (!this.currentDevice) {
      return [128, 256, 512, 1024];
    }
    return this.currentDevice.getSupportedBufferSizes();
  }

  /**
   * Test audio device functionality
   */
  async testDevice(): Promise<boolean> {
    if (!this.currentDevice) {
      throw new Error('No virtual device created');
    }

    try {
      let testPassed = false;

      // Test with a simple pass-through callback
      const testCallback: AudioCallback = (input, output) => {
        output.data.set(input.data);
        testPassed = true;
      };

      await this.currentDevice.startStreaming(testCallback);

      // Wait for a few processing cycles
      await new Promise(resolve => setTimeout(resolve, 100));

      await this.currentDevice.stopStreaming();

      return testPassed;

    } catch (error) {
      this.emit('test-error', error);
      return false;
    }
  }

  // Private implementation methods

  private detectPlatform(): Platform {
    const platform = process.platform;

    switch (platform) {
      case 'win32':
        return 'windows';
      case 'darwin':
        return 'macos';
      case 'linux':
        return 'linux';
      default:
        throw new Error(`Unsupported platform: ${platform}`);
    }
  }

  private createPlatformDevice(config: AudioDeviceConfig): VirtualAudioDevice {
    switch (this.platform) {
      case 'windows':
        return new WindowsVirtualDevice(config);
      case 'macos':
        return new MacOSVirtualDevice(config);
      case 'linux':
        return new LinuxVirtualDevice(config);
      default:
        throw new Error(`Unsupported platform: ${this.platform}`);
    }
  }

  private setupEventForwarding(): void {
    if (!this.currentDevice) return;

    // Forward all device events to manager listeners
    const events = [
      'device-initialized',
      'device-shutdown',
      'streaming-started',
      'streaming-stopped',
      'streaming-error',
      'processing-error',
      'config-updated',
      'properties-updated',
      'device-error'
    ];

    events.forEach(event => {
      this.currentDevice!.on(event, (data) => {
        this.emit(event, data);
      });
    });
  }

  /**
   * Get detailed performance metrics
   */
  getDetailedPerformanceMetrics() {
    if (this.performanceMonitorInstance) {
      return this.performanceMonitorInstance.getDetailedMetrics();
    }
    return null;
  }

  /**
   * Get performance history
   */
  getPerformanceHistory(): import('./PerformanceMonitor').PerformanceHistory | null {
    if (this.performanceMonitorInstance) {
      return this.performanceMonitorInstance.getHistory();
    }
    return null;
  }

  /**
   * Reset performance counters
   */
  resetPerformanceCounters(): void {
    if (this.performanceMonitorInstance) {
      this.performanceMonitorInstance.resetCounters();
    }
  }

  /**
   * Report buffer underrun to performance monitor
   */
  reportBufferUnderrun(): void {
    if (this.performanceMonitorInstance) {
      this.performanceMonitorInstance.reportBufferUnderrun();
    }
  }

  /**
   * Report buffer overrun to performance monitor
   */
  reportBufferOverrun(): void {
    if (this.performanceMonitorInstance) {
      this.performanceMonitorInstance.reportBufferOverrun();
    }
  }

  /**
   * Report dropped frame to performance monitor
   */
  reportDroppedFrame(): void {
    if (this.performanceMonitorInstance) {
      this.performanceMonitorInstance.reportDroppedFrame();
    }
  }

  /**
   * Setup performance monitor event forwarding
   */
  private setupPerformanceMonitorEvents(): void {
    if (!this.performanceMonitorInstance) return;

    this.performanceMonitorInstance.on('metrics-updated', (metrics) => {
      this.emit('performance-update', metrics);
    });

    this.performanceMonitorInstance.on('performance-alert', (alert) => {
      this.emit('performance-alert', alert);
    });

    this.performanceMonitorInstance.on('buffer-underrun', (count) => {
      this.emit('buffer-underrun', count);
    });

    this.performanceMonitorInstance.on('buffer-overrun', (count) => {
      this.emit('buffer-overrun', count);
    });

    this.performanceMonitorInstance.on('dropped-frame', (count) => {
      this.emit('dropped-frame', count);
    });
  }

  /**
   * Static factory method for easy instantiation
   */
  static create(config: Partial<AudioDeviceManagerConfig> = {}): AudioDeviceManager {
    const defaultConfig: AudioDeviceManagerConfig = {
      defaultConfig: {
        sampleRate: 48000,
        channelCount: 1,
        bufferSize: 512,
        bitDepth: 24
      },
      enablePerformanceMonitoring: true
    };

    return new AudioDeviceManager({ ...defaultConfig, ...config });
  }

  /**
   * Get available input devices for the current platform
   */
  static async getAvailableInputDevices(): Promise<DeviceInfo[]> {
    const platform = process.platform;

    switch (platform) {
      case 'win32':
        return WindowsVirtualDevice.getAvailableInputDevices();
      case 'darwin':
        return MacOSVirtualDevice.getAvailableInputDevices();
      case 'linux':
        return LinuxVirtualDevice.getAvailableInputDevices();
      default:
        return [];
    }
  }
}