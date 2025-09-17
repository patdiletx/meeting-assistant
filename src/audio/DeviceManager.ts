/**
 * Unified Audio Device Manager
 * Provides centralized management for both physical and virtual audio devices
 * Implements SYS-004 device enumeration functionality
 */

import { EventEmitter } from 'events';
import {
  DeviceInfo,
  ExtendedDeviceInfo,
  AudioDeviceConfig,
  VirtualDeviceProperties
} from './types';
import { DeviceRegistry } from './DeviceRegistry';
import { WindowsVirtualDevice } from './platform/WindowsVirtualDevice';
import { MacOSVirtualDevice } from './platform/MacOSVirtualDevice';
import { LinuxVirtualDevice } from './platform/LinuxVirtualDevice';
import { VirtualAudioDevice } from './VirtualAudioDevice';

export interface DeviceManagerConfig {
  enableVirtualDevices: boolean;
  enableAutoDiscovery: boolean;
  discoveryInterval: number; // ms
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

export class DeviceManager extends EventEmitter {
  private config: DeviceManagerConfig;
  private deviceRegistry: DeviceRegistry;
  private discoveryInterval: NodeJS.Timeout | null = null;
  private physicalDevices: Map<string, DeviceInfo> = new Map();
  private virtualDeviceInstances: Map<string, VirtualAudioDevice> = new Map();

  constructor(config: Partial<DeviceManagerConfig> = {}) {
    super();

    this.config = {
      enableVirtualDevices: true,
      enableAutoDiscovery: true,
      discoveryInterval: 5000, // 5 seconds
      defaultVirtualDeviceConfig: {
        name: 'OyemeBien Microphone',
        manufacturer: 'OyemeBien',
        isDefault: false,
        isSystemDevice: false
      },
      ...config
    };

    this.deviceRegistry = DeviceRegistry.getInstance();

    // Set up device registry event forwarding
    this.setupRegistryEventHandlers();

    // Start auto-discovery if enabled
    if (this.config.enableAutoDiscovery) {
      this.startAutoDiscovery();
    }
  }

  /**
   * Get all available audio devices (physical + virtual)
   */
  async getAvailableDevices(filter?: AudioDeviceFilter): Promise<DeviceInfo[]> {
    const devices: DeviceInfo[] = [];

    // Get physical devices if requested
    if (!filter || filter.includePhysical !== false) {
      const physicalDevices = await this.getPhysicalDevices();
      devices.push(...physicalDevices);
    }

    // Get virtual devices if requested
    if (!filter || filter.includeVirtual !== false) {
      const virtualDevices = this.deviceRegistry.getRegisteredDevices();
      devices.push(...virtualDevices);
    }

    // Apply filtering
    return this.applyDeviceFilter(devices, filter);
  }

  /**
   * Get extended device information
   */
  async getExtendedDeviceInfo(deviceId: string): Promise<ExtendedDeviceInfo | null> {
    // Check if it's a virtual device first
    const virtualInfo = this.deviceRegistry.getExtendedDeviceInfo(deviceId);
    if (virtualInfo) {
      return virtualInfo;
    }

    // Check physical devices
    const physicalDevice = this.physicalDevices.get(deviceId);
    if (physicalDevice) {
      return {
        ...physicalDevice,
        capabilities: await this.getPhysicalDeviceCapabilities(deviceId),
        isDefault: await this.isDefaultDevice(deviceId),
        groupId: `physical-group-${deviceId}`
      };
    }

    return null;
  }

