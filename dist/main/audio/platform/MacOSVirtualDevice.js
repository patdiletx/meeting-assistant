"use strict";
/**
 * macOS Virtual Audio Device Implementation
 * Uses Core Audio + Audio Unit framework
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
exports.MacOSVirtualDevice = void 0;
const VirtualAudioDevice_1 = require("../VirtualAudioDevice");
const AudioCaptureManager_1 = require("../AudioCaptureManager");
class MacOSVirtualDevice extends VirtualAudioDevice_1.VirtualAudioDevice {
    constructor(config) {
        super(config);
        this.session = null;
        this.processingTimer = null;
        this.audioBuffers = [];
        this.captureManager = null;
        this.captureSession = null;
        this.deviceProperties = {
            name: 'OyemeBien Microphone',
            manufacturer: 'OyemeBien',
            deviceId: `oyemebien-virtual-macos-${Date.now()}`,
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
            // Request microphone permissions
            await this.requestMicrophonePermissions();
            // Initialize Core Audio session
            this.session = await this.createCoreAudioSession();
            this.deviceHandle = {
                id: this.deviceProperties.deviceId,
                platform: 'macos',
                nativeHandle: this.session
            };
            // Register virtual device with Core Audio
            await this.registerVirtualDevice();
            // Initialize audio capture manager for input capture
            await this.initializeCaptureManager();
            this.emit('device-initialized', this.deviceHandle);
            return this.deviceHandle;
        }
        catch (error) {
            this.emit('device-error', error);
            throw new Error(`Failed to initialize macOS virtual device: ${error}`);
        }
    }
    async startStreaming(callback) {
        if (!this.session || !this.deviceHandle) {
            throw new Error('Device not initialized');
        }
        if (this.isStreaming) {
            throw new Error('Already streaming');
        }
        try {
            this.audioCallback = callback;
            // Start Core Audio streaming
            await this.startCoreAudioStreaming();
            // Start audio capture for input
            if (this.captureManager) {
                this.captureSession = await this.captureManager.startCapture(undefined, {
                    onAudioData: (buffer) => {
                        // Store captured audio data for processing
                        this.audioBuffers.push(buffer);
                        // Keep only recent buffers to prevent memory leaks
                        if (this.audioBuffers.length > 10) {
                            this.audioBuffers.shift();
                        }
                        this.emit('audio-captured', buffer);
                    },
                    onError: (error) => {
                        this.emit('capture-error', error);
                    }
                });
            }
            // Set up processing timer based on buffer size
            const intervalMs = (this.config.bufferSize / this.config.sampleRate) * 1000;
            this.processingTimer = setInterval(() => {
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
            // Stop processing timer
            if (this.processingTimer) {
                clearInterval(this.processingTimer);
                this.processingTimer = null;
            }
            // Stop audio capture
            if (this.captureManager && this.captureSession) {
                await this.captureManager.stopCapture();
                this.captureSession = null;
            }
            // Stop Core Audio streaming
            if (this.session) {
                await this.stopCoreAudioStreaming();
            }
            // Clear audio buffers
            this.audioBuffers = [];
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
        if (!this.audioCallback) {
            // No processing callback, pass through
            outputBuffer.set(inputBuffer);
            return;
        }
        try {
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
            // Unregister virtual device
            await this.unregisterVirtualDevice();
            // Clean up capture manager
            if (this.captureManager) {
                if (this.captureSession) {
                    await this.captureManager.stopCapture();
                }
                this.captureManager = null;
                this.captureSession = null;
            }
            // Clean up Core Audio session
            if (this.session) {
                await this.destroyCoreAudioSession();
                this.session = null;
            }
            // Clear audio buffers
            this.audioBuffers = [];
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
        this.emit('properties-updated', this.deviceProperties);
    }
    // Private macOS-specific implementation methods
    async requestMicrophonePermissions() {
        // Import the AudioPermissions class
        const { AudioPermissions } = await Promise.resolve().then(() => __importStar(require('../permissions/AudioPermissions')));
        const audioPermissions = AudioPermissions.getInstance();
        // Check current permission status
        const status = await audioPermissions.checkPermissionStatus();
        if (status.status === 'granted') {
            return; // Already granted
        }
        // Request permissions with macOS-specific message
        const result = await audioPermissions.requestPermissions({
            description: 'OyemeBien needs microphone access to enhance your audio quality in real-time.',
            purpose: 'Real-time audio enhancement and noise reduction for meetings',
            fallbackOptions: [
                'Grant access in System Preferences > Security & Privacy > Microphone',
                'Ensure OyemeBien is listed and checked in microphone permissions'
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
    async createCoreAudioSession() {
        return new Promise((resolve, reject) => {
            try {
                // Create AudioStreamBasicDescription
                const streamFormat = this.createAudioStreamFormat();
                // In real implementation, this would use Core Audio APIs:
                // - AudioQueueNewInput() for input queue
                // - AudioUnitSetProperty() for configuration
                // - AudioDeviceCreateIOProcID() for I/O proc
                const session = {
                    sessionId: `coreaudio-session-${Date.now()}`,
                    audioQueue: null, // Would be actual AudioQueueRef
                    audioUnit: null, // Would be actual AudioUnit
                    deviceId: 0, // Would be actual AudioDeviceID
                    streamFormat // AudioStreamBasicDescription
                };
                // Simulate async initialization
                setTimeout(() => {
                    resolve(session);
                }, 10);
            }
            catch (error) {
                reject(error);
            }
        });
    }
    async destroyCoreAudioSession() {
        if (!this.session)
            return;
        // Clean up Core Audio resources
        return new Promise((resolve) => {
            // In real implementation:
            // - AudioQueueDispose()
            // - AudioUnitUninitialize()
            // - AudioDeviceDestroyIOProcID()
            setTimeout(() => {
                resolve();
            }, 10);
        });
    }
    async registerVirtualDevice() {
        // Register the virtual device with Core Audio
        return new Promise((resolve, reject) => {
            try {
                // In real implementation, this would involve:
                // - Creating audio device plugin
                // - Registering with HAL (Hardware Abstraction Layer)
                // - Setting device properties
                setTimeout(() => {
                    resolve();
                }, 10);
            }
            catch (error) {
                reject(error);
            }
        });
    }
    async unregisterVirtualDevice() {
        // Unregister the virtual device
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve();
            }, 10);
        });
    }
    async startCoreAudioStreaming() {
        if (!this.session) {
            throw new Error('No Core Audio session available');
        }
        return new Promise((resolve, reject) => {
            try {
                // In real implementation:
                // - AudioQueueStart() to begin audio processing
                // - Set up audio buffers with AudioQueueAllocateBuffer()
                // - Install I/O proc with AudioDeviceCreateIOProcID()
                setTimeout(() => {
                    resolve();
                }, 10);
            }
            catch (error) {
                reject(error);
            }
        });
    }
    async stopCoreAudioStreaming() {
        if (!this.session)
            return;
        return new Promise((resolve) => {
            // AudioQueueStop() and cleanup
            setTimeout(() => {
                resolve();
            }, 10);
        });
    }
    createAudioStreamFormat() {
        // Create AudioStreamBasicDescription for the given config
        return {
            mSampleRate: this.config.sampleRate,
            mFormatID: 'lpcm', // kAudioFormatLinearPCM
            mFormatFlags: 0x29, // kLinearPCMFormatFlagIsFloat | kLinearPCMFormatFlagIsPacked
            mBytesPerPacket: this.config.channelCount * 4, // 4 bytes per float32 sample
            mFramesPerPacket: 1,
            mBytesPerFrame: this.config.channelCount * 4,
            mChannelsPerFrame: this.config.channelCount,
            mBitsPerChannel: 32, // Float32
            mReserved: 0
        };
    }
    processAudioLoop() {
        if (!this.session || !this.audioCallback) {
            return;
        }
        try {
            // Process audio buffers
            const frameCount = this.config.bufferSize;
            let inputBuffer = new Float32Array(frameCount * this.config.channelCount);
            const outputBuffer = new Float32Array(frameCount * this.config.channelCount);
            // Try to get latest captured audio data
            if (this.audioBuffers.length > 0) {
                const latestBuffer = this.audioBuffers[this.audioBuffers.length - 1];
                const copyLength = Math.min(inputBuffer.length, latestBuffer.data.length);
                inputBuffer.set(latestBuffer.data.subarray(0, copyLength));
            }
            else {
                // Try to get data from capture manager if available
                if (this.captureManager && this.captureManager.hasDataAvailable()) {
                    const capturedBuffer = this.captureManager.getNextBuffer();
                    if (capturedBuffer) {
                        const copyLength = Math.min(inputBuffer.length, capturedBuffer.length);
                        inputBuffer.set(capturedBuffer.subarray(0, copyLength));
                    }
                }
            }
            // Process audio through callback
            this.processAudioBuffer(inputBuffer, outputBuffer, frameCount);
            // In real implementation: Send outputBuffer to Core Audio output queue
        }
        catch (error) {
            this.emit('processing-error', error);
        }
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
     * Static method to get available input devices on macOS
     */
    static async getAvailableInputDevices() {
        // Create temporary capture manager to enumerate devices
        const tempCaptureManager = AudioCaptureManager_1.AudioCaptureManager.create();
        try {
            const devices = await tempCaptureManager.getAvailableInputDevices();
            // Add virtual device to the list
            devices.push({
                id: 'oyemebien-virtual-macos',
                name: 'OyemeBien Microphone',
                manufacturer: 'OyemeBien',
                sampleRate: 48000,
                channelCount: 1,
                isVirtual: true,
                isActive: false
            });
            return devices;
        }
        catch (error) {
            // Fallback to default devices if enumeration fails
            return [
                {
                    id: 'builtin-mic',
                    name: 'Built-in Microphone',
                    manufacturer: 'Apple',
                    sampleRate: 48000,
                    channelCount: 1,
                    isVirtual: false,
                    isActive: false
                },
                {
                    id: 'oyemebien-virtual-macos',
                    name: 'OyemeBien Microphone',
                    manufacturer: 'OyemeBien',
                    sampleRate: 48000,
                    channelCount: 1,
                    isVirtual: true,
                    isActive: false
                }
            ];
        }
    }
}
exports.MacOSVirtualDevice = MacOSVirtualDevice;
