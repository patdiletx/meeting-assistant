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