"use strict";
/**
 * Windows Virtual Audio Device Implementation
 * Uses WASAPI (Windows Audio Session API) approach
 * Based on AUDIO_PROCESSING.md section 4.1
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.WindowsVirtualDevice = void 0;
const VirtualAudioDevice_1 = require("../VirtualAudioDevice");
const WindowsWASAPI_1 = require("./native/WindowsWASAPI");
const AudioCaptureManager_1 = require("../AudioCaptureManager");
const DeviceRegistry_1 = require("../DeviceRegistry");
class WindowsVirtualDevice extends VirtualAudioDevice_1.VirtualAudioDevice {
    constructor(config) {
        super(config);
        this.wasapi = null;
        this.session = null;
        this.processingInterval = null;
        this.captureManager = null;
        this.captureSession = null;
        this.registeredDeviceId = null;
        this.deviceRegistry = DeviceRegistry_1.DeviceRegistry.getInstance();
        this.deviceProperties = {
            name: 'OyemeBien Microphone',
            manufacturer: 'OyemeBien',
            deviceId: `oyemebien-virtual-${Date.now()}`,
            sampleRates: this.getSupportedSampleRates(),
            channelConfigs: [
                { channels: 1, layout: 'mono' },
                { channels: 2, layout: 'stereo' }
            ],
            bufferSizes: this.getSupportedBufferSizes(),
            isDefault: false,
            isSystemDevice: false
        };
    }
    async initialize() {
        try {
            this.validateConfig(this.config);
            // Request microphone permissions first
            await this.requestMicrophonePermissions();
            // Initialize WASAPI
            const wasapiConfig = {
                sampleRate: this.config.sampleRate,
                channelCount: this.config.channelCount,
                bufferSize: this.config.bufferSize,
                bitDepth: this.config.bitDepth,
                deviceName: this.deviceProperties.name
            };
            this.wasapi = new WindowsWASAPI_1.WindowsWASAPI(wasapiConfig);
            await this.wasapi.initialize();
            // Create WASAPI session
            this.session = await this.wasapi.createSession('shared');
            this.deviceHandle = {
                id: this.deviceProperties.deviceId,
                platform: 'windows',
                nativeHandle: this.session
            };
            // Associate device handle with registry
            if (this.registeredDeviceId) {
                this.deviceRegistry.setDeviceHandle(this.registeredDeviceId, this.deviceHandle);
            }
            // Set up WASAPI event handlers
            this.setupWASAPIEventHandlers();
            // Register virtual device with Windows Audio System via DeviceRegistry
            this.registeredDeviceId = await this.deviceRegistry.registerDevice(this.deviceProperties);
            // Initialize audio capture manager for input capture
            await this.initializeCaptureManager();
            this.emit('device-initialized', this.deviceHandle);
            return this.deviceHandle;
        }
        catch (error) {
            this.emit('device-error', error);
            throw new Error(`Failed to initialize Windows virtual device: ${error}`);
        }
    }
    async startStreaming(callback) {
        if (!this.wasapi || !this.session || !this.deviceHandle) {
            throw new Error('Device not initialized');
        }
        if (this.isStreaming) {
            throw new Error('Already streaming');
        }
        try {
            this.audioCallback = callback;
            // Start WASAPI audio streaming
            await this.wasapi.startStreaming();
            // Start audio capture for input
            if (this.captureManager) {
                this.captureSession = await this.captureManager.startCapture(undefined, {
                    onAudioData: (buffer) => {
                        // Emit captured audio data for processing
                        this.emit('audio-captured', buffer);
                    },
                    onError: (error) => {
                        this.emit('capture-error', error);
                    }
                });
            }
            // Set up real-time processing loop based on buffer size
            const intervalMs = (this.config.bufferSize / this.config.sampleRate) * 1000;
            this.processingInterval = setInterval(() => {
                this.processAudioLoop();
            }, intervalMs);
            this.isStreaming = true;
            this.emit('streaming-started');
        }
        catch (error) {
            this.emit('streaming-error', error);
            throw new Error(`Failed to start streaming: ${error}`);
        }
    }
    async stopStreaming() {
        if (!this.isStreaming) {
            return;
        }
        try {
            // Stop processing loop
            if (this.processingInterval) {
                clearInterval(this.processingInterval);
                this.processingInterval = null;
            }
            // Stop audio capture
            if (this.captureManager && this.captureSession) {
                await this.captureManager.stopCapture();
                this.captureSession = null;
            }
            // Stop WASAPI streaming
            if (this.wasapi) {
                await this.wasapi.stopStreaming();
            }
            this.isStreaming = false;
            this.audioCallback = null;
            this.emit('streaming-stopped');
        }
        catch (error) {
            this.emit('streaming-error', error);
            throw new Error(`Failed to stop streaming: ${error}`);
        }
    }
    async processAudioBuffer(inputBuffer, outputBuffer, frameCount) {
        if (!this.audioCallback || !this.wasapi) {
            // No processing callback, pass through
            outputBuffer.set(inputBuffer);
            return;
        }
        try {
            // Use WASAPI for low-level audio processing
            await this.wasapi.processAudio(inputBuffer, outputBuffer, frameCount);
            const inputAudioBuffer = this.createAudioBuffer(inputBuffer, this.config.sampleRate, this.config.channelCount);
            const outputAudioBuffer = this.createAudioBuffer(outputBuffer, this.config.sampleRate, this.config.channelCount);
            // Call the audio processing callback
            this.audioCallback(inputAudioBuffer, outputAudioBuffer);
            // Copy processed data back to output buffer
            outputBuffer.set(outputAudioBuffer.data);
        }
        catch (error) {
            this.emit('processing-error', error);
            // Fallback: pass through original audio
            outputBuffer.set(inputBuffer);
        }
    }
    async shutdown() {
        try {
            if (this.isStreaming) {
                await this.stopStreaming();
            }
            // Unregister virtual device from registry
            if (this.registeredDeviceId) {
                await this.deviceRegistry.unregisterDevice(this.registeredDeviceId);
                this.registeredDeviceId = null;
            }
            // Clean up capture manager
            if (this.captureManager) {
                if (this.captureSession) {
                    await this.captureManager.stopCapture();
                }
                this.captureManager = null;
                this.captureSession = null;
            }
            // Clean up WASAPI
            if (this.wasapi) {
                await this.wasapi.shutdown();
                this.wasapi = null;
            }
            this.session = null;
            this.deviceHandle = null;
            this.emit('device-shutdown');
        }
        catch (error) {
            this.emit('device-error', error);
            throw new Error(`Failed to shutdown device: ${error}`);
        }
    }
    getDeviceInfo() {
        return {
            id: this.deviceProperties.deviceId,
            name: this.deviceProperties.name,
            manufacturer: this.deviceProperties.manufacturer,
            sampleRate: this.config.sampleRate,
            channelCount: this.config.channelCount,
            isVirtual: true,
            isActive: this.isActive()
        };
    }
    setDeviceProperties(properties) {
        this.deviceProperties = { ...this.deviceProperties, ...properties };
        // Update properties in registry
        if (this.registeredDeviceId) {
            this.deviceRegistry.updateDeviceProperties(this.registeredDeviceId, properties)
                .catch(error => this.emit('device-error', error));
        }
        this.emit('properties-updated', this.deviceProperties);
    }
    // Private Windows-specific implementation methods
    async requestMicrophonePermissions() {
        // Import the AudioPermissions class
        const { AudioPermissions } = await Promise.resolve().then(() => __importStar(require('../permissions/AudioPermissions')));
        const audioPermissions = AudioPermissions.getInstance();
        // Check current permission status
        const status = await audioPermissions.checkPermissionStatus();
        if (status.status === 'granted') {
            return; // Already granted
        }
        // Request permissions with Windows-specific message
        const result = await audioPermissions.requestPermissions({
            description: 'OyemeBien needs microphone access to enhance your audio quality in real-time.',
            purpose: 'Real-time audio enhancement and noise reduction for meetings',
            fallbackOptions: [
                'Enable microphone access in Windows Privacy Settings > Microphone',
                'Ensure "Let desktop apps access your microphone" is turned on',
                'Check that OyemeBien is not blocked in microphone permissions'
            ]
        });
        if (result.status !== 'granted') {
            throw new Error(`Microphone permission denied: ${result.message || result.error}`);
        }
        // Test actual microphone access
        const testResult = await audioPermissions.testMicrophoneAccess(500);
        if (testResult.status !== 'granted') {
            throw new Error(`Microphone access test failed: ${testResult.message || testResult.error}`);
        }
    }
    setupWASAPIEventHandlers() {
        if (!this.wasapi)
            return;
        this.wasapi.on('streaming-started', () => {
            this.emit('streaming-started');
        });
        this.wasapi.on('streaming-stopped', () => {
            this.emit('streaming-stopped');
        });
        this.wasapi.on('processing-error', (error) => {
            this.emit('processing-error', error);
        });
        this.wasapi.on('process-audio', () => {
            // Trigger real-time audio processing
            if (this.isStreaming) {
                this.processAudioLoop();
            }
        });
        this.wasapi.on('devices-enumerated', (devices) => {
            this.emit('devices-enumerated', devices);
        });
    }
    async initializeCaptureManager() {
        try {
            const captureConfig = {
                sampleRate: this.config.sampleRate,
                channelCount: this.config.channelCount,
                bufferSize: this.config.bufferSize,
                bitDepth: this.config.bitDepth,
                enableMonitoring: true,
                latencyTarget: 20 // 20ms target latency
            };
            this.captureManager = new AudioCaptureManager_1.AudioCaptureManager(captureConfig);
            // Set up capture manager event forwarding
            this.captureManager.on('capture-started', (session) => {
                this.emit('capture-started', session);
            });
            this.captureManager.on('capture-stopped', (session) => {
                this.emit('capture-stopped', session);
            });
            this.captureManager.on('capture-error', (error) => {
                this.emit('capture-error', error);
            });
            this.captureManager.on('audio-data', (buffer) => {
                this.emit('input-audio-data', buffer);
            });
            this.captureManager.on('performance-update', (metrics) => {
                this.emit('capture-performance-update', metrics);
            });
        }
        catch (error) {
            throw new Error(`Failed to initialize capture manager: ${error}`);
        }
    }
    processAudioLoop() {
        if (!this.wasapi || !this.session || !this.audioCallback) {
            return;
        }
        try {
            // Real-time audio processing with WASAPI
            const frameCount = this.config.bufferSize;
            let inputBuffer = new Float32Array(frameCount * this.config.channelCount);
            const outputBuffer = new Float32Array(frameCount * this.config.channelCount);
            // Try to get captured input data from capture manager
            if (this.captureManager && this.captureManager.hasDataAvailable()) {
                const capturedBuffer = this.captureManager.getNextBuffer();
                if (capturedBuffer) {
                    // Use captured audio data as input
                    const copyLength = Math.min(inputBuffer.length, capturedBuffer.length);
                    inputBuffer.set(capturedBuffer.subarray(0, copyLength));
                }
            }
            // Process audio through WASAPI and our callback
            this.processAudioBuffer(inputBuffer, outputBuffer, frameCount)
                .catch(error => this.emit('processing-error', error));
        }
        catch (error) {
            this.emit('processing-error', error);
        }
    }
    /**
     * Get capture session information
     */
    getCaptureSession() {
        return this.captureSession;
    }
    /**
     * Get available input devices for capture
     */
    async getAvailableInputDevices() {
        if (this.captureManager) {
            return await this.captureManager.getAvailableInputDevices();
        }
        return [];
    }
    /**
     * Static method to get available input devices on Windows
     */
    static async getAvailableInputDevices() {
        // Create temporary capture manager to enumerate devices
        const tempCaptureManager = AudioCaptureManager_1.AudioCaptureManager.create();
        const deviceRegistry = DeviceRegistry_1.DeviceRegistry.getInstance();
        try {
            const physicalDevices = await tempCaptureManager.getAvailableInputDevices();
            const virtualDevices = deviceRegistry.getRegisteredDevices();
            // Combine physical and virtual devices
            return [...physicalDevices, ...virtualDevices];
        }
        catch (error) {
            // Fallback to default devices if enumeration fails
            const virtualDevices = deviceRegistry.getRegisteredDevices();
            const defaultDevices = [
                {
                    id: 'default-input',
                    name: 'Default Microphone',
                    manufacturer: 'Windows',
                    sampleRate: 48000,
                    channelCount: 1,
                    isVirtual: false,
                    isActive: true
                }
            ];
            return [...defaultDevices, ...virtualDevices];
        }
    }
    /**
     * Get extended device information for all available devices
     */
    static async getExtendedDeviceInfo() {
        const deviceRegistry = DeviceRegistry_1.DeviceRegistry.getInstance();
        const deviceInfos = [];
        // Get all registered virtual devices with extended info
        const registeredDevices = deviceRegistry.getRegisteredDevices();
        for (const device of registeredDevices) {
            const extendedInfo = deviceRegistry.getExtendedDeviceInfo(device.id);
            if (extendedInfo) {
                deviceInfos.push(extendedInfo);
            }
        }
        return deviceInfos;
    }
}
exports.WindowsVirtualDevice = WindowsVirtualDevice;
