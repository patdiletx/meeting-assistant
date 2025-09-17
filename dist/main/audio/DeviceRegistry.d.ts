/**
 * Virtual Audio Device Registry
 * Implements OS-level virtual device registration and management
 * Based on AUDIO_PROCESSING.md section 4.2
 */
import { EventEmitter } from 'events';
import { VirtualDeviceProperties, DeviceInfo, ExtendedDeviceInfo, DeviceHandle } from './types';
export interface DeviceRegistryConfig {
    enableOSRegistration: boolean;
    autoCleanup: boolean;
    defaultProperties: Partial<VirtualDeviceProperties>;
}
export interface RegisteredDevice {
    properties: VirtualDeviceProperties;
    handle: DeviceHandle | null;
    isRegistered: boolean;
    registeredAt: number;
    lastAccess: number;
    osRegistrationId?: string;
}
export declare class DeviceRegistry extends EventEmitter {
    private devices;
    private config;
    private cleanupInterval;
    constructor(config?: Partial<DeviceRegistryConfig>);
    /**
     * Register a virtual audio device with the OS
     */
    registerDevice(properties: Partial<VirtualDeviceProperties>): Promise<string>;
    /**
     * Unregister a virtual audio device
     */
    unregisterDevice(deviceId: string): Promise<void>;
    /**
     * Update device properties
     */
    updateDeviceProperties(deviceId: string, properties: Partial<VirtualDeviceProperties>): Promise<void>;
    /**
     * Get registered device information
     */
    getDevice(deviceId: string): RegisteredDevice | null;
    /**
     * List all registered devices
     */
    getRegisteredDevices(): DeviceInfo[];
    /**
     * Get extended device information including capabilities
     */
    getExtendedDeviceInfo(deviceId: string): ExtendedDeviceInfo | null;
    /**
     * Associate a device handle with a registered device
     */
    setDeviceHandle(deviceId: string, handle: DeviceHandle): void;
    /**
     * Remove device handle
     */
    clearDeviceHandle(deviceId: string): void;
    /**
     * Check if a device is currently active
     */
    isDeviceActive(deviceId: string): boolean;
    /**
     * Select a device for use (convenience method)
     */
    selectDevice(deviceId: string): Promise<RegisteredDevice>;
    /**
     * Filter devices by criteria
     */
    filterDevices(criteria: {
        isActive?: boolean;
        manufacturer?: string;
        sampleRateMin?: number;
        channelCountMin?: number;
    }): RegisteredDevice[];
    /**
     * Get available devices for selection
     */
    getAvailableDevicesForSelection(): DeviceInfo[];
    /**
     * Get device statistics
     */
    getRegistryStats(): {
        totalDevices: number;
        activeDevices: number;
        registeredDevices: number;
        oldestDevice: number;
        newestDevice: number;
    };
    /**
     * Shutdown and cleanup all devices
     */
    shutdown(): Promise<void>;
    private generateDeviceId;
    private performOSRegistration;
    private performOSUnregistration;
    private performWindowsRegistration;
    private performMacOSRegistration;
    private performLinuxRegistration;
    private performWindowsUnregistration;
    private performMacOSUnregistration;
    private performLinuxUnregistration;
    private updateOSRegistration;
    private needsOSUpdate;
    private performCleanup;
    /**
     * Create a singleton instance for global device registry
     */
    private static instance;
    static getInstance(config?: Partial<DeviceRegistryConfig>): DeviceRegistry;
    static resetInstance(): void;
}
