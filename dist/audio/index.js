"use strict";
/**
 * Audio module exports
 * Entry point for all audio-related functionality
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LinuxVirtualDevice = exports.MacOSVirtualDevice = exports.WindowsVirtualDevice = exports.RNNoiseWASMWrapper = exports.TranscriptionConfigManager = exports.DynamicRangeCompressionConfigManager = exports.PacketLossConfigManager = exports.EchoCancellationConfigManager = exports.NoiseReductionConfigManager = exports.TranscriptionManager = exports.StreamingTranscriptionService = exports.TranscriptionService = exports.AudioQualityScoring = exports.PacketLossDetection = exports.EchoCancellation = exports.NoiseReduction = exports.DynamicRangeCompressor = exports.NoiseGate = exports.VolumeNormalizer = exports.AudioBufferManager = exports.AudioCaptureManager = exports.AudioDeviceManager = exports.VirtualAudioDevice = void 0;
// Core classes
var VirtualAudioDevice_1 = require("./VirtualAudioDevice");
Object.defineProperty(exports, "VirtualAudioDevice", { enumerable: true, get: function () { return VirtualAudioDevice_1.VirtualAudioDevice; } });
var AudioDeviceManager_1 = require("./AudioDeviceManager");
Object.defineProperty(exports, "AudioDeviceManager", { enumerable: true, get: function () { return AudioDeviceManager_1.AudioDeviceManager; } });
var AudioCaptureManager_1 = require("./AudioCaptureManager");
Object.defineProperty(exports, "AudioCaptureManager", { enumerable: true, get: function () { return AudioCaptureManager_1.AudioCaptureManager; } });
var AudioBufferManager_1 = require("./AudioBufferManager");
Object.defineProperty(exports, "AudioBufferManager", { enumerable: true, get: function () { return AudioBufferManager_1.AudioBufferManager; } });
var VolumeNormalizer_1 = require("./VolumeNormalizer");
Object.defineProperty(exports, "VolumeNormalizer", { enumerable: true, get: function () { return VolumeNormalizer_1.VolumeNormalizer; } });
var NoiseGate_1 = require("./NoiseGate");
Object.defineProperty(exports, "NoiseGate", { enumerable: true, get: function () { return NoiseGate_1.NoiseGate; } });
var DynamicRangeCompressor_1 = require("./DynamicRangeCompressor");
Object.defineProperty(exports, "DynamicRangeCompressor", { enumerable: true, get: function () { return DynamicRangeCompressor_1.DynamicRangeCompressor; } });
var NoiseReduction_1 = require("./NoiseReduction");
Object.defineProperty(exports, "NoiseReduction", { enumerable: true, get: function () { return NoiseReduction_1.NoiseReduction; } });
var EchoCancellation_1 = require("./EchoCancellation");
Object.defineProperty(exports, "EchoCancellation", { enumerable: true, get: function () { return EchoCancellation_1.EchoCancellation; } });
var PacketLossDetection_1 = require("./PacketLossDetection");
Object.defineProperty(exports, "PacketLossDetection", { enumerable: true, get: function () { return PacketLossDetection_1.PacketLossDetection; } });
var AudioQualityScoring_1 = require("./AudioQualityScoring");
Object.defineProperty(exports, "AudioQualityScoring", { enumerable: true, get: function () { return AudioQualityScoring_1.AudioQualityScoring; } });
var TranscriptionService_1 = require("./TranscriptionService");
Object.defineProperty(exports, "TranscriptionService", { enumerable: true, get: function () { return TranscriptionService_1.TranscriptionService; } });
var StreamingTranscriptionService_1 = require("./StreamingTranscriptionService");
Object.defineProperty(exports, "StreamingTranscriptionService", { enumerable: true, get: function () { return StreamingTranscriptionService_1.StreamingTranscriptionService; } });
var TranscriptionManager_1 = require("./TranscriptionManager");
Object.defineProperty(exports, "TranscriptionManager", { enumerable: true, get: function () { return TranscriptionManager_1.TranscriptionManager; } });
// Configuration managers
var NoiseReductionConfig_1 = require("./config/NoiseReductionConfig");
Object.defineProperty(exports, "NoiseReductionConfigManager", { enumerable: true, get: function () { return NoiseReductionConfig_1.NoiseReductionConfigManager; } });
var EchoCancellationConfig_1 = require("./config/EchoCancellationConfig");
Object.defineProperty(exports, "EchoCancellationConfigManager", { enumerable: true, get: function () { return EchoCancellationConfig_1.EchoCancellationConfigManager; } });
var PacketLossConfig_1 = require("./config/PacketLossConfig");
Object.defineProperty(exports, "PacketLossConfigManager", { enumerable: true, get: function () { return PacketLossConfig_1.PacketLossConfigManager; } });
var DynamicRangeCompressionConfig_1 = require("./config/DynamicRangeCompressionConfig");
Object.defineProperty(exports, "DynamicRangeCompressionConfigManager", { enumerable: true, get: function () { return DynamicRangeCompressionConfig_1.DynamicRangeCompressionConfigManager; } });
var TranscriptionConfig_1 = require("./config/TranscriptionConfig");
Object.defineProperty(exports, "TranscriptionConfigManager", { enumerable: true, get: function () { return TranscriptionConfig_1.TranscriptionConfigManager; } });
// WebAssembly modules
var rnnoise_wrapper_1 = require("./wasm/rnnoise-wrapper");
Object.defineProperty(exports, "RNNoiseWASMWrapper", { enumerable: true, get: function () { return rnnoise_wrapper_1.RNNoiseWASMWrapper; } });
// Platform-specific implementations
var WindowsVirtualDevice_1 = require("./platform/WindowsVirtualDevice");
Object.defineProperty(exports, "WindowsVirtualDevice", { enumerable: true, get: function () { return WindowsVirtualDevice_1.WindowsVirtualDevice; } });
var MacOSVirtualDevice_1 = require("./platform/MacOSVirtualDevice");
Object.defineProperty(exports, "MacOSVirtualDevice", { enumerable: true, get: function () { return MacOSVirtualDevice_1.MacOSVirtualDevice; } });
var LinuxVirtualDevice_1 = require("./platform/LinuxVirtualDevice");
Object.defineProperty(exports, "LinuxVirtualDevice", { enumerable: true, get: function () { return LinuxVirtualDevice_1.LinuxVirtualDevice; } });
// Type definitions
__exportStar(require("./types"), exports);
