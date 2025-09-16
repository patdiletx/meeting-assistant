/**
 * Audio device and processing type definitions
 * Based on AUDIO_PROCESSING.md specifications
 */

export interface AudioDeviceConfig {
  sampleRate: number;
  channelCount: number;
  bufferSize: number;
  bitDepth: 16 | 24;
}

export interface VirtualDeviceProperties {
  name: string;
  manufacturer: string;
  deviceId: string;
  sampleRates: number[];
  channelConfigs: AudioChannelConfig[];
  bufferSizes: number[];
  isDefault: boolean;
  isSystemDevice: boolean;
}

export interface AudioChannelConfig {
  channels: number;
  layout: 'mono' | 'stereo' | 'surround';
}

export interface DeviceInfo {
  id: string;
  name: string;
  manufacturer: string;
  sampleRate: number;
  channelCount: number;
  isVirtual: boolean;
  isActive: boolean;
}

export interface AudioMetrics {
  overallScore: number;
  signalToNoiseRatio: number;
  spectralClarity: number;
  temporalStability: number;
  distortionLevel: number;
  dynamicRange: number;
  voiceActivity: number;
}

export enum AudioProblem {
  MUTED_MICROPHONE = 'muted_mic',
  LOW_VOLUME = 'low_volume',
  CLIPPING = 'clipping',
  EXCESSIVE_NOISE = 'excessive_noise',
  PACKET_LOSS = 'packet_loss',
  ECHO_DETECTED = 'echo',
  DISTORTION = 'distortion',
  DEVICE_DISCONNECTED = 'device_disconnected'
}

export interface ProblemDetectionResult {
  problem: AudioProblem;
  severity: 'low' | 'medium' | 'high' | 'critical';
  confidence: number;
  suggestedAction: string;
  autoFixAvailable: boolean;
}

export interface AudioBuffer {
  data: Float32Array;
  sampleRate: number;
  channels: number;
  frameCount: number;
  timestamp: number;
}

export type AudioCallback = (inputBuffer: AudioBuffer, outputBuffer: AudioBuffer) => void;

export interface DeviceHandle {
  id: string;
  platform: 'windows' | 'macos' | 'linux';
  nativeHandle: any;
}

export interface PerformanceMetrics {
  cpuUsage: number;
  memoryUsage: number;
  audioLatency: number;
  qualityImprovement: number;
  processingStability: number;
  powerConsumption: number;
}

// Audio Capture related types

export interface AudioCaptureConfig extends AudioDeviceConfig {
  deviceId?: string;
  enableMonitoring?: boolean;
  latencyTarget?: number; // ms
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

export interface BufferEvent {
  buffer: Float32Array;
  index: number;
  timestamp: number;
}

// Input device enumeration types

export interface InputDeviceCapabilities {
  supportedSampleRates: number[];
  supportedChannelCounts: number[];
  supportedBufferSizes: number[];
  hasEchoCancellation: boolean;
  hasNoiseSuppression: boolean;
  hasAutoGainControl: boolean;
  maxLatency: number; // ms
  minLatency: number; // ms
}

export interface ExtendedDeviceInfo extends DeviceInfo {
  capabilities?: InputDeviceCapabilities;
  isDefault?: boolean;
  groupId?: string;
}

// Buffer Management Types (AUD-003)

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

export interface BufferManagementEvent {
  buffer: Float32Array;
  timestamp: number;
  index: number;
  channelCount: number;
}