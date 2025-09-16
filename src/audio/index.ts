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

// Platform-specific implementations
export { WindowsVirtualDevice } from './platform/WindowsVirtualDevice';
export { MacOSVirtualDevice } from './platform/MacOSVirtualDevice';
export { LinuxVirtualDevice } from './platform/LinuxVirtualDevice';

// Type definitions
export * from './types';

// Re-export platform type for convenience
export type { Platform } from './AudioDeviceManager';