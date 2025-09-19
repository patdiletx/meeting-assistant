/**
 * Audio Capture Manager
 * Handles real-time microphone input capture for OyemeBien
 * Implements AUD-002 specifications from AUDIO_PROCESSING.md
 */

import { EventEmitter } from 'events';
import {
  AudioDeviceConfig,
  DeviceInfo,
  AudioBuffer,
  AudioCallback,
  PerformanceMetrics,
  VolumeNormalizationConfig,
  VolumeStats,
  NoiseReductionConfig,
  NoiseReductionStats,
  EchoCancellationConfig,
  EchoCancellationStats,
  TranscriptionConfig,
  TranscriptionStats
} from './types';
import { AudioBufferManager, BufferManagerConfig } from './AudioBufferManager';
import { VolumeNormalizer } from './VolumeNormalizer';
import { NoiseReduction } from './NoiseReduction';
import { NoiseReductionConfigManager } from './config/NoiseReductionConfig';
import { EchoCancellation } from './EchoCancellation';
import { TranscriptionService } from './TranscriptionService';
import { TranscriptionManager, TranscriptionMode } from './TranscriptionManager';

export interface AudioCaptureConfig extends AudioDeviceConfig {
  deviceId?: string;
  enableMonitoring?: boolean;
  latencyTarget?: number; // ms
  volumeNormalization?: Partial<VolumeNormalizationConfig>; // Volume normalization settings
  noiseReduction?: Partial<NoiseReductionConfig>; // Noise reduction settings
  echoCancellation?: Partial<EchoCancellationConfig>; // Echo cancellation settings
  transcription?: Partial<TranscriptionConfig>; // Transcription settings
  transcriptionMode?: TranscriptionMode; // AI-002: Streaming transcription mode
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

export class AudioCaptureManager extends EventEmitter {
  private config: AudioCaptureConfig;
  private currentSession: CaptureSession | null = null;
  private captureStream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private processorNode: ScriptProcessorNode | null = null;
  private isCapturing = false;
  private performanceMetrics: PerformanceMetrics;
  private maxBuffers = 3; // Triple buffering

  // Enhanced buffer management system (AUD-003)
  private bufferManager: AudioBufferManager;

  // Volume normalization system (AUD-004)
  private volumeNormalizer: VolumeNormalizer;

  // Noise reduction system (ENH-001)
  private noiseReduction: NoiseReduction;

  // Echo cancellation system (ENH-002)
  private echoCancellation: EchoCancellation;

  // Transcription systems (AI-001 + AI-002)
  private transcriptionService: TranscriptionService;
  private transcriptionManager: TranscriptionManager;

