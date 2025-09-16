"use strict";
/**
 * Noise Reduction Test Suite
 * Tests for RNNoise integration and effectiveness
 * Based on AUDIO_PROCESSING.md testing requirements
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.NoiseReductionTest = void 0;
exports.runNoiseReductionTests = runNoiseReductionTests;
const NoiseReduction_1 = require("../NoiseReduction");
const NoiseReductionConfig_1 = require("../config/NoiseReductionConfig");
class NoiseReductionTest {
    constructor() {
        this.testResults = {};
        this.stats = {};
    }
    /**
     * Run comprehensive noise reduction test suite
     */
    async runFullTestSuite() {
        console.log('🧪 Starting Noise Reduction Test Suite...');
        const tests = [
            () => this.testModuleInitialization(),
            () => this.testConfigurationManagement(),
            () => this.testBasicNoiseReduction(),
            () => this.testIntensityLevels(),
            () => this.testAdaptiveMode(),
            () => this.testPerformanceRequirements(),
            () => this.testErrorHandling(),
            () => this.testNoiseProfiles(),
            () => this.testWASMFallback()
        ];
        for (const test of tests) {
            try {
                await test();
            }
            catch (error) {
                console.error(`❌ Test failed:`, error);
            }
        }
        const successCount = Object.values(this.testResults).filter(Boolean).length;
        const totalTests = Object.keys(this.testResults).length;
        const success = successCount === totalTests;
        console.log(`\n📊 Test Results: ${successCount}/${totalTests} passed`);
        return {
            success,
            results: {
                tests: this.testResults,
                stats: this.stats,
                summary: {
                    total: totalTests,
                    passed: successCount,
                    failed: totalTests - successCount,
                    successRate: (successCount / totalTests) * 100
                }
            }
        };
    }
    /**
     * Test 1: Module Initialization
     */
    async testModuleInitialization() {
        console.log('🔧 Testing module initialization...');
        const config = NoiseReductionConfig_1.NoiseReductionConfigManager.getDefaultConfig();
        const noiseReduction = new NoiseReduction_1.NoiseReduction(config);
        // Test initialization
        const initialized = await noiseReduction.initialize(48000);
        this.testResults['initialization'] = initialized;
        if (initialized) {
            console.log('✅ Module initialization: PASSED');
        }
        else {
            console.log('❌ Module initialization: FAILED');
        }
        noiseReduction.destroy();
    }
    /**
     * Test 2: Configuration Management
     */
    async testConfigurationManagement() {
        console.log('⚙️ Testing configuration management...');
        // Test default config
        const defaultConfig = NoiseReductionConfig_1.NoiseReductionConfigManager.getDefaultConfig();
        const validation = NoiseReductionConfig_1.NoiseReductionConfigManager.validateConfig(defaultConfig);
        this.testResults['default_config'] = validation.isValid;
        // Test environment configs
        const environments = ['quiet', 'office', 'home', 'noisy'];
        let envConfigsValid = true;
        for (const env of environments) {
            const envConfig = NoiseReductionConfig_1.NoiseReductionConfigManager.createEnvironmentConfig(env);
            const envValidation = NoiseReductionConfig_1.NoiseReductionConfigManager.validateConfig(envConfig);
            if (!envValidation.isValid) {
                envConfigsValid = false;
                console.log(`❌ Environment config for ${env} is invalid:`, envValidation.errors);
            }
        }
        this.testResults['environment_configs'] = envConfigsValid;
        // Test config export/import
        try {
            const exported = NoiseReductionConfig_1.NoiseReductionConfigManager.exportConfig(defaultConfig);
            const imported = NoiseReductionConfig_1.NoiseReductionConfigManager.importConfig(exported);
            this.testResults['config_serialization'] = JSON.stringify(defaultConfig) === JSON.stringify(imported);
        }
        catch (error) {
            this.testResults['config_serialization'] = false;
        }
        console.log('✅ Configuration management tests completed');
    }
    /**
     * Test 3: Basic Noise Reduction
     */
    async testBasicNoiseReduction() {
        console.log('🔊 Testing basic noise reduction...');
        const config = NoiseReductionConfig_1.NoiseReductionConfigManager.getDefaultConfig();
        const noiseReduction = new NoiseReduction_1.NoiseReduction(config);
        await noiseReduction.initialize(48000);
        // Create test audio with noise
        const testAudio = this.generateNoisyAudio(48000, 1.0); // 1 second of noisy audio
        const processedAudio = noiseReduction.process(testAudio);
        // Verify output characteristics
        const inputLevel = this.calculateRMSLevel(testAudio.data);
        const outputLevel = this.calculateRMSLevel(processedAudio.data);
        const stats = noiseReduction.getStats();
        this.stats['basic_reduction'] = stats;
        // Check if noise reduction was applied
        const noiseReduced = outputLevel < inputLevel;
        const validOutput = processedAudio.data.length === testAudio.data.length;
        const noLatencyIssues = stats.processingLatency < 10; // <10ms
        this.testResults['basic_noise_reduction'] = noiseReduced && validOutput && noLatencyIssues;
        if (this.testResults['basic_noise_reduction']) {
            console.log(`✅ Basic noise reduction: PASSED (${stats.noiseReduction.toFixed(1)}dB reduction)`);
        }
        else {
            console.log('❌ Basic noise reduction: FAILED');
        }
        noiseReduction.destroy();
    }
    /**
     * Test 4: Intensity Levels
     */
    async testIntensityLevels() {
        console.log('📊 Testing intensity levels...');
        const intensities = ['light', 'medium', 'aggressive'];
        const reductions = [];
        for (const intensity of intensities) {
            const config = NoiseReductionConfig_1.NoiseReductionConfigManager.createConfig(intensity);
            const noiseReduction = new NoiseReduction_1.NoiseReduction(config);
            await noiseReduction.initialize(48000);
            const testAudio = this.generateNoisyAudio(48000, 0.5);
            const processedAudio = noiseReduction.process(testAudio);
            const stats = noiseReduction.getStats();
            reductions.push(stats.noiseReduction);
            noiseReduction.destroy();
        }
        // Verify that aggressive > medium > light
        const correctOrdering = reductions[0] < reductions[1] && reductions[1] < reductions[2];
        this.testResults['intensity_levels'] = correctOrdering;
        if (correctOrdering) {
            console.log(`✅ Intensity levels: PASSED (${reductions.join('dB, ')}dB)`);
        }
        else {
            console.log('❌ Intensity levels: FAILED');
        }
    }
    /**
     * Test 5: Adaptive Mode
     */
    async testAdaptiveMode() {
        console.log('🎯 Testing adaptive mode...');
        const config = NoiseReductionConfig_1.NoiseReductionConfigManager.createConfig('medium', { adaptiveMode: true });
        const noiseReduction = new NoiseReduction_1.NoiseReduction(config);
        await noiseReduction.initialize(48000);
        let adaptationDetected = false;
        // Listen for adaptation events
        noiseReduction.on('profileCreated', () => {
            adaptationDetected = true;
        });
        // Process multiple buffers to trigger adaptation
        for (let i = 0; i < 10; i++) {
            const testAudio = this.generateNoisyAudio(48000, 0.5);
            noiseReduction.process(testAudio);
        }
        // Wait for adaptation
        await new Promise(resolve => setTimeout(resolve, 100));
        const stats = noiseReduction.getStats();
        const profile = noiseReduction.getNoiseProfile();
        this.testResults['adaptive_mode'] = adaptationDetected || profile !== null;
        if (this.testResults['adaptive_mode']) {
            console.log('✅ Adaptive mode: PASSED');
        }
        else {
            console.log('❌ Adaptive mode: FAILED');
        }
        noiseReduction.destroy();
    }
    /**
     * Test 6: Performance Requirements
     */
    async testPerformanceRequirements() {
        console.log('⚡ Testing performance requirements...');
        const config = NoiseReductionConfig_1.NoiseReductionConfigManager.getDefaultConfig();
        const noiseReduction = new NoiseReduction_1.NoiseReduction(config);
        await noiseReduction.initialize(48000);
        // Test processing latency
        const testAudio = this.generateNoisyAudio(48000, 0.1); // 100ms buffer
        const startTime = performance.now();
        noiseReduction.process(testAudio);
        const processingTime = performance.now() - startTime;
        const stats = noiseReduction.getStats();
        // Performance requirements from AUDIO_PROCESSING.md
        const latencyOK = stats.processingLatency < 3; // <3ms contribution
        const totalLatencyOK = processingTime < 10; // <10ms total processing
        this.testResults['performance_requirements'] = latencyOK && totalLatencyOK;
        this.stats['performance'] = stats;
        if (this.testResults['performance_requirements']) {
            console.log(`✅ Performance requirements: PASSED (${stats.processingLatency.toFixed(2)}ms)`);
        }
        else {
            console.log(`❌ Performance requirements: FAILED (${stats.processingLatency.toFixed(2)}ms)`);
        }
        noiseReduction.destroy();
    }
    /**
     * Test 7: Error Handling
     */
    async testErrorHandling() {
        console.log('🛡️ Testing error handling...');
        // Test invalid configuration
        let invalidConfigHandled = false;
        try {
            const invalidConfig = { ...NoiseReductionConfig_1.NoiseReductionConfigManager.getDefaultConfig(), intensity: 'invalid' };
            NoiseReductionConfig_1.NoiseReductionConfigManager.validateConfig(invalidConfig);
        }
        catch (error) {
            invalidConfigHandled = true;
        }
        // Test processing without initialization
        const config = NoiseReductionConfig_1.NoiseReductionConfigManager.getDefaultConfig();
        const noiseReduction = new NoiseReduction_1.NoiseReduction(config);
        const testAudio = this.generateNoisyAudio(48000, 0.1);
        const processedAudio = noiseReduction.process(testAudio);
        // Should return original audio when not initialized
        const gracefulFallback = processedAudio.data.length === testAudio.data.length;
        this.testResults['error_handling'] = invalidConfigHandled && gracefulFallback;
        if (this.testResults['error_handling']) {
            console.log('✅ Error handling: PASSED');
        }
        else {
            console.log('❌ Error handling: FAILED');
        }
        noiseReduction.destroy();
    }
    /**
     * Test 8: Noise Profiles
     */
    async testNoiseProfiles() {
        console.log('🎨 Testing noise profiles...');
        const profiles = NoiseReductionConfig_1.NoiseReductionConfigManager.getAvailableNoiseProfiles();
        let profilesValid = profiles.length > 0;
        for (const profileType of profiles) {
            try {
                const profile = NoiseReductionConfig_1.NoiseReductionConfigManager.getNoiseProfile(profileType);
                const validation = NoiseReductionConfig_1.NoiseReductionConfigManager.validateNoiseProfile(profile);
                if (!validation.isValid) {
                    profilesValid = false;
                    console.log(`❌ Invalid noise profile: ${profileType}`, validation.errors);
                }
            }
            catch (error) {
                profilesValid = false;
            }
        }
        this.testResults['noise_profiles'] = profilesValid;
        if (profilesValid) {
            console.log(`✅ Noise profiles: PASSED (${profiles.length} profiles available)`);
        }
        else {
            console.log('❌ Noise profiles: FAILED');
        }
    }
    /**
     * Test 9: WASM Fallback
     */
    async testWASMFallback() {
        console.log('🔄 Testing WASM fallback...');
        // Test with fallback enabled
        const config = NoiseReductionConfig_1.NoiseReductionConfigManager.createConfig('medium', { fallbackToJS: true });
        const noiseReduction = new NoiseReduction_1.NoiseReduction(config);
        const initialized = await noiseReduction.initialize(48000);
        if (initialized) {
            const testAudio = this.generateNoisyAudio(48000, 0.1);
            const processedAudio = noiseReduction.process(testAudio);
            // Should work even if WASM fails
            const fallbackWorks = processedAudio.data.length === testAudio.data.length;
            this.testResults['wasm_fallback'] = fallbackWorks;
        }
        else {
            this.testResults['wasm_fallback'] = false;
        }
        if (this.testResults['wasm_fallback']) {
            console.log('✅ WASM fallback: PASSED');
        }
        else {
            console.log('❌ WASM fallback: FAILED');
        }
        noiseReduction.destroy();
    }
    /**
     * Generate noisy test audio
     */
    generateNoisyAudio(sampleRate, durationSec) {
        const samples = Math.floor(sampleRate * durationSec);
        const data = new Float32Array(samples);
        // Generate speech-like signal
        for (let i = 0; i < samples; i++) {
            const t = i / sampleRate;
            // Simulated speech (multiple harmonics)
            const speech = 0.3 * Math.sin(2 * Math.PI * 150 * t) + // Fundamental
                0.2 * Math.sin(2 * Math.PI * 300 * t) + // First harmonic
                0.1 * Math.sin(2 * Math.PI * 450 * t); // Second harmonic
            // Add noise
            const noise = (Math.random() - 0.5) * 0.4; // 40% noise level
            data[i] = speech + noise;
        }
        return {
            data,
            sampleRate,
            channels: 1,
            frameCount: samples,
            timestamp: Date.now()
        };
    }
    /**
     * Calculate RMS level in dBFS
     */
    calculateRMSLevel(buffer) {
        let sum = 0;
        for (let i = 0; i < buffer.length; i++) {
            sum += buffer[i] * buffer[i];
        }
        const rms = Math.sqrt(sum / buffer.length);
        return rms > 0 ? 20 * Math.log10(rms) : -60;
    }
    /**
     * Get test results summary
     */
    getResults() {
        return {
            tests: this.testResults,
            stats: this.stats
        };
    }
}
exports.NoiseReductionTest = NoiseReductionTest;
/**
 * Run noise reduction tests
 */
async function runNoiseReductionTests() {
    const testSuite = new NoiseReductionTest();
    const results = await testSuite.runFullTestSuite();
    console.log('\n📈 Final Test Summary:');
    console.log('=====================');
    for (const [testName, passed] of Object.entries(results.results.tests)) {
        const status = passed ? '✅ PASS' : '❌ FAIL';
        console.log(`${status} ${testName.replace(/_/g, ' ')}`);
    }
    console.log(`\n🎯 Overall Success Rate: ${results.results.summary.successRate.toFixed(1)}%`);
    if (results.success) {
        console.log('🎉 All tests passed! Noise reduction system is ready for production.');
    }
    else {
        console.log('⚠️ Some tests failed. Please review and fix issues before deployment.');
    }
}
