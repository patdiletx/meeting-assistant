/**
 * Windows Virtual Audio Device Implementation
 * Uses WASAPI (Windows Audio Session API) approach
 * Based on AUDIO_PROCESSING.md section 4.1
 */
import { VirtualAudioDevice } from '../VirtualAudioDevice';
import { AudioDeviceConfig, VirtualDeviceProperties, DeviceInfo, ExtendedDeviceInfo, AudioCallback, DeviceHandle } from '../types';
import { CaptureSession } from '../AudioCaptureManager';
export declare class WindowsVirtualDevice extends VirtualAudioDevice {
    private wasapi;
    private session;
    private processingInterval;
    private deviceProperties;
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
    private requestMicrophonePermissions;
    private setupWASAPIEventHandlers;
    private initializeCaptureManager;
    private processAudioLoop;
    /**
     * Get capture session information
     */
    getCaptureSession(): CaptureSession | null;
    /**
     * Get available input devices for capture
     */
    getAvailableInputDevices(): Promise<DeviceInfo[]>;
    /**
     * Static method to get available input devices on Windows
     */
    static getAvailableInputDevices(): Promise<DeviceInfo[]>;
    /**
     * Get extended device information for all available devices
     */
    static getExtendedDeviceInfo(): Promise<ExtendedDeviceInfo[]>;
}