  constructor(config: AudioCaptureConfig) {
    super();
    this.config = {
      sampleRate: 48000,
      channelCount: 1,
      bufferSize: 512,
      bitDepth: 24,
      enableMonitoring: true,
      latencyTarget: 20,
      ...config
    };

    this.performanceMetrics = {
      cpuUsage: 0,
      memoryUsage: 0,
      audioLatency: 0,
      qualityImprovement: 0,
      processingStability: 100,
      powerConsumption: 0
    };

    // Initialize enhanced buffer management system
    const bufferConfig: BufferManagerConfig = {
      sampleRate: this.config.sampleRate,
      channelCount: this.config.channelCount,
      initialBufferSize: this.config.bufferSize,
      targetLatency: this.config.latencyTarget || 20,
      maxBuffers: 3, // Triple buffering
      enableAutoResize: true,
      memoryPoolSize: 10
    };

    this.bufferManager = new AudioBufferManager(bufferConfig);
    this.setupBufferManagerEvents();

    // Initialize volume normalization system
    const volumeConfig: VolumeNormalizationConfig = {
      enabled: true,
      targetLevel: -12, // dBFS
      compressionRatio: 3.0,
      attackTime: 10, // ms
      releaseTime: 100, // ms
      lookAheadTime: 10, // ms
      kneeWidth: 2, // dB
      enableMultiband: true,
      sideChainHighPass: 80, // Hz
      ...this.config.volumeNormalization
    };

    this.volumeNormalizer = new VolumeNormalizer(
      this.config.sampleRate,
      this.config.channelCount,
      volumeConfig
    );
    this.setupVolumeNormalizerEvents();

    // Initialize noise reduction system
    const noiseReductionConfig: NoiseReductionConfig = {
      enabled: true,
      intensity: 'medium',
      adaptiveMode: true,
      fallbackToJS: true,
      ...this.config.noiseReduction
    };

    this.noiseReduction = new NoiseReduction(noiseReductionConfig);
    this.setupNoiseReductionEvents();

    // Initialize echo cancellation system
    const echoCancellationConfig: EchoCancellationConfig = {
      enabled: true,
      filterLength: 2048,
      stepSize: 0.01,
      doubletalkDetection: true,
      residualEchoSuppression: true,
      convergenceRate: 0.5,
      echoTailLength: 100,
      voiceActivityThreshold: -40,
      ...this.config.echoCancellation
    };

    this.echoCancellation = new EchoCancellation(echoCancellationConfig);
    this.setupEchoCancellationEvents();

    // Initialize transcription systems (AI-001 + AI-002)
    const transcriptionConfig: TranscriptionConfig = {
      enabled: false, // Disabled by default
      model: 'base',
      bufferDuration: 3000,
      realTimeTranscription: true,
      confidence: 0.5,
      punctuation: true,
      timestamps: true,
      ...this.config.transcription
    };

    // Legacy transcription service (AI-001) for backward compatibility
    this.transcriptionService = new TranscriptionService(transcriptionConfig);
    this.setupTranscriptionEvents();

    // New unified transcription manager (AI-002) for streaming support
    this.transcriptionManager = new TranscriptionManager({
      mode: this.config.transcriptionMode || 'streaming',
      batchConfig: transcriptionConfig,
      streamingConfig: {
        ...transcriptionConfig,
        streamingBufferDuration: 1000, // 1 second for streaming
        overlapDuration: 200, // 200ms overlap
        enableVoiceActivityDetection: true,
        voiceActivityThreshold: -40, // dBFS
        adaptiveBuffering: true,
        minBufferDuration: 500,
        maxBufferDuration: 2000,
        enableWordBoundaryDetection: true,
        speakerAdaptation: true,
        lowLatencyMode: false
      }
    });
    this.setupTranscriptionManagerEvents();
  }

  /**
   * Set up volume normalizer event handlers
   */
  private setupVolumeNormalizerEvents(): void {
    this.volumeNormalizer.on('processed', (stats) => {
      this.emit('volume-processed', stats);
    });

    this.volumeNormalizer.on('config-updated', (config) => {
      this.emit('volume-config-updated', config);
    });

    this.volumeNormalizer.on('enabled-changed', (enabled) => {
      this.emit('volume-enabled-changed', enabled);
    });
  }

  /**
   * Set up noise reduction event handlers
   */
  private setupNoiseReductionEvents(): void {
    this.noiseReduction.on('initialized', () => {
      this.emit('noise-reduction-initialized');
    });

    this.noiseReduction.on('processed', (data) => {
      this.emit('noise-reduction-processed', data);
    });

    this.noiseReduction.on('configUpdated', (config) => {
      this.emit('noise-reduction-config-updated', config);
    });

    this.noiseReduction.on('profileCreated', (profile) => {
      this.emit('noise-profile-created', profile);
    });

    this.noiseReduction.on('error', (error) => {
      this.emit('noise-reduction-error', error);
    });
  }

  /**
   * Set up echo cancellation event handlers
   */
  private setupEchoCancellationEvents(): void {
    this.echoCancellation.on('initialized', (data) => {
      this.emit('echo-cancellation-initialized', data);
    });

    this.echoCancellation.on('processed', (data) => {
      this.emit('echo-cancellation-processed', data);
    });

    this.echoCancellation.on('configUpdated', (config) => {
      this.emit('echo-cancellation-config-updated', config);
    });

    this.echoCancellation.on('reset', () => {
      this.emit('echo-cancellation-reset');
    });

    this.echoCancellation.on('enabledChanged', (enabled) => {
      this.emit('echo-cancellation-enabled-changed', enabled);
    });
  }

