"use strict";
/**
 * Buffer Management System Demo
 * Tests and demonstrates AUD-003 implementation
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.BufferManagementDemo = void 0;
exports.runBufferManagementDemo = runBufferManagementDemo;
const AudioBufferManager_1 = require("../AudioBufferManager");
const AudioCaptureManager_1 = require("../AudioCaptureManager");
class BufferManagementDemo {
    constructor() {
        // Initialize buffer manager with test configuration
        this.bufferManager = new AudioBufferManager_1.AudioBufferManager({
            sampleRate: 48000,
            channelCount: 1,
            initialBufferSize: 512,
            targetLatency: 20,
            maxBuffers: 3,
            enableAutoResize: true,
            memoryPoolSize: 10
        });
        // Initialize capture manager
        this.captureManager = AudioCaptureManager_1.AudioCaptureManager.create({
            sampleRate: 48000,
            channelCount: 1,
            bufferSize: 512,
            enableMonitoring: true,
            latencyTarget: 20
        });
        this.setupEventHandlers();
    }
    setupEventHandlers() {
        // Buffer manager events
        this.bufferManager.on('initialized', (stats) => {
            console.log('✅ Buffer Manager initialized:', stats);
        });
        this.bufferManager.on('buffer-written', (event) => {
            console.log(`📝 Buffer written - Index: ${event.index}, Timestamp: ${event.timestamp}`);
        });
        this.bufferManager.on('buffer-read', (event) => {
            console.log(`📖 Buffer read - Index: ${event.index}, Size: ${event.buffer.length}`);
        });
        this.bufferManager.on('buffer-underrun', () => {
            console.warn('⚠️  Buffer underrun detected');
        });
        this.bufferManager.on('buffer-overrun', () => {
            console.warn('⚠️  Buffer overrun detected');
        });
        this.bufferManager.on('buffers-resized', (newSize) => {
            console.log(`🔄 Buffers resized to ${newSize} samples`);
        });
        // Capture manager events
        this.captureManager.on('buffer-resized', (newSize) => {
            console.log(`🔄 Capture buffers resized to ${newSize} samples`);
        });
        this.captureManager.on('buffer-underrun', () => {
            console.warn('⚠️  Capture buffer underrun');
        });
        this.captureManager.on('buffer-overrun', () => {
            console.warn('⚠️  Capture buffer overrun');
        });
    }
    /**
     * Test basic buffer operations
     */
    async testBasicOperations() {
        console.log('\n🧪 Testing Basic Buffer Operations...');
        try {
            // Start buffer manager
            this.bufferManager.start();
            // Generate test audio data
            const testData = new Float32Array(512);
            for (let i = 0; i < testData.length; i++) {
                testData[i] = Math.sin((i * 2 * Math.PI * 440) / 48000); // 440Hz tone
            }
            // Test write operations
            console.log('Testing buffer writes...');
            for (let i = 0; i < 5; i++) {
                const success = this.bufferManager.writeBuffer(testData, performance.now());
                console.log(`Write ${i + 1}: ${success ? '✅' : '❌'}`);
                await this.sleep(10); // Small delay
            }
            // Test read operations
            console.log('Testing buffer reads...');
            let readCount = 0;
            while (this.bufferManager.hasDataAvailable() && readCount < 3) {
                const buffer = this.bufferManager.readBuffer();
                console.log(`Read ${readCount + 1}: ${buffer ? '✅' : '❌'} (${buffer?.length} samples)`);
                readCount++;
            }
            // Stop buffer manager
            this.bufferManager.stop();
            console.log('✅ Basic operations test completed');
            return true;
        }
        catch (error) {
            console.error('❌ Basic operations test failed:', error);
            return false;
        }
    }
    /**
     * Test automatic buffer resizing
     */
    async testAutoResize() {
        console.log('\n🧪 Testing Automatic Buffer Resizing...');
        try {
            // Enable auto-resize
            this.bufferManager.updateConfig({ enableAutoResize: true });
            this.bufferManager.start();
            // Simulate varying latency conditions
            const testData = new Float32Array(this.bufferManager.getBufferSize());
            console.log('Simulating high latency scenario...');
            for (let i = 0; i < 20; i++) {
                this.bufferManager.writeBuffer(testData, performance.now());
                await this.sleep(50); // Simulate slow processing
            }
            await this.sleep(3000); // Wait for auto-resize logic
            console.log('Simulating normal latency scenario...');
            for (let i = 0; i < 20; i++) {
                this.bufferManager.writeBuffer(testData, performance.now());
                await this.sleep(10); // Normal processing speed
            }
            await this.sleep(3000); // Wait for auto-resize logic
            this.bufferManager.stop();
            console.log('✅ Auto-resize test completed');
            return true;
        }
        catch (error) {
            console.error('❌ Auto-resize test failed:', error);
            return false;
        }
    }
    /**
     * Test performance under load
     */
    async testPerformance() {
        console.log('\n🧪 Testing Performance Under Load...');
        try {
            this.bufferManager.start();
            const testData = new Float32Array(this.bufferManager.getBufferSize());
            const startTime = performance.now();
            const iterations = 1000;
            console.log(`Performing ${iterations} write/read cycles...`);
            // Performance test
            for (let i = 0; i < iterations; i++) {
                // Fill test data with noise
                for (let j = 0; j < testData.length; j++) {
                    testData[j] = (Math.random() - 0.5) * 0.1;
                }
                // Write buffer
                this.bufferManager.writeBuffer(testData, performance.now());
                // Read buffer if available
                if (this.bufferManager.hasDataAvailable()) {
                    this.bufferManager.readBuffer();
                }
                // Small delay to simulate real-time processing
                if (i % 100 === 0) {
                    await this.sleep(1);
                }
            }
            const endTime = performance.now();
            const totalTime = endTime - startTime;
            const avgTimePerCycle = totalTime / iterations;
            console.log(`Total time: ${totalTime.toFixed(2)}ms`);
            console.log(`Average time per cycle: ${avgTimePerCycle.toFixed(4)}ms`);
            console.log(`Target latency: 20ms, Actual: ${avgTimePerCycle.toFixed(4)}ms`);
            // Check final stats
            const stats = this.bufferManager.getStats();
            console.log('Final Buffer Stats:', stats);
            this.bufferManager.stop();
            const passed = avgTimePerCycle < 1.0; // Should be much less than 1ms per cycle
            console.log(passed ? '✅ Performance test passed' : '❌ Performance test failed');
            return passed;
        }
        catch (error) {
            console.error('❌ Performance test failed:', error);
            return false;
        }
    }
    /**
     * Test integration with audio capture
     */
    async testCaptureIntegration() {
        console.log('\n🧪 Testing Audio Capture Integration...');
        try {
            let audioDataReceived = false;
            let bufferStatsReceived = false;
            // Set up capture with callback
            const session = await this.captureManager.startCapture(undefined, {
                onAudioData: (buffer) => {
                    audioDataReceived = true;
                    console.log(`📊 Audio data received: ${buffer.frameCount} frames`);
                },
                onError: (error) => {
                    console.error('Capture error:', error);
                }
            });
            console.log('Capture session started:', session.id);
            // Monitor buffer stats
            const statsInterval = setInterval(() => {
                const stats = this.captureManager.getBufferStats();
                if (stats.activeBuffers > 0) {
                    bufferStatsReceived = true;
                    console.log(`📈 Buffer Stats - Active: ${stats.activeBuffers}, Memory: ${(stats.memoryUsed / 1024).toFixed(1)}KB`);
                }
            }, 1000);
            // Run for 5 seconds
            await this.sleep(5000);
            clearInterval(statsInterval);
            await this.captureManager.stopCapture();
            const passed = audioDataReceived && bufferStatsReceived;
            console.log(passed ? '✅ Capture integration test passed' : '❌ Capture integration test failed');
            return passed;
        }
        catch (error) {
            console.error('❌ Capture integration test failed:', error);
            return false;
        }
    }
    /**
     * Run all tests
     */
    async runAllTests() {
        console.log('🚀 Starting Buffer Management System Tests...\n');
        const results = {
            basicOps: await this.testBasicOperations(),
            autoResize: await this.testAutoResize(),
            performance: await this.testPerformance(),
            integration: await this.testCaptureIntegration()
        };
        console.log('\n📊 Test Results Summary:');
        console.log(`Basic Operations: ${results.basicOps ? '✅ PASS' : '❌ FAIL'}`);
        console.log(`Auto Resize: ${results.autoResize ? '✅ PASS' : '❌ FAIL'}`);
        console.log(`Performance: ${results.performance ? '✅ PASS' : '❌ FAIL'}`);
        console.log(`Capture Integration: ${results.integration ? '✅ PASS' : '❌ FAIL'}`);
        const passCount = Object.values(results).filter(Boolean).length;
        const totalTests = Object.keys(results).length;
        console.log(`\n🎯 Overall Result: ${passCount}/${totalTests} tests passed`);
        if (passCount === totalTests) {
            console.log('🎉 All tests passed! Buffer management system is working correctly.');
        }
        else {
            console.log('⚠️  Some tests failed. Please review the implementation.');
        }
    }
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}
exports.BufferManagementDemo = BufferManagementDemo;
// Export a function to run the demo
async function runBufferManagementDemo() {
    const demo = new BufferManagementDemo();
    await demo.runAllTests();
}
// Auto-run if this file is executed directly
if (typeof window !== 'undefined') {
    // Browser environment - add to global scope
    window.runBufferManagementDemo = runBufferManagementDemo;
    console.log('Buffer Management Demo loaded. Run with: runBufferManagementDemo()');
}
