/**
 * Linux Virtual Audio Device Implementation
 * Uses ALSA + PulseAudio virtual sink/source
 * Based on AUDIO_PROCESSING.md section 4.1
 */

import { VirtualAudioDevice } from '../VirtualAudioDevice';
import {
  AudioDeviceConfig,
  VirtualDeviceProperties,
  DeviceInfo,
  AudioCallback,
  DeviceHandle,
  AudioBuffer
} from '../types';
import { AudioCaptureManager, AudioCaptureConfig, CaptureSession } from '../AudioCaptureManager';
import { DeviceRegistry } from '../DeviceRegistry';

interface LinuxAudioSession {
  sessionId: string;
  alsaDevice: any;        // snd_pcm_t handle
  pulseContext: any;      // pa_context
  sourceIndex: number;    // PulseAudio source index
  sinkIndex: number;      // PulseAudio sink index
  jackClient: any;        // JACK client (optional)
}

export class LinuxVirtualDevice extends VirtualAudioDevice {
  private session: LinuxAudioSession | null = null;
  private processingTimer: NodeJS.Timeout | null = null;
  private deviceProperties: VirtualDeviceProperties;
  private usePulseAudio = true;
  private useJack = false;
  private captureManager: AudioCaptureManager | null = null;
  private captureSession: CaptureSession | null = null;
  private deviceRegistry: DeviceRegistry;
  private registeredDeviceId: string | null = null;

  constructor(config: AudioDeviceConfig) {
    super(config);

    this.deviceRegistry = DeviceRegistry.getInstance();

    this.deviceProperties = {
      name: 'OyemeBien Microphone',
      manufacturer: 'OyemeBien',
      deviceId: `oyemebien-virtual-linux-${Date.now()}`,
      sampleRates: this.getSupportedSampleRates(),
      channelConfigs: [
        { channels: 1, layout: 'mono' },
        { channels: 2, layout: 'stereo' }
      ],
      bufferSizes: this.getSupportedBufferSizes(),
      isDefault: false,
      isSystemDevice: false
    };

    // Detect available audio systems
    this.detectAudioSystem();
  }

  async initialize(): Promise<DeviceHandle> {
    try {
      this.validateConfig(this.config);

      // Initialize audio session based on available system
      this.session = await this.createLinuxAudioSession();

      this.deviceHandle = {
        id: this.deviceProperties.deviceId,
        platform: 'linux',
        nativeHandle: this.session
      };

      // Register virtual device
      await this.registerVirtualDevice();

      // Initialize audio capture manager for input capture
      await this.initializeCaptureManager();

      this.emit('device-initialized', this.deviceHandle);
      return this.deviceHandle;

    } catch (error) {
      this.emit('device-error', error);
      throw new Error(`Failed to initialize Linux virtual device: ${error}`);
    }
  }

  async startStreaming(callback: AudioCallback): Promise<void> {
    if (!this.session || !this.deviceHandle) {
      throw new Error('Device not initialized');
    }

    if (this.isStreaming) {
      throw new Error('Already streaming');
    }

    try {
      this.audioCallback = callback;

      // Start audio streaming based on system
      if (this.usePulseAudio) {
        await this.startPulseAudioStreaming();
      } else {
        await this.startAlsaStreaming();
      }

      // Start audio capture for input
      if (this.captureManager) {
        this.captureSession = await this.captureManager.startCapture(undefined, {
          onAudioData: (buffer) => {
            // Emit captured audio data for processing
            this.emit('audio-captured', buffer);
          },
          onError: (error) => {
            this.emit('capture-error', error);
          }
        });
      }

      // Set up processing loop
      const intervalMs = (this.config.bufferSize / this.config.sampleRate) * 1000;
      this.processingTimer = setInterval(() => {
        this.processAudioLoop();
      }, intervalMs);

      this.isStreaming = true;
      this.emit('streaming-started');

    } catch (error) {
      this.emit('streaming-error', error);
      throw new Error(`Failed to start streaming: ${error}`);
    }
  }

  async stopStreaming(): Promise<void> {
    if (!this.isStreaming) {
      return;
    }

    try {
      // Stop processing timer
      if (this.processingTimer) {
        clearInterval(this.processingTimer);
        this.processingTimer = null;
      }

      // Stop audio capture
      if (this.captureManager && this.captureSession) {
        await this.captureManager.stopCapture();
        this.captureSession = null;
      }

      // Stop audio streaming
      if (this.session) {
        if (this.usePulseAudio) {
          await this.stopPulseAudioStreaming();
        } else {
          await this.stopAlsaStreaming();
        }
      }

      this.isStreaming = false;
      this.audioCallback = null;
      this.emit('streaming-stopped');

    } catch (error) {
      this.emit('streaming-error', error);
      throw new Error(`Failed to stop streaming: ${error}`);
    }
  }

  async processAudioBuffer(
    inputBuffer: Float32Array,
    outputBuffer: Float32Array,
    frameCount: number
  ): Promise<void> {
    if (!this.audioCallback) {
      // No processing callback, pass through
      outputBuffer.set(inputBuffer);
      return;
    }

    try {
      const inputAudioBuffer = this.createAudioBuffer(
        inputBuffer,
        this.config.sampleRate,
        this.config.channelCount
      );

      const outputAudioBuffer = this.createAudioBuffer(
        outputBuffer,
        this.config.sampleRate,
        this.config.channelCount
      );

      // Call the audio processing callback
      this.audioCallback(inputAudioBuffer, outputAudioBuffer);

      // Copy processed data back to output buffer
      outputBuffer.set(outputAudioBuffer.data);

    } catch (error) {
      this.emit('processing-error', error);
      // Fallback: pass through original audio
      outputBuffer.set(inputBuffer);
    }
  }

  async shutdown(): Promise<void> {
    try {
      if (this.isStreaming) {
        await this.stopStreaming();
      }

      // Unregister virtual device
      await this.unregisterVirtualDevice();

      // Clean up capture manager
      if (this.captureManager) {
        if (this.captureSession) {
          await this.captureManager.stopCapture();
        }
        this.captureManager = null;
        this.captureSession = null;
      }

      // Clean up audio session
      if (this.session) {
        await this.destroyLinuxAudioSession();
        this.session = null;
      }

      this.deviceHandle = null;
      this.emit('device-shutdown');

    } catch (error) {
      this.emit('device-error', error);
      throw new Error(`Failed to shutdown device: ${error}`);
    }
  }

  getDeviceInfo(): DeviceInfo {
    return {
      id: this.deviceProperties.deviceId,
      name: this.deviceProperties.name,
      manufacturer: this.deviceProperties.manufacturer,
      sampleRate: this.config.sampleRate,
      channelCount: this.config.channelCount,
      isVirtual: true,
      isActive: this.isActive()
    };
  }

  setDeviceProperties(properties: Partial<VirtualDeviceProperties>): void {
    this.deviceProperties = { ...this.deviceProperties, ...properties };
    this.emit('properties-updated', this.deviceProperties);
  }

  // Private Linux-specific implementation methods

  private detectAudioSystem(): void {
    // In real implementation, detect available audio systems
    // Check for PulseAudio, ALSA, JACK availability

    try {
      // Simulate detection
      this.usePulseAudio = true; // Default to PulseAudio
      this.useJack = false;
    } catch (error) {
      // Fallback to ALSA
      this.usePulseAudio = false;
      this.useJack = false;
    }
  }

  private async createLinuxAudioSession(): Promise<LinuxAudioSession> {
    return new Promise((resolve, reject) => {
      try {
        const session: LinuxAudioSession = {
          sessionId: `linux-audio-session-${Date.now()}`,
          alsaDevice: null,      // Would be snd_pcm_t*
          pulseContext: null,    // Would be pa_context*
          sourceIndex: -1,       // PulseAudio source index
          sinkIndex: -1,         // PulseAudio sink index
          jackClient: null       // JACK client (if used)
        };

        // Simulate async initialization
        setTimeout(() => {
          resolve(session);
        }, 10);

      } catch (error) {
        reject(error);
      }
    });
  }

  private async destroyLinuxAudioSession(): Promise<void> {
    if (!this.session) return;

    return new Promise((resolve) => {
      // Clean up audio resources
      // - snd_pcm_close() for ALSA
      // - pa_context_disconnect() for PulseAudio
      // - jack_client_close() for JACK

      setTimeout(() => {
        resolve();
      }, 10);
    });
  }

  private async registerVirtualDevice(): Promise<void> {
    // Register the virtual device with Linux audio system
    return new Promise((resolve, reject) => {
      try {
        if (this.usePulseAudio) {
          // Create PulseAudio null-sink and virtual source
          this.createPulseAudioVirtualDevice();
        } else {
          // Create ALSA loopback device
          this.createAlsaVirtualDevice();
        }

        setTimeout(() => {
          resolve();
        }, 10);
      } catch (error) {
        reject(error);
      }
    });
  }

  private async unregisterVirtualDevice(): Promise<void> {
    return new Promise((resolve) => {
      // Remove virtual device
      if (this.usePulseAudio) {
        this.removePulseAudioVirtualDevice();
      } else {
        this.removeAlsaVirtualDevice();
      }

      setTimeout(() => {
        resolve();
      }, 10);
    });
  }

  private createPulseAudioVirtualDevice(): void {
    // In real implementation:
    // 1. Create null-sink: pactl load-module module-null-sink
    // 2. Create virtual source: pactl load-module module-virtual-source
    // 3. Connect source to sink for loopback
  }

  private removePulseAudioVirtualDevice(): void {
    // Remove PulseAudio modules
    // pactl unload-module <module-index>
  }

  private createAlsaVirtualDevice(): void {
    // In real implementation:
    // 1. Load snd-aloop module: modprobe snd-aloop
    // 2. Configure ALSA loopback device
    // 3. Set up PCM configuration
  }

  private removeAlsaVirtualDevice(): void {
    // Clean up ALSA loopback device
  }

  private async startPulseAudioStreaming(): Promise<void> {
    if (!this.session) {
      throw new Error('No audio session available');
    }

    return new Promise((resolve, reject) => {
      try {
        // In real implementation:
        // 1. pa_context_connect() to PulseAudio daemon
        // 2. pa_stream_new() to create audio stream
        // 3. pa_stream_connect_record() for input
        // 4. pa_stream_connect_playback() for output

        setTimeout(() => {
          resolve();
        }, 10);
      } catch (error) {
        reject(error);
      }
    });
  }

  private async stopPulseAudioStreaming(): Promise<void> {
    if (!this.session) return;

    return new Promise((resolve) => {
      // pa_stream_disconnect() and cleanup
      setTimeout(() => {
        resolve();
      }, 10);
    });
  }

  private async startAlsaStreaming(): Promise<void> {
    if (!this.session) {
      throw new Error('No ALSA session available');
    }

    return new Promise((resolve, reject) => {
      try {
        // In real implementation:
        // 1. snd_pcm_open() to open PCM device
        // 2. snd_pcm_set_params() to configure
        // 3. Start capture/playback threads

        setTimeout(() => {
          resolve();
        }, 10);
      } catch (error) {
        reject(error);
      }
    });
  }

  private async stopAlsaStreaming(): Promise<void> {
    if (!this.session) return;

    return new Promise((resolve) => {
      // snd_pcm_close() and cleanup
      setTimeout(() => {
        resolve();
      }, 10);
    });
  }