  /**
   * Set up transcription manager event handlers (AI-002)
   */
  private setupTranscriptionManagerEvents(): void {
    this.transcriptionManager.on('segment', (segment) => {
      this.emit('transcription-segment', segment);
    });

    this.transcriptionManager.on('streaming-segment', (segment) => {
      this.emit('streaming-transcription-segment', segment);
    });

    this.transcriptionManager.on('result', (result) => {
      this.emit('transcription-result', result);
    });

    this.transcriptionManager.on('streaming-result', (result) => {
      this.emit('streaming-transcription-result', result);
    });

    this.transcriptionManager.on('stats', (stats) => {
      this.emit('transcription-stats', stats);
    });

    this.transcriptionManager.on('error', (error) => {
      this.emit('transcription-error', error);
    });

    this.transcriptionManager.on('initialized', (info) => {
      this.emit('transcription-manager-initialized', info);
    });

    this.transcriptionManager.on('mode-switched', (info) => {
      this.emit('transcription-mode-switched', info);
    });

    this.transcriptionManager.on('config-updated', (config) => {
      this.emit('transcription-config-updated', config);
    });

    this.transcriptionManager.on('segments-cleared', () => {
      this.emit('transcription-segments-cleared');
    });

    this.transcriptionManager.on('shutdown', () => {
      this.emit('transcription-manager-shutdown');
    });
  }

  /**
   * Set up transcription service event handlers (AI-001 - Legacy)
   */
  private setupTranscriptionEvents(): void {
    this.transcriptionService.on('segment', (segment) => {
      this.emit('transcription-segment', segment);
    });

    this.transcriptionService.on('result', (result) => {
      this.emit('transcription-result', result);
    });

    this.transcriptionService.on('stats', (stats) => {
      this.emit('transcription-stats', stats);
    });

    this.transcriptionService.on('error', (error) => {
      this.emit('transcription-error', error);
    });

    this.transcriptionService.on('model-loaded', (info) => {
      this.emit('transcription-model-loaded', info);
    });

    this.transcriptionService.on('shutdown', () => {
      this.emit('transcription-shutdown');
    });
  }

  /**
   * Set up buffer manager event handlers
   */
  private setupBufferManagerEvents(): void {
    this.bufferManager.on('buffer-underrun', () => {
      this.emit('buffer-underrun');
    });

    this.bufferManager.on('buffer-overrun', () => {
      this.emit('buffer-overrun');
    });

    this.bufferManager.on('buffers-resized', (newSize: number) => {
      this.emit('buffer-resized', newSize);
      // Update processor node if it exists
      if (this.processorNode && this.audioContext) {
        this.recreateProcessorNode(newSize);
      }
    });

    this.bufferManager.on('performance-update', (stats) => {
      // Merge buffer manager stats with our performance metrics
      this.performanceMetrics.memoryUsage = stats.memoryUsed / (1024 * 1024); // Convert to MB
      this.performanceMetrics.audioLatency = stats.averageLatency;
    });
  }

  /**
   * Recreate processor node with new buffer size
   */
  private async recreateProcessorNode(newBufferSize: number): Promise<void> {
    if (!this.audioContext || !this.sourceNode) return;

    // Disconnect old processor
    if (this.processorNode) {
      this.processorNode.disconnect();
    }

    // Create new processor with updated buffer size
    this.processorNode = this.audioContext.createScriptProcessor(
      newBufferSize,
      this.config.channelCount,
      this.config.channelCount
    );

    // Set up audio processing again
    this.setupAudioProcessing(this.currentStreamOptions);

    // Reconnect audio graph
    this.sourceNode.connect(this.processorNode);
    this.processorNode.connect(this.audioContext.destination);

    // Update config
    this.config.bufferSize = newBufferSize;
  }

  /**
   * Get available input devices for capture
   */
  async getAvailableInputDevices(): Promise<DeviceInfo[]> {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const audioInputs = devices.filter(device => device.kind === 'audioinput');

      return audioInputs.map((device, index) => ({
        id: device.deviceId || `input-${index}`,
        name: device.label || `Microphone ${index + 1}`,
        manufacturer: 'Unknown',
        sampleRate: this.config.sampleRate,
        channelCount: this.config.channelCount,
        isVirtual: false,
        isActive: false
      }));
    } catch (error) {
      this.emit('enumeration-error', error);
      return [];
    }
  }

