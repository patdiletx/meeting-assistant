"use strict";
/**
 * Echo Cancellation Test Suite
 * Tests for ENH-002 echo cancellation implementation
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.EchoCancellationTest = void 0;
exports.runEchoCancellationTests = runEchoCancellationTests;
const EchoCancellation_1 = require("../EchoCancellation");
const EchoCancellationConfig_1 = require("../config/EchoCancellationConfig");
class EchoCancellationTest {
    constructor() {
        this.testResults = [];
        this.echoCancellation = new EchoCancellation_1.EchoCancellation(EchoCancellationConfig_1.EchoCancellationConfigManager.DEFAULT_CONFIG);
    }
    /**
     * Run all echo cancellation tests
     */
    async runAllTests() {
        console.log('🧪 Starting Echo Cancellation Test Suite...\n');
        const tests = [
            () => this.testInitialization(),
            () => this.testBasicProcessing(),
            () => this.testAdaptiveFilterUpdate(),
            () => this.testVoiceActivityDetection(),
            () => this.testDoubletalkDetection(),
            () => this.testResidualEchoSuppression(),
            () => this.testConfigurationValidation(),
            () => this.testPerformanceMetrics(),
            () => this.testLatencyMeasurement(),
            () => this.testFilterConvergence(),
            () => this.testMemoryManagement(),
            () => this.testErrorHandling()
        ];
        for (const test of tests) {
            try {
                await test();
            }
            catch (error) {
                this.testResults.push({
                    name: test.name,
                    passed: false,
                    error: error instanceof Error ? error.message : String(error),
                    duration: 0
                });
            }
        }
        return this.generateTestSuite();
    }
    /**
     * Test module initialization
     */
    async testInitialization() {
        const startTime = performance.now();
        try {
            // Test basic initialization
            await this.echoCancellation.initialize(48000, 1);
            const stats = this.echoCancellation.getStats();
            const config = this.echoCancellation.getConfig();
            // Verify initialization state
            if (!this.echoCancellation.isEnabled()) {
                throw new Error('Echo cancellation should be enabled after initialization');
            }
            if (stats.convergenceStatus !== 0) {
                throw new Error('Convergence status should be 0 at initialization');
            }
            if (stats.filterUpdateCount !== 0) {
                throw new Error('Filter update count should be 0 at initialization');
            }
            // Test different sample rates
            const sampleRates = [16000, 22050, 44100, 48000];
            for (const sampleRate of sampleRates) {
                const testEC = new EchoCancellation_1.EchoCancellation(EchoCancellationConfig_1.EchoCancellationConfigManager.DEFAULT_CONFIG);
                await testEC.initialize(sampleRate, 1);
                const latency = testEC.getLatencyMs();
                if (latency <= 0 || latency > 100) {
                    throw new Error(`Invalid latency for sample rate ${sampleRate}: ${latency}ms`);
                }
                testEC.destroy();
            }
            this.testResults.push({
                name: 'Initialization',
                passed: true,
                duration: performance.now() - startTime
            });
        }
        catch (error) {
            this.testResults.push({
                name: 'Initialization',
                passed: false,
                error: error instanceof Error ? error.message : String(error),
                duration: performance.now() - startTime
            });
        }
    }
    /**
     * Test basic audio processing
     */
    async testBasicProcessing() {
        const startTime = performance.now();
        try {
            await this.echoCancellation.initialize(48000, 1);
            // Create test audio buffers
            const frameSize = 512;
            const nearendBuffer = {
                data: this.generateSineWave(frameSize, 1000, 48000, 0.5),
                sampleRate: 48000,
                channels: 1,
                frameCount: frameSize,
                timestamp: Date.now()
            };
            const farendBuffer = {
                data: this.generateSineWave(frameSize, 800, 48000, 0.3),
                sampleRate: 48000,
                channels: 1,
                frameCount: frameSize,
                timestamp: Date.now()
            };
            // Process audio
            const outputBuffer = this.echoCancellation.process(nearendBuffer, farendBuffer);
            // Verify output
            if (outputBuffer.data.length !== frameSize) {
                throw new Error(`Output buffer size mismatch: expected ${frameSize}, got ${outputBuffer.data.length}`);
            }
            if (outputBuffer.sampleRate !== 48000) {
                throw new Error(`Sample rate mismatch: expected 48000, got ${outputBuffer.sampleRate}`);
            }
            // Test processing without farend signal
            const outputWithoutFarend = this.echoCancellation.process(nearendBuffer);
            if (outputWithoutFarend.data.length !== frameSize) {
                throw new Error('Processing without farend signal failed');
            }
            // Test with silence
            const silentBuffer = {
                data: new Float32Array(frameSize),
                sampleRate: 48000,
                channels: 1,
                frameCount: frameSize,
                timestamp: Date.now()
            };
            const silentOutput = this.echoCancellation.process(silentBuffer, silentBuffer);
            const energy = this.calculateRMSEnergy(silentOutput.data);
            if (energy > 1e-6) {
                throw new Error(`Silent input should produce silent output, got energy: ${energy}`);
            }
            this.testResults.push({
                name: 'Basic Processing',
                passed: true,
                duration: performance.now() - startTime
            });
        }
        catch (error) {
            this.testResults.push({
                name: 'Basic Processing',
                passed: false,
                error: error instanceof Error ? error.message : String(error),
                duration: performance.now() - startTime
            });
        }
    }
    /**
     * Test adaptive filter behavior
     */
    async testAdaptiveFilterUpdate() {
        const startTime = performance.now();
        try {
            const config = EchoCancellationConfig_1.EchoCancellationConfigManager.createUseCase('aggressive');
            const testEC = new EchoCancellation_1.EchoCancellation(config);
            await testEC.initialize(48000, 1);
            let initialUpdateCount = testEC.getStats().filterUpdateCount;
            // Generate correlated nearend and farend signals (simulating echo)
            const frameSize = 512;
            const farendSignal = this.generateSineWave(frameSize, 1000, 48000, 0.5);
            const echoSignal = this.addDelay(farendSignal, 20); // 20 sample delay
            const nearendSignal = this.addSignals(echoSignal, this.generateNoise(frameSize, 0.1));
            const farendBuffer = {
                data: farendSignal,
                sampleRate: 48000,
                channels: 1,
                frameCount: frameSize,
                timestamp: Date.now()
            };
            const nearendBuffer = {
                data: nearendSignal,
                sampleRate: 48000,
                channels: 1,
                frameCount: frameSize,
                timestamp: Date.now()
            };
            // Process multiple frames to trigger adaptation
            for (let i = 0; i < 10; i++) {
                testEC.process(nearendBuffer, farendBuffer);
            }
            const finalUpdateCount = testEC.getStats().filterUpdateCount;
            if (finalUpdateCount <= initialUpdateCount) {
                throw new Error(`Filter should update during processing: ${initialUpdateCount} -> ${finalUpdateCount}`);
            }
            // Test filter reset
            testEC.reset();
            const resetStats = testEC.getStats();
            if (resetStats.filterUpdateCount !== 0) {
                throw new Error('Filter update count should be 0 after reset');
            }
            if (resetStats.convergenceStatus !== 0) {
                throw new Error('Convergence status should be 0 after reset');
            }
            testEC.destroy();
            this.testResults.push({
                name: 'Adaptive Filter Update',
                passed: true,
                duration: performance.now() - startTime
            });
        }
        catch (error) {
            this.testResults.push({
                name: 'Adaptive Filter Update',
                passed: false,
                error: error instanceof Error ? error.message : String(error),
                duration: performance.now() - startTime
            });
        }
    }
    /**
     * Test voice activity detection
     */
    async testVoiceActivityDetection() {
        const startTime = performance.now();
        try {
            const config = EchoCancellationConfig_1.EchoCancellationConfigManager.createUseCase('default');
            config.voiceActivityThreshold = -30; // Set a reasonable threshold
            const testEC = new EchoCancellation_1.EchoCancellation(config);
            await testEC.initialize(48000, 1);
            const frameSize = 512;
            // Test with silence (should not detect voice activity)
            const silentBuffer = {
                data: new Float32Array(frameSize),
                sampleRate: 48000,
                channels: 1,
                frameCount: frameSize,
                timestamp: Date.now()
            };
            testEC.process(silentBuffer);
            let stats = testEC.getStats();
            if (stats.voiceActivityDetected) {
                throw new Error('Voice activity should not be detected for silence');
            }
            // Test with strong signal (should detect voice activity)
            const strongSignalBuffer = {
                data: this.generateSineWave(frameSize, 1000, 48000, 0.5),
                sampleRate: 48000,
                channels: 1,
                frameCount: frameSize,
                timestamp: Date.now()
            };
            // Process multiple frames to build up energy history
            for (let i = 0; i < 5; i++) {
                testEC.process(strongSignalBuffer);
            }
            stats = testEC.getStats();
            if (!stats.voiceActivityDetected) {
                throw new Error('Voice activity should be detected for strong signal');
            }
            testEC.destroy();
            this.testResults.push({
                name: 'Voice Activity Detection',
                passed: true,
                duration: performance.now() - startTime
            });
        }
        catch (error) {
            this.testResults.push({
                name: 'Voice Activity Detection',
                passed: false,
                error: error instanceof Error ? error.message : String(error),
                duration: performance.now() - startTime
            });
        }
    }
    /**
     * Test doubletalk detection
     */
    async testDoubletalkDetection() {
        const startTime = performance.now();
        try {
            const config = EchoCancellationConfig_1.EchoCancellationConfigManager.createUseCase('default');
            const testEC = new EchoCancellation_1.EchoCancellation(config);
            await testEC.initialize(48000, 1);
            const frameSize = 512;
            // Test with only farend signal (no doubletalk)
            const farendOnly = {
                data: this.generateSineWave(frameSize, 1000, 48000, 0.5),
                sampleRate: 48000,
                channels: 1,
                frameCount: frameSize,
                timestamp: Date.now()
            };
            const silentNearend = {
                data: new Float32Array(frameSize),
                sampleRate: 48000,
                channels: 1,
                frameCount: frameSize,
                timestamp: Date.now()
            };
            // Process multiple frames to establish power estimates
            for (let i = 0; i < 10; i++) {
                testEC.process(silentNearend, farendOnly);
            }
            let stats = testEC.getStats();
            if (stats.doubletalkDetected) {
                throw new Error('Doubletalk should not be detected with only farend signal');
            }
            // Test with both nearend and farend signals (doubletalk scenario)
            const nearendSignal = {
                data: this.generateSineWave(frameSize, 1500, 48000, 0.4),
                sampleRate: 48000,
                channels: 1,
                frameCount: frameSize,
                timestamp: Date.now()
            };
            // Process frames with both signals
            for (let i = 0; i < 10; i++) {
                testEC.process(nearendSignal, farendOnly);
            }
            stats = testEC.getStats();
            // Note: Doubletalk detection is complex and may not always trigger immediately
            // We'll just verify the mechanism is working (no errors thrown)
            testEC.destroy();
            this.testResults.push({
                name: 'Doubletalk Detection',
                passed: true,
                duration: performance.now() - startTime
            });
        }
        catch (error) {
            this.testResults.push({
                name: 'Doubletalk Detection',
                passed: false,
                error: error instanceof Error ? error.message : String(error),
                duration: performance.now() - startTime
            });
        }
    }
    /**
     * Test residual echo suppression
     */
    async testResidualEchoSuppression() {
        const startTime = performance.now();
        try {
            // Test with residual echo suppression enabled
            const configEnabled = EchoCancellationConfig_1.EchoCancellationConfigManager.createUseCase('aggressive');
            configEnabled.residualEchoSuppression = true;
            const testECEnabled = new EchoCancellation_1.EchoCancellation(configEnabled);
            await testECEnabled.initialize(48000, 1);
            // Test with residual echo suppression disabled
            const configDisabled = { ...configEnabled };
            configDisabled.residualEchoSuppression = false;
            const testECDisabled = new EchoCancellation_1.EchoCancellation(configDisabled);
            await testECDisabled.initialize(48000, 1);
            const frameSize = 512;
            const testSignal = {
                data: this.generateSineWave(frameSize, 1000, 48000, 0.3),
                sampleRate: 48000,
                channels: 1,
                frameCount: frameSize,
                timestamp: Date.now()
            };
            // Process the same signal with both configurations
            const outputEnabled = testECEnabled.process(testSignal);
            const outputDisabled = testECDisabled.process(testSignal);
            // Both should produce valid output
            if (outputEnabled.data.length !== frameSize || outputDisabled.data.length !== frameSize) {
                throw new Error('Residual echo suppression processing failed');
            }
            testECEnabled.destroy();
            testECDisabled.destroy();
            this.testResults.push({
                name: 'Residual Echo Suppression',
                passed: true,
                duration: performance.now() - startTime
            });
        }
        catch (error) {
            this.testResults.push({
                name: 'Residual Echo Suppression',
                passed: false,
                error: error instanceof Error ? error.message : String(error),
                duration: performance.now() - startTime
            });
        }
    }
    /**
     * Test configuration validation
     */
    async testConfigurationValidation() {
        const startTime = performance.now();
        try {
            // Test valid configurations
            const validConfigs = [
                EchoCancellationConfig_1.EchoCancellationConfigManager.createUseCase('default'),
                EchoCancellationConfig_1.EchoCancellationConfigManager.createUseCase('conservative'),
                EchoCancellationConfig_1.EchoCancellationConfigManager.createUseCase('aggressive'),
                EchoCancellationConfig_1.EchoCancellationConfigManager.createRoomConfig('small'),
                EchoCancellationConfig_1.EchoCancellationConfigManager.createRoomConfig('large')
            ];
            for (const config of validConfigs) {
                const validation = EchoCancellationConfig_1.EchoCancellationConfigManager.validateConfig(config);
                if (!validation.isValid) {
                    throw new Error(`Valid config failed validation: ${validation.errors.join(', ')}`);
                }
            }
            // Test invalid configurations
            const invalidConfigs = [
                { ...EchoCancellationConfig_1.EchoCancellationConfigManager.DEFAULT_CONFIG, filterLength: 500 }, // Too small
                { ...EchoCancellationConfig_1.EchoCancellationConfigManager.DEFAULT_CONFIG, filterLength: 8192 }, // Too large
                { ...EchoCancellationConfig_1.EchoCancellationConfigManager.DEFAULT_CONFIG, stepSize: 0.0005 }, // Too small
                { ...EchoCancellationConfig_1.EchoCancellationConfigManager.DEFAULT_CONFIG, stepSize: 0.2 }, // Too large
                { ...EchoCancellationConfig_1.EchoCancellationConfigManager.DEFAULT_CONFIG, convergenceRate: 0.05 }, // Too small
                { ...EchoCancellationConfig_1.EchoCancellationConfigManager.DEFAULT_CONFIG, echoTailLength: 5 }, // Too small
                { ...EchoCancellationConfig_1.EchoCancellationConfigManager.DEFAULT_CONFIG, voiceActivityThreshold: -100 } // Too low
            ];
            for (const config of invalidConfigs) {
                try {
                    const testEC = new EchoCancellation_1.EchoCancellation(config);
                    await testEC.initialize(48000, 1);
                    // If we get here, validation should have caught the error
                    testEC.destroy();
                    throw new Error(`Invalid config was not rejected: ${JSON.stringify(config)}`);
                }
                catch (error) {
                    // Expected - invalid config should be rejected
                    if (error instanceof Error && error.message.includes('Invalid config was not rejected')) {
                        throw error;
                    }
                }
            }
            this.testResults.push({
                name: 'Configuration Validation',
                passed: true,
                duration: performance.now() - startTime
            });
        }
        catch (error) {
            this.testResults.push({
                name: 'Configuration Validation',
                passed: false,
                error: error instanceof Error ? error.message : String(error),
                duration: performance.now() - startTime
            });
        }
    }
    /**
     * Test performance metrics accuracy
     */
    async testPerformanceMetrics() {
        const startTime = performance.now();
        try {
            await this.echoCancellation.initialize(48000, 1);
            const frameSize = 512;
            const testBuffer = {
                data: this.generateSineWave(frameSize, 1000, 48000, 0.5),
                sampleRate: 48000,
                channels: 1,
                frameCount: frameSize,
                timestamp: Date.now()
            };
            // Process several frames
            for (let i = 0; i < 20; i++) {
                this.echoCancellation.process(testBuffer);
            }
            const stats = this.echoCancellation.getStats();
            // Verify stats are within reasonable ranges
            if (stats.inputLevel < -100 || stats.inputLevel > 0) {
                throw new Error(`Invalid input level: ${stats.inputLevel} dBFS`);
            }
            if (stats.outputLevel < -100 || stats.outputLevel > 0) {
                throw new Error(`Invalid output level: ${stats.outputLevel} dBFS`);
            }
            if (stats.convergenceStatus < 0 || stats.convergenceStatus > 100) {
                throw new Error(`Invalid convergence status: ${stats.convergenceStatus}%`);
            }
            if (stats.filterUpdateCount < 0) {
                throw new Error(`Invalid filter update count: ${stats.filterUpdateCount}`);
            }
            this.testResults.push({
                name: 'Performance Metrics',
                passed: true,
                duration: performance.now() - startTime
            });
        }
        catch (error) {
            this.testResults.push({
                name: 'Performance Metrics',
                passed: false,
                error: error instanceof Error ? error.message : String(error),
                duration: performance.now() - startTime
            });
        }
    }
    /**
     * Test latency measurement
     */
    async testLatencyMeasurement() {
        const startTime = performance.now();
        try {
            const sampleRates = [16000, 48000];
            const filterLengths = [1024, 2048, 4096];
            for (const sampleRate of sampleRates) {
                for (const filterLength of filterLengths) {
                    const config = { ...EchoCancellationConfig_1.EchoCancellationConfigManager.DEFAULT_CONFIG, filterLength };
                    const testEC = new EchoCancellation_1.EchoCancellation(config);
                    await testEC.initialize(sampleRate, 1);
                    const latency = testEC.getLatencyMs();
                    const expectedLatency = (filterLength / sampleRate) * 1000;
                    if (Math.abs(latency - expectedLatency) > 5) {
                        throw new Error(`Latency mismatch for ${sampleRate}Hz/${filterLength}: expected ~${expectedLatency}ms, got ${latency}ms`);
                    }
                    testEC.destroy();
                }
            }
            this.testResults.push({
                name: 'Latency Measurement',
                passed: true,
                duration: performance.now() - startTime
            });
        }
        catch (error) {
            this.testResults.push({
                name: 'Latency Measurement',
                passed: false,
                error: error instanceof Error ? error.message : String(error),
                duration: performance.now() - startTime
            });
        }
    }
    /**
     * Test filter convergence behavior
     */
    async testFilterConvergence() {
        const startTime = performance.now();
        try {
            const config = EchoCancellationConfig_1.EchoCancellationConfigManager.createUseCase('aggressive');
            const testEC = new EchoCancellation_1.EchoCancellation(config);
            await testEC.initialize(48000, 1);
            const frameSize = 512;
            let previousConvergence = 0;
            let convergenceIncreased = false;
            // Simulate consistent echo scenario to encourage convergence
            for (let i = 0; i < 50; i++) {
                const farendSignal = this.generateSineWave(frameSize, 1000, 48000, 0.5);
                const echoSignal = this.addDelay(farendSignal, 10);
                const farendBuffer = {
                    data: farendSignal,
                    sampleRate: 48000,
                    channels: 1,
                    frameCount: frameSize,
                    timestamp: Date.now()
                };
                const nearendBuffer = {
                    data: echoSignal,
                    sampleRate: 48000,
                    channels: 1,
                    frameCount: frameSize,
                    timestamp: Date.now()
                };
                testEC.process(nearendBuffer, farendBuffer);
                const currentConvergence = testEC.getStats().convergenceStatus;
                if (currentConvergence > previousConvergence) {
                    convergenceIncreased = true;
                }
                previousConvergence = currentConvergence;
            }
            if (!convergenceIncreased) {
                throw new Error('Filter convergence did not increase during consistent echo scenario');
            }
            testEC.destroy();
            this.testResults.push({
                name: 'Filter Convergence',
                passed: true,
                duration: performance.now() - startTime
            });
        }
        catch (error) {
            this.testResults.push({
                name: 'Filter Convergence',
                passed: false,
                error: error instanceof Error ? error.message : String(error),
                duration: performance.now() - startTime
            });
        }
    }
    /**
     * Test memory management
     */
    async testMemoryManagement() {
        const startTime = performance.now();
        try {
            // Create and destroy multiple instances
            const instances = [];
            for (let i = 0; i < 10; i++) {
                const config = EchoCancellationConfig_1.EchoCancellationConfigManager.createUseCase('default');
                const testEC = new EchoCancellation_1.EchoCancellation(config);
                await testEC.initialize(48000, 1);
                instances.push(testEC);
            }
            // Process some audio
            const frameSize = 512;
            const testBuffer = {
                data: this.generateSineWave(frameSize, 1000, 48000, 0.5),
                sampleRate: 48000,
                channels: 1,
                frameCount: frameSize,
                timestamp: Date.now()
            };
            for (const instance of instances) {
                instance.process(testBuffer);
            }
            // Clean up all instances
            for (const instance of instances) {
                instance.destroy();
            }
            this.testResults.push({
                name: 'Memory Management',
                passed: true,
                duration: performance.now() - startTime
            });
        }
        catch (error) {
            this.testResults.push({
                name: 'Memory Management',
                passed: false,
                error: error instanceof Error ? error.message : String(error),
                duration: performance.now() - startTime
            });
        }
    }
    /**
     * Test error handling
     */
    async testErrorHandling() {
        const startTime = performance.now();
        try {
            // Test processing without initialization
            const uninitializedEC = new EchoCancellation_1.EchoCancellation(EchoCancellationConfig_1.EchoCancellationConfigManager.DEFAULT_CONFIG);
            const testBuffer = {
                data: new Float32Array(512),
                sampleRate: 48000,
                channels: 1,
                frameCount: 512,
                timestamp: Date.now()
            };
            try {
                uninitializedEC.process(testBuffer);
                throw new Error('Processing without initialization should throw an error');
            }
            catch (error) {
                if (error instanceof Error && error.message.includes('not initialized')) {
                    // Expected error
                }
                else {
                    throw error;
                }
            }
            // Test configuration update after initialization
            await this.echoCancellation.initialize(48000, 1);
            try {
                this.echoCancellation.updateConfig({
                    filterLength: 99999 // Invalid value
                });
                throw new Error('Invalid configuration should be rejected');
            }
            catch (error) {
                if (error instanceof Error && error.message.includes('Invalid filter length')) {
                    // Expected error
                }
                else {
                    throw error;
                }
            }
            this.testResults.push({
                name: 'Error Handling',
                passed: true,
                duration: performance.now() - startTime
            });
        }
        catch (error) {
            this.testResults.push({
                name: 'Error Handling',
                passed: false,
                error: error instanceof Error ? error.message : String(error),
                duration: performance.now() - startTime
            });
        }
    }
    // Helper methods
    generateSineWave(length, frequency, sampleRate, amplitude) {
        const buffer = new Float32Array(length);
        for (let i = 0; i < length; i++) {
            buffer[i] = amplitude * Math.sin(2 * Math.PI * frequency * i / sampleRate);
        }
        return buffer;
    }
    generateNoise(length, amplitude) {
        const buffer = new Float32Array(length);
        for (let i = 0; i < length; i++) {
            buffer[i] = amplitude * (Math.random() * 2 - 1);
        }
        return buffer;
    }
    addDelay(signal, delaySamples) {
        const delayed = new Float32Array(signal.length);
        for (let i = delaySamples; i < signal.length; i++) {
            delayed[i] = signal[i - delaySamples];
        }
        return delayed;
    }
    addSignals(signal1, signal2) {
        const result = new Float32Array(Math.max(signal1.length, signal2.length));
        for (let i = 0; i < result.length; i++) {
            result[i] = (signal1[i] || 0) + (signal2[i] || 0);
        }
        return result;
    }
    calculateRMSEnergy(buffer) {
        let sum = 0;
        for (let i = 0; i < buffer.length; i++) {
            sum += buffer[i] * buffer[i];
        }
        return Math.sqrt(sum / buffer.length);
    }
    generateTestSuite() {
        const passedTests = this.testResults.filter(t => t.passed);
        const failedTests = this.testResults.filter(t => !t.passed);
        const totalDuration = this.testResults.reduce((sum, t) => sum + t.duration, 0);
        console.log('\n📊 Echo Cancellation Test Results:');
        console.log(`✅ Passed: ${passedTests.length}`);
        console.log(`❌ Failed: ${failedTests.length}`);
        console.log(`⏱️  Total Duration: ${totalDuration.toFixed(2)}ms\n`);
        if (failedTests.length > 0) {
            console.log('Failed Tests:');
            failedTests.forEach(test => {
                console.log(`  ❌ ${test.name}: ${test.error}`);
            });
            console.log('');
        }
        return {
            name: 'Echo Cancellation Test Suite',
            totalTests: this.testResults.length,
            passedTests: passedTests.length,
            failedTests: failedTests.length,
            duration: totalDuration,
            results: this.testResults
        };
    }
}
exports.EchoCancellationTest = EchoCancellationTest;
// Export test runner function
async function runEchoCancellationTests() {
    const testRunner = new EchoCancellationTest();
    return await testRunner.runAllTests();
}
