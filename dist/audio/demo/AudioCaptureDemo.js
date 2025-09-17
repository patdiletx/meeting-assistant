"use strict";
/**
 * Audio Capture Demo
 * Demonstrates real-time microphone input capture functionality
 * For testing AUD-002 implementation
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.AudioCaptureDemo = void 0;
exports.runAudioCaptureDemo = runAudioCaptureDemo;
const index_1 = require("../index");
class AudioCaptureDemo {
    constructor() {
        this.captureManager = null;
        this.deviceManager = null;
        this.isRunning = false;
        this.stats = {
            totalFrames: 0,
            totalBytes: 0,
            avgSignalLevel: 0,
            peakSignalLevel: 0,
            silentFrames: 0,
            activeFrames: 0
        };
        console.log('🎙️ Audio Capture Demo initialized');
    }
    /**
     * Initialize audio capture and device manager
     */
    async initialize() {
        try {
            console.log('🔧 Initializing audio systems...');
            // Initialize capture manager
            const captureConfig = {
                sampleRate: 48000,
                channelCount: 1,
                bufferSize: 512,
                bitDepth: 24
            };
            this.captureManager = index_1.AudioCaptureManager.create(captureConfig);
            // Initialize device manager
            this.deviceManager = index_1.AudioDeviceManager.create({
                defaultConfig: captureConfig,
                enablePerformanceMonitoring: true
            });
            console.log('✅ Audio systems initialized');
        }
        catch (error) {
            console.error('❌ Failed to initialize audio systems:', error);
            throw error;
        }
    }
    /**
     * List available input devices
     */
    async listInputDevices() {
        if (!this.captureManager) {
            throw new Error('Capture manager not initialized');
        }
        console.log('🔍 Enumerating input devices...');
        const devices = await this.captureManager.getAvailableInputDevices();
        console.log('📱 Available input devices:');
        devices.forEach((device, index) => {
            console.log(`  ${index + 1}. ${device.name} (${device.manufacturer})`);
            console.log(`     ID: ${device.id}`);
            console.log(`     Virtual: ${device.isVirtual ? 'Yes' : 'No'}`);
            console.log(`     Active: ${device.isActive ? 'Yes' : 'No'}`);
            console.log('');
        });
        return devices;
    }
    /**
     * Test audio capture functionality
     */
    async testCapture(deviceId, durationMs = 5000) {
        if (!this.captureManager) {
            throw new Error('Capture manager not initialized');
        }
        console.log(`🧪 Testing audio capture${deviceId ? ` on device ${deviceId}` : ''} for ${durationMs}ms...`);
        const testResult = await this.captureManager.testCapture(durationMs);
        if (testResult) {
            console.log('✅ Audio capture test passed');
        }
        else {
            console.log('❌ Audio capture test failed');
        }
        return testResult;
    }
    /**
     * Start real-time audio capture demo
     */
    async startDemo(deviceId) {
        if (!this.captureManager) {
            throw new Error('Capture manager not initialized');
        }
        if (this.isRunning) {
            console.log('⚠️ Demo already running');
            return;
        }
        console.log('🎬 Starting audio capture demo...');
        try {
            // Reset stats
            this.resetStats();
            // Start capture
            const captureSession = await this.captureManager.startCapture(deviceId, {
                onAudioData: this.handleAudioData.bind(this),
                onError: this.handleCaptureError.bind(this),
                onStreamEnd: this.handleStreamEnd.bind(this)
            });
            this.isRunning = true;
            console.log('✅ Demo started successfully');
            console.log(`📊 Capture session ID: ${captureSession.id}`);
            console.log(`🎛️ Configuration: ${captureSession.config.sampleRate}Hz, ${captureSession.config.channelCount}ch, ${captureSession.config.bufferSize} samples`);
        }
        catch (error) {
            console.error('❌ Failed to start demo:', error);
            throw error;
        }
    }
    /**
     * Stop audio capture demo
     */
    async stopDemo() {
        if (!this.captureManager || !this.isRunning) {
            console.log('⚠️ Demo not running');
            return;
        }
        console.log('⏹️ Stopping audio capture demo...');
        try {
            await this.captureManager.stopCapture();
            this.isRunning = false;
            console.log('✅ Demo stopped');
            this.printStats();
        }
        catch (error) {
            console.error('❌ Failed to stop demo:', error);
            throw error;
        }
    }
    /**
     * Create virtual device and test integration
     */
    async testVirtualDeviceIntegration() {
        if (!this.deviceManager) {
            throw new Error('Device manager not initialized');
        }
        console.log('🔗 Testing virtual device integration...');
        try {
            // Create virtual device
            const deviceHandle = await this.deviceManager.createVirtualDevice();
            console.log(`📱 Created virtual device: ${deviceHandle.id}`);
            // Test device functionality
            const testPassed = await this.deviceManager.testDevice();
            if (testPassed) {
                console.log('✅ Virtual device test passed');
            }
            else {
                console.log('❌ Virtual device test failed');
            }
            // Get device info
            const deviceInfo = this.deviceManager.getDeviceInfo();
            if (deviceInfo) {
                console.log('📋 Device info:');
                console.log(`   Name: ${deviceInfo.name}`);
                console.log(`   Manufacturer: ${deviceInfo.manufacturer}`);
                console.log(`   Sample Rate: ${deviceInfo.sampleRate}Hz`);
                console.log(`   Channels: ${deviceInfo.channelCount}`);
                console.log(`   Virtual: ${deviceInfo.isVirtual ? 'Yes' : 'No'}`);
                console.log(`   Active: ${deviceInfo.isActive ? 'Yes' : 'No'}`);
            }
            // Clean up
            await this.deviceManager.shutdown();
            console.log('🧹 Virtual device cleaned up');
        }
        catch (error) {
            console.error('❌ Virtual device integration test failed:', error);
            throw error;
        }
    }
    /**
     * Monitor performance metrics
     */
    async monitorPerformance(durationMs = 10000) {
        if (!this.captureManager || !this.isRunning) {
            console.log('⚠️ Start demo first to monitor performance');
            return;
        }
        console.log(`📊 Monitoring performance for ${durationMs}ms...`);
        const startTime = Date.now();
        const interval = setInterval(() => {
            const metrics = this.captureManager.getPerformanceMetrics();
            this.printPerformanceMetrics(metrics);
            if (Date.now() - startTime >= durationMs) {
                clearInterval(interval);
                console.log('📊 Performance monitoring complete');
            }
        }, 1000);
    }
    /**
     * Shutdown demo
     */
    async shutdown() {
        console.log('🔌 Shutting down demo...');
        if (this.isRunning) {
            await this.stopDemo();
        }
        if (this.deviceManager) {
            await this.deviceManager.shutdown();
        }
        console.log('✅ Demo shutdown complete');
    }
    // Private helper methods
    handleAudioData(buffer) {
        this.updateStats(buffer);
        // Calculate signal level (RMS)
        const rms = this.calculateRMS(buffer.data);
        const signalLevel = 20 * Math.log10(rms + 1e-10); // Convert to dB
        // Print periodic updates
        if (this.stats.totalFrames % 100 === 0) {
            console.log(`🎵 Frame ${this.stats.totalFrames}: ${signalLevel.toFixed(1)}dB, ${buffer.frameCount} samples`);
        }
    }
    handleCaptureError(error) {
        console.error('🚨 Capture error:', error);
    }
    handleStreamEnd() {
        console.log('🔚 Audio stream ended');
        this.isRunning = false;
    }
    updateStats(buffer) {
        this.stats.totalFrames++;
        this.stats.totalBytes += buffer.data.length * 4; // 4 bytes per Float32
        const rms = this.calculateRMS(buffer.data);
        const signalLevel = 20 * Math.log10(rms + 1e-10);
        // Update average signal level
        this.stats.avgSignalLevel = (this.stats.avgSignalLevel * (this.stats.totalFrames - 1) + signalLevel) / this.stats.totalFrames;
        // Update peak signal level
        if (signalLevel > this.stats.peakSignalLevel) {
            this.stats.peakSignalLevel = signalLevel;
        }
        // Count silent vs active frames
        if (signalLevel < -40) { // Below -40dB considered silent
            this.stats.silentFrames++;
        }
        else {
            this.stats.activeFrames++;
        }
    }
    calculateRMS(data) {
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
            sum += data[i] * data[i];
        }
        return Math.sqrt(sum / data.length);
    }
    resetStats() {
        this.stats = {
            totalFrames: 0,
            totalBytes: 0,
            avgSignalLevel: 0,
            peakSignalLevel: -Infinity,
            silentFrames: 0,
            activeFrames: 0
        };
    }
    printStats() {
        console.log('📈 Final Statistics:');
        console.log(`   Total frames processed: ${this.stats.totalFrames}`);
        console.log(`   Total bytes processed: ${(this.stats.totalBytes / 1024 / 1024).toFixed(2)} MB`);
        console.log(`   Average signal level: ${this.stats.avgSignalLevel.toFixed(1)} dB`);
        console.log(`   Peak signal level: ${this.stats.peakSignalLevel.toFixed(1)} dB`);
        console.log(`   Silent frames: ${this.stats.silentFrames} (${((this.stats.silentFrames / this.stats.totalFrames) * 100).toFixed(1)}%)`);
        console.log(`   Active frames: ${this.stats.activeFrames} (${((this.stats.activeFrames / this.stats.totalFrames) * 100).toFixed(1)}%)`);
    }
    printPerformanceMetrics(metrics) {
        console.log(`⚡ Performance: CPU: ${metrics.cpuUsage.toFixed(1)}%, Memory: ${metrics.memoryUsage.toFixed(1)}MB, Latency: ${metrics.audioLatency.toFixed(1)}ms, Stability: ${metrics.processingStability.toFixed(1)}%`);
    }
}
exports.AudioCaptureDemo = AudioCaptureDemo;
// CLI interface for running the demo
async function runAudioCaptureDemo() {
    const demo = new AudioCaptureDemo();
    try {
        // Initialize
        await demo.initialize();
        // List available devices
        await demo.listInputDevices();
        // Test capture functionality
        console.log('\n🧪 Testing audio capture...');
        await demo.testCapture();
        // Test virtual device integration
        console.log('\n🔗 Testing virtual device integration...');
        await demo.testVirtualDeviceIntegration();
        // Start live demo
        console.log('\n🎬 Starting live audio capture demo...');
        await demo.startDemo();
        // Monitor for 5 seconds
        setTimeout(async () => {
            await demo.monitorPerformance(5000);
            // Stop demo after monitoring
            setTimeout(async () => {
                await demo.shutdown();
            }, 6000);
        }, 1000);
    }
    catch (error) {
        console.error('💥 Demo failed:', error);
        await demo.shutdown();
        process.exit(1);
    }
}
// Export for testing
exports.default = AudioCaptureDemo;
