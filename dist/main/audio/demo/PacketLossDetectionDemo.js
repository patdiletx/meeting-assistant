"use strict";
/**
 * Packet Loss Detection Demo
 * Demonstrates ENH-003 functionality with real-world scenarios
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PacketLossDetectionDemo = void 0;
const PacketLossDetection_1 = require("../PacketLossDetection");
const PacketLossConfig_1 = require("../config/PacketLossConfig");
class PacketLossDetectionDemo {
    constructor() {
        this.sampleRate = 48000;
        this.isRunning = false;
        this.configManager = new PacketLossConfig_1.PacketLossConfigManager();
        this.packetLossDetector = new PacketLossDetection_1.PacketLossDetection(this.sampleRate, this.configManager.getConfig());
        this.setupEventListeners();
    }
    /**
     * Setup event listeners for demo monitoring
     */
    setupEventListeners() {
        this.packetLossDetector.on('gap-detection', (result) => {
            console.log(`🔍 Gap detected: ${result.suggestedAction}`);
        });
        this.packetLossDetector.on('gap-recovered', (event) => {
            console.log(`✅ Gap recovered: ${event.gap.gapLengthMs.toFixed(1)}ms using ${event.recovery.method} (confidence: ${(event.recovery.confidence * 100).toFixed(1)}%)`);
        });
        this.packetLossDetector.on('voice-learning-progress', (progress) => {
            console.log(`🎓 Voice learning progress: ${progress.toFixed(1)}%`);
        });
        this.packetLossDetector.on('voice-profile-updated', (profile) => {
            console.log(`🎤 Voice profile updated: F0=${profile.fundamentalFreq.toFixed(1)}Hz`);
        });
    }
    /**
     * Run the complete demo
     */
    async runDemo() {
        console.log('🎯 Packet Loss Detection Demo');
        console.log('=====================================\n');
        await this.demonstrateBasicFunctionality();
        await this.demonstrateConfigurationPresets();
        await this.demonstrateVoiceLearning();
        await this.demonstrateNetworkScenarios();
        await this.demonstratePerformanceMetrics();
        console.log('\n🎯 Demo completed successfully!');
    }
    /**
     * Demonstrate basic packet loss detection and recovery
     */
    async demonstrateBasicFunctionality() {
        console.log('📡 Basic Functionality Demo');
        console.log('-----------------------------');
        this.packetLossDetector.start();
        this.isRunning = true;
        // Simulate normal audio flow
        console.log('Simulating normal audio flow...');
        for (let i = 0; i < 5; i++) {
            const normalAudio = this.createSpeechAudio(512, 0.1, 150 + i * 20);
            this.packetLossDetector.processAudioBuffer(normalAudio);
            await this.sleep(20); // 20ms intervals
        }
        // Simulate packet loss scenario
        console.log('Simulating packet loss...');
        // Create audio with gaps
        const audioWithGap = this.createAudioWithGap(1024, 128); // 128 samples ≈ 2.7ms gap
        this.packetLossDetector.processAudioBuffer(audioWithGap);
        // Simulate timing-based packet loss
        console.log('Simulating network delay...');
        await this.sleep(75); // 75ms delay to trigger gap detection
        const audioAfterDelay = this.createSpeechAudio(512, 0.1, 200);
        this.packetLossDetector.processAudioBuffer(audioAfterDelay);
        await this.sleep(100);
        const stats = this.packetLossDetector.getStats();
        console.log(`📊 Detection Stats:`);
        console.log(`   Gaps detected: ${stats.dropletsDetected}`);
        console.log(`   Gaps recovered: ${stats.dropletsRecovered}`);
        console.log(`   Success rate: ${stats.recoverySuccessRate.toFixed(1)}%`);
        console.log(`   Processing latency: ${stats.processingLatency.toFixed(2)}ms\n`);
    }
    /**
     * Demonstrate different configuration presets
     */
    async demonstrateConfigurationPresets() {
        console.log('⚙️ Configuration Presets Demo');
        console.log('-------------------------------');
        const presets = this.configManager.getPresets();
        for (const preset of presets.slice(0, 3)) { // Demo first 3 presets
            console.log(`Testing preset: ${preset.name} - ${preset.description}`);
            this.configManager.loadPreset(preset.name);
            this.packetLossDetector.updateConfig(this.configManager.getConfig());
            // Test with a moderate gap
            const testAudio = this.createAudioWithGap(1024, 96); // ~2ms gap
            this.packetLossDetector.processAudioBuffer(testAudio);
            await this.sleep(50);
            const config = this.packetLossDetector.getConfig();
            console.log(`   Detection threshold: ${config.detectionThreshold}ms`);
            console.log(`   Max gap fill: ${config.maxGapFill}ms`);
            console.log(`   Prediction model: ${config.predictionModel}\n`);
        }
        // Reset to balanced preset
        this.configManager.loadPreset('balanced');
        this.packetLossDetector.updateConfig(this.configManager.getConfig());
    }
    /**
     * Demonstrate voice learning functionality
     */
    async demonstrateVoiceLearning() {
        console.log('🎓 Voice Learning Demo');
        console.log('-----------------------');
        console.log('Starting voice learning session...');
        this.packetLossDetector.resetVoiceLearning();
        // Simulate a speaker talking for voice learning
        const fundamentalFreqs = [140, 145, 150, 155, 160, 165, 170]; // Male voice range
        for (let session = 0; session < 3; session++) {
            console.log(`Learning session ${session + 1}/3...`);
            for (let i = 0; i < 10; i++) {
                // Create speech-like audio with varying pitch
                const freq = fundamentalFreqs[i % fundamentalFreqs.length];
                const speechAudio = this.createComplexSpeechAudio(512, 0.08, freq);
                this.packetLossDetector.processAudioBuffer(speechAudio);
                await this.sleep(25);
            }
            const stats = this.packetLossDetector.getStats();
            console.log(`   Learning progress: ${stats.voiceAdaptationProgress.toFixed(1)}%`);
        }
        const voiceProfile = this.packetLossDetector.getVoiceProfile();
        if (voiceProfile) {
            console.log(`🎤 Voice Profile Learned:`);
            console.log(`   Fundamental frequency: ${voiceProfile.fundamentalFreq.toFixed(1)}Hz`);
            console.log(`   Formants: ${voiceProfile.formantFrequencies.map(f => f.toFixed(0)).join(', ')}Hz`);
            console.log(`   Energy profile: ${voiceProfile.energyProfile.toFixed(3)}\n`);
        }
    }
    /**
     * Demonstrate different network condition scenarios
     */
    async demonstrateNetworkScenarios() {
        console.log('🌐 Network Scenarios Demo');
        console.log('--------------------------');
        const scenarios = [
            { name: 'Excellent Network', quality: 'excellent', gapFreq: 0, gapSize: 0 },
            { name: 'Good Network', quality: 'good', gapFreq: 2, gapSize: 32 },
            { name: 'Fair Network', quality: 'fair', gapFreq: 1, gapSize: 64 },
            { name: 'Poor Network', quality: 'poor', gapFreq: 1, gapSize: 128 }
        ];
        for (const scenario of scenarios) {
            console.log(`Testing ${scenario.name}...`);
            // Auto-configure for network quality
            this.configManager.autoConfigureForNetwork(scenario.quality);
            this.packetLossDetector.updateConfig(this.configManager.getConfig());
            let frameCount = 0;
            const stats = this.packetLossDetector.getStats();
            const initialDroplets = stats.dropletsDetected;
            // Simulate audio stream with network conditions
            for (let i = 0; i < 10; i++) {
                frameCount++;
                let audioBuffer;
                // Introduce gaps based on scenario
                if (scenario.gapFreq > 0 && frameCount % scenario.gapFreq === 0) {
                    audioBuffer = this.createAudioWithGap(512, scenario.gapSize);
                }
                else {
                    audioBuffer = this.createSpeechAudio(512, 0.1, 150);
                }
                this.packetLossDetector.processAudioBuffer(audioBuffer);
                await this.sleep(21); // ~48kHz frame timing
            }
            await this.sleep(100);
            const finalStats = this.packetLossDetector.getStats();
            const dropletsInScenario = finalStats.dropletsDetected - initialDroplets;
            console.log(`   Gaps detected: ${dropletsInScenario}`);
            console.log(`   Recovery rate: ${finalStats.recoverySuccessRate.toFixed(1)}%`);
            console.log(`   Avg processing: ${finalStats.processingLatency.toFixed(2)}ms\n`);
        }
    }
    /**
     * Demonstrate performance metrics and optimization
     */
    async demonstratePerformanceMetrics() {
        console.log('📊 Performance Metrics Demo');
        console.log('----------------------------');
        // Reset to balanced configuration
        this.configManager.loadPreset('balanced');
        this.packetLossDetector.updateConfig(this.configManager.getConfig());
        // Process multiple buffers to gather performance data
        const startTime = performance.now();
        const bufferCount = 50;
        for (let i = 0; i < bufferCount; i++) {
            const audioBuffer = this.createSpeechAudio(512, 0.1, 150 + (i % 100));
            // Occasionally introduce gaps for recovery testing
            if (i % 7 === 0) {
                const gappedAudio = this.createAudioWithGap(512, 64);
                this.packetLossDetector.processAudioBuffer(gappedAudio);
            }
            else {
                this.packetLossDetector.processAudioBuffer(audioBuffer);
            }
        }
        const totalTime = performance.now() - startTime;
        const stats = this.packetLossDetector.getStats();
        console.log(`⏱️ Performance Results (${bufferCount} buffers):`);
        console.log(`   Total processing time: ${totalTime.toFixed(2)}ms`);
        console.log(`   Average per buffer: ${(totalTime / bufferCount).toFixed(3)}ms`);
        console.log(`   Detection latency: ${stats.processingLatency.toFixed(3)}ms`);
        console.log(`   Voice adaptation: ${stats.voiceAdaptationProgress.toFixed(1)}%`);
        // Show system recommendations
        const cpuUsage = (totalTime / (bufferCount * 21)) * 100; // Rough CPU estimate
        const recommendations = this.configManager.getRecommendedSettings(cpuUsage, 50);
        if (Object.keys(recommendations).length > 0) {
            console.log(`\n💡 Performance Recommendations:`);
            Object.entries(recommendations).forEach(([key, value]) => {
                console.log(`   ${key}: ${value}`);
            });
        }
        console.log('');
    }
    /**
     * Create speech-like audio with fundamental frequency
     */
    createSpeechAudio(samples, amplitude, fundamentalFreq) {
        const data = new Float32Array(samples);
        for (let i = 0; i < samples; i++) {
            let sample = 0;
            // Add fundamental and harmonics (simplified speech synthesis)
            for (let harmonic = 1; harmonic <= 5; harmonic++) {
                const freq = fundamentalFreq * harmonic;
                const harmonicAmplitude = amplitude / (harmonic * harmonic); // Natural rolloff
                sample += harmonicAmplitude * Math.sin(2 * Math.PI * freq * i / this.sampleRate);
            }
            // Add some noise for realism
            sample += (Math.random() - 0.5) * amplitude * 0.1;
            data[i] = sample;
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
     * Create more complex speech audio with formants
     */
    createComplexSpeechAudio(samples, amplitude, fundamentalFreq) {
        const data = new Float32Array(samples);
        const formants = [700, 1220, 2600]; // Typical vowel formants
        for (let i = 0; i < samples; i++) {
            let sample = 0;
            // Fundamental frequency
            sample += amplitude * Math.sin(2 * Math.PI * fundamentalFreq * i / this.sampleRate);
            // Add formant emphasis
            formants.forEach((formant, index) => {
                const formantAmplitude = amplitude * 0.3 * (1 / (index + 1));
                sample += formantAmplitude * Math.sin(2 * Math.PI * formant * i / this.sampleRate);
            });
            // Add noise and modulation
            const noiseLevel = amplitude * 0.05;
            sample += (Math.random() - 0.5) * noiseLevel;
            // Apply envelope for more natural sound
            const envelope = 0.5 * (1 - Math.cos(2 * Math.PI * i / samples));
            sample *= envelope;
            data[i] = sample;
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
     * Create audio buffer with a gap (silence) in the middle
     */
    createAudioWithGap(totalSamples, gapSamples) {
        const data = new Float32Array(totalSamples);
        const preGapSamples = Math.floor((totalSamples - gapSamples) / 2);
        const postGapStart = preGapSamples + gapSamples;
        // Fill pre-gap with speech audio
        for (let i = 0; i < preGapSamples; i++) {
            data[i] = 0.1 * Math.sin(2 * Math.PI * 150 * i / this.sampleRate);
        }
        // Gap is silent (already zeros)
        // Fill post-gap with speech audio
        for (let i = postGapStart; i < totalSamples; i++) {
            data[i] = 0.1 * Math.sin(2 * Math.PI * 150 * i / this.sampleRate);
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
     * Helper function to pause execution
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    /**
     * Stop the demo and cleanup
     */
    stop() {
        if (this.isRunning) {
            this.packetLossDetector.stop();
            this.isRunning = false;
        }
    }
    /**
     * Get current statistics
     */
    getStats() {
        return this.packetLossDetector.getStats();
    }
    /**
     * Get current configuration
     */
    getConfig() {
        return this.packetLossDetector.getConfig();
    }
}
exports.PacketLossDetectionDemo = PacketLossDetectionDemo;
// Export for standalone execution
exports.default = PacketLossDetectionDemo;
