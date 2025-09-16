"use strict";
/**
 * Cross-platform virtual audio device interface
 * Implements section 4.1 from AUDIO_PROCESSING.md
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.VirtualAudioDevice = void 0;
const events_1 = require("events");
class VirtualAudioDevice extends events_1.EventEmitter {
    constructor(config) {
        super();
        this.deviceHandle = null;
        this.isStreaming = false;
        this.audioCallback = null;
        this.config = config;
    }
    /**
     * Check if the device is currently active
     */
    isActive() {
        return this.isStreaming && this.deviceHandle !== null;
    }
    /**
     * Get current configuration
     */
    getConfig() {
        return { ...this.config };
    }
    /**
     * Update configuration (requires restart if streaming)
     */
    async updateConfig(newConfig) {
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
    getSupportedSampleRates() {
        return [16000, 22050, 32000, 44100, 48000];
    }
    /**
     * Get supported buffer sizes for this device
     */
    getSupportedBufferSizes() {
        return [128, 256, 512, 1024];
    }
    /**
     * Validate audio configuration
     */
    validateConfig(config) {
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
    convertAudioFormat(input, targetBitDepth) {
        // Float32 is normalized to [-1, 1], no conversion needed for internal processing
        return input;
    }
    /**
     * Create audio buffer object from raw data
     */
    createAudioBuffer(data, sampleRate, channels) {
        return {
            data,
            sampleRate,
            channels,
            frameCount: data.length / channels,
            timestamp: Date.now()
        };
    }
}
exports.VirtualAudioDevice = VirtualAudioDevice;