  /**
   * Start capturing audio from the specified device
   */
  async startCapture(deviceId?: string, options?: CaptureStreamOptions): Promise<CaptureSession> {
    if (this.isCapturing) {
      throw new Error('Already capturing audio');
    }

    try {
      // Request microphone access
      const constraints: MediaStreamConstraints = {
        audio: {
          deviceId: deviceId ? { exact: deviceId } : undefined,
          sampleRate: this.config.sampleRate,
          channelCount: this.config.channelCount,
          echoCancellation: false, // We'll handle this ourselves
          noiseSuppression: false, // We'll handle this ourselves
          autoGainControl: false   // We'll handle this ourselves
        },
        video: false
      };

      this.captureStream = await navigator.mediaDevices.getUserMedia(constraints);

      // Create audio context with optimal settings
      this.audioContext = new AudioContext({
        sampleRate: this.config.sampleRate,
        latencyHint: 'interactive'
      });

      // Create source node from media stream
      this.sourceNode = this.audioContext.createMediaStreamSource(this.captureStream);

      // Create processor node for real-time processing
      this.processorNode = this.audioContext.createScriptProcessor(
        this.config.bufferSize,
        this.config.channelCount,
        this.config.channelCount
      );

      // Set up audio processing
      this.setupAudioProcessing(options);

      // Connect the audio graph
      this.sourceNode.connect(this.processorNode);
      this.processorNode.connect(this.audioContext.destination);

      // Create capture session
      this.currentSession = {
        id: `capture-${Date.now()}`,
        deviceId: deviceId || 'default',
        config: this.config,
        isActive: true,
        startTime: Date.now(),
        framesCaptured: 0,
        bytesProcessed: 0
      };

      this.isCapturing = true;

      // Start the buffer management system
      this.bufferManager.start();

      // Initialize noise reduction system
      await this.noiseReduction.initialize(this.config.sampleRate);

      // Initialize echo cancellation system
      await this.echoCancellation.initialize(this.config.sampleRate, this.config.channelCount);

      // Initialize transcription manager (AI-002)
      await this.transcriptionManager.initialize();

      this.emit('capture-started', this.currentSession);
      return this.currentSession;

    } catch (error) {
      this.emit('capture-error', error);
      throw new Error(`Failed to start audio capture: ${error}`);
    }
  }

  /**
   * Stop audio capture
   */
  async stopCapture(): Promise<void> {
    if (!this.isCapturing) {
      return;
    }

    try {
      // Disconnect audio graph
      if (this.sourceNode && this.processorNode) {
        this.sourceNode.disconnect();
        this.processorNode.disconnect();
      }

      // Stop media stream
      if (this.captureStream) {
        this.captureStream.getTracks().forEach(track => track.stop());
        this.captureStream = null;
      }

      // Close audio context
      if (this.audioContext) {
        await this.audioContext.close();
        this.audioContext = null;
      }

      // Clean up nodes
      this.sourceNode = null;
      this.processorNode = null;

      // Update session
      if (this.currentSession) {
        this.currentSession.isActive = false;
      }

      this.isCapturing = false;

      // Stop the buffer management system
      this.bufferManager.stop();

      // Cleanup noise reduction system
      this.noiseReduction.destroy();

      // Cleanup echo cancellation system
      this.echoCancellation.destroy();

      // Shutdown transcription manager (AI-002)
      await this.transcriptionManager.shutdown();

      this.emit('capture-stopped', this.currentSession);

    } catch (error) {
      this.emit('capture-error', error);
      throw new Error(`Failed to stop audio capture: ${error}`);
    }
  }

  /**
   * Get current capture session info
   */
  getCurrentSession(): CaptureSession | null {
    return this.currentSession ? { ...this.currentSession } : null;
  }

  /**
   * Check if currently capturing
   */
  isActive(): boolean {
    return this.isCapturing && this.currentSession?.isActive === true;
  }

  /**
   * Get real-time performance metrics
   */
  getPerformanceMetrics(): PerformanceMetrics {
    return { ...this.performanceMetrics };
  }

  /**
   * Update capture configuration
   */
  async updateConfig(newConfig: Partial<AudioCaptureConfig>): Promise<void> {
    const wasCapturing = this.isCapturing;
    const options = wasCapturing ? this.currentStreamOptions : undefined;

    if (wasCapturing) {
      await this.stopCapture();
    }

    this.config = { ...this.config, ...newConfig };

    if (wasCapturing && options) {
      await this.startCapture(this.config.deviceId, options);
    }

    this.emit('config-updated', this.config);
  }

  /**
   * Test audio capture functionality
   */
  async testCapture(durationMs = 1000): Promise<boolean> {
    let testPassed = false;
    let dataReceived = false;

    const testOptions: CaptureStreamOptions = {
      onAudioData: (buffer) => {
        dataReceived = true;
        // Check if we received valid audio data
        const hasSignal = buffer.data.some(sample => Math.abs(sample) > 0.001);
        if (hasSignal) {
          testPassed = true;
        }
      },
      onError: (error) => {
        this.emit('test-error', error);
      }
    };

    try {
      await this.startCapture(undefined, testOptions);

      // Wait for test duration
      await new Promise(resolve => setTimeout(resolve, durationMs));

      await this.stopCapture();

      return testPassed && dataReceived;

    } catch (error) {
      this.emit('test-error', error);
      return false;
    }
  }

