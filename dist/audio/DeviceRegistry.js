"use strict";
/**
 * Virtual Audio Device Registry
 * Implements OS-level virtual device registration and management
 * Based on AUDIO_PROCESSING.md section 4.2
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeviceRegistry = void 0;
const events_1 = require("events");
class DeviceRegistry extends events_1.EventEmitter {
    constructor(config = {}) {
        super();
        this.devices = new Map();
        this.cleanupInterval = null;
        this.config = {
            enableOSRegistration: true,
            autoCleanup: true,
            defaultProperties: {
                manufacturer: 'OyemeBien',
                sampleRates: [16000, 22050, 32000, 44100, 48000],
                channelConfigs: [
                    { channels: 1, layout: 'mono' },
                    { channels: 2, layout: 'stereo' }
                ],
                bufferSizes: [128, 256, 512, 1024],
                isDefault: false,
                isSystemDevice: false
            },
            ...config
        };
        // Set up automatic cleanup if enabled
        if (this.config.autoCleanup) {
            this.cleanupInterval = setInterval(() => {
                this.performCleanup();
            }, 60000); // Cleanup every minute
        }
        // Handle process termination for cleanup
        process.on('exit', () => this.shutdown());
        process.on('SIGINT', () => this.shutdown());
        process.on('SIGTERM', () => this.shutdown());
    }
    /**
     * Register a virtual audio device with the OS
     */
    async registerDevice(properties) {
        const deviceId = properties.deviceId || this.generateDeviceId();
        const fullProperties = {
            ...this.config.defaultProperties,
            ...properties,
            deviceId,
            name: properties.name || `OyemeBien Microphone ${Date.now()}`
        };
        try {
            // Create device entry
            const device = {
                properties: fullProperties,
                handle: null,
                isRegistered: false,
                registeredAt: Date.now(),
                lastAccess: Date.now()
            };
            // Perform OS-level registration
            if (this.config.enableOSRegistration) {
                const osRegistrationId = await this.performOSRegistration(fullProperties);
                device.osRegistrationId = osRegistrationId;
                device.isRegistered = true;
            }
            // Store device in registry
            this.devices.set(deviceId, device);
            this.emit('device-registered', {
                deviceId,
                properties: fullProperties,
                osRegistrationId: device.osRegistrationId
            });
            return deviceId;
        }
        catch (error) {
            this.emit('registration-error', { deviceId, error });
            throw new Error(`Failed to register virtual device: ${error}`);
        }
    }
    /**
     * Unregister a virtual audio device
     */
    async unregisterDevice(deviceId) {
        const device = this.devices.get(deviceId);
        if (!device) {
            throw new Error(`Device not found: ${deviceId}`);
        }
        try {
            // Perform OS-level unregistration
            if (device.isRegistered && device.osRegistrationId) {
                await this.performOSUnregistration(device.osRegistrationId);
            }
            // Remove from registry
            this.devices.delete(deviceId);
            this.emit('device-unregistered', { deviceId });
        }
        catch (error) {
            this.emit('unregistration-error', { deviceId, error });
            throw new Error(`Failed to unregister device: ${error}`);
        }
    }
    /**
     * Update device properties
     */
    async updateDeviceProperties(deviceId, properties) {
        const device = this.devices.get(deviceId);
        if (!device) {
            throw new Error(`Device not found: ${deviceId}`);
        }
        const oldProperties = { ...device.properties };
        device.properties = { ...device.properties, ...properties };
        device.lastAccess = Date.now();
        // Update OS registration if needed
        if (device.isRegistered && this.needsOSUpdate(oldProperties, device.properties)) {
            try {
                await this.updateOSRegistration(device.osRegistrationId, device.properties);
            }
            catch (error) {
                // Revert properties on failure
                device.properties = oldProperties;
                throw new Error(`Failed to update OS registration: ${error}`);
            }
        }
        this.emit('device-properties-updated', { deviceId, properties: device.properties });
    }
    /**
     * Get registered device information
     */
    getDevice(deviceId) {
        const device = this.devices.get(deviceId);
        if (device) {
            device.lastAccess = Date.now();
        }
        return device || null;
    }
    /**
     * List all registered devices
     */
    getRegisteredDevices() {
        const devices = [];
        for (const [deviceId, device] of this.devices) {
            devices.push({
                id: deviceId,
                name: device.properties.name,
                manufacturer: device.properties.manufacturer,
                sampleRate: device.properties.sampleRates[0] || 48000,
                channelCount: device.properties.channelConfigs[0]?.channels || 1,
                isVirtual: true,
                isActive: device.handle !== null
            });
        }
        return devices;
    }
    /**
     * Get extended device information including capabilities
     */
    getExtendedDeviceInfo(deviceId) {
        const device = this.devices.get(deviceId);
        if (!device) {
            return null;
        }
        device.lastAccess = Date.now();
        const capabilities = {
            supportedSampleRates: device.properties.sampleRates,
            supportedChannelCounts: device.properties.channelConfigs.map(c => c.channels),
            supportedBufferSizes: device.properties.bufferSizes,
            hasEchoCancellation: true,
            hasNoiseSuppression: true,
            hasAutoGainControl: true,
            maxLatency: 50, // ms
            minLatency: 5 // ms
        };
        return {
            id: deviceId,
            name: device.properties.name,
            manufacturer: device.properties.manufacturer,
            sampleRate: device.properties.sampleRates[0] || 48000,
            channelCount: device.properties.channelConfigs[0]?.channels || 1,
            isVirtual: true,
            isActive: device.handle !== null,
            capabilities,
            isDefault: device.properties.isDefault,
            groupId: `oyemebien-group-${deviceId}`
        };
    }
    /**
     * Associate a device handle with a registered device
     */
    setDeviceHandle(deviceId, handle) {
        const device = this.devices.get(deviceId);
        if (!device) {
            throw new Error(`Device not found: ${deviceId}`);
        }
        device.handle = handle;
        device.lastAccess = Date.now();
        this.emit('device-handle-set', { deviceId, handle });
    }
    /**
     * Remove device handle
     */
    clearDeviceHandle(deviceId) {
        const device = this.devices.get(deviceId);
        if (device) {
            device.handle = null;
            device.lastAccess = Date.now();
            this.emit('device-handle-cleared', { deviceId });
        }
    }
    /**
     * Check if a device is currently active
     */
    isDeviceActive(deviceId) {
        const device = this.devices.get(deviceId);
        return device ? device.handle !== null : false;
    }
    /**
     * Select a device for use (convenience method)
     */
    async selectDevice(deviceId) {
        const device = this.getDevice(deviceId);
        if (!device) {
            throw new Error(`Device not found: ${deviceId}`);
        }
        if (!device.isRegistered) {
            throw new Error(`Device is not registered: ${deviceId}`);
        }
        device.lastAccess = Date.now();
        this.emit('device-selected', { deviceId, device });
        return device;
    }
    /**
     * Filter devices by criteria
     */
    filterDevices(criteria) {
        const devices = Array.from(this.devices.values());
        return devices.filter(device => {
            if (criteria.isActive !== undefined && (device.handle !== null) !== criteria.isActive) {
                return false;
            }
            if (criteria.manufacturer && device.properties.manufacturer !== criteria.manufacturer) {
                return false;
            }
            if (criteria.sampleRateMin && device.properties.sampleRates.every(rate => rate < criteria.sampleRateMin)) {
                return false;
            }
            if (criteria.channelCountMin && device.properties.channelConfigs.every(config => config.channels < criteria.channelCountMin)) {
                return false;
            }
            return true;
        });
    }
    /**
     * Get available devices for selection
     */
    getAvailableDevicesForSelection() {
        return this.getRegisteredDevices().filter(device => device.isActive);
    }
    /**
     * Get device statistics
     */
    getRegistryStats() {
        const devices = Array.from(this.devices.values());
        const activeDevices = devices.filter(d => d.handle !== null).length;
        const registeredDevices = devices.filter(d => d.isRegistered).length;
        const timestamps = devices.map(d => d.registeredAt);
        const oldestDevice = timestamps.length > 0 ? Math.min(...timestamps) : 0;
        const newestDevice = timestamps.length > 0 ? Math.max(...timestamps) : 0;
        return {
            totalDevices: devices.length,
            activeDevices,
            registeredDevices,
            oldestDevice,
            newestDevice
        };
    }
    /**
     * Shutdown and cleanup all devices
     */
    async shutdown() {
        // Stop cleanup interval
        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval);
            this.cleanupInterval = null;
        }
        // Unregister all devices
        const deviceIds = Array.from(this.devices.keys());
        for (const deviceId of deviceIds) {
            try {
                await this.unregisterDevice(deviceId);
            }
            catch (error) {
                // Log error but continue cleanup
                this.emit('cleanup-error', { deviceId, error });
            }
        }
        this.devices.clear();
        this.emit('registry-shutdown');
    }
    // Private implementation methods
    generateDeviceId() {
        return `oyemebien-virtual-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
    async performOSRegistration(properties) {
        // Platform-specific OS registration
        const platform = process.platform;
        switch (platform) {
            case 'win32':
                return this.performWindowsRegistration(properties);
            case 'darwin':
                return this.performMacOSRegistration(properties);
            case 'linux':
                return this.performLinuxRegistration(properties);
            default:
                throw new Error(`Unsupported platform: ${platform}`);
        }
    }
    async performOSUnregistration(osRegistrationId) {
        const platform = process.platform;
        switch (platform) {
            case 'win32':
                return this.performWindowsUnregistration(osRegistrationId);
            case 'darwin':
                return this.performMacOSUnregistration(osRegistrationId);
            case 'linux':
                return this.performLinuxUnregistration(osRegistrationId);
            default:
                throw new Error(`Unsupported platform: ${platform}`);
        }
    }
    async performWindowsRegistration(properties) {
        // Windows-specific virtual device registration
        // This would involve registry entries and WASAPI device creation
        return new Promise((resolve) => {
            // Simulated registration process
            const registrationId = `windows-reg-${properties.deviceId}`;
            // In a real implementation, this would:
            // 1. Create registry entries for the virtual device
            // 2. Register with Windows Audio Session API
            // 3. Set up device properties in the registry
            // 4. Enable the device for system-wide access
            setTimeout(() => {
                resolve(registrationId);
            }, 100);
        });
    }
    async performMacOSRegistration(properties) {
        // macOS-specific virtual device registration
        // This would involve Core Audio device creation
        return new Promise((resolve) => {
            const registrationId = `macos-reg-${properties.deviceId}`;
            // In a real implementation, this would:
            // 1. Create a Core Audio device using AudioServerPlugin
            // 2. Register the device with the system
            // 3. Set up device properties
            // 4. Handle permissions and entitlements
            setTimeout(() => {
                resolve(registrationId);
            }, 100);
        });
    }
    async performLinuxRegistration(properties) {
        // Linux-specific virtual device registration
        // This would involve ALSA/PulseAudio virtual device creation
        return new Promise((resolve) => {
            const registrationId = `linux-reg-${properties.deviceId}`;
            // In a real implementation, this would:
            // 1. Create ALSA virtual device
            // 2. Set up PulseAudio sink/source
            // 3. Configure device properties
            // 4. Enable system-wide access
            setTimeout(() => {
                resolve(registrationId);
            }, 100);
        });
    }
    async performWindowsUnregistration(registrationId) {
        // Windows-specific cleanup
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve();
            }, 50);
        });
    }
    async performMacOSUnregistration(registrationId) {
        // macOS-specific cleanup
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve();
            }, 50);
        });
    }
    async performLinuxUnregistration(registrationId) {
        // Linux-specific cleanup
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve();
            }, 50);
        });
    }
    async updateOSRegistration(registrationId, properties) {
        // Update OS-level registration with new properties
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve();
            }, 50);
        });
    }
    needsOSUpdate(oldProperties, newProperties) {
        // Check if properties that affect OS registration have changed
        return (oldProperties.name !== newProperties.name ||
            oldProperties.isDefault !== newProperties.isDefault ||
            JSON.stringify(oldProperties.sampleRates) !== JSON.stringify(newProperties.sampleRates) ||
            JSON.stringify(oldProperties.channelConfigs) !== JSON.stringify(newProperties.channelConfigs));
    }
    performCleanup() {
        const now = Date.now();
        const maxIdleTime = 10 * 60 * 1000; // 10 minutes
        for (const [deviceId, device] of this.devices) {
            // Clean up inactive devices that haven't been accessed for a while
            if (!device.handle && (now - device.lastAccess) > maxIdleTime) {
                this.unregisterDevice(deviceId).catch(error => {
                    this.emit('cleanup-error', { deviceId, error });
                });
            }
        }
    }
    static getInstance(config) {
        if (!DeviceRegistry.instance) {
            DeviceRegistry.instance = new DeviceRegistry(config);
        }
        return DeviceRegistry.instance;
    }
    static resetInstance() {
        if (DeviceRegistry.instance) {
            DeviceRegistry.instance.shutdown();
            DeviceRegistry.instance = null;
        }
    }
}
exports.DeviceRegistry = DeviceRegistry;
/**
 * Create a singleton instance for global device registry
 */
DeviceRegistry.instance = null;
