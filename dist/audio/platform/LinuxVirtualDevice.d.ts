/**
 * Linux Virtual Audio Device Implementation
 * Uses ALSA + PulseAudio virtual sink/source
 * Based on AUDIO_PROCESSING.md section 4.1
 */
import { VirtualAudioDevice } from '../VirtualAudioDevice';
import { AudioDeviceConfig, VirtualDeviceProperties, DeviceInfo, AudioCallback, DeviceHandle } from '../types';
import { CaptureSession } from '../AudioCaptureManager';
export declare class LinuxVirtualDevice extends VirtualAudioDevice {
    private session;
    private processingTimer;
    private deviceProperties;
    private usePulseAudio;
    private useJack;
    private captureManager;
    private captureSession;
    private deviceRegistry;
    private registeredDeviceId;
    constructor(config: AudioDeviceConfig);
    initialize(): Promise<DeviceHandle>;
    startStreaming(callback: AudioCallback): Promise<void>;
    stopStreaming(): Promise<void>;
    processAudioBuffer(inputBuffer: Float32Array, outputBuffer: Float32Array, frameCount: number): Promise<void>;
    shutdown(): Promise<void>;
    getDeviceInfo(): DeviceInfo;
    setDeviceProperties(properties: Partial<VirtualDeviceProperties>): void;
    private detectAudioSystem;
    private createLinuxAudioSession;
    private destroyLinuxAudioSession;
    private registerVirtualDevice;
    private unregisterVirtualDevice;
    private createPulseAudioVirtualDevice;
    private removePulseAudioVirtualDevice;
    private createAlsaVirtualDevice;
    private removeAlsaVirtualDevice;
    private startPulseAudioStreaming;
    private stopPulseAudioStreaming;
    private startAlsaStreaming;
    private stopAlsaStreaming;
    private processAudioLoop;
    private initializeCaptureManager;
    /**
     * Get capture session information
     */
    getCaptureSession(): CaptureSession | null;
    /**
     * Get available input devices for capture
     */
    getAvailableInputDevices(): Promise<DeviceInfo[]>;
    /**
     * Static method to get available input devices on Linux
     */
    static getAvailableInputDevices(): Promise<DeviceInfo[]>;
    /**
     * Check if PulseAudio is available
     */
    static isPulseAudioAvailable(): boolean;
    /**
     * Check if JACK is available
     */
    static isJackAvailable(): boolean;
}