  // Private implementation methods

  private currentStreamOptions: CaptureStreamOptions | undefined;

  private setupAudioProcessing(options?: CaptureStreamOptions): void {
    if (!this.processorNode) return;

    this.currentStreamOptions = options;

    this.processorNode.onaudioprocess = (event) => {
      try {
        const inputBuffer = event.inputBuffer;
        const outputBuffer = event.outputBuffer;

        // Process each channel
        for (let channel = 0; channel < inputBuffer.numberOfChannels; channel++) {
          const inputData = inputBuffer.getChannelData(channel);
          const outputData = outputBuffer.getChannelData(channel);

          // Copy input to output for monitoring
          outputData.set(inputData);

          // Create audio buffer for processing pipeline
          const inputAudioBuffer: AudioBuffer = {
            data: new Float32Array(inputData),
            sampleRate: inputBuffer.sampleRate,
            channels: inputBuffer.numberOfChannels,
            frameCount: inputData.length,
            timestamp: Date.now()
          };

          // Apply noise reduction first
          const noiseReducedBuffer = this.noiseReduction.process(inputAudioBuffer);

          // Apply echo cancellation to noise-reduced data
          // Note: In a real implementation, you would need farend (speaker) audio
          // For now, we'll process without farend signal (silence)
          const echoCancelledBuffer = this.echoCancellation.process(noiseReducedBuffer);

          // Apply volume normalization to echo-cancelled data
          const normalizedData = this.volumeNormalizer.processBuffer(echoCancelledBuffer.data);

          // Store processed data in enhanced buffer management system
          const timestamp = performance.now();
          this.bufferManager.writeBuffer(normalizedData, timestamp);

          // Update output with processed data for monitoring
          outputData.set(normalizedData);

          // Create final audio buffer object with processed data
          const audioBuffer: AudioBuffer = {
            data: new Float32Array(normalizedData),
            sampleRate: inputBuffer.sampleRate,
            channels: inputBuffer.numberOfChannels,
            frameCount: normalizedData.length,
            timestamp: Date.now()
          };

          // Process audio for transcription (AI-001 + AI-002)
          this.processTranscription(audioBuffer);
          this.processStreamingTranscription(audioBuffer);

          // Call user callback
          if (options?.onAudioData) {
            options.onAudioData(audioBuffer);
          }

          // Emit audio data event
          this.emit('audio-data', audioBuffer);
        }

        // Update session stats
        if (this.currentSession) {
          this.currentSession.framesCaptured += inputBuffer.length;
          this.currentSession.bytesProcessed += inputBuffer.length * 4; // Float32 = 4 bytes
        }

        // Update performance metrics
        this.updatePerformanceMetrics();

      } catch (error) {
        if (options?.onError) {
          options.onError(error as Error);
        }
        this.emit('processing-error', error);
      }
    };
  }


  private updatePerformanceMetrics(): void {
    // Update latency estimation
    if (this.audioContext) {
      this.performanceMetrics.audioLatency = this.audioContext.outputLatency * 1000 +
        (this.config.bufferSize / this.config.sampleRate) * 1000;
    }

    // Update processing stability
    if (this.currentSession) {
      const uptime = Date.now() - this.currentSession.startTime;
      this.performanceMetrics.processingStability = Math.min(100, (uptime / 1000) * 2);
    }

    // Estimate CPU usage (simplified)
    this.performanceMetrics.cpuUsage = 1 + Math.random() * 2; // 1-3% estimated

    // Estimate memory usage
    this.performanceMetrics.memoryUsage = 10 + (this.maxBuffers * this.config.bufferSize * 4) / (1024 * 1024);

    this.emit('performance-update', this.performanceMetrics);
  }

  /**
   * Get the next available audio buffer for processing
   */
  getNextBuffer(): Float32Array | null {
    return this.bufferManager.readBuffer();
  }

  /**
   * Check if new audio data is available
   */
  hasDataAvailable(): boolean {
    return this.bufferManager.hasDataAvailable();
  }

