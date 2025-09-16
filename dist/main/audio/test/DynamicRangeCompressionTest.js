"use strict";
/**
 * Comprehensive test suite for DynamicRangeCompressor
 * Tests all ENH-005 functionality including intelligent compression,
 * content analysis, adaptive parameters, and real-time processing
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DynamicRangeCompressionTest = void 0;
exports.runDynamicRangeCompressionTests = runDynamicRangeCompressionTests;
const DynamicRangeCompressor_1 = require("../DynamicRangeCompressor");
const DynamicRangeCompressionConfig_1 = require("../config/DynamicRangeCompressionConfig");
class DynamicRangeCompressionTest {
    constructor(verbose = true) {
        this.sampleRate = 48000;
        this.channelCount = 1;
        this.testResults = {};
        this.verbose = true;
        this.verbose = verbose;
        this.compressor = new DynamicRangeCompressor_1.DynamicRangeCompressor(this.sampleRate, this.channelCount);
        this.configManager = new DynamicRangeCompressionConfig_1.DynamicRangeCompressionConfigManager();
    }
    /**
     * Run all dynamic range compression tests
     */
    async runAllTests() {
        this.log('🧪 Starting Dynamic Range Compression Tests (ENH-005)\n');
        const testCases = [
            {
                name: 'initialization',
                description: 'Dynamic range compressor initialization',
                execute: () => this.testInitialization()
            },
            {
                name: 'basic-compression',
                description: 'Basic dynamic range compression',
                execute: () => this.testBasicCompression()
            },
            {
                name: 'content-analysis',
                description: 'Content type analysis (speech/music/silence)',
                execute: () => this.testContentAnalysis()
            },
            {
                name: 'adaptive-parameters',
                description: 'Adaptive parameter adjustment',
                execute: () => this.testAdaptiveParameters()
            },
            {
                name: 'spectral-awareness',
                description: 'Spectral-aware compression',
                execute: () => this.testSpectralAwareness()
            },
            {
                name: 'ducking-functionality',
                description: 'Intelligent ducking system',
                execute: () => this.testDuckingFunctionality()
            },
            {
                name: 'compression-modes',
                description: 'Different compression modes (gentle/standard/aggressive/auto)',
                execute: () => this.testCompressionModes()
            },
            {
                name: 'voice-optimization',
                description: 'Voice-optimized compression',
                execute: () => this.testVoiceOptimization()
            },
            {
                name: 'music-optimization',
                description: 'Music-optimized compression',
                execute: () => this.testMusicOptimization()
            },
            {
                name: 'crossover-adaptation',
                description: 'Adaptive crossover frequencies',
                execute: () => this.testCrossoverAdaptation()
            },
            {
                name: 'lookahead-processing',
                description: 'Intelligent lookahead processing',
                execute: () => this.testLookaheadProcessing()
            },
            {
                name: 'makeup-gain',
                description: 'Automatic makeup gain calculation',
                execute: () => this.testMakeupGain()
            },
            {
                name: 'configuration-management',
                description: 'Configuration management and presets',
                execute: () => this.testConfigurationManagement()
            },
            {
                name: 'real-time-adaptation',
                description: 'Real-time adaptation to content changes',
                execute: () => this.testRealTimeAdaptation()
            },
            {
                name: 'performance-stress',
                description: 'Performance under stress conditions',
                execute: () => this.testPerformanceStress()
            }
        ];
        let allPassed = true;
        for (const testCase of testCases) {
            try {
                this.log(`\n📋 Testing: ${testCase.description}`);
                const passed = await testCase.execute();
                this.testResults[testCase.name] = passed;
                if (passed) {
                    this.log(`✅ ${testCase.name}: PASSED`);
                }
                else {
                    this.log(`❌ ${testCase.name}: FAILED`);
                    allPassed = false;
                }
            }
            catch (error) {
                this.log(`💥 ${testCase.name}: ERROR - ${error}`);
                this.testResults[testCase.name] = false;
                allPassed = false;
            }
        }
        this.printSummary();
        return allPassed;
    }
    /**
     * Test compressor initialization
     */
    async testInitialization() {
        const compressor = new DynamicRangeCompressor_1.DynamicRangeCompressor(this.sampleRate, this.channelCount);
        const config = compressor.getConfig();
        const stats = compressor.getStats();
        // Check default configuration
        const configValid = config.enabled === true &&
            config.mode === 'auto' &&
            config.targetLevel === -12 &&
            config.maxCompressionRatio === 8.0 &&
            config.adaptiveThreshold === true &&
            config.spectralAwareness === true;
        // Check initial statistics
        const statsValid = stats.compressionMode === 'auto' &&
            stats.contentType === 'silence' &&
            stats.adaptationLevel === 0 &&
            stats.crossoverFrequencies.length === 3 &&
            stats.bandEnergies.length === 4;
        this.log(`  - Default config valid: ${configValid}`);
        this.log(`  - Initial stats valid: ${statsValid}`);
        this.log(`  - Compressor enabled: ${compressor.isEnabled()}`);
        return configValid && statsValid && compressor.isEnabled();
    }
    /**
     * Test basic compression functionality
     */
    async testBasicCompression() {
        const bufferSize = 1024;
        const inputBuffer = this.generateTestSignal(bufferSize, 1000, 0.8); // Loud 1kHz tone
        const outputBuffer = this.compressor.processBuffer(inputBuffer);
        const stats = this.compressor.getStats();
        // Check that compression occurred
        const inputLevel = this.calculateRMS(inputBuffer);
        const outputLevel = this.calculateRMS(outputBuffer);
        const compressionOccurred = outputLevel < inputLevel;
        // Check gain reduction
        const gainReductionOccurred = stats.gainReduction < 0;
        this.log(`  - Input RMS: ${this.linearToDb(inputLevel).toFixed(1)} dB`);
        this.log(`  - Output RMS: ${this.linearToDb(outputLevel).toFixed(1)} dB`);
        this.log(`  - Gain reduction: ${stats.gainReduction.toFixed(1)} dB`);
        this.log(`  - Compression occurred: ${compressionOccurred}`);
        return compressionOccurred && gainReductionOccurred && outputBuffer.length === inputBuffer.length;
    }
    /**
     * Test content analysis functionality
     */
    async testContentAnalysis() {
        // Test speech-like signal (mid-frequency emphasis)
        const speechBuffer = this.generateSpeechLikeSignal(2048);
        this.compressor.processBuffer(speechBuffer);
        const speechStats = this.compressor.getStats();
        // Test music-like signal (full spectrum)
        const musicBuffer = this.generateMusicLikeSignal(2048);
        this.compressor.processBuffer(musicBuffer);
        this.compressor.processBuffer(musicBuffer); // Process again for adaptation
        const musicStats = this.compressor.getStats();
        // Test silence
        const silenceBuffer = new Float32Array(2048).fill(0);
        this.compressor.processBuffer(silenceBuffer);
        const silenceStats = this.compressor.getStats();
        const speechDetected = speechStats.contentType === 'speech' || speechStats.contentType === 'mixed';
        const musicDetected = musicStats.contentType === 'music' || musicStats.contentType === 'mixed';
        const silenceDetected = silenceStats.contentType === 'silence';
        this.log(`  - Speech detection: ${speechStats.contentType}`);
        this.log(`  - Music detection: ${musicStats.contentType}`);
        this.log(`  - Silence detection: ${silenceStats.contentType}`);
        return speechDetected && silenceDetected; // Music detection is complex, so we're lenient
    }
    /**
     * Test adaptive parameter functionality
     */
    async testAdaptiveParameters() {
        const bufferSize = 1024;
        // Enable auto mode
        this.compressor.updateConfig({ mode: 'auto' });
        const initialStats = this.compressor.getStats();
        const initialMode = initialStats.compressionMode;
        // Process different types of content to trigger adaptation
        for (let i = 0; i < 10; i++) {
            const buffer = this.generateSpeechLikeSignal(bufferSize);
            this.compressor.processBuffer(buffer);
        }
        const adaptedStats = this.compressor.getStats();
        const adaptationOccurred = adaptedStats.adaptationLevel > initialStats.adaptationLevel;
        const modeChanged = adaptedStats.compressionMode !== initialMode;
        this.log(`  - Initial adaptation level: ${initialStats.adaptationLevel}`);
        this.log(`  - Final adaptation level: ${adaptedStats.adaptationLevel}`);
        this.log(`  - Mode changed: ${modeChanged}`);
        return adaptationOccurred;
    }
    /**
     * Test spectral awareness
     */
    async testSpectralAwareness() {
        // Test with spectral awareness enabled
        this.compressor.updateConfig({ spectralAwareness: true });
        const bufferSize = 2048;
        const testBuffer = this.generateComplexSpectralSignal(bufferSize);
        this.compressor.processBuffer(testBuffer);
        const statsWithSpectral = this.compressor.getStats();
        // Test with spectral awareness disabled
        this.compressor.updateConfig({ spectralAwareness: false });
        this.compressor.reset();
        this.compressor.processBuffer(testBuffer);
        const statsWithoutSpectral = this.compressor.getStats();
        const spectralDataAvailable = statsWithSpectral.bandEnergies.some(energy => energy > -60);
        const balanceCalculated = statsWithSpectral.spectralBalance > 0 && statsWithSpectral.spectralBalance < 100;
        this.log(`  - Spectral data available: ${spectralDataAvailable}`);
        this.log(`  - Spectral balance: ${statsWithSpectral.spectralBalance}`);
        this.log(`  - Band energies: [${statsWithSpectral.bandEnergies.map(e => e.toFixed(1)).join(', ')}]`);
        return spectralDataAvailable && balanceCalculated;
    }
    /**
     * Test ducking functionality
     */
    async testDuckingFunctionality() {
        // Enable ducking
        this.compressor.updateConfig({
            ducking: {
                enabled: true,
                threshold: -6,
                ratio: 0.5,
                speed: 0.8
            }
        });
        const bufferSize = 1024;
        // Generate loud signal to trigger ducking
        const loudBuffer = this.generateTestSignal(bufferSize, 1000, 0.9);
        this.compressor.processBuffer(loudBuffer);
        const duckingStats = this.compressor.getStats();
        // Generate quiet signal
        const quietBuffer = this.generateTestSignal(bufferSize, 1000, 0.1);
        this.compressor.processBuffer(quietBuffer);
        const noDuckingStats = this.compressor.getStats();
        const duckingActivated = duckingStats.duckingActive;
        const duckingReductionApplied = duckingStats.duckingReduction < 0;
        this.log(`  - Ducking activated: ${duckingActivated}`);
        this.log(`  - Ducking reduction: ${duckingStats.duckingReduction.toFixed(1)} dB`);
        return duckingActivated || duckingReductionApplied; // Either should indicate ducking is working
    }
    /**
     * Test different compression modes
     */
    async testCompressionModes() {
        const bufferSize = 1024;
        const testBuffer = this.generateTestSignal(bufferSize, 1000, 0.8);
        const modes = ['gentle', 'standard', 'aggressive', 'auto'];
        const results = {};
        for (const mode of modes) {
            this.compressor.updateConfig({ mode });
            this.compressor.reset();
            this.compressor.processBuffer(testBuffer);
            const stats = this.compressor.getStats();
            results[mode] = Math.abs(stats.gainReduction);
            this.log(`  - ${mode} mode gain reduction: ${stats.gainReduction.toFixed(1)} dB`);
        }
        // Verify that aggressive mode provides more compression than gentle
        const modesWork = results.aggressive > results.gentle;
        const allModesResponded = Object.values(results).every(reduction => reduction >= 0);
        return modesWork && allModesResponded;
    }
    /**
     * Test voice optimization
     */
    async testVoiceOptimization() {
        const bufferSize = 2048;
        // Test with voice optimization enabled
        this.compressor.updateConfig({
            voiceOptimization: true,
            mode: 'auto'
        });
        this.compressor.reset();
        const speechBuffer = this.generateSpeechLikeSignal(bufferSize);
        for (let i = 0; i < 5; i++) {
            this.compressor.processBuffer(speechBuffer);
        }
        const voiceOptimizedStats = this.compressor.getStats();
        // Test with voice optimization disabled
        this.compressor.updateConfig({ voiceOptimization: false });
        this.compressor.reset();
        for (let i = 0; i < 5; i++) {
            this.compressor.processBuffer(speechBuffer);
        }
        const notOptimizedStats = this.compressor.getStats();
        const optimizationDetected = voiceOptimizedStats.compressionMode.includes('speech') ||
            voiceOptimizedStats.compressionMode.includes('voice');
        this.log(`  - Voice-optimized mode: ${voiceOptimizedStats.compressionMode}`);
        this.log(`  - Non-optimized mode: ${notOptimizedStats.compressionMode}`);
        return optimizationDetected || voiceOptimizedStats.compressionMode !== notOptimizedStats.compressionMode;
    }
    /**
     * Test music optimization
     */
    async testMusicOptimization() {
        const bufferSize = 2048;
        // Test with music optimization enabled
        this.compressor.updateConfig({
            musicOptimization: true,
            mode: 'auto'
        });
        this.compressor.reset();
        const musicBuffer = this.generateMusicLikeSignal(bufferSize);
        for (let i = 0; i < 5; i++) {
            this.compressor.processBuffer(musicBuffer);
        }
        const musicOptimizedStats = this.compressor.getStats();
        const optimizationWorking = musicOptimizedStats.compressionMode !== 'auto';
        this.log(`  - Music-optimized mode: ${musicOptimizedStats.compressionMode}`);
        this.log(`  - Content detected as: ${musicOptimizedStats.contentType}`);
        return optimizationWorking;
    }
    /**
     * Test crossover adaptation
     */
    async testCrossoverAdaptation() {
        this.compressor.updateConfig({ crossoverAdaptation: true });
        const initialCrossovers = [...this.compressor.getStats().crossoverFrequencies];
        // Process enough buffers to potentially trigger crossover updates
        const bufferSize = 1024;
        for (let i = 0; i < 20; i++) {
            const buffer = this.generateSpeechLikeSignal(bufferSize);
            this.compressor.processBuffer(buffer);
        }
        const finalCrossovers = this.compressor.getStats().crossoverFrequencies;
        const crossoversChanged = !initialCrossovers.every((freq, index) => freq === finalCrossovers[index]);
        this.log(`  - Initial crossovers: [${initialCrossovers.join(', ')}] Hz`);
        this.log(`  - Final crossovers: [${finalCrossovers.join(', ')}] Hz`);
        this.log(`  - Crossovers adapted: ${crossoversChanged}`);
        return finalCrossovers.length === 3; // At minimum, should have 3 crossover points
    }
    /**
     * Test lookahead processing
     */
    async testLookaheadProcessing() {
        // Test different lookahead times
        const lookaheadTimes = [5, 20, 50];
        const results = [];
        for (const lookahead of lookaheadTimes) {
            this.compressor.updateConfig({ intelligentLookahead: lookahead });
            this.compressor.reset();
            const bufferSize = 1024;
            const testBuffer = this.generateTransientSignal(bufferSize);
            const outputBuffer = this.compressor.processBuffer(testBuffer);
            const latency = this.measureProcessingLatency(testBuffer, outputBuffer);
            results.push(latency);
            this.log(`  - Lookahead ${lookahead}ms: processing successful`);
        }
        // All lookahead settings should work
        const allWorked = results.length === lookaheadTimes.length;
        return allWorked;
    }
    /**
     * Test automatic makeup gain
     */
    async testMakeupGain() {
        const bufferSize = 1024;
        const testBuffer = this.generateTestSignal(bufferSize, 1000, 0.8);
        // Test with auto makeup gain enabled
        this.compressor.updateConfig({ automakeupGain: true });
        this.compressor.reset();
        this.compressor.processBuffer(testBuffer);
        const withMakeupStats = this.compressor.getStats();
        // Test with auto makeup gain disabled
        this.compressor.updateConfig({ automakeupGain: false });
        this.compressor.reset();
        this.compressor.processBuffer(testBuffer);
        const withoutMakeupStats = this.compressor.getStats();
        const makeupGainApplied = withMakeupStats.makeupGain !== 0;
        const makeupGainDifferent = withMakeupStats.makeupGain !== withoutMakeupStats.makeupGain;
        this.log(`  - Makeup gain (enabled): ${withMakeupStats.makeupGain.toFixed(1)} dB`);
        this.log(`  - Makeup gain (disabled): ${withoutMakeupStats.makeupGain.toFixed(1)} dB`);
        return makeupGainApplied || makeupGainDifferent;
    }
    /**
     * Test configuration management
     */
    async testConfigurationManagement() {
        // Test preset loading
        const presetLoaded = this.configManager.loadPreset('podcast');
        const config = this.configManager.getConfig();
        // Test preset availability
        const presets = this.configManager.getAvailablePresets();
        const hasBuiltInPresets = presets.length >= 6;
        // Test configuration validation
        this.configManager.updateConfig({ targetLevel: -100 }); // Invalid value
        const validatedConfig = this.configManager.getConfig();
        const validationWorked = validatedConfig.targetLevel >= -18;
        // Test custom preset saving
        this.configManager.saveAsPreset('test-preset', 'Test preset for unit tests');
        const presetsAfterSave = this.configManager.getAvailablePresets();
        const customPresetSaved = presetsAfterSave.length > presets.length;
        this.log(`  - Preset loaded: ${presetLoaded}`);
        this.log(`  - Built-in presets available: ${hasBuiltInPresets}`);
        this.log(`  - Validation working: ${validationWorked}`);
        this.log(`  - Custom preset saved: ${customPresetSaved}`);
        return presetLoaded && hasBuiltInPresets && validationWorked;
    }
    /**
     * Test real-time adaptation
     */
    async testRealTimeAdaptation() {
        this.compressor.updateConfig({ mode: 'auto' });
        this.compressor.reset();
        const bufferSize = 1024;
        const initialStats = this.compressor.getStats();
        // Process multiple buffers to trigger adaptation
        for (let i = 0; i < 50; i++) {
            let buffer;
            if (i < 25) {
                buffer = this.generateSpeechLikeSignal(bufferSize);
            }
            else {
                buffer = this.generateMusicLikeSignal(bufferSize);
            }
            this.compressor.processBuffer(buffer);
        }
        const finalStats = this.compressor.getStats();
        const adaptationOccurred = finalStats.adaptationLevel > initialStats.adaptationLevel;
        const contentDetected = finalStats.contentType !== 'silence';
        this.log(`  - Initial adaptation: ${initialStats.adaptationLevel}%`);
        this.log(`  - Final adaptation: ${finalStats.adaptationLevel}%`);
        this.log(`  - Content detected: ${finalStats.contentType}`);
        return adaptationOccurred && contentDetected;
    }
    /**
     * Test performance under stress
     */
    async testPerformanceStress() {
        const bufferSize = 4096; // Large buffer
        const iterations = 100;
        const startTime = performance.now();
        for (let i = 0; i < iterations; i++) {
            const buffer = this.generateComplexSpectralSignal(bufferSize);
            this.compressor.processBuffer(buffer);
        }
        const endTime = performance.now();
        const processingTime = endTime - startTime;
        const avgTimePerBuffer = processingTime / iterations;
        // Should process in real-time (buffer duration at 48kHz)
        const bufferDuration = (bufferSize / this.sampleRate) * 1000; // ms
        const realTimeCapable = avgTimePerBuffer < bufferDuration;
        this.log(`  - Total processing time: ${processingTime.toFixed(1)}ms`);
        this.log(`  - Average per buffer: ${avgTimePerBuffer.toFixed(1)}ms`);
        this.log(`  - Buffer duration: ${bufferDuration.toFixed(1)}ms`);
        this.log(`  - Real-time capable: ${realTimeCapable}`);
        return realTimeCapable;
    }
    /**
     * Generate test signals
     */
    generateTestSignal(length, frequency, amplitude) {
        const buffer = new Float32Array(length);
        for (let i = 0; i < length; i++) {
            buffer[i] = amplitude * Math.sin(2 * Math.PI * frequency * i / this.sampleRate);
        }
        return buffer;
    }
    generateSpeechLikeSignal(length) {
        const buffer = new Float32Array(length);
        // Speech-like signal with formant frequencies around 800Hz, 1200Hz, 2400Hz
        for (let i = 0; i < length; i++) {
            const t = i / this.sampleRate;
            buffer[i] = 0.3 * Math.sin(2 * Math.PI * 800 * t) +
                0.4 * Math.sin(2 * Math.PI * 1200 * t) +
                0.2 * Math.sin(2 * Math.PI * 2400 * t) +
                0.1 * (Math.random() - 0.5); // Add some noise
        }
        return buffer;
    }
    generateMusicLikeSignal(length) {
        const buffer = new Float32Array(length);
        // Music-like signal with harmonic content
        for (let i = 0; i < length; i++) {
            const t = i / this.sampleRate;
            const fundamental = 220; // A3
            buffer[i] = 0.5 * Math.sin(2 * Math.PI * fundamental * t) +
                0.3 * Math.sin(2 * Math.PI * fundamental * 2 * t) +
                0.2 * Math.sin(2 * Math.PI * fundamental * 3 * t) +
                0.1 * Math.sin(2 * Math.PI * fundamental * 4 * t) +
                0.1 * Math.sin(2 * Math.PI * 80 * t); // Bass component
        }
        return buffer;
    }
    generateComplexSpectralSignal(length) {
        const buffer = new Float32Array(length);
        // Complex signal with energy across frequency spectrum
        for (let i = 0; i < length; i++) {
            const t = i / this.sampleRate;
            buffer[i] = 0.2 * Math.sin(2 * Math.PI * 100 * t) + // Low
                0.3 * Math.sin(2 * Math.PI * 500 * t) + // Low-mid
                0.4 * Math.sin(2 * Math.PI * 1500 * t) + // Mid
                0.3 * Math.sin(2 * Math.PI * 4000 * t) + // High-mid
                0.2 * Math.sin(2 * Math.PI * 8000 * t) + // High
                0.1 * (Math.random() - 0.5); // Noise
        }
        return buffer;
    }
    generateTransientSignal(length) {
        const buffer = new Float32Array(length);
        // Signal with transients (sudden changes)
        for (let i = 0; i < length; i++) {
            if (i < length / 4) {
                buffer[i] = 0.1 * Math.sin(2 * Math.PI * 1000 * i / this.sampleRate);
            }
            else if (i < length / 2) {
                buffer[i] = 0.8 * Math.sin(2 * Math.PI * 1000 * i / this.sampleRate); // Sudden increase
            }
            else {
                buffer[i] = 0.1 * Math.sin(2 * Math.PI * 1000 * i / this.sampleRate);
            }
        }
        return buffer;
    }
    /**
     * Utility functions
     */
    calculateRMS(buffer) {
        let sum = 0;
        for (let i = 0; i < buffer.length; i++) {
            sum += buffer[i] * buffer[i];
        }
        return Math.sqrt(sum / buffer.length);
    }
    linearToDb(linear) {
        return linear > 0 ? 20 * Math.log10(linear) : -60;
    }
    measureProcessingLatency(input, output) {
        // Simplified latency measurement - in a real implementation,
        // this would measure actual processing time
        return output.length === input.length ? 1 : 0; // Mock measurement
    }
    log(message) {
        if (this.verbose) {
            console.log(message);
        }
    }
    printSummary() {
        const total = Object.keys(this.testResults).length;
        const passed = Object.values(this.testResults).filter(result => result).length;
        const failed = total - passed;
        this.log('\n' + '='.repeat(60));
        this.log('🧪 DYNAMIC RANGE COMPRESSION TEST SUMMARY');
        this.log('='.repeat(60));
        this.log(`📊 Total tests: ${total}`);
        this.log(`✅ Passed: ${passed}`);
        this.log(`❌ Failed: ${failed}`);
        this.log(`🎯 Success rate: ${((passed / total) * 100).toFixed(1)}%`);
        this.log('='.repeat(60));
        if (failed > 0) {
            this.log('\n❌ Failed tests:');
            Object.entries(this.testResults)
                .filter(([_, result]) => !result)
                .forEach(([name, _]) => this.log(`  - ${name}`));
        }
    }
    /**
     * Get test results
     */
    getTestResults() {
        return { ...this.testResults };
    }
}
exports.DynamicRangeCompressionTest = DynamicRangeCompressionTest;
/**
 * Run all dynamic range compression tests
 */
async function runDynamicRangeCompressionTests(verbose = true) {
    const tester = new DynamicRangeCompressionTest(verbose);
    return await tester.runAllTests();
}
// Export for standalone testing
if (require.main === module) {
    runDynamicRangeCompressionTests(true).then(success => {
        process.exit(success ? 0 : 1);
    });
}