  /**
   * Create a new virtual audio device
   */
  async createVirtualDevice(
    config: AudioDeviceConfig,
    properties?: Partial<VirtualDeviceProperties>
  ): Promise<VirtualAudioDevice> {
    if (!this.config.enableVirtualDevices) {
      throw new Error('Virtual devices are disabled');
    }

    const deviceProperties: Partial<VirtualDeviceProperties> = {
      ...this.config.defaultVirtualDeviceConfig,
      ...properties
    };

    // Create platform-specific virtual device
    const platform = process.platform;
    let virtualDevice: VirtualAudioDevice;

    switch (platform) {
      case 'win32':
        virtualDevice = new WindowsVirtualDevice(config);
        break;
      case 'darwin':
        virtualDevice = new MacOSVirtualDevice(config);
        break;
      case 'linux':
        virtualDevice = new LinuxVirtualDevice(config);
        break;
      default:
        throw new Error(`Unsupported platform: ${platform}`);
    }

    // Set device properties
    if (properties) {
      virtualDevice.setDeviceProperties(deviceProperties as VirtualDeviceProperties);
    }

    // Initialize the virtual device
    const deviceHandle = await virtualDevice.initialize();

    // Store instance for management
    this.virtualDeviceInstances.set(deviceHandle.id, virtualDevice);

    // Set up event forwarding
    this.setupVirtualDeviceEventHandlers(virtualDevice);

    this.emit('virtual-device-created', {
      deviceId: deviceHandle.id,
      device: virtualDevice
    });

    return virtualDevice;
  }

  /**
   * Remove a virtual audio device
   */
  async removeVirtualDevice(deviceId: string): Promise<void> {
    const virtualDevice = this.virtualDeviceInstances.get(deviceId);
    if (!virtualDevice) {
      throw new Error(`Virtual device not found: ${deviceId}`);
    }

    // Shutdown the device
    await virtualDevice.shutdown();

    // Remove from instances
    this.virtualDeviceInstances.delete(deviceId);

    this.emit('virtual-device-removed', { deviceId });
  }

  /**
   * Get a virtual device instance
   */
  getVirtualDevice(deviceId: string): VirtualAudioDevice | null {
    return this.virtualDeviceInstances.get(deviceId) || null;
  }

  /**
   * Get all virtual device instances
   */
  getVirtualDevices(): VirtualAudioDevice[] {
    return Array.from(this.virtualDeviceInstances.values());
  }

  /**
   * Select the default input device
   */
  async setDefaultInputDevice(deviceId: string): Promise<void> {
    const device = await this.getExtendedDeviceInfo(deviceId);
    if (!device) {
      throw new Error(`Device not found: ${deviceId}`);
    }

    if (device.isVirtual) {
      // Update virtual device properties
      await this.deviceRegistry.updateDeviceProperties(deviceId, {
        isDefault: true
      });
    } else {
      // Set system default for physical device
      await this.setSystemDefaultDevice(deviceId);
    }

    this.emit('default-device-changed', { deviceId, device });
  }

  /**
   * Get all available microphones (input devices only)
   */
  async getAvailableMicrophones(): Promise<DeviceInfo[]> {
    return this.getAvailableDevices({
      includePhysical: true,
      includeVirtual: false
    });
  }

  /**
   * Get the currently selected input device
   */
  async getCurrentInputDevice(): Promise<DeviceInfo | null> {
    const devices = await this.getAvailableDevices();
    return devices.find(device => device.id === 'default-input') || null;
  }

  /**
   * Test device connectivity and capabilities
   */
  async testDevice(deviceId: string): Promise<{
    isConnected: boolean;
    canCapture: boolean;
    latency: number;
    quality: string;
  }> {
    const device = await this.getExtendedDeviceInfo(deviceId);
    if (!device) {
      throw new Error(`Device not found: ${deviceId}`);
    }

    // Basic connectivity test
    const isConnected = device.isVirtual ? true : await this.testPhysicalDeviceConnection(deviceId);

    return {
      isConnected,
      canCapture: isConnected,
      latency: device.capabilities?.minLatency || 20,
      quality: isConnected ? 'good' : 'poor'
    };
  }

  /**
   * Get devices grouped by type (physical/virtual)
   */
  async getDevicesByType(): Promise<{
    physical: DeviceInfo[];
    virtual: DeviceInfo[];
  }> {
    const [physical, virtual] = await Promise.all([
      this.getAvailableDevices({ includeVirtual: false }),
      this.getAvailableDevices({ includePhysical: false })
    ]);

    return { physical, virtual };
  }

  /**
   * Refresh device list
   */
  async refreshDevices(): Promise<void> {
    await this.discoverPhysicalDevices();
    this.emit('devices-refreshed');
  }

