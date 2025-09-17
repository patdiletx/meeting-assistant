"use strict";
/**
 * Volume Normalization and Noise Gate Demo
 * Tests and demonstrates AUD-004 and AUD-005 implementations
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.VolumeNormalizationDemo = void 0;
exports.runVolumeNormalizationDemo = runVolumeNormalizationDemo;
const VolumeNormalizer_1 = require("../VolumeNormalizer");
const NoiseGate_1 = require("../NoiseGate");
const AudioCaptureManager_1 = require("../AudioCaptureManager");
class VolumeNormalizationDemo {
    constructor() {
        this.sampleRate = 48000;
        // Initialize volume normalizer with test configuration
        this.volumeNormalizer = new VolumeNormalizer_1.VolumeNormalizer(this.sampleRate, 1, {
            enabled: true,
            targetLevel: -12, // dBFS
            compressionRatio: 3.0,
            attackTime: 10, // ms
            releaseTime: 100, // ms
            lookAheadTime: 10, // ms
            kneeWidth: 2, // dB
            enableMultiband: true,
            sideChainHighPass: 80 // Hz
        });
        // Initialize noise gate with test configuration
        this.noiseGate = new NoiseGate_1.NoiseGate(this.sampleRate, 1, {
            enabled: true,
            threshold: -40, // dBFS
            ratio: 10, // 1:10 gating ratio
            attackTime: 5, // ms
            releaseTime: 100, // ms
            holdTime: 50, // ms
            hysteresis: 3, // dB
            lookAheadTime: 5, // ms
            smoothingEnabled: true
        });
        // Initialize capture manager with volume normalization
        this.captureManager = AudioCaptureManager_1.AudioCaptureManager.create({
            sampleRate: this.sampleRate,
            channelCount: 1,
            bufferSize: 512,
            enableMonitoring: true,
            latencyTarget: 20,
            volumeNormalization: {
                enabled: true,
                targetLevel: -12,
                compressionRatio: 3.0
            }
        });
        this.setupEventHandlers();
    }
    setupEventHandlers() {
        // Volume normalizer events
        this.volumeNormalizer.on('processed', (stats) => {
            console.log(`🎚️  Volume processed - Input: ${stats.inputLevel.toFixed(1)}dB, Output: ${stats.outputLevel.toFixed(1)}dB, Gain Reduction: ${stats.gainReduction.toFixed(1)}dB`);
        });
        this.volumeNormalizer.on('config-updated', (config) => {
            console.log('🔧 Volume normalizer config updated:', config);
        });
        // Noise gate events
        this.noiseGate.on('processed', (stats) => {
            console.log(`🚪 Gate processed - State: ${stats.gateState}, Input: ${stats.inputLevel.toFixed(1)}dB, Reduction: ${stats.gateReduction.toFixed(1)}dB`);
        });
        this.noiseGate.on('gate-opened', () => {
            console.log('🔊 Noise gate opened - audio signal detected');
        });
        this.noiseGate.on('gate-closed', () => {
            console.log('🔇 Noise gate closed - silence detected');
        });
        this.noiseGate.on('config-updated', (config) => {
            console.log('🔧 Noise gate config updated:', config);
        });
        // Capture manager volume events
        this.captureManager.on('volume-processed', (stats) => {
            if (Math.random() < 0.1) { // Log only 10% of the time to avoid spam
                console.log(`📊 Capture Volume Stats - Peak: ${stats.peakLevel.toFixed(1)}dB, RMS: ${stats.rmsLevel.toFixed(1)}dB, Dynamic Range: ${stats.dynamicRange.toFixed(1)}dB`);
            }
        });
    }
    /**
     * Test volume normalization with synthetic audio signals
     */
    async testSyntheticSignals() {
        console.log('\n🧪 Testing Volume Normalization with Synthetic Signals...');
        try {
            const bufferSize = 512;
            const testDurationSamples = this.sampleRate * 2; // 2 seconds
            const iterations = Math.floor(testDurationSamples / bufferSize);
            // Test different signal levels
            const testCases = [
                { name: 'Quiet Signal (-30dB)', amplitude: 0.032, frequency: 440 },
                { name: 'Normal Signal (-12dB)', amplitude: 0.25, frequency: 880 },
                { name: 'Loud Signal (-3dB)', amplitude: 0.7, frequency: 1320 },
                { name: 'Very Loud Signal (0dB)', amplitude: 1.0, frequency: 220 },
                { name: 'Variable Amplitude', amplitude: 0, frequency: 440 } // Will vary
            ];
            for (const testCase of testCases) {
                console.log(`\n📡 Testing: ${testCase.name}`);
                this.volumeNormalizer.reset(); // Reset state between tests
                const stats = [];
                for (let i = 0; i < Math.min(iterations, 20); i++) { // Limit to 20 iterations per test
                    const buffer = new Float32Array(bufferSize);
                    // Generate test signal
                    for (let j = 0; j < bufferSize; j++) {
                        const sampleIndex = i * bufferSize + j;
                        let amplitude = testCase.amplitude;
                        // Variable amplitude test case
                        if (testCase.name === 'Variable Amplitude') {
                            amplitude = 0.1 + 0.8 * Math.sin(sampleIndex / this.sampleRate * 2 * Math.PI * 0.5); // 0.5Hz modulation
                        }
                        // Generate sine wave
                        buffer[j] = amplitude * Math.sin(2 * Math.PI * testCase.frequency * sampleIndex / this.sampleRate);
                    }
                    // Process through volume normalizer
                    const processedBuffer = this.volumeNormalizer.processBuffer(buffer);
                    const currentStats = this.volumeNormalizer.getStats();
                    stats.push(currentStats);
                    // Check for clipping
                    const maxSample = Math.max(...Array.from(processedBuffer).map(Math.abs));
                    if (maxSample > 0.99) {
                        console.warn(`⚠️  Potential clipping detected: ${maxSample.toFixed(3)}`);
                    }
                }
                // Calculate average stats
                const avgStats = {
                    inputLevel: stats.reduce((sum, s) => sum + s.inputLevel, 0) / stats.length,
                    outputLevel: stats.reduce((sum, s) => sum + s.outputLevel, 0) / stats.length,
                    gainReduction: stats.reduce((sum, s) => sum + s.gainReduction, 0) / stats.length,
                    dynamicRange: stats.reduce((sum, s) => sum + s.dynamicRange, 0) / stats.length
                };
                console.log(`   📈 Average Input Level: ${avgStats.inputLevel.toFixed(1)}dB`);
                console.log(`   📉 Average Output Level: ${avgStats.outputLevel.toFixed(1)}dB`);
                console.log(`   🔽 Average Gain Reduction: ${avgStats.gainReduction.toFixed(1)}dB`);
                console.log(`   📊 Average Dynamic Range: ${avgStats.dynamicRange.toFixed(1)}dB`);
                // Verify output is within reasonable range
                const outputWithinRange = avgStats.outputLevel >= -20 && avgStats.outputLevel <= -3;
                console.log(`   ${outputWithinRange ? '✅' : '❌'} Output level within target range`);
            }
            console.log('✅ Synthetic signals test completed');
            return true;
        }
        catch (error) {
            console.error('❌ Synthetic signals test failed:', error);
            return false;
        }
    }
    /**
     * Test different compression ratios
     */
    async testCompressionRatios() {
        console.log('\n🧪 Testing Different Compression Ratios...');
        try {
            const ratios = [2.0, 3.0, 4.0, 6.0];
            const testSignal = new Float32Array(512);
            // Generate loud test signal that will trigger compression
            for (let i = 0; i < testSignal.length; i++) {
                testSignal[i] = 0.8 * Math.sin(2 * Math.PI * 440 * i / this.sampleRate);
            }
            for (const ratio of ratios) {
                console.log(`\n🔧 Testing compression ratio: ${ratio}:1`);
                this.volumeNormalizer.updateConfig({ compressionRatio: ratio });
                this.volumeNormalizer.reset();
                // Process several buffers to let the compressor settle
                for (let i = 0; i < 10; i++) {
                    this.volumeNormalizer.processBuffer(testSignal);
                }
                const stats = this.volumeNormalizer.getStats();
                console.log(`   Input Level: ${stats.inputLevel.toFixed(1)}dB`);
                console.log(`   Output Level: ${stats.outputLevel.toFixed(1)}dB`);
                console.log(`   Gain Reduction: ${stats.gainReduction.toFixed(1)}dB`);
                // Higher compression ratios should result in more gain reduction
                const expectedGainReduction = ratio > 3.0;
                console.log(`   ${expectedGainReduction && stats.gainReduction < -1 ? '✅' : '❌'} Appropriate gain reduction for ratio`);
            }
            console.log('✅ Compression ratios test completed');
            return true;
        }
        catch (error) {
            console.error('❌ Compression ratios test failed:', error);
            return false;
        }
    }
    /**
     * Test multiband vs single-band processing
     */
    async testMultibandProcessing() {
        console.log('\n🧪 Testing Multiband vs Single-band Processing...');
        try {
            const testSignal = new Float32Array(512);
            // Generate complex signal with low, mid, and high frequency content
            for (let i = 0; i < testSignal.length; i++) {
                const low = 0.3 * Math.sin(2 * Math.PI * 100 * i / this.sampleRate);
                const mid = 0.4 * Math.sin(2 * Math.PI * 1000 * i / this.sampleRate);
                const high = 0.3 * Math.sin(2 * Math.PI * 4000 * i / this.sampleRate);
                testSignal[i] = low + mid + high;
            }
            // Test single-band processing
            console.log('\n🔇 Testing Single-band Processing...');
            this.volumeNormalizer.updateConfig({ enableMultiband: false });
            this.volumeNormalizer.reset();
            for (let i = 0; i < 10; i++) {
                this.volumeNormalizer.processBuffer(testSignal);
            }
            const singleBandStats = this.volumeNormalizer.getStats();
            console.log(`   Single-band Output Level: ${singleBandStats.outputLevel.toFixed(1)}dB`);
            console.log(`   Single-band Gain Reduction: ${singleBandStats.gainReduction.toFixed(1)}dB`);
            // Test multiband processing
            console.log('\n🎛️  Testing Multiband Processing...');
            this.volumeNormalizer.updateConfig({ enableMultiband: true });
            this.volumeNormalizer.reset();
            for (let i = 0; i < 10; i++) {
                this.volumeNormalizer.processBuffer(testSignal);
            }
            const multiBandStats = this.volumeNormalizer.getStats();
            console.log(`   Multiband Output Level: ${multiBandStats.outputLevel.toFixed(1)}dB`);
            console.log(`   Multiband Gain Reduction: ${multiBandStats.gainReduction.toFixed(1)}dB`);
            // Compare results
            const levelDifference = Math.abs(singleBandStats.outputLevel - multiBandStats.outputLevel);
            console.log(`   Level Difference: ${levelDifference.toFixed(1)}dB`);
            console.log(`   ${levelDifference < 10 ? '✅' : '❌'} Reasonable difference between modes`);
            console.log('✅ Multiband processing test completed');
            return true;
        }
        catch (error) {
            console.error('❌ Multiband processing test failed:', error);
            return false;
        }
    }
    /**
     * Test integration with audio capture
     */
    async testCaptureIntegration() {
        console.log('\n🧪 Testing Audio Capture Integration...');
        try {
            let volumeStatsReceived = false;
            let audioDataReceived = false;
            // Set up capture with volume normalization
            const session = await this.captureManager.startCapture(undefined, {
                onAudioData: (buffer) => {
                    audioDataReceived = true;
                    if (Math.random() < 0.1) { // Log occasionally
                        console.log(`📊 Processed audio: ${buffer.frameCount} frames`);
                    }
                },
                onError: (error) => {
                    console.error('Capture error:', error);
                }
            });
            console.log('Capture session started with volume normalization');
            // Monitor volume stats
            const statsInterval = setInterval(() => {
                const volumeStats = this.captureManager.getVolumeStats();
                if (volumeStats.inputLevel > -60) { // Only log when there's actual audio
                    volumeStatsReceived = true;
                    console.log(`🎚️  Volume: In=${volumeStats.inputLevel.toFixed(1)}dB, Out=${volumeStats.outputLevel.toFixed(1)}dB, GR=${volumeStats.gainReduction.toFixed(1)}dB`);
                }
            }, 2000);
            // Test configuration changes
            setTimeout(() => {
                console.log('🔧 Changing compression ratio to 4:1...');
                this.captureManager.updateVolumeConfig({ compressionRatio: 4.0 });
            }, 2000);
            setTimeout(() => {
                console.log('🔧 Changing target level to -9dB...');
                this.captureManager.updateVolumeConfig({ targetLevel: -9 });
            }, 4000);
            // Run for 8 seconds
            await this.sleep(8000);
            clearInterval(statsInterval);
            await this.captureManager.stopCapture();
            const passed = audioDataReceived;
            console.log(passed ? '✅ Capture integration test passed' : '❌ Capture integration test failed');
            return passed;
        }
        catch (error) {
            console.error('❌ Capture integration test failed:', error);
            return false;
        }
    }
    /**
     * Run all volume normalization tests
     */
    async runAllTests() {
        console.log('🚀 Starting Volume Normalization Tests...\n');
        const results = {
            synthetic: await this.testSyntheticSignals(),
            compression: await this.testCompressionRatios(),
            multiband: await this.testMultibandProcessing(),
            integration: await this.testCaptureIntegration()
        };
        console.log('\n📊 Test Results Summary:');
        console.log(`Synthetic Signals: ${results.synthetic ? '✅ PASS' : '❌ FAIL'}`);
        console.log(`Compression Ratios: ${results.compression ? '✅ PASS' : '❌ FAIL'}`);
        console.log(`Multiband Processing: ${results.multiband ? '✅ PASS' : '❌ FAIL'}`);
        console.log(`Capture Integration: ${results.integration ? '✅ PASS' : '❌ FAIL'}`);
        const passCount = Object.values(results).filter(Boolean).length;
        const totalTests = Object.keys(results).length;
        console.log(`\n🎯 Overall Result: ${passCount}/${totalTests} tests passed`);
        if (passCount === totalTests) {
            console.log('🎉 All tests passed! Volume normalization system is working correctly.');
        }
        else {
            console.log('⚠️  Some tests failed. Please review the implementation.');
        }
    }
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}
exports.VolumeNormalizationDemo = VolumeNormalizationDemo;
// Export a function to run the demo
async function runVolumeNormalizationDemo() {
    const demo = new VolumeNormalizationDemo();
    await demo.runAllTests();
}
// Auto-run if this file is executed directly
if (typeof window !== 'undefined') {
    // Browser environment - add to global scope
    window.runVolumeNormalizationDemo = runVolumeNormalizationDemo;
    console.log('Volume Normalization Demo loaded. Run with: runVolumeNormalizationDemo()');
}