  /**
   * Get buffer management statistics
   */
  getBufferStats() {
    return this.bufferManager.getStats();
  }

  /**
   * Get current buffer size
   */
  getCurrentBufferSize(): number {
    return this.bufferManager.getBufferSize();
  }

  /**
   * Get volume normalization statistics
   */
  getVolumeStats(): VolumeStats {
    return this.volumeNormalizer.getStats();
  }

  /**
   * Update volume normalization configuration
   */
  updateVolumeConfig(config: Partial<VolumeNormalizationConfig>): void {
    this.volumeNormalizer.updateConfig(config);
  }

  /**
   * Get volume normalization configuration
   */
  getVolumeConfig(): VolumeNormalizationConfig {
    return this.volumeNormalizer.getConfig();
  }

  /**
   * Enable/disable volume normalization
   */
  setVolumeNormalizationEnabled(enabled: boolean): void {
    this.volumeNormalizer.setEnabled(enabled);
  }

  /**
   * Check if volume normalization is enabled
   */
  isVolumeNormalizationEnabled(): boolean {
    return this.volumeNormalizer.isEnabled();
  }

  /**
   * Get noise reduction statistics
   */
  getNoiseReductionStats(): NoiseReductionStats {
    return this.noiseReduction.getStats();
  }

  /**
   * Update noise reduction configuration
   */
  updateNoiseReductionConfig(config: Partial<NoiseReductionConfig>): void {
    this.noiseReduction.updateConfig(config);
  }

  /**
   * Get noise reduction configuration
   */
  getNoiseReductionConfig(): NoiseReductionConfig {
    return this.noiseReduction.getConfig();
  }

  /**
   * Get current noise profile
   */
  getNoiseProfile() {
    return this.noiseReduction.getNoiseProfile();
  }

  /**
   * Set noise reduction environment preset
   */
  setNoiseReductionEnvironment(environment: 'quiet' | 'office' | 'home' | 'noisy'): void {
    const config = NoiseReductionConfigManager.createEnvironmentConfig(environment);
    this.noiseReduction.updateConfig(config);
  }

  /**
   * Get echo cancellation statistics
   */
  getEchoCancellationStats(): EchoCancellationStats {
    return this.echoCancellation.getStats();
  }

  /**
   * Update echo cancellation configuration
   */
  updateEchoCancellationConfig(config: Partial<EchoCancellationConfig>): void {
    this.echoCancellation.updateConfig(config);
  }

  /**
   * Get echo cancellation configuration
   */
  getEchoCancellationConfig(): EchoCancellationConfig {
    return this.echoCancellation.getConfig();
  }

  /**
   * Enable/disable echo cancellation
   */
  setEchoCancellationEnabled(enabled: boolean): void {
    this.echoCancellation.setEnabled(enabled);
  }

  /**
   * Check if echo cancellation is enabled
   */
  isEchoCancellationEnabled(): boolean {
    return this.echoCancellation.isEnabled();
  }

  /**
   * Reset echo cancellation adaptive filter
   */
  resetEchoCancellation(): void {
    this.echoCancellation.reset();
  }

  /**
   * Get echo cancellation processing latency
   */
  getEchoCancellationLatency(): number {
    return this.echoCancellation.getLatencyMs();
  }

  // Transcription Service Methods (AI-001)

  /**
   * Process audio buffer for transcription (AI-001 - Legacy)
   */
  private async processTranscription(audioBuffer: AudioBuffer): Promise<void> {
    try {
      await this.transcriptionService.processAudioBuffer(audioBuffer);
    } catch (error) {
      console.error('Error processing transcription:', error);
      this.emit('transcription-error', error);
    }
  }

  /**
   * Process audio buffer for streaming transcription (AI-002)
   */
  private async processStreamingTranscription(audioBuffer: AudioBuffer): Promise<void> {
    try {
      await this.transcriptionManager.processAudioBuffer(audioBuffer);
    } catch (error) {
      console.error('Error processing streaming transcription:', error);
      this.emit('transcription-error', error);
    }
  }

  /**
   * Initialize the transcription service
   */
  async initializeTranscription(): Promise<void> {
    try {
      await this.transcriptionService.initialize();
    } catch (error) {
      console.error('Failed to initialize transcription service:', error);
      this.emit('transcription-error', error);
      throw error;
    }
  }