  private processAudioLoop(): void {
    if (!this.session || !this.audioCallback) {
      return;
    }

    try {
      // Process audio buffers
      const frameCount = this.config.bufferSize;
      let inputBuffer = new Float32Array(frameCount * this.config.channelCount);
      const outputBuffer = new Float32Array(frameCount * this.config.channelCount);

      // Try to get captured input data from capture manager
      if (this.captureManager && this.captureManager.hasDataAvailable()) {
        const capturedBuffer = this.captureManager.getNextBuffer();
        if (capturedBuffer) {
          // Use captured audio data as input
          const copyLength = Math.min(inputBuffer.length, capturedBuffer.length);
          inputBuffer.set(capturedBuffer.subarray(0, copyLength));
        }
      }

      // Process audio through callback
      this.processAudioBuffer(inputBuffer, outputBuffer, frameCount);

      // In real implementation: Write outputBuffer to audio output

    } catch (error) {
      this.emit('processing-error', error);
    }
  }

  private async initializeCaptureManager(): Promise<void> {
    try {
      const captureConfig: AudioCaptureConfig = {
        sampleRate: this.config.sampleRate,
        channelCount: this.config.channelCount,
        bufferSize: this.config.bufferSize,
        bitDepth: this.config.bitDepth,
        enableMonitoring: true,
        latencyTarget: 20 // 20ms target latency
      };

      this.captureManager = new AudioCaptureManager(captureConfig);

      // Set up capture manager event forwarding
      this.captureManager.on('capture-started', (session) => {
        this.emit('capture-started', session);
      });

      this.captureManager.on('capture-stopped', (session) => {
        this.emit('capture-stopped', session);
      });

      this.captureManager.on('capture-error', (error) => {
        this.emit('capture-error', error);
      });

      this.captureManager.on('audio-data', (buffer) => {
        this.emit('input-audio-data', buffer);
      });

      this.captureManager.on('performance-update', (metrics) => {
        this.emit('capture-performance-update', metrics);
      });

    } catch (error) {
      throw new Error(`Failed to initialize capture manager: ${error}`);
    }
  }

  /**
   * Get capture session information
   */
  getCaptureSession(): CaptureSession | null {
    return this.captureSession;
  }

  /**
   * Get available input devices for capture
   */
  async getAvailableInputDevices(): Promise<DeviceInfo[]> {
    if (this.captureManager) {
      return await this.captureManager.getAvailableInputDevices();
    }
    return [];
  }

  /**
   * Static method to get available input devices on Linux
   */
  static async getAvailableInputDevices(): Promise<DeviceInfo[]> {
    // Create temporary capture manager to enumerate devices
    const tempCaptureManager = AudioCaptureManager.create();

    try {
      const devices = await tempCaptureManager.getAvailableInputDevices();

      // Add virtual device to the list
      devices.push({
        id: 'oyemebien-virtual-linux',
        name: 'OyemeBien Microphone',
        manufacturer: 'OyemeBien',
        sampleRate: 48000,
        channelCount: 1,
        isVirtual: true,
        isActive: false
      });

      return devices;
    } catch (error) {
      // Fallback to default devices if enumeration fails
      return [
        {
          id: 'default-mic',
          name: 'Default Microphone',
          manufacturer: 'Generic',
          sampleRate: 48000,
          channelCount: 1,
          isVirtual: false,
          isActive: false
        },
        {
          id: 'oyemebien-virtual-linux',
          name: 'OyemeBien Microphone',
          manufacturer: 'OyemeBien',
          sampleRate: 48000,
          channelCount: 1,
          isVirtual: true,
          isActive: false
        }
      ];
    }
  }

  /**
   * Check if PulseAudio is available
   */
  static isPulseAudioAvailable(): boolean {
    // In real implementation: check if PulseAudio daemon is running
    // ps aux | grep pulseaudio
    return true;
  }

  /**
   * Check if JACK is available
   */
  static isJackAvailable(): boolean {
    // In real implementation: check if JACK daemon is running
    // jack_lsp or similar command
    return false;
  }
}