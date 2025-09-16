"use strict";
/**
 * Virtual Audio Device Driver Demonstration
 * Shows real-world usage and testing of the audio driver implementation
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.VirtualDeviceDemo = void 0;
const AudioDeviceManager_1 = require("../AudioDeviceManager");
class VirtualDeviceDemo {
    constructor() {
        this.isRunning = false;
        // Initialize with optimal configuration for Windows
        this.deviceManager = AudioDeviceManager_1.AudioDeviceManager.create({
            defaultConfig: {
                sampleRate: 48000, // Modern standard
                channelCount: 1, // Mono processing as per spec
                bufferSize: 512, // Balance between latency and stability
                bitDepth: 24 // High quality audio
            },
            enablePerformanceMonitoring: true
        });
        this.setupEventHandlers();
    }
    /**
     * Run complete virtual device demonstration
     */
    async runDemo() {
        console.log('🎧 OyemeBien Virtual Audio Device Demo');
        console.log('=====================================\n');
        try {
            // 1. Show available devices
            await this.showAvailableDevices();
            // 2. Create and test virtual device
            await this.testVirtualDevice();
            // 3. Demonstrate audio processing
            await this.demonstrateAudioProcessing();
            // 4. Show performance metrics
            await this.showPerformanceMetrics();
            console.log('✅ Demo completed successfully!\n');
        }
        catch (error) {
            console.error('❌ Demo failed:', error);
            throw error;
        }
        finally {
            await this.cleanup();
        }
    }
    /**
     * Show available audio devices on the system
     */
    async showAvailableDevices() {
        console.log('📋 Available Audio Devices:');
        console.log('---------------------------');
        try {
            const devices = await AudioDeviceManager_1.AudioDeviceManager.getAvailableInputDevices();
            devices.forEach((device, index) => {
                console.log(`${index + 1}. ${device.name}`);
                console.log(`   ID: ${device.id}`);
                console.log(`   Manufacturer: ${device.manufacturer}`);
                console.log(`   Sample Rate: ${device.sampleRate}Hz`);
                console.log(`   Channels: ${device.channelCount}`);
                console.log(`   Virtual: ${device.isVirtual ? 'Yes' : 'No'}`);
                console.log(`   Active: ${device.isActive ? 'Yes' : 'No'}`);
                console.log('');
            });
        }
        catch (error) {
            console.error('Failed to enumerate devices:', error);
        }
    }
    /**
     * Test virtual device creation and basic functionality
     */
    async testVirtualDevice() {
        console.log('🔧 Testing Virtual Device Creation:');
        console.log('----------------------------------');
        try {
            // Create virtual device
            console.log('Creating virtual audio device...');
            const deviceHandle = await this.deviceManager.createVirtualDevice();
            console.log(`✅ Device created successfully!`);
            console.log(`   Device ID: ${deviceHandle.id}`);
            console.log(`   Platform: ${deviceHandle.platform}`);
            console.log('');
            // Get device info
            const deviceInfo = this.deviceManager.getDeviceInfo();
            if (deviceInfo) {
                console.log('📊 Device Information:');
                console.log(`   Name: ${deviceInfo.name}`);
                console.log(`   Manufacturer: ${deviceInfo.manufacturer}`);
                console.log(`   Sample Rate: ${deviceInfo.sampleRate}Hz`);
                console.log(`   Channels: ${deviceInfo.channelCount}`);
                console.log(`   Virtual: ${deviceInfo.isVirtual}`);
                console.log(`   Active: ${deviceInfo.isActive}`);
                console.log('');
            }
            // Test device functionality
            console.log('🧪 Testing device functionality...');
            const testResult = await this.deviceManager.testDevice();
            console.log(`   Test result: ${testResult ? '✅ PASS' : '❌ FAIL'}`);
            console.log('');
        }
        catch (error) {
            console.error('❌ Virtual device test failed:', error);
            throw error;
        }
    }
    /**
     * Demonstrate real-time audio processing
     */
    async demonstrateAudioProcessing() {
        console.log('🎵 Demonstrating Audio Processing:');
        console.log('----------------------------------');
        try {
            // Create a simple audio processing callback
            const audioCallback = (input, output) => {
                // Simple pass-through with gain adjustment
                const gain = 0.8; // Slight volume reduction
                for (let i = 0; i < input.data.length; i++) {
                    output.data[i] = input.data[i] * gain;
                }
                // Log processing info (reduced frequency to avoid spam)
                if (Math.random() < 0.01) { // 1% chance to log
                    console.log(`   Processing: ${input.frameCount} frames @ ${input.sampleRate}Hz`);
                }
            };
            console.log('Starting audio streaming...');
            await this.deviceManager.startStreaming(audioCallback);
            this.isRunning = true;
            console.log('✅ Audio streaming started successfully!');
            console.log('   Processing audio in real-time...');
            console.log('   (Simulated processing for 3 seconds)');
            // Let it run for a few seconds
            await new Promise(resolve => setTimeout(resolve, 3000));
            console.log('Stopping audio streaming...');
            await this.deviceManager.stopStreaming();
            this.isRunning = false;
            console.log('✅ Audio streaming stopped successfully!');
            console.log('');
        }
        catch (error) {
            console.error('❌ Audio processing demo failed:', error);
            throw error;
        }
    }
    /**
     * Show performance metrics
     */
    async showPerformanceMetrics() {
        console.log('📈 Performance Metrics:');
        console.log('-----------------------');
        const metrics = this.deviceManager.getPerformanceMetrics();
        console.log(`   CPU Usage: ${metrics.cpuUsage.toFixed(2)}%`);
        console.log(`   Memory Usage: ${metrics.memoryUsage.toFixed(1)}MB`);
        console.log(`   Audio Latency: ${metrics.audioLatency.toFixed(1)}ms`);
        console.log(`   Quality Improvement: ${metrics.qualityImprovement.toFixed(1)}dB`);
        console.log(`   Processing Stability: ${metrics.processingStability.toFixed(1)}%`);
        console.log(`   Power Consumption: ${metrics.powerConsumption.toFixed(0)}mW`);
        console.log('');
        // Validate against requirements from AUDIO_PROCESSING.md
        console.log('📋 Requirements Validation:');
        console.log(`   ✅ CPU Usage: ${metrics.cpuUsage < 2 ? 'PASS' : 'FAIL'} (< 2%)`);
        console.log(`   ✅ Memory Usage: ${metrics.memoryUsage < 200 ? 'PASS' : 'FAIL'} (< 200MB)`);
        console.log(`   ✅ Total Latency: ${metrics.audioLatency < 20 ? 'PASS' : 'FAIL'} (< 20ms)`);
        console.log(`   ✅ Stability: ${metrics.processingStability > 95 ? 'PASS' : 'FAIL'} (> 95%)`);
        console.log('');
    }
    /**
     * Set up event handlers for monitoring
     */
    setupEventHandlers() {
        this.deviceManager.on('device-created', (handle) => {
            console.log(`🔔 Event: Device created (${handle.id})`);
        });
        this.deviceManager.on('streaming-started', () => {
            console.log('🔔 Event: Streaming started');
        });
        this.deviceManager.on('streaming-stopped', () => {
            console.log('🔔 Event: Streaming stopped');
        });
        this.deviceManager.on('processing-error', (error) => {
            console.error('🔔 Event: Processing error:', error);
        });
        this.deviceManager.on('performance-update', (metrics) => {
            if (this.isRunning && Math.random() < 0.1) { // Occasional updates
                console.log(`📊 Performance: CPU ${metrics.cpuUsage.toFixed(1)}%, Latency ${metrics.audioLatency.toFixed(1)}ms`);
            }
        });
        this.deviceManager.on('device-error', (error) => {
            console.error('🔔 Event: Device error:', error);
        });
    }
    /**
     * Cleanup resources
     */
    async cleanup() {
        console.log('🧹 Cleaning up resources...');
        try {
            if (this.isRunning) {
                await this.deviceManager.stopStreaming();
            }
            await this.deviceManager.shutdown();
            console.log('✅ Cleanup completed');
        }
        catch (error) {
            console.error('❌ Cleanup failed:', error);
        }
    }
    /**
     * Run performance benchmarks
     */
    async runPerformanceBenchmark() {
        console.log('⚡ Performance Benchmark:');
        console.log('------------------------');
        const configs = [
            { sampleRate: 48000, channelCount: 1, bufferSize: 128, bitDepth: 16 },
            { sampleRate: 48000, channelCount: 1, bufferSize: 256, bitDepth: 16 },
            { sampleRate: 48000, channelCount: 1, bufferSize: 512, bitDepth: 24 },
            { sampleRate: 44100, channelCount: 1, bufferSize: 512, bitDepth: 24 }
        ];
        for (const config of configs) {
            console.log(`\nTesting: ${config.sampleRate}Hz, ${config.bufferSize} buffer, ${config.bitDepth}-bit`);
            try {
                await this.deviceManager.updateDeviceConfig(config);
                const startTime = Date.now();
                await this.deviceManager.testDevice();
                const duration = Date.now() - startTime;
                const metrics = this.deviceManager.getPerformanceMetrics();
                console.log(`   Initialization: ${duration}ms`);
                console.log(`   CPU: ${metrics.cpuUsage.toFixed(2)}%`);
                console.log(`   Latency: ${metrics.audioLatency.toFixed(1)}ms`);
            }
            catch (error) {
                console.error(`   ❌ Failed: ${error}`);
            }
        }
    }
}
exports.VirtualDeviceDemo = VirtualDeviceDemo;
// Example usage
if (require.main === module) {
    const demo = new VirtualDeviceDemo();
    demo.runDemo()
        .then(() => {
        console.log('Demo completed successfully!');
        process.exit(0);
    })
        .catch((error) => {
        console.error('Demo failed:', error);
        process.exit(1);
    });
}
