/**
 * Cross-platform virtual audio device interface
 * Implements section 4.1 from AUDIO_PROCESSING.md
 */
import { EventEmitter } from 'events';
import { AudioDeviceConfig, VirtualDeviceProperties, DeviceInfo, AudioCallback, DeviceHandle, AudioBuffer } from './types';
export declare abstract class VirtualAudioDevice extends EventEmitter {
    protected config: AudioDeviceConfig;
    protected deviceHandle: DeviceHandle | null;
    protected isStreaming: boolean;
    protected audioCallback: AudioCallback | null;
    constructor(config: AudioDeviceConfig);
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
    abstract processAudioBuffer(inputBuffer: Float32Array, outputBuffer: Float32Array, frameCount: number): Promise<void>;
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
    isActive(): boolean;
    /**
     * Get current configuration
     */
    getConfig(): AudioDeviceConfig;
    /**
     * Update configuration (requires restart if streaming)
     */
    updateConfig(newConfig: Partial<AudioDeviceConfig>): Promise<void>;
    /**
     * Get supported sample rates for this device
     */
    getSupportedSampleRates(): number[];
    /**
     * Get supported buffer sizes for this device
     */
    getSupportedBufferSizes(): number[];
    /**
     * Validate audio configuration
     */
    protected validateConfig(config: AudioDeviceConfig): void;
    /**
     * Convert audio format between different bit depths
     */
    protected convertAudioFormat(input: Float32Array, targetBitDepth: 16 | 24): Float32Array;
    /**
     * Create audio buffer object from raw data
     */
    protected createAudioBuffer(data: Float32Array, sampleRate: number, channels: number): AudioBuffer;
}