  /**
   * Get device manager statistics
   */
  getStats(): {
    totalDevices: number;
    physicalDevices: number;
    virtualDevices: number;
    activeDevices: number;
    registryStats: any;
  } {
    const virtualDevices = this.deviceRegistry.getRegisteredDevices();
    const activeVirtualDevices = virtualDevices.filter(d => d.isActive).length;
    const activePhysicalDevices = Array.from(this.physicalDevices.values())
      .filter(d => d.isActive).length;

    return {
      totalDevices: this.physicalDevices.size + virtualDevices.length,
      physicalDevices: this.physicalDevices.size,
      virtualDevices: virtualDevices.length,
      activeDevices: activeVirtualDevices + activePhysicalDevices,
      registryStats: this.deviceRegistry.getRegistryStats()
    };
  }

  /**
   * Start automatic device discovery
   */
  startAutoDiscovery(): void {
    if (this.discoveryInterval) {
      return; // Already running
    }

    this.discoveryInterval = setInterval(async () => {
      try {
        await this.discoverPhysicalDevices();
      } catch (error) {
        this.emit('discovery-error', error);
      }
    }, this.config.discoveryInterval);

    // Initial discovery
    this.discoverPhysicalDevices().catch(error => {
      this.emit('discovery-error', error);
    });
  }

  /**
   * Stop automatic device discovery
   */
  stopAutoDiscovery(): void {
    if (this.discoveryInterval) {
      clearInterval(this.discoveryInterval);
      this.discoveryInterval = null;
    }
  }

  /**
   * Shutdown device manager
   */
  async shutdown(): Promise<void> {
    // Stop auto-discovery
    this.stopAutoDiscovery();

    // Shutdown all virtual devices
    const shutdownPromises = Array.from(this.virtualDeviceInstances.values())
      .map(device => device.shutdown());

    await Promise.all(shutdownPromises);

    this.virtualDeviceInstances.clear();
    this.physicalDevices.clear();

    this.emit('device-manager-shutdown');
  }

  // Private implementation methods

  private async getPhysicalDevices(): Promise<DeviceInfo[]> {
    const platform = process.platform;

    switch (platform) {
      case 'win32':
        return await WindowsVirtualDevice.getAvailableInputDevices();
      case 'darwin':
        return await MacOSVirtualDevice.getAvailableInputDevices();
      case 'linux':
        return await LinuxVirtualDevice.getAvailableInputDevices();
      default:
        return [];
    }
  }

  private async discoverPhysicalDevices(): Promise<void> {
    try {
      const devices = await this.getPhysicalDevices();
      const previousDeviceIds = new Set(this.physicalDevices.keys());
      const currentDeviceIds = new Set<string>();

      // Update physical devices map
      for (const device of devices) {
        if (!device.isVirtual) {
          currentDeviceIds.add(device.id);
          const existingDevice = this.physicalDevices.get(device.id);

          if (!existingDevice) {
            // New device discovered
            this.physicalDevices.set(device.id, device);
            this.emit('physical-device-added', device);
          } else if (this.deviceChanged(existingDevice, device)) {
            // Device properties changed
            this.physicalDevices.set(device.id, device);
            this.emit('physical-device-changed', device);
          }
        }
      }

      // Check for removed devices
      for (const deviceId of previousDeviceIds) {
        if (!currentDeviceIds.has(deviceId)) {
          const removedDevice = this.physicalDevices.get(deviceId);
          this.physicalDevices.delete(deviceId);
          this.emit('physical-device-removed', removedDevice);
        }
      }

    } catch (error) {
      this.emit('discovery-error', error);
    }
  }

  private deviceChanged(oldDevice: DeviceInfo, newDevice: DeviceInfo): boolean {
    return (
      oldDevice.name !== newDevice.name ||
      oldDevice.isActive !== newDevice.isActive ||
      oldDevice.sampleRate !== newDevice.sampleRate ||
      oldDevice.channelCount !== newDevice.channelCount
    );
  }

