/**
 * Cross-platform Audio Device Manager
 * Factory and management interface for virtual audio devices
 * Based on AUDIO_PROCESSING.md specifications
 */
import { EventEmitter } from 'events';
import { AudioDeviceConfig, VirtualDeviceProperties, DeviceInfo, AudioCallback, DeviceHandle, PerformanceMetrics } from './types';
export type Platform = 'windows' | 'macos' | 'linux';
export interface AudioDeviceManagerConfig {
    platform?: Platform;
    defaultConfig: AudioDeviceConfig;
    enablePerformanceMonitoring?: boolean;
}
export declare class AudioDeviceManager extends EventEmitter {
    private config;
    private currentDevice;
    private platform;
    private performanceMonitorInstance;
    constructor(config: AudioDeviceManagerConfig);
    /**
     * Create and initialize a virtual audio device
     */
    createVirtualDevice(config?: Partial<AudioDeviceConfig>): Promise<DeviceHandle>;
    /**
     * Start audio streaming with processing callback
     */
    startStreaming(callback: AudioCallback): Promise<void>;
    /**
     * Stop audio streaming
     */
    stopStreaming(): Promise<void>;
    /**
     * Shutdown and cleanup virtual device
     */
    shutdown(): Promise<void>;
    /**
     * Get current device information
     */
    getDeviceInfo(): DeviceInfo | null;
    /**
     * Update device configuration
     */
    updateDeviceConfig(config: Partial<AudioDeviceConfig>): Promise<void>;
    /**
     * Set device properties
     */
    setDeviceProperties(properties: Partial<VirtualDeviceProperties>): void;
    /**
     * Get current performance metrics
     */
    getPerformanceMetrics(): PerformanceMetrics;
    /**
     * Check if device is currently streaming
     */
    isStreaming(): boolean;
    /**
     * Get current platform
     */
    getPlatform(): Platform;
    /**
     * Get supported sample rates for current platform
     */
    getSupportedSampleRates(): number[];
    /**
     * Get supported buffer sizes for current platform
     */
    getSupportedBufferSizes(): number[];
    /**
     * Test audio device functionality
     */
    testDevice(): Promise<boolean>;
    private detectPlatform;
    private createPlatformDevice;
    private setupEventForwarding;
    /**
     * Get detailed performance metrics
     */
    getDetailedPerformanceMetrics(): import("./PerformanceMonitor").DetailedPerformanceMetrics | null;
    /**
     * Get performance history
     */
    getPerformanceHistory(): import('./PerformanceMonitor').PerformanceHistory | null;
    /**
     * Reset performance counters
     */
    resetPerformanceCounters(): void;
    /**
     * Report buffer underrun to performance monitor
     */
    reportBufferUnderrun(): void;
    /**
     * Report buffer overrun to performance monitor
     */
    reportBufferOverrun(): void;
    /**
     * Report dropped frame to performance monitor
     */
    reportDroppedFrame(): void;
    /**
     * Setup performance monitor event forwarding
     */
    private setupPerformanceMonitorEvents;
    /**
     * Static factory method for easy instantiation
     */
    static create(config?: Partial<AudioDeviceManagerConfig>): AudioDeviceManager;
    /**
     * Get available input devices for the current platform
     */
    static getAvailableInputDevices(): Promise<DeviceInfo[]>;
}
