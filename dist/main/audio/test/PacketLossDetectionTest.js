"use strict";
/**
 * Unit tests for Packet Loss Detection module
 * Tests ENH-003 implementation
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PacketLossDetectionTest = void 0;
const PacketLossDetection_1 = require("../PacketLossDetection");
class PacketLossDetectionTest {
    constructor() {
        this.sampleRate = 48000;
        this.testResults = {};
        this.packetLossDetector = new PacketLossDetection_1.PacketLossDetection(this.sampleRate);
    }
    /**
     * Run all tests
     */
    async runAllTests() {
        console.log('🧪 Running Packet Loss Detection Tests...\n');
        try {
            await this.testBasicInitialization();
            await this.testConfigurationManagement();
            await this.testGapDetection();
            await this.testGapRecovery();
            await this.testVoiceLearning();
            await this.testPerformanceMetrics();
            await this.testEdgeCases();
            const totalTests = Object.keys(this.testResults).length;
            const passedTests = Object.values(this.testResults).filter(result => result).length;
            console.log(`\n📊 Test Results: ${passedTests}/${totalTests} tests passed`);
            if (passedTests === totalTests) {
                console.log('✅ All Packet Loss Detection tests passed!');
                return true;
            }
            else {
                console.log('❌ Some tests failed:');
                Object.entries(this.testResults).forEach(([test, passed]) => {
                    if (!passed) {
                        console.log(`  - ${test}`);
                    }
                });
                return false;
            }
        }
        catch (error) {
            console.error('❌ Test execution failed:', error);
            return false;
        }
    }
    /**
     * Test basic initialization
     */
    async testBasicInitialization() {
        console.log('Testing basic initialization...');
        const config = this.packetLossDetector.getConfig();
        this.testResults['Basic Config Load'] = config.enabled === true;
        this.testResults['Default Detection Threshold'] = config.detectionThreshold === 50;
        this.testResults['Default Max Gap Fill'] = config.maxGapFill === 500;
        const stats = this.packetLossDetector.getStats();
        this.testResults['Initial Stats'] = stats.dropletsDetected === 0;
        console.log('  ✓ Initialization tests completed');
    }
    /**
     * Test configuration management
     */
    async testConfigurationManagement() {
        console.log('Testing configuration management...');
        // Test config updates
        this.packetLossDetector.updateConfig({
            detectionThreshold: 75,
            maxGapFill: 300
        });
        const updatedConfig = this.packetLossDetector.getConfig();
        this.testResults['Config Update - Detection Threshold'] = updatedConfig.detectionThreshold === 75;
        this.testResults['Config Update - Max Gap Fill'] = updatedConfig.maxGapFill === 300;
        // Test voice profile setting
        const testVoiceProfile = {
            fundamentalFreq: 150,
            formantFrequencies: [700, 1220, 2600],
            spectralEnvelope: new Float32Array(64).fill(1.0),
            temporalPatterns: new Float32Array(32).fill(0.5),
            energyProfile: 0.1,
            lastUpdated: Date.now()
        };
        this.packetLossDetector.updateConfig({
            voiceCharacteristics: testVoiceProfile
        });
        const profile = this.packetLossDetector.getVoiceProfile();
        this.testResults['Voice Profile Setting'] = profile !== null && profile.fundamentalFreq === 150;
        console.log('  ✓ Configuration management tests completed');
    }
    /**
     * Test gap detection functionality
     */
    async testGapDetection() {
        console.log('Testing gap detection...');
        this.packetLossDetector.start();
        // Create test audio with normal content
        const normalAudio = this.createTestAudio(512, 0.1, 440); // 440Hz tone
        // Process normal audio first
        this.packetLossDetector.processAudioBuffer(normalAudio);
        // Simulate a timing gap by waiting
        await new Promise(resolve => setTimeout(resolve, 100)); // 100ms gap
        // Create audio buffer that should trigger gap detection
        const audioAfterGap = this.createTestAudio(512, 0.1, 440);
        let gapDetected = false;
        this.packetLossDetector.on('gap-detection', () => {
            gapDetected = true;
        });
        this.packetLossDetector.processAudioBuffer(audioAfterGap);
        // Wait a bit for async processing
        await new Promise(resolve => setTimeout(resolve, 50));
        this.testResults['Gap Detection - Timing'] = gapDetected;
        // Test energy-based gap detection
        const silentAudio = this.createSilentAudio(512);
        const audioWithGap = this.createAudioWithGap(1024, 256); // 256 sample gap
        this.packetLossDetector.processAudioBuffer(audioWithGap);
        const stats = this.packetLossDetector.getStats();
        this.testResults['Gap Detection - Energy'] = stats.dropletsDetected > 0;
        console.log('  ✓ Gap detection tests completed');
    }
    /**
     * Test gap recovery functionality
     */
    async testGapRecovery() {
        console.log('Testing gap recovery...');
        let recoveryAttempted = false;
        this.packetLossDetector.on('gap-recovered', () => {
            recoveryAttempted = true;
        });
        // Create audio with a recoverable gap
        const audioWithSmallGap = this.createAudioWithGap(1024, 128); // Small gap
        this.packetLossDetector.processAudioBuffer(audioWithSmallGap);
        await new Promise(resolve => setTimeout(resolve, 50));
        const stats = this.packetLossDetector.getStats();
        this.testResults['Gap Recovery Attempted'] = recoveryAttempted || stats.dropletsRecovered > 0;
        // Test recovery success rate calculation
        this.testResults['Recovery Success Rate'] = typeof stats.recoverySuccessRate === 'number';
        console.log('  ✓ Gap recovery tests completed');
    }
    /**
     * Test voice learning functionality
     */
    async testVoiceLearning() {
        console.log('Testing voice learning...');
        let learningProgress = false;
        this.packetLossDetector.on('voice-learning-progress', (progress) => {
            learningProgress = progress > 0;
        });
        // Feed some voice-like audio for learning
        for (let i = 0; i < 10; i++) {
            const voiceAudio = this.createTestAudio(512, 0.1, 150 + i * 10); // Varying frequencies
            this.packetLossDetector.processAudioBuffer(voiceAudio);
        }
        await new Promise(resolve => setTimeout(resolve, 100));
        const stats = this.packetLossDetector.getStats();
        this.testResults['Voice Learning Progress'] = learningProgress || stats.voiceAdaptationProgress > 0;
        // Test voice learning reset
        this.packetLossDetector.resetVoiceLearning();
        const statsAfterReset = this.packetLossDetector.getStats();
        this.testResults['Voice Learning Reset'] = statsAfterReset.voiceAdaptationProgress === 0;
        console.log('  ✓ Voice learning tests completed');
    }
    /**
     * Test performance metrics
     */
    async testPerformanceMetrics() {
        console.log('Testing performance metrics...');
        // Process several buffers to get performance data
        for (let i = 0; i < 5; i++) {
            const testAudio = this.createTestAudio(512, 0.1, 440);
            this.packetLossDetector.processAudioBuffer(testAudio);
        }
        const stats = this.packetLossDetector.getStats();
        this.testResults['Processing Latency Measured'] = typeof stats.processingLatency === 'number';
        this.testResults['Processing Latency Reasonable'] = stats.processingLatency < 10; // Should be < 10ms
        console.log('  ✓ Performance metrics tests completed');
    }
    /**
     * Test edge cases
     */
    async testEdgeCases() {
        console.log('Testing edge cases...');
        // Test with empty buffer
        const emptyBuffer = {
            data: new Float32Array(0),
            sampleRate: this.sampleRate,
            channels: 1,
            frameCount: 0,
            timestamp: performance.now()
        };
        try {
            this.packetLossDetector.processAudioBuffer(emptyBuffer);
            this.testResults['Empty Buffer Handling'] = true;
        }
        catch (error) {
            this.testResults['Empty Buffer Handling'] = false;
        }
        // Test with very large buffer
        const largeBuffer = this.createTestAudio(8192, 0.1, 440);
        try {
            this.packetLossDetector.processAudioBuffer(largeBuffer);
            this.testResults['Large Buffer Handling'] = true;
        }
        catch (error) {
            this.testResults['Large Buffer Handling'] = false;
        }
        // Test stop/start cycle
        this.packetLossDetector.stop();
        this.packetLossDetector.start();
        this.testResults['Stop/Start Cycle'] = true;
        console.log('  ✓ Edge case tests completed');
    }
    /**
     * Create test audio buffer with sine wave
     */
    createTestAudio(samples, amplitude, frequency) {
        const data = new Float32Array(samples);
        for (let i = 0; i < samples; i++) {
            data[i] = amplitude * Math.sin(2 * Math.PI * frequency * i / this.sampleRate);
        }
        return {
            data: data,
            sampleRate: this.sampleRate,
            channels: 1,
            frameCount: samples,
            timestamp: performance.now()
        };
    }
    /**
     * Create silent audio buffer
     */
    createSilentAudio(samples) {
        return {
            data: new Float32Array(samples), // Already initialized to zeros
            sampleRate: this.sampleRate,
            channels: 1,
            frameCount: samples,
            timestamp: performance.now()
        };
    }
    /**
     * Create audio buffer with a gap (silence) in the middle
     */
    createAudioWithGap(totalSamples, gapSamples) {
        const data = new Float32Array(totalSamples);
        const preGapSamples = (totalSamples - gapSamples) / 2;
        const postGapStart = preGapSamples + gapSamples;
        // Fill pre-gap with audio
        for (let i = 0; i < preGapSamples; i++) {
            data[i] = 0.1 * Math.sin(2 * Math.PI * 440 * i / this.sampleRate);
        }
        // Gap is already silent (zeros)
        // Fill post-gap with audio
        for (let i = postGapStart; i < totalSamples; i++) {
            data[i] = 0.1 * Math.sin(2 * Math.PI * 440 * i / this.sampleRate);
        }
        return {
            data: data,
            sampleRate: this.sampleRate,
            channels: 1,
            frameCount: totalSamples,
            timestamp: performance.now()
        };
    }
    /**
     * Cleanup resources
     */
    cleanup() {
        this.packetLossDetector.stop();
        this.packetLossDetector.removeAllListeners();
    }
}
exports.PacketLossDetectionTest = PacketLossDetectionTest;
// Export for use in other test files
exports.default = PacketLossDetectionTest;
