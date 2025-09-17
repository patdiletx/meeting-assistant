/**
 * Unified Audio Device Manager
 * Provides centralized management for both physical and virtual audio devices
 * Implements SYS-004 device enumeration functionality
 */
import { EventEmitter } from 'events';
import { DeviceInfo, ExtendedDeviceInfo, AudioDeviceConfig, VirtualDeviceProperties } from './types';
import { VirtualAudioDevice } from './VirtualAudioDevice';
export interface DeviceManagerConfig {
    enableVirtualDevices: boolean;
    enableAutoDiscovery: boolean;
    discoveryInterval: number;
    defaultVirtualDeviceConfig: Partial<VirtualDeviceProperties>;
}
export interface AudioDeviceFilter {
    includeVirtual?: boolean;
    includePhysical?: boolean;
    manufacturer?: string;
    activeOnly?: boolean;
    sampleRateRange?: [number, number];
    channelCountRange?: [number, number];
}
export declare class DeviceManager extends EventEmitter {
    private config;
    private deviceRegistry;
    private discoveryInterval;
    private physicalDevices;
    private virtualDeviceInstances;
    constructor(config?: Partial<DeviceManagerConfig>);
    /**
     * Get all available audio devices (physical + virtual)
     */
    getAvailableDevices(filter?: AudioDeviceFilter): Promise<DeviceInfo[]>;
    /**
     * Get extended device information
     */
    getExtendedDeviceInfo(deviceId: string): Promise<ExtendedDeviceInfo | null>;
    /**
     * Create a new virtual audio device
     */
    createVirtualDevice(config: AudioDeviceConfig, properties?: Partial<VirtualDeviceProperties>): Promise<VirtualAudioDevice>;
    /**
     * Remove a virtual audio device
     */
    removeVirtualDevice(deviceId: string): Promise<void>;
    /**
     * Get a virtual device instance
     */
    getVirtualDevice(deviceId: string): VirtualAudioDevice | null;
    /**
     * Get all virtual device instances
     */
    getVirtualDevices(): VirtualAudioDevice[];
    /**
     * Select the default input device
     */
    setDefaultInputDevice(deviceId: string): Promise<void>;
    /**
     * Get all available microphones (input devices only)
     */
    getAvailableMicrophones(): Promise<DeviceInfo[]>;
    /**
     * Get the currently selected input device
     */
    getCurrentInputDevice(): Promise<DeviceInfo | null>;
    /**
     * Test device connectivity and capabilities
     */
    testDevice(deviceId: string): Promise<{
        isConnected: boolean;
        canCapture: boolean;
        latency: number;
        quality: string;
    }>;
    /**
     * Get devices grouped by type (physical/virtual)
     */
    getDevicesByType(): Promise<{
        physical: DeviceInfo[];
        virtual: DeviceInfo[];
    }>;
    /**
     * Refresh device list
     */
    refreshDevices(): Promise<void>;
    /**
     * Get device manager statistics
     */
    getStats(): {
        totalDevices: number;
        physicalDevices: number;
        virtualDevices: number;
        activeDevices: number;
        registryStats: any;
    };
    /**
     * Start automatic device discovery
     */
    startAutoDiscovery(): void;
    /**
     * Stop automatic device discovery
     */
    stopAutoDiscovery(): void;
    /**
     * Shutdown device manager
     */
    shutdown(): Promise<void>;
    private getPhysicalDevices;
    private discoverPhysicalDevices;
    private deviceChanged;
    private applyDeviceFilter;
    private getPhysicalDeviceCapabilities;
    private isDefaultDevice;
    private setSystemDefaultDevice;
    private testPhysicalDeviceConnection;
    private setWindowsDefaultDevice;
    private setMacOSDefaultDevice;
    private setLinuxDefaultDevice;
    private setupRegistryEventHandlers;
    private setupVirtualDeviceEventHandlers;
    /**
     * Create a singleton instance for global device management
     */
    private static instance;
    static getInstance(config?: Partial<DeviceManagerConfig>): DeviceManager;
    static resetInstance(): void;
}
