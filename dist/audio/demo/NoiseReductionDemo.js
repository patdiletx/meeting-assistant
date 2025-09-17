"use strict";
/**
 * Noise Reduction Integration Demo
 * Demonstrates complete RNNoise integration with audio pipeline
 * Based on ENH-001 implementation and AUDIO_PROCESSING.md specifications
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.NoiseReductionDemo = void 0;
exports.runNoiseReductionDemo = runNoiseReductionDemo;
const AudioCaptureManager_1 = require("../AudioCaptureManager");
const NoiseReductionConfig_1 = require("../config/NoiseReductionConfig");
const NoiseReductionTest_1 = require("../test/NoiseReductionTest");
class NoiseReductionDemo {
    constructor() {
        this.captureManager = null;
        this.isRunning = false;
        this.stats = {
            processed: 0,
            noiseReduced: 0,
            totalLatency: 0,
            avgQuality: 0
        };
    }
    /**
     * Run comprehensive noise reduction demonstration
     */
    async runDemo() {
        console.log('🎤 Starting Noise Reduction Integration Demo...\n');
        try {
            // Step 1: Run tests to verify everything works
            await this.runTests();
            // Step 2: Demonstrate configuration management
            await this.demonstrateConfiguration();
            // Step 3: Show live audio processing
            await this.demonstrateLiveProcessing();
            // Step 4: Performance benchmarks
            await this.runPerformanceBenchmarks();
            console.log('\n🎉 Demo completed successfully!');
        }
        catch (error) {
            console.error('❌ Demo failed:', error);
        }
        finally {
            if (this.captureManager) {
                await this.captureManager.stopCapture();
            }
        }
    }
    /**
     * Step 1: Run noise reduction tests
     */
    async runTests() {
        console.log('📋 Step 1: Running Noise Reduction Tests');
        console.log('==========================================\n');
        await (0, NoiseReductionTest_1.runNoiseReductionTests)();
        console.log('\n✅ Tests completed\n');
    }
    /**
     * Step 2: Demonstrate configuration management
     */
    async demonstrateConfiguration() {
        console.log('⚙️ Step 2: Configuration Management Demo');
        console.log('========================================\n');
        // Show default configuration
        const defaultConfig = NoiseReductionConfig_1.NoiseReductionConfigManager.getDefaultConfig();
        console.log('🔧 Default Configuration:');
        console.log(`   Enabled: ${defaultConfig.enabled}`);
        console.log(`   Intensity: ${defaultConfig.intensity}`);
        console.log(`   Adaptive Mode: ${defaultConfig.adaptiveMode}`);
        console.log(`   Fallback to JS: ${defaultConfig.fallbackToJS}\n`);
        // Show environment presets
        console.log('🌍 Environment Presets:');
        const environments = ['quiet', 'office', 'home', 'noisy'];
        for (const env of environments) {
            const config = NoiseReductionConfig_1.NoiseReductionConfigManager.createEnvironmentConfig(env);
            console.log(`   ${env.toUpperCase()}: intensity=${config.intensity}, adaptive=${config.adaptiveMode}`);
        }
        // Show available noise profiles
        const profiles = NoiseReductionConfig_1.NoiseReductionConfigManager.getAvailableNoiseProfiles();
        console.log(`\n🎨 Available Noise Profiles: ${profiles.join(', ')}`);
        // Demonstrate configuration export/import
        const exported = NoiseReductionConfig_1.NoiseReductionConfigManager.exportConfig(defaultConfig);
        console.log(`\n💾 Configuration can be exported/imported for persistence`);
        console.log('\n✅ Configuration management demo completed\n');
    }
    /**
     * Step 3: Live audio processing demonstration
     */
    async demonstrateLiveProcessing() {
        console.log('🔊 Step 3: Live Audio Processing Demo');
        console.log('====================================\n');
        try {
            // Create capture manager with noise reduction enabled
            this.captureManager = new AudioCaptureManager_1.AudioCaptureManager({
                sampleRate: 48000,
                channelCount: 1,
                bufferSize: 512,
                bitDepth: 24,
                noiseReduction: {
                    enabled: true,
                    intensity: 'medium',
                    adaptiveMode: true
                }
            });
            // Set up event listeners
            this.setupEventListeners();
            console.log('🎙️ Starting audio capture with noise reduction...');
            // Start capture
            const session = await this.captureManager.startCapture();
            console.log(`✅ Capture started: ${session.id}`);
            // Run for 5 seconds
            console.log('📊 Processing audio for 5 seconds...\n');
            this.isRunning = true;
            await new Promise(resolve => setTimeout(resolve, 5000));
            console.log('\n⏹️ Stopping capture...');
            await this.captureManager.stopCapture();
            this.isRunning = false;
            // Show final statistics
            this.showStatistics();
        }
        catch (error) {
            console.error('❌ Live processing demo failed:', error);
        }
        console.log('\n✅ Live processing demo completed\n');
    }
    /**
     * Step 4: Performance benchmarks
     */
    async runPerformanceBenchmarks() {
        console.log('⚡ Step 4: Performance Benchmarks');
        console.log('==================================\n');
        const intensities = ['light', 'medium', 'aggressive'];
        const results = {};
        for (const intensity of intensities) {
            console.log(`🔬 Benchmarking ${intensity} intensity...`);
            const captureManager = new AudioCaptureManager_1.AudioCaptureManager({
                sampleRate: 48000,
                channelCount: 1,
                bufferSize: 256, // Smaller buffer for lower latency
                bitDepth: 24,
                noiseReduction: {
                    enabled: true,
                    intensity,
                    adaptiveMode: false // Disable for consistent benchmarks
                }
            });
            let totalLatency = 0;
            let samples = 0;
            captureManager.on('noise-reduction-processed', (data) => {
                totalLatency += data.stats.processingLatency;
                samples++;
            });
            try {
                await captureManager.startCapture();
                await new Promise(resolve => setTimeout(resolve, 2000)); // 2 seconds
                await captureManager.stopCapture();
                const avgLatency = samples > 0 ? totalLatency / samples : 0;
                const stats = captureManager.getNoiseReductionStats();
                results[intensity] = {
                    avgLatency: avgLatency.toFixed(2),
                    noiseReduction: stats.noiseReduction.toFixed(1),
                    snrImprovement: stats.snrImprovement.toFixed(1),
                    samples
                };
                console.log(`   Average Latency: ${avgLatency.toFixed(2)}ms`);
                console.log(`   Noise Reduction: ${stats.noiseReduction.toFixed(1)}dB`);
                console.log(`   SNR Improvement: ${stats.snrImprovement.toFixed(1)}dB\n`);
            }
            catch (error) {
                console.error(`   ❌ Benchmark failed for ${intensity}:`, error);
                results[intensity] = { error: error.message };
            }
        }
        // Show benchmark summary
        console.log('📈 Benchmark Summary:');
        console.log('====================');
        console.log('Intensity | Latency | Noise Reduction | SNR Improvement');
        console.log('----------|---------|-----------------|----------------');
        for (const [intensity, result] of Object.entries(results)) {
            if (result.error) {
                console.log(`${intensity.padEnd(9)} | ERROR   | ERROR           | ERROR`);
            }
            else {
                console.log(`${intensity.padEnd(9)} | ${result.avgLatency.padEnd(7)}ms | ${result.noiseReduction.padEnd(15)}dB | ${result.snrImprovement.padEnd(15)}dB`);
            }
        }
        console.log('\n✅ Performance benchmarks completed\n');
    }
    /**
     * Set up event listeners for audio processing
     */
    setupEventListeners() {
        if (!this.captureManager)
            return;
        // Noise reduction events
        this.captureManager.on('noise-reduction-processed', (data) => {
            if (this.isRunning) {
                this.stats.processed++;
                this.stats.totalLatency += data.stats.processingLatency;
                this.stats.noiseReduced += data.stats.noiseReduction;
                if (this.stats.processed % 100 === 0) {
                    process.stdout.write('.');
                }
            }
        });
        this.captureManager.on('noise-reduction-initialized', () => {
            console.log('🔧 Noise reduction system initialized');
        });
        this.captureManager.on('noise-profile-created', (profile) => {
            console.log(`🎨 Noise profile created: ${profile.noiseType} (${profile.noiseFloor.toFixed(1)}dBFS)`);
        });
        // Audio processing events
        this.captureManager.on('audio-data', (buffer) => {
            // Track audio quality
            if (this.isRunning) {
                const rms = this.calculateRMS(buffer.data);
                this.stats.avgQuality = (this.stats.avgQuality + rms) / 2;
            }
        });
        // Error handling
        this.captureManager.on('noise-reduction-error', (error) => {
            console.error('❌ Noise reduction error:', error);
        });
        this.captureManager.on('capture-error', (error) => {
            console.error('❌ Capture error:', error);
        });
    }
    /**
     * Show processing statistics
     */
    showStatistics() {
        console.log('📊 Processing Statistics:');
        console.log('========================');
        console.log(`Buffers Processed: ${this.stats.processed}`);
        if (this.stats.processed > 0) {
            const avgLatency = this.stats.totalLatency / this.stats.processed;
            const avgReduction = this.stats.noiseReduced / this.stats.processed;
            console.log(`Average Latency: ${avgLatency.toFixed(2)}ms`);
            console.log(`Average Noise Reduction: ${avgReduction.toFixed(1)}dB`);
            console.log(`Average Audio Quality: ${this.stats.avgQuality.toFixed(1)}dBFS`);
            // Performance assessment
            const latencyOK = avgLatency < 3; // <3ms target
            const reductionOK = avgReduction > 2; // >2dB minimum
            console.log('\n🎯 Performance Assessment:');
            console.log(`Latency Target (<3ms): ${latencyOK ? '✅ PASS' : '❌ FAIL'}`);
            console.log(`Reduction Target (>2dB): ${reductionOK ? '✅ PASS' : '❌ FAIL'}`);
        }
        if (this.captureManager) {
            const noiseStats = this.captureManager.getNoiseReductionStats();
            const volumeStats = this.captureManager.getVolumeStats();
            console.log('\n🔊 Current System Stats:');
            console.log(`Noise Reduction: ${noiseStats.noiseReduction.toFixed(1)}dB`);
            console.log(`SNR Improvement: ${noiseStats.snrImprovement.toFixed(1)}dB`);
            console.log(`Volume Level: ${volumeStats.outputLevel.toFixed(1)}dBFS`);
            console.log(`Compression: ${volumeStats.gainReduction.toFixed(1)}dB`);
        }
    }
    /**
     * Calculate RMS level
     */
    calculateRMS(buffer) {
        let sum = 0;
        for (let i = 0; i < buffer.length; i++) {
            sum += buffer[i] * buffer[i];
        }
        const rms = Math.sqrt(sum / buffer.length);
        return rms > 0 ? 20 * Math.log10(rms) : -60;
    }
    /**
     * Demonstrate different environment presets
     */
    async demonstrateEnvironmentPresets() {
        console.log('🌍 Environment Preset Demonstration');
        console.log('===================================\n');
        const environments = ['quiet', 'office', 'home', 'noisy'];
        for (const env of environments) {
            console.log(`🔧 Testing ${env.toUpperCase()} environment preset...`);
            const captureManager = new AudioCaptureManager_1.AudioCaptureManager({
                sampleRate: 48000,
                channelCount: 1,
                bufferSize: 512,
                bitDepth: 24
            });
            // Set environment preset
            captureManager.setNoiseReductionEnvironment(env);
            const config = captureManager.getNoiseReductionConfig();
            console.log(`   Intensity: ${config.intensity}`);
            console.log(`   Adaptive: ${config.adaptiveMode}`);
            console.log(`   Profile: ${config.customProfile ? 'Custom' : 'Default'}\n`);
        }
        console.log('✅ Environment preset demonstration completed\n');
    }
}
exports.NoiseReductionDemo = NoiseReductionDemo;
/**
 * Run the complete noise reduction demo
 */
async function runNoiseReductionDemo() {
    const demo = new NoiseReductionDemo();
    await demo.runDemo();
}
// Export for standalone execution
if (require.main === module) {
    runNoiseReductionDemo().catch(console.error);
}
