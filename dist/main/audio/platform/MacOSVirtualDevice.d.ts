/**
 * macOS Virtual Audio Device Implementation
 * Uses Core Audio + Audio Unit framework
 * Based on AUDIO_PROCESSING.md section 4.1
 */
import { VirtualAudioDevice } from '../VirtualAudioDevice';
import { AudioDeviceConfig, VirtualDeviceProperties, DeviceInfo, AudioCallback, DeviceHandle } from '../types';
import { CaptureSession } from '../AudioCaptureManager';
export declare class MacOSVirtualDevice extends VirtualAudioDevice {
    private session;
    private processingTimer;
    private deviceProperties;
    private audioBuffers;
    private captureManager;
    private captureSession;
    constructor(config: AudioDeviceConfig);
    initialize(): Promise<DeviceHandle>;
    startStreaming(callback: AudioCallback): Promise<void>;
    stopStreaming(): Promise<void>;
    processAudioBuffer(inputBuffer: Float32Array, outputBuffer: Float32Array, frameCount: number): Promise<void>;
    shutdown(): Promise<void>;
    getDeviceInfo(): DeviceInfo;
    setDeviceProperties(properties: Partial<VirtualDeviceProperties>): void;
    private requestMicrophonePermissions;
    private createCoreAudioSession;
    private destroyCoreAudioSession;
    private registerVirtualDevice;
    private unregisterVirtualDevice;
    private startCoreAudioStreaming;
    private stopCoreAudioStreaming;
    private createAudioStreamFormat;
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
     * Static method to get available input devices on macOS
     */
    static getAvailableInputDevices(): Promise<DeviceInfo[]>;
}
