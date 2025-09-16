"use strict";
/**
 * Dynamic Range Compression Demo (ENH-005)
 * Demonstrates intelligent audio leveling capabilities
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DynamicRangeCompressionDemo = void 0;
exports.runDynamicRangeCompressionDemo = runDynamicRangeCompressionDemo;
const DynamicRangeCompressor_1 = require("../DynamicRangeCompressor");
const DynamicRangeCompressionConfig_1 = require("../config/DynamicRangeCompressionConfig");
class DynamicRangeCompressionDemo {
    constructor() {
        this.sampleRate = 48000;
        this.channelCount = 1;
        this.compressor = new DynamicRangeCompressor_1.DynamicRangeCompressor(this.sampleRate, this.channelCount);
        this.configManager = new DynamicRangeCompressionConfig_1.DynamicRangeCompressionConfigManager();
        this.setupEventListeners();
    }
    /**
     * Setup event listeners for demonstration
     */
    setupEventListeners() {
        this.compressor.on('initialized', (stats) => {
            console.log('🎛️ Dynamic Range Compressor initialized');
            console.log('   Initial stats:', this.formatStats(stats));
        });
        this.compressor.on('processed', (stats) => {
            // Only log occasionally to avoid spam
            if (Math.random() < 0.01) { // 1% chance
                console.log('📊 Processing stats:', this.formatStats(stats));
            }
        });
        this.compressor.on('config-updated', (config) => {
            console.log('⚙️ Configuration updated:', config);
        });
        this.configManager.on('preset-loaded', (event) => {
            console.log(`📂 Loaded preset: ${event.presetName}`);
            console.log('   Description:', event.preset.description);
        });
    }
    /**
     * Run complete demonstration
     */
    async runDemo() {
        console.log('🎯 Starting Dynamic Range Compression Demo (ENH-005)');
        console.log('='.repeat(60));
        await this.demonstrateBasicCompression();
        await this.demonstrateContentAdaptation();
        await this.demonstrateCompressionModes();
        await this.demonstratePresets();
        await this.demonstrateDucking();
        await this.demonstrateSpectralAwareness();
        await this.demonstrateRealTimeAdaptation();
        console.log('\n✅ Dynamic Range Compression Demo Complete!');
    }
    /**
     * Demonstrate basic compression functionality
     */
    async demonstrateBasicCompression() {
        console.log('\n🔧 Basic Dynamic Range Compression');
        console.log('-'.repeat(40));
        // Generate test signals with varying levels
        const quietSignal = this.generateTestSignal(2048, 1000, 0.1);
        const normalSignal = this.generateTestSignal(2048, 1000, 0.5);
        const loudSignal = this.generateTestSignal(2048, 1000, 0.9);
        console.log('Processing signals with different levels:');
        // Process quiet signal
        const quietOutput = this.compressor.processBuffer(quietSignal);
        const quietStats = this.compressor.getStats();
        console.log(`  Quiet signal: ${this.calculateLevel(quietSignal).toFixed(1)} dB → ${this.calculateLevel(quietOutput).toFixed(1)} dB`);
        // Process normal signal
        const normalOutput = this.compressor.processBuffer(normalSignal);
        const normalStats = this.compressor.getStats();
        console.log(`  Normal signal: ${this.calculateLevel(normalSignal).toFixed(1)} dB → ${this.calculateLevel(normalOutput).toFixed(1)} dB`);
        // Process loud signal
        const loudOutput = this.compressor.processBuffer(loudSignal);
        const loudStats = this.compressor.getStats();
        console.log(`  Loud signal: ${this.calculateLevel(loudSignal).toFixed(1)} dB → ${this.calculateLevel(loudOutput).toFixed(1)} dB`);
        console.log(`\nFinal compression stats: ${this.formatStats(loudStats)}`);
    }
    /**
     * Demonstrate content adaptation
     */
    async demonstrateContentAdaptation() {
        console.log('\n🎵 Content-Aware Adaptation');
        console.log('-'.repeat(40));
        // Enable auto mode for content adaptation
        this.compressor.updateConfig({ mode: 'auto' });
        this.compressor.reset();
        console.log('Testing different content types:');
        // Speech-like content
        console.log('\n  Processing speech-like content...');
        for (let i = 0; i < 10; i++) {
            const speechBuffer = this.generateSpeechSignal(1024);
            this.compressor.processBuffer(speechBuffer);
        }
        const speechStats = this.compressor.getStats();
        console.log(`    Content detected: ${speechStats.contentType}`);
        console.log(`    Compression mode: ${speechStats.compressionMode}`);
        console.log(`    Adaptation level: ${speechStats.adaptationLevel.toFixed(1)}%`);
        // Music-like content
        console.log('\n  Processing music-like content...');
        for (let i = 0; i < 10; i++) {
            const musicBuffer = this.generateMusicSignal(1024);
            this.compressor.processBuffer(musicBuffer);
        }
        const musicStats = this.compressor.getStats();
        console.log(`    Content detected: ${musicStats.contentType}`);
        console.log(`    Compression mode: ${musicStats.compressionMode}`);
        console.log(`    Adaptation level: ${musicStats.adaptationLevel.toFixed(1)}%`);
        // Silence
        console.log('\n  Processing silence...');
        const silenceBuffer = new Float32Array(1024).fill(0);
        this.compressor.processBuffer(silenceBuffer);
        const silenceStats = this.compressor.getStats();
        console.log(`    Content detected: ${silenceStats.contentType}`);
        console.log(`    Compression mode: ${silenceStats.compressionMode}`);
    }
    /**
     * Demonstrate different compression modes
     */
    async demonstrateCompressionModes() {
        console.log('\n⚙️ Compression Modes Comparison');
        console.log('-'.repeat(40));
        const testSignal = this.generateTestSignal(1024, 1000, 0.8);
        const modes = ['gentle', 'standard', 'aggressive', 'auto'];
        console.log('Processing same signal with different modes:');
        for (const mode of modes) {
            this.compressor.updateConfig({ mode });
            this.compressor.reset();
            const output = this.compressor.processBuffer(testSignal);
            const stats = this.compressor.getStats();
            const inputLevel = this.calculateLevel(testSignal);
            const outputLevel = this.calculateLevel(output);
            console.log(`  ${mode.padEnd(10)}: ${inputLevel.toFixed(1)} dB → ${outputLevel.toFixed(1)} dB (${stats.gainReduction.toFixed(1)} dB reduction)`);
        }
    }
    /**
     * Demonstrate preset system
     */
    async demonstratePresets() {
        console.log('\n📂 Configuration Presets');
        console.log('-'.repeat(40));
        const presets = this.configManager.getAvailablePresets();
        console.log(`Available presets (${presets.length} total):`);
        presets.forEach(preset => {
            console.log(`  📋 ${preset.name}`);
            console.log(`     ${preset.description}`);
        });
        // Test a few presets
        const testPresets = ['podcast', 'meeting', 'gaming'];
        const testSignal = this.generateTestSignal(1024, 1000, 0.7);
        console.log('\nTesting presets with sample audio:');
        for (const presetName of testPresets) {
            this.configManager.loadPreset(presetName);
            const config = this.configManager.getConfig();
            this.compressor.updateConfig(config);
            this.compressor.reset();
            const output = this.compressor.processBuffer(testSignal);
            const stats = this.compressor.getStats();
            console.log(`  ${presetName}: Target ${config.targetLevel} dB, Ratio ${config.maxCompressionRatio}:1, Result: ${stats.gainReduction.toFixed(1)} dB reduction`);
        }
    }
    /**
     * Demonstrate ducking functionality
     */
    async demonstrateDucking() {
        console.log('\n🔇 Intelligent Ducking System');
        console.log('-'.repeat(40));
        // Enable ducking
        this.compressor.updateConfig({
            ducking: {
                enabled: true,
                threshold: -6,
                ratio: 0.5,
                speed: 0.8
            }
        });
        console.log('Ducking enabled: Threshold -6dB, Ratio 50%, Speed 80%');
        const loudSignal = this.generateTestSignal(1024, 1000, 0.9);
        const normalSignal = this.generateTestSignal(1024, 1000, 0.3);
        console.log('\nProcessing loud signal (should trigger ducking):');
        this.compressor.processBuffer(loudSignal);
        const loudStats = this.compressor.getStats();
        console.log(`  Ducking active: ${loudStats.duckingActive}`);
        console.log(`  Ducking reduction: ${loudStats.duckingReduction.toFixed(1)} dB`);
        console.log('\nProcessing normal signal:');
        this.compressor.processBuffer(normalSignal);
        const normalStats = this.compressor.getStats();
        console.log(`  Ducking active: ${normalStats.duckingActive}`);
        console.log(`  Ducking reduction: ${normalStats.duckingReduction.toFixed(1)} dB`);
    }
    /**
     * Demonstrate spectral awareness
     */
    async demonstrateSpectralAwareness() {
        console.log('\n🌈 Spectral-Aware Compression');
        console.log('-'.repeat(40));
        this.compressor.updateConfig({ spectralAwareness: true });
        this.compressor.reset();
        // Generate signal with uneven spectral content
        const spectralSignal = this.generateComplexSpectralSignal(2048);
        this.compressor.processBuffer(spectralSignal);
        const stats = this.compressor.getStats();
        console.log('Analyzing spectral content:');
        console.log(`  Spectral balance: ${stats.spectralBalance.toFixed(1)}%`);
        console.log(`  Band energies:`);
        stats.bandEnergies.forEach((energy, index) => {
            const bandNames = ['Low', 'Low-Mid', 'Mid-High', 'High'];
            console.log(`    ${bandNames[index]}: ${energy.toFixed(1)} dB`);
        });
        console.log(`  Crossover frequencies: [${stats.crossoverFrequencies.join(', ')}] Hz`);
    }
    /**
     * Demonstrate real-time adaptation
     */
    async demonstrateRealTimeAdaptation() {
        console.log('\n⏱️ Real-Time Adaptation');
        console.log('-'.repeat(40));
        this.compressor.updateConfig({ mode: 'auto' });
        this.compressor.reset();
        console.log('Demonstrating adaptation over time...');
        const bufferSize = 1024;
        let adaptationHistory = [];
        for (let frame = 0; frame < 50; frame++) {
            let buffer;
            // Change content type partway through
            if (frame < 20) {
                buffer = this.generateSpeechSignal(bufferSize);
            }
            else if (frame < 35) {
                buffer = this.generateMusicSignal(bufferSize);
            }
            else {
                buffer = new Float32Array(bufferSize).fill(0); // Silence
            }
            this.compressor.processBuffer(buffer);
            const stats = this.compressor.getStats();
            adaptationHistory.push(stats.adaptationLevel);
            // Log key adaptation points
            if (frame === 0 || frame === 19 || frame === 34 || frame === 49) {
                console.log(`  Frame ${frame.toString().padStart(2)}: Content=${stats.contentType.padEnd(7)}, Mode=${stats.compressionMode.padEnd(15)}, Adaptation=${stats.adaptationLevel.toFixed(1)}%`);
            }
        }
        console.log(`\nAdaptation progress: ${adaptationHistory[0].toFixed(1)}% → ${adaptationHistory[adaptationHistory.length - 1].toFixed(1)}%`);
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
    generateSpeechSignal(length) {
        const buffer = new Float32Array(length);
        // Speech formants around 800Hz, 1200Hz, 2400Hz
        for (let i = 0; i < length; i++) {
            const t = i / this.sampleRate;
            buffer[i] = 0.3 * Math.sin(2 * Math.PI * 800 * t) +
                0.4 * Math.sin(2 * Math.PI * 1200 * t) +
                0.2 * Math.sin(2 * Math.PI * 2400 * t) +
                0.1 * (Math.random() - 0.5);
        }
        return buffer;
    }
    generateMusicSignal(length) {
        const buffer = new Float32Array(length);
        // Musical harmonics
        for (let i = 0; i < length; i++) {
            const t = i / this.sampleRate;
            const fundamental = 220; // A3
            buffer[i] = 0.5 * Math.sin(2 * Math.PI * fundamental * t) +
                0.3 * Math.sin(2 * Math.PI * fundamental * 2 * t) +
                0.2 * Math.sin(2 * Math.PI * fundamental * 3 * t) +
                0.1 * Math.sin(2 * Math.PI * fundamental * 4 * t) +
                0.1 * Math.sin(2 * Math.PI * 80 * t);
        }
        return buffer;
    }
    generateComplexSpectralSignal(length) {
        const buffer = new Float32Array(length);
        for (let i = 0; i < length; i++) {
            const t = i / this.sampleRate;
            buffer[i] = 0.2 * Math.sin(2 * Math.PI * 100 * t) + // Low
                0.1 * Math.sin(2 * Math.PI * 500 * t) + // Low-mid
                0.4 * Math.sin(2 * Math.PI * 1500 * t) + // Mid
                0.2 * Math.sin(2 * Math.PI * 4000 * t) + // High-mid
                0.1 * Math.sin(2 * Math.PI * 8000 * t); // High
        }
        return buffer;
    }
    /**
     * Utility functions
     */
    calculateLevel(buffer) {
        let sum = 0;
        for (let i = 0; i < buffer.length; i++) {
            sum += buffer[i] * buffer[i];
        }
        const rms = Math.sqrt(sum / buffer.length);
        return rms > 0 ? 20 * Math.log10(rms) : -60;
    }
    formatStats(stats) {
        return `Level: ${stats.inputLevel?.toFixed(1) || 'N/A'} dB, Content: ${stats.contentType || 'N/A'}, Mode: ${stats.compressionMode || 'N/A'}`;
    }
}
exports.DynamicRangeCompressionDemo = DynamicRangeCompressionDemo;
/**
 * Run the dynamic range compression demo
 */
async function runDynamicRangeCompressionDemo() {
    const demo = new DynamicRangeCompressionDemo();
    await demo.runDemo();
}
// Export for standalone running
if (require.main === module) {
    runDynamicRangeCompressionDemo().catch(console.error);
}
