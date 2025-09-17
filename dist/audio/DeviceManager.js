"use strict";
/**
 * Unified Audio Device Manager
 * Provides centralized management for both physical and virtual audio devices
 * Implements SYS-004 device enumeration functionality
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeviceManager = void 0;
const events_1 = require("events");
const DeviceRegistry_1 = require("./DeviceRegistry");
const WindowsVirtualDevice_1 = require("./platform/WindowsVirtualDevice");
const MacOSVirtualDevice_1 = require("./platform/MacOSVirtualDevice");
const LinuxVirtualDevice_1 = require("./platform/LinuxVirtualDevice");
class DeviceManager extends events_1.EventEmitter {
    constructor(config = {}) {
        super();
        this.discoveryInterval = null;
        this.physicalDevices = new Map();
        this.virtualDeviceInstances = new Map();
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
        this.deviceRegistry = DeviceRegistry_1.DeviceRegistry.getInstance();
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
    async getAvailableDevices(filter) {
        const devices = [];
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
    async getExtendedDeviceInfo(deviceId) {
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
    async createVirtualDevice(config, properties) {
        if (!this.config.enableVirtualDevices) {
            throw new Error('Virtual devices are disabled');
        }
        const deviceProperties = {
            ...this.config.defaultVirtualDeviceConfig,
            ...properties
        };
        // Create platform-specific virtual device
        const platform = process.platform;
        let virtualDevice;
        switch (platform) {
            case 'win32':
                virtualDevice = new WindowsVirtualDevice_1.WindowsVirtualDevice(config);
                break;
            case 'darwin':
                virtualDevice = new MacOSVirtualDevice_1.MacOSVirtualDevice(config);
                break;
            case 'linux':
                virtualDevice = new LinuxVirtualDevice_1.LinuxVirtualDevice(config);
                break;
            default:
                throw new Error(`Unsupported platform: ${platform}`);
        }
        // Set device properties
        if (properties) {
            virtualDevice.setDeviceProperties(deviceProperties);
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
    async removeVirtualDevice(deviceId) {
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
    getVirtualDevice(deviceId) {
        return this.virtualDeviceInstances.get(deviceId) || null;
    }
    /**
     * Get all virtual device instances
     */
    getVirtualDevices() {
        return Array.from(this.virtualDeviceInstances.values());
    }
    /**
     * Select the default input device
     */
    async setDefaultInputDevice(deviceId) {
        const device = await this.getExtendedDeviceInfo(deviceId);
        if (!device) {
            throw new Error(`Device not found: ${deviceId}`);
        }
        if (device.isVirtual) {
            // Update virtual device properties
            await this.deviceRegistry.updateDeviceProperties(deviceId, {
                isDefault: true
            });
        }
        else {
            // Set system default for physical device
            await this.setSystemDefaultDevice(deviceId);
        }
        this.emit('default-device-changed', { deviceId, device });
    }
    /**
     * Get all available microphones (input devices only)
     */
    async getAvailableMicrophones() {
        return this.getAvailableDevices({
            includePhysical: true,
            includeVirtual: false
        });
    }
    /**
     * Get the currently selected input device
     */
    async getCurrentInputDevice() {
        const devices = await this.getAvailableDevices();
        return devices.find(device => device.id === 'default-input') || null;
    }
    /**
     * Test device connectivity and capabilities
     */
    async testDevice(deviceId) {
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
    async getDevicesByType() {
        const [physical, virtual] = await Promise.all([
            this.getAvailableDevices({ includeVirtual: false }),
            this.getAvailableDevices({ includePhysical: false })
        ]);
        return { physical, virtual };
    }
    /**
     * Refresh device list
     */
    async refreshDevices() {
        await this.discoverPhysicalDevices();
        this.emit('devices-refreshed');
    }
    /**
     * Get device manager statistics
     */
    getStats() {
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
    startAutoDiscovery() {
        if (this.discoveryInterval) {
            return; // Already running
        }
        this.discoveryInterval = setInterval(async () => {
            try {
                await this.discoverPhysicalDevices();
            }
            catch (error) {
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
    stopAutoDiscovery() {
        if (this.discoveryInterval) {
            clearInterval(this.discoveryInterval);
            this.discoveryInterval = null;
        }
    }
    /**
     * Shutdown device manager
     */
    async shutdown() {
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
    async getPhysicalDevices() {
        const platform = process.platform;
        switch (platform) {
            case 'win32':
                return await WindowsVirtualDevice_1.WindowsVirtualDevice.getAvailableInputDevices();
            case 'darwin':
                return await MacOSVirtualDevice_1.MacOSVirtualDevice.getAvailableInputDevices();
            case 'linux':
                return await LinuxVirtualDevice_1.LinuxVirtualDevice.getAvailableInputDevices();
            default:
                return [];
        }
    }
    async discoverPhysicalDevices() {
        try {
            const devices = await this.getPhysicalDevices();
            const previousDeviceIds = new Set(this.physicalDevices.keys());
            const currentDeviceIds = new Set();
            // Update physical devices map
            for (const device of devices) {
                if (!device.isVirtual) {
                    currentDeviceIds.add(device.id);
                    const existingDevice = this.physicalDevices.get(device.id);
                    if (!existingDevice) {
                        // New device discovered
                        this.physicalDevices.set(device.id, device);
                        this.emit('physical-device-added', device);
                    }
                    else if (this.deviceChanged(existingDevice, device)) {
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
        }
        catch (error) {
            this.emit('discovery-error', error);
        }
    }
    deviceChanged(oldDevice, newDevice) {
        return (oldDevice.name !== newDevice.name ||
            oldDevice.isActive !== newDevice.isActive ||
            oldDevice.sampleRate !== newDevice.sampleRate ||
            oldDevice.channelCount !== newDevice.channelCount);
    }
    applyDeviceFilter(devices, filter) {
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
    async getPhysicalDeviceCapabilities(deviceId) {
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
    async isDefaultDevice(deviceId) {
        // Placeholder for system default device detection
        return deviceId === 'default-input';
    }
    async setSystemDefaultDevice(deviceId) {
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
    async testPhysicalDeviceConnection(deviceId) {
        try {
            // Try to access the device briefly to test connectivity
            const device = this.physicalDevices.get(deviceId);
            return device ? device.isActive : false;
        }
        catch (error) {
            return false;
        }
    }
    async setWindowsDefaultDevice(deviceId) {
        // Windows-specific default device setting
        // This would use Windows APIs to set the default audio device
    }
    async setMacOSDefaultDevice(deviceId) {
        // macOS-specific default device setting
        // This would use Core Audio APIs
    }
    async setLinuxDefaultDevice(deviceId) {
        // Linux-specific default device setting
        // This would use PulseAudio or ALSA commands
    }
    setupRegistryEventHandlers() {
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
    setupVirtualDeviceEventHandlers(device) {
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
    static getInstance(config) {
        if (!DeviceManager.instance) {
            DeviceManager.instance = new DeviceManager(config);
        }
        return DeviceManager.instance;
    }
    static resetInstance() {
        if (DeviceManager.instance) {
            DeviceManager.instance.shutdown();
            DeviceManager.instance = null;
        }
    }
}
exports.DeviceManager = DeviceManager;
/**
 * Create a singleton instance for global device management
 */
DeviceManager.instance = null;
