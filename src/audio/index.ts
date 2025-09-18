/**
 * Audio module exports
 * Entry point for all audio-related functionality
 */

// Core classes
export { VirtualAudioDevice } from './VirtualAudioDevice';
export { AudioDeviceManager } from './AudioDeviceManager';
export { AudioCaptureManager } from './AudioCaptureManager';
export { AudioBufferManager } from './AudioBufferManager';
export { VolumeNormalizer } from './VolumeNormalizer';
export { NoiseGate } from './NoiseGate';
export { DynamicRangeCompressor } from './DynamicRangeCompressor';
export { NoiseReduction } from './NoiseReduction';
export { EchoCancellation } from './EchoCancellation';
export { PacketLossDetection } from './PacketLossDetection';
export { AudioQualityScoring } from './AudioQualityScoring';
export { TranscriptionService } from './TranscriptionService';
export { StreamingTranscriptionService } from './StreamingTranscriptionService';
export { TranscriptionManager } from './TranscriptionManager';

// Adaptive noise profiling (AI-006)
export { NoiseProfiler } from './adaptive/NoiseProfiler';
export { AdaptiveNoiseReduction } from './adaptive/AdaptiveNoiseReduction';

// Voice learning system (AI-007)
export { VoiceCharacteristicsLearner } from './learning/VoiceCharacteristicsLearner';
export { PersonalizedProfileManager } from './learning/PersonalizedProfileManager';
export { VoiceFeatureExtractor } from './learning/VoiceFeatureExtractor';
export { VoiceLearningIntegration } from './learning/VoiceLearningIntegration';

// Audio anomaly detection (AI-008)
export { AudioAnomalyDetector } from './AudioAnomalyDetector';

// Configuration managers
export { NoiseReductionConfigManager } from './config/NoiseReductionConfig';
export { EchoCancellationConfigManager } from './config/EchoCancellationConfig';
export { PacketLossConfigManager } from './config/PacketLossConfig';
export { DynamicRangeCompressionConfigManager } from './config/DynamicRangeCompressionConfig';
export { TranscriptionConfigManager } from './config/TranscriptionConfig';

// WebAssembly modules
export { RNNoiseWASMWrapper } from './wasm/rnnoise-wrapper';

// Platform-specific implementations
export { WindowsVirtualDevice } from './platform/WindowsVirtualDevice';
export { MacOSVirtualDevice } from './platform/MacOSVirtualDevice';
export { LinuxVirtualDevice } from './platform/LinuxVirtualDevice';

// Type definitions
export * from './types';

// Re-export platform type for convenience
export type { Platform } from './AudioDeviceManager';