/**
 * Audio Capture Demo
 * Demonstrates real-time microphone input capture functionality
 * For testing AUD-002 implementation
 */
import { DeviceInfo } from '../types';
export declare class AudioCaptureDemo {
    private captureManager;
    private deviceManager;
    private isRunning;
    private stats;
    constructor();
    /**
     * Initialize audio capture and device manager
     */
    initialize(): Promise<void>;
    /**
     * List available input devices
     */
    listInputDevices(): Promise<DeviceInfo[]>;
    /**
     * Test audio capture functionality
     */
    testCapture(deviceId?: string, durationMs?: number): Promise<boolean>;
    /**
     * Start real-time audio capture demo
     */
    startDemo(deviceId?: string): Promise<void>;
    /**
     * Stop audio capture demo
     */
    stopDemo(): Promise<void>;
    /**
     * Create virtual device and test integration
     */
    testVirtualDeviceIntegration(): Promise<void>;
    /**
     * Monitor performance metrics
     */
    monitorPerformance(durationMs?: number): Promise<void>;
    /**
     * Shutdown demo
     */
    shutdown(): Promise<void>;
    private handleAudioData;
    private handleCaptureError;
    private handleStreamEnd;
    private updateStats;
    private calculateRMS;
    private resetStats;
    private printStats;
    private printPerformanceMetrics;
}
export declare function runAudioCaptureDemo(): Promise<void>;
export default AudioCaptureDemo;