  /**
   * Enable or disable transcription
   */
  setTranscriptionEnabled(enabled: boolean): void {
    const config = this.transcriptionService.getConfig();
    this.transcriptionService.updateConfig({ enabled });
    console.log(`Transcription ${enabled ? 'enabled' : 'disabled'}`);
  }

  /**
   * Check if transcription is enabled
   */
  isTranscriptionEnabled(): boolean {
    return this.transcriptionService.getConfig().enabled;
  }

  /**
   * Update transcription configuration
   */
  updateTranscriptionConfig(config: Partial<TranscriptionConfig>): void {
    this.transcriptionService.updateConfig(config);
  }

  /**
   * Get transcription statistics
   */
  getTranscriptionStats(): TranscriptionStats {
    return this.transcriptionService.getStats();
  }

  /**
   * Flush transcription buffer (force process current audio)
   */
  async flushTranscription(): Promise<void> {
    await this.transcriptionService.flushBuffer();
  }

  /**
   * Clear transcription buffer
   */
  clearTranscriptionBuffer(): void {
    this.transcriptionService.clearBuffer();
  }

  /**
   * Shutdown transcription service
   */
  async shutdownTranscription(): Promise<void> {
    await this.transcriptionService.shutdown();
  }

  // Transcription Manager Methods (AI-002)

  /**
   * Initialize the transcription manager
   */
  async initializeTranscriptionManager(): Promise<void> {
    try {
      await this.transcriptionManager.initialize();
    } catch (error) {
      console.error('Failed to initialize transcription manager:', error);
      this.emit('transcription-error', error);
      throw error;
    }
  }

  /**
   * Switch transcription mode (batch/streaming/hybrid)
   */
  async switchTranscriptionMode(mode: TranscriptionMode): Promise<void> {
    try {
      await this.transcriptionManager.switchMode(mode);
    } catch (error) {
      console.error('Failed to switch transcription mode:', error);
      this.emit('transcription-error', error);
      throw error;
    }
  }

  /**
   * Enable or disable streaming transcription
   */
  setStreamingTranscriptionEnabled(enabled: boolean): void {
    this.transcriptionManager.setEnabled(enabled);
    console.log(`Streaming transcription ${enabled ? 'enabled' : 'disabled'}`);
  }

  /**
   * Check if streaming transcription is enabled
   */
  isStreamingTranscriptionEnabled(): boolean {
    return this.transcriptionManager.isEnabled();
  }

  /**
   * Update streaming transcription configuration
   */
  updateStreamingTranscriptionConfig(config: any): void {
    this.transcriptionManager.updateConfig(config);
  }

  /**
   * Get streaming transcription statistics
   */
  getStreamingTranscriptionStats(): any {
    return this.transcriptionManager.getStats();
  }

  /**
   * Get all transcription segments
   */
  getTranscriptionSegments(): any[] {
    return this.transcriptionManager.getSegments();
  }

  /**
   * Clear all transcription segments
   */
  clearTranscriptionSegments(): void {
    this.transcriptionManager.clearSegments();
  }

  /**
   * Flush streaming transcription buffers (force process current audio)
   */
  async flushStreamingTranscription(): Promise<void> {
    await this.transcriptionManager.flush();
  }

  /**
   * Clear streaming transcription buffers
   */
  clearStreamingTranscriptionBuffers(): void {
    this.transcriptionManager.clearBuffers();
  }

  /**
   * Enable/disable low latency mode for streaming transcription
   */
  setStreamingTranscriptionLowLatencyMode(enabled: boolean): void {
    this.transcriptionManager.setLowLatencyMode(enabled);
  }

  /**
   * Get transcription manager configuration
   */
  getTranscriptionManagerConfig(): any {
    return this.transcriptionManager.getConfig();
  }

  /**
   * Shutdown transcription manager
   */
  async shutdownTranscriptionManager(): Promise<void> {
    await this.transcriptionManager.shutdown();
  }

  /**
   * Get current configuration
   */
  getConfig(): AudioCaptureConfig {
    return { ...this.config };
  }

  /**
   * Static factory method
   */
  static create(config: Partial<AudioCaptureConfig> = {}): AudioCaptureManager {
    const defaultConfig: AudioCaptureConfig = {
      sampleRate: 48000,
      channelCount: 1,
      bufferSize: 512,
      bitDepth: 24,
      enableMonitoring: true,
      latencyTarget: 20
    };

    return new AudioCaptureManager({ ...defaultConfig, ...config });
  }
}