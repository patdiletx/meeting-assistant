"use strict";
/**
 * Interactive Demo for Audio Quality Scoring System
 * Demonstrates ENH-004 capabilities including real-time quality metrics,
 * problem detection, and quality trends visualization
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.AudioQualityScoringDemo = void 0;
const AudioQualityScoring_1 = require("../AudioQualityScoring");
class AudioQualityScoringDemo {
    constructor() {
        this.sampleRate = 48000;
        this.frameSize = 1024;
        this.frameInterval = 20; // ms between frames
        this.isRunning = false;
        this.currentScenario = null;
        this.visualizationData = [];
        // Demo progress tracking
        this.scenarioStartTime = 0;
        this.frameIndex = 0;
        const config = {
            enabled: true,
            windowSize: 500,
            overlap: 50,
            smoothingFactor: 0.3,
            problemDetectionEnabled: true,
            enablePerceptualWeighting: true,
            qualityThresholds: {
                excellent: 90,
                good: 70,
                fair: 50,
                poor: 30,
                snrMinimum: 15,
                distortionMaximum: 3
            }
        };
        this.qualityScorer = new AudioQualityScoring_1.AudioQualityScoring(this.sampleRate, config);
        this.setupEventHandlers();
    }
    /**
     * Set up event handlers for quality scoring updates
     */
    setupEventHandlers() {
        this.qualityScorer.on('quality-updated', (result) => {
            this.handleQualityUpdate(result);
        });
    }
    /**
     * Set callback for real-time visualization updates
     */
    setUpdateCallback(callback) {
        this.onUpdateCallback = callback;
    }
    /**
     * Set callback for scenario completion
     */
    setScenarioCompleteCallback(callback) {
        this.onScenarioCompleteCallback = callback;
    }
    /**
     * Get available demo scenarios
     */
    getAvailableScenarios() {
        return [
            {
                name: 'high-quality-speech',
                description: 'High-quality clean speech with good SNR',
                duration: 10,
                audioGenerator: (frameIndex, frameSize) => this.generateCleanSpeech(frameSize, frameIndex),
                expectedOutcome: 'High overall score (80-95), good SNR, high spectral clarity'
            },
            {
                name: 'noisy-environment',
                description: 'Speech in noisy environment with background noise',
                duration: 12,
                audioGenerator: (frameIndex, frameSize) => this.generateNoisySpeech(frameSize, frameIndex),
                expectedOutcome: 'Moderate score (40-70), poor SNR, excessive noise detection'
            },
            {
                name: 'microphone-issues',
                description: 'Various microphone problems: low volume, clipping, distortion',
                duration: 15,
                audioGenerator: (frameIndex, frameSize) => this.generateProblematicAudio(frameSize, frameIndex),
                expectedOutcome: 'Low score (20-50), multiple problem detections, quality degradation'
            },
            {
                name: 'improving-quality',
                description: 'Gradually improving audio quality over time',
                duration: 20,
                audioGenerator: (frameIndex, frameSize) => this.generateImprovingQuality(frameSize, frameIndex),
                expectedOutcome: 'Improving trend, score increases from 30 to 80+'
            },
            {
                name: 'packet-loss-simulation',
                description: 'Simulated packet loss with audio dropouts',
                duration: 10,
                audioGenerator: (frameIndex, frameSize) => this.generatePacketLoss(frameSize, frameIndex),
                expectedOutcome: 'Temporal instability, packet loss detection'
            },
            {
                name: 'silent-periods',
                description: 'Speech with natural pauses and silent periods',
                duration: 12,
                audioGenerator: (frameIndex, frameSize) => this.generateSpeechWithPauses(frameSize, frameIndex),
                expectedOutcome: 'Voice activity detection, proper silence handling'
            },
            {
                name: 'echo-and-feedback',
                description: 'Audio with echo and feedback issues',
                duration: 8,
                audioGenerator: (frameIndex, frameSize) => this.generateEchoAudio(frameSize, frameIndex),
                expectedOutcome: 'Echo detection, reduced temporal stability'
            },
            {
                name: 'dynamic-range-test',
                description: 'Audio with varying volume levels and dynamic range',
                duration: 10,
                audioGenerator: (frameIndex, frameSize) => this.generateDynamicAudio(frameSize, frameIndex),
                expectedOutcome: 'High dynamic range measurement, volume variations'
            }
        ];
    }
    /**
     * Start a specific demo scenario
     */
    async startScenario(scenarioName) {
        if (this.isRunning) {
            this.stopDemo();
        }
        const scenario = this.getAvailableScenarios().find(s => s.name === scenarioName);
        if (!scenario) {
            throw new Error(`Scenario '${scenarioName}' not found`);
        }
        this.currentScenario = scenario;
        this.visualizationData = [];
        this.frameIndex = 0;
        this.scenarioStartTime = performance.now();
        console.log(`🎬 Starting scenario: ${scenario.name}`);
        console.log(`📝 Description: ${scenario.description}`);
        console.log(`⏱️  Duration: ${scenario.duration} seconds`);
        console.log(`🎯 Expected outcome: ${scenario.expectedOutcome}`);
        console.log(''); // Empty line
        this.qualityScorer.start();
        this.isRunning = true;
        // Start frame processing loop
        this.processFrameLoop();
    }
    /**
     * Start all scenarios in sequence
     */
    async runAllScenarios() {
        console.log('🚀 Starting comprehensive audio quality scoring demo\n');
        const scenarios = this.getAvailableScenarios();
        for (const scenario of scenarios) {
            await this.startScenario(scenario.name);
            // Wait for scenario to complete
            await this.waitForScenarioCompletion();
            // Brief pause between scenarios
            await this.delay(1000);
        }
        console.log('🎉 All scenarios completed successfully!');
        this.printSummaryReport();
    }
    /**
     * Stop the current demo
     */
    stopDemo() {
        if (!this.isRunning) {
            return;
        }
        this.isRunning = false;
        this.qualityScorer.stop();
        if (this.currentScenario) {
            console.log(`⏹️  Stopped scenario: ${this.currentScenario.name}\n`);
        }
    }
    /**
     * Process frame loop for the current scenario
     */
    async processFrameLoop() {
        if (!this.isRunning || !this.currentScenario) {
            return;
        }
        const scenario = this.currentScenario;
        const elapsedTime = (performance.now() - this.scenarioStartTime) / 1000;
        // Check if scenario duration is reached
        if (elapsedTime >= scenario.duration) {
            this.completeCurrentScenario();
            return;
        }
        // Generate and process audio frame
        const audioFrame = scenario.audioGenerator(this.frameIndex, this.frameSize);
        this.qualityScorer.processAudioFrame(audioFrame);
        this.frameIndex++;
        // Schedule next frame
        setTimeout(() => this.processFrameLoop(), this.frameInterval);
    }
    /**
     * Handle quality scoring updates
     */
    handleQualityUpdate(result) {
        const visualization = {
            timestamp: result.timestamp,
            overallScore: result.metrics.overallScore,
            snr: result.metrics.signalToNoiseRatio,
            spectralClarity: result.metrics.spectralClarity,
            temporalStability: result.metrics.temporalStability,
            distortionLevel: result.metrics.distortionLevel,
            dynamicRange: result.metrics.dynamicRange,
            voiceActivity: result.metrics.voiceActivity,
            problems: result.problems.map(p => `${p.problem} (${p.severity})`),
            trend: result.qualityTrend
        };
        this.visualizationData.push(visualization);
        // Log real-time updates
        this.logQualityUpdate(visualization);
        // Call update callback
        if (this.onUpdateCallback) {
            this.onUpdateCallback(visualization);
        }
    }
    /**
     * Log quality updates to console
     */
    logQualityUpdate(data) {
        const elapsedTime = this.visualizationData.length * (this.frameInterval / 1000);
        console.log(`[${elapsedTime.toFixed(1)}s] Score: ${data.overallScore.toFixed(1)} | SNR: ${data.snr.toFixed(1)}dB | Clarity: ${data.spectralClarity.toFixed(1)} | Stability: ${data.temporalStability.toFixed(1)} | Trend: ${data.trend}`);
        if (data.problems.length > 0) {
            console.log(`  ⚠️  Problems detected: ${data.problems.join(', ')}`);
        }
    }
    /**
     * Complete the current scenario
     */
    completeCurrentScenario() {
        if (!this.currentScenario) {
            return;
        }
        this.isRunning = false;
        this.qualityScorer.stop();
        const scenario = this.currentScenario;
        console.log(`✅ Completed scenario: ${scenario.name}`);
        this.printScenarioSummary();
        // Call completion callback
        if (this.onScenarioCompleteCallback) {
            this.onScenarioCompleteCallback(scenario.name, [...this.visualizationData]);
        }
        this.currentScenario = null;
    }
    /**
     * Print scenario summary
     */
    printScenarioSummary() {
        if (this.visualizationData.length === 0) {
            return;
        }
        const scores = this.visualizationData.map(d => d.overallScore);
        const snrValues = this.visualizationData.map(d => d.snr);
        const problems = this.visualizationData.flatMap(d => d.problems);
        const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
        const maxScore = Math.max(...scores);
        const minScore = Math.min(...scores);
        const avgSNR = snrValues.reduce((a, b) => a + b, 0) / snrValues.length;
        const lastData = this.visualizationData[this.visualizationData.length - 1];
        console.log(`📊 Scenario Summary:`);
        console.log(`   Average Score: ${avgScore.toFixed(1)}/100`);
        console.log(`   Score Range: ${minScore.toFixed(1)} - ${maxScore.toFixed(1)}`);
        console.log(`   Average SNR: ${avgSNR.toFixed(1)}dB`);
        console.log(`   Final Trend: ${lastData.trend}`);
        console.log(`   Problems Detected: ${new Set(problems).size} unique types`);
        console.log(`   Data Points: ${this.visualizationData.length}`);
        console.log(''); // Empty line
    }
    /**
     * Print comprehensive summary report
     */
    printSummaryReport() {
        console.log('📈 Comprehensive Demo Summary');
        console.log('═'.repeat(60));
        console.log('This demo showcased the following ENH-004 capabilities:');
        console.log('');
        console.log('✅ Real-time quality scoring (0-100 scale)');
        console.log('✅ Signal-to-Noise Ratio calculation');
        console.log('✅ Spectral clarity analysis');
        console.log('✅ Temporal stability measurement');
        console.log('✅ Audio distortion detection');
        console.log('✅ Dynamic range calculation');
        console.log('✅ Voice activity detection');
        console.log('✅ Problem detection system:');
        console.log('   - Muted microphone detection');
        console.log('   - Audio clipping detection');
        console.log('   - Low volume detection');
        console.log('   - Excessive noise detection');
        console.log('   - Distortion detection');
        console.log('✅ Quality trend analysis (improving/stable/degrading)');
        console.log('✅ Real-time processing with minimal latency');
        console.log('');
        console.log('🎯 All ENH-004 requirements have been demonstrated successfully!');
    }
    /**
     * Wait for current scenario to complete
     */
    waitForScenarioCompletion() {
        return new Promise((resolve) => {
            const checkCompletion = () => {
                if (!this.isRunning) {
                    resolve();
                }
                else {
                    setTimeout(checkCompletion, 100);
                }
            };
            checkCompletion();
        });
    }
    /**
     * Utility delay function
     */
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    // Audio generation methods for different scenarios
    generateCleanSpeech(frameSize, frameIndex) {
        const audio = new Float32Array(frameSize);
        const baseFreq = 200 + Math.sin(frameIndex * 0.01) * 50; // Varying fundamental frequency
        for (let i = 0; i < frameSize; i++) {
            const t = (frameIndex * frameSize + i) / this.sampleRate;
            // Generate speech-like signal with harmonics
            audio[i] = 0.3 * Math.sin(2 * Math.PI * baseFreq * t) +
                0.2 * Math.sin(2 * Math.PI * baseFreq * 2 * t) +
                0.1 * Math.sin(2 * Math.PI * baseFreq * 3 * t) +
                0.05 * Math.sin(2 * Math.PI * baseFreq * 4 * t);
            // Add natural envelope
            const envelope = 0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 0.5);
            audio[i] *= envelope;
        }
        return audio;
    }
    generateNoisySpeech(frameSize, frameIndex) {
        const speech = this.generateCleanSpeech(frameSize, frameIndex);
        const noise = new Float32Array(frameSize);
        // Add background noise
        for (let i = 0; i < frameSize; i++) {
            noise[i] = 0.1 * (Math.random() * 2 - 1); // White noise
            speech[i] = speech[i] * 0.7 + noise[i]; // Mix with poor SNR
        }
        return speech;
    }
    generateProblematicAudio(frameSize, frameIndex) {
        const time = frameIndex * frameSize / this.sampleRate;
        if (time < 3) {
            // Low volume phase
            const audio = this.generateCleanSpeech(frameSize, frameIndex);
            for (let i = 0; i < frameSize; i++) {
                audio[i] *= 0.01; // Very low volume
            }
            return audio;
        }
        else if (time < 8) {
            // Clipping phase
            const audio = this.generateCleanSpeech(frameSize, frameIndex);
            for (let i = 0; i < frameSize; i++) {
                audio[i] = Math.max(-1, Math.min(1, audio[i] * 2)); // Clipping
            }
            return audio;
        }
        else {
            // High distortion phase
            const audio = this.generateCleanSpeech(frameSize, frameIndex);
            for (let i = 0; i < frameSize; i++) {
                audio[i] = Math.sign(audio[i]) * Math.pow(Math.abs(audio[i]), 0.3); // Distortion
            }
            return audio;
        }
    }
    generateImprovingQuality(frameSize, frameIndex) {
        const totalFrames = 20 * this.sampleRate / frameSize; // 20 seconds
        const progress = frameIndex / totalFrames;
        const speech = this.generateCleanSpeech(frameSize, frameIndex);
        const noiseLevel = 0.2 * (1 - progress); // Decreasing noise
        const signalLevel = 0.2 + 0.3 * progress; // Increasing signal
        for (let i = 0; i < frameSize; i++) {
            const noise = noiseLevel * (Math.random() * 2 - 1);
            speech[i] = speech[i] * signalLevel + noise;
        }
        return speech;
    }
    generatePacketLoss(frameSize, frameIndex) {
        // Simulate packet loss with random dropouts
        if (Math.random() < 0.1) {
            return new Float32Array(frameSize); // Silent frame (packet lost)
        }
        return this.generateCleanSpeech(frameSize, frameIndex);
    }
    generateSpeechWithPauses(frameSize, frameIndex) {
        const time = frameIndex * frameSize / this.sampleRate;
        const cycleTime = time % 4; // 4-second cycles
        if (cycleTime < 2.5) {
            return this.generateCleanSpeech(frameSize, frameIndex);
        }
        else {
            return new Float32Array(frameSize); // Silent pause
        }
    }
    generateEchoAudio(frameSize, frameIndex) {
        const speech = this.generateCleanSpeech(frameSize, frameIndex);
        // Add echo effect (simplified)
        const echoDelay = Math.floor(0.1 * this.sampleRate); // 100ms echo
        const echoFrameIndex = frameIndex - Math.floor(echoDelay / frameSize);
        if (echoFrameIndex >= 0) {
            const echo = this.generateCleanSpeech(frameSize, echoFrameIndex);
            for (let i = 0; i < frameSize; i++) {
                speech[i] += echo[i] * 0.3; // Add 30% echo
            }
        }
        return speech;
    }
    generateDynamicAudio(frameSize, frameIndex) {
        const time = frameIndex * frameSize / this.sampleRate;
        const amplitude = 0.1 + 0.4 * (0.5 + 0.5 * Math.sin(time * 0.5)); // Varying amplitude
        const audio = this.generateCleanSpeech(frameSize, frameIndex);
        for (let i = 0; i < frameSize; i++) {
            audio[i] *= amplitude;
        }
        return audio;
    }
    /**
     * Get current visualization data
     */
    getVisualizationData() {
        return [...this.visualizationData];
    }
    /**
     * Get quality scorer configuration
     */
    getConfig() {
        return this.qualityScorer.getConfig();
    }
    /**
     * Update quality scorer configuration
     */
    updateConfig(config) {
        this.qualityScorer.updateConfig(config);
    }
}
exports.AudioQualityScoringDemo = AudioQualityScoringDemo;
// Export for standalone usage
exports.default = AudioQualityScoringDemo;