  private applyDeviceFilter(devices: DeviceInfo[], filter?: AudioDeviceFilter): DeviceInfo[] {
    if (!filter) {
      return devices;
    }

    return devices.filter(device => {
      // Filter by manufacturer
      if (filter.manufacturer && device.manufacturer !== filter.manufacturer) {
        return false;
      }

      // Filter by active state
      if (filter.activeOnly && !device.isActive) {
        return false;
      }

      // Filter by sample rate range
      if (filter.sampleRateRange) {
        const [minRate, maxRate] = filter.sampleRateRange;
        if (device.sampleRate < minRate || device.sampleRate > maxRate) {
          return false;
        }
      }

      // Filter by channel count range
      if (filter.channelCountRange) {
        const [minChannels, maxChannels] = filter.channelCountRange;
        if (device.channelCount < minChannels || device.channelCount > maxChannels) {
          return false;
        }
      }

      return true;
    });
  }

  private async getPhysicalDeviceCapabilities(deviceId: string): Promise<any> {
    // Placeholder for physical device capability detection
    return {
      supportedSampleRates: [16000, 22050, 32000, 44100, 48000],
      supportedChannelCounts: [1, 2],
      supportedBufferSizes: [128, 256, 512, 1024],
      hasEchoCancellation: false,
      hasNoiseSuppression: false,
      hasAutoGainControl: false,
      maxLatency: 100,
      minLatency: 10
    };
  }

  private async isDefaultDevice(deviceId: string): Promise<boolean> {
    // Placeholder for system default device detection
    return deviceId === 'default-input';
  }

  private async setSystemDefaultDevice(deviceId: string): Promise<void> {
    // Platform-specific implementation would go here
    const platform = process.platform;

    switch (platform) {
      case 'win32':
        await this.setWindowsDefaultDevice(deviceId);
        break;
      case 'darwin':
        await this.setMacOSDefaultDevice(deviceId);
        break;
      case 'linux':
        await this.setLinuxDefaultDevice(deviceId);
        break;
      default:
        throw new Error(`Unsupported platform: ${platform}`);
    }
  }

  private async testPhysicalDeviceConnection(deviceId: string): Promise<boolean> {
    try {
      // Try to access the device briefly to test connectivity
      const device = this.physicalDevices.get(deviceId);
      return device ? device.isActive : false;
    } catch (error) {
      return false;
    }
  }

  private async setWindowsDefaultDevice(deviceId: string): Promise<void> {
    // Windows-specific default device setting
    // This would use Windows APIs to set the default audio device
  }

  private async setMacOSDefaultDevice(deviceId: string): Promise<void> {
    // macOS-specific default device setting
    // This would use Core Audio APIs
  }

  private async setLinuxDefaultDevice(deviceId: string): Promise<void> {
    // Linux-specific default device setting
    // This would use PulseAudio or ALSA commands
  }

  private setupRegistryEventHandlers(): void {
    this.deviceRegistry.on('device-registered', (event) => {
      this.emit('virtual-device-registered', event);
    });

    this.deviceRegistry.on('device-unregistered', (event) => {
      this.emit('virtual-device-unregistered', event);
    });

    this.deviceRegistry.on('device-properties-updated', (event) => {
      this.emit('virtual-device-properties-updated', event);
    });

    this.deviceRegistry.on('registration-error', (event) => {
      this.emit('virtual-device-error', event);
    });
  }

  private setupVirtualDeviceEventHandlers(device: VirtualAudioDevice): void {
    device.on('device-initialized', (handle) => {
      this.emit('virtual-device-initialized', { device, handle });
    });

    device.on('device-shutdown', () => {
      this.emit('virtual-device-shutdown', { device });
    });

    device.on('streaming-started', () => {
      this.emit('virtual-device-streaming-started', { device });
    });

    device.on('streaming-stopped', () => {
      this.emit('virtual-device-streaming-stopped', { device });
    });

    device.on('device-error', (error) => {
      this.emit('virtual-device-error', { device, error });
    });
  }

  /**
   * Create a singleton instance for global device management
   */
  private static instance: DeviceManager | null = null;

  static getInstance(config?: Partial<DeviceManagerConfig>): DeviceManager {
    if (!DeviceManager.instance) {
      DeviceManager.instance = new DeviceManager(config);
    }
    return DeviceManager.instance;
  }

  static resetInstance(): void {
    if (DeviceManager.instance) {
      DeviceManager.instance.shutdown();
      DeviceManager.instance = null;
    }
  }
}