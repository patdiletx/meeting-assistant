/**
 * Native Windows WASAPI integration for virtual audio device
 * Implements real WASAPI functionality for audio capture and rendering
 */
import { EventEmitter } from 'events';
export interface WASAPIConfig {
    sampleRate: number;
    channelCount: number;
    bufferSize: number;
    bitDepth: 16 | 24;
    deviceName: string;
}
export interface WASAPIDevice {
    deviceId: string;
    friendlyName: string;
    isDefaultDevice: boolean;
    state: 'active' | 'disabled' | 'notpresent';
    formatSupport: AudioFormat[];
}
export interface AudioFormat {
    sampleRate: number;
    channels: number;
    bitDepth: number;
    isFloat: boolean;
}
export interface WASAPISession {
    sessionId: string;
    audioClient: any;
    renderClient: any;
    captureClient: any;
    deviceEndpoint: any;
    mixFormat: AudioFormat;
    bufferFrameCount: number;
    isExclusive: boolean;
    isInitialized: boolean;
}
export declare class WindowsWASAPI extends EventEmitter {
    private config;
    private session;
    private isProcessing;
    private processingWorker;
    constructor(config: WASAPIConfig);
    /**
     * Initialize WASAPI audio system and enumerate devices
     */
    initialize(): Promise<void>;
    /**
     * Create WASAPI audio session for virtual device
     */
    createSession(mode?: 'shared' | 'exclusive'): Promise<WASAPISession>;
    /**
     * Start audio streaming
     */
    startStreaming(): Promise<void>;
    /**
     * Stop audio streaming
     */
    stopStreaming(): Promise<void>;
    /**
     * Process audio buffer in real-time
     */
    processAudio(inputBuffer: Float32Array, outputBuffer: Float32Array, frameCount: number): Promise<void>;
    /**
     * Shutdown WASAPI and cleanup resources
     */
    shutdown(): Promise<void>;
    private initializeCOM;
    private enumerateAudioDevices;
    private createVirtualDeviceEndpoint;
    private getDefaultAudioEndpoint;
    private createAudioClient;
    private initializeAudioClient;
    private getBufferSize;
    private getRenderClient;
    private getCaptureClient;
    private startAudioClient;
    private stopAudioClient;
    private createProcessingWorker;
    private getNextPacketSize;
    private getCaptureBuffer;
    private releaseCaptureBuffer;
    private getRenderBuffer;
    private releaseRenderBuffer;
    private copyAudioData;
    private destroySession;
    private cleanupCOM;
}
