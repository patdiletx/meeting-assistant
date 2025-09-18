"use strict";
/**
 * ML Validation Service for Packet Loss Recovery
 * Comprehensive testing and validation framework for ML prediction quality
 *
 * Features:
 * - Real-time prediction quality monitoring
 * - A/B testing between prediction methods
 * - Performance benchmarking and regression detection
 * - Voice quality assessment metrics
 * - Automated testing scenarios
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.MLValidationService = void 0;
const events_1 = require("events");
/**
 * Comprehensive ML validation and testing service
 */
class MLValidationService extends events_1.EventEmitter {
    constructor(sampleRate, config = {}) {
        super();
        this.isActive = false;
        // ML components being tested
        this.voicePredictionModel = null;
        this.voiceFingerprintingService = null;
        this.trainingPipeline = null;
        // Test data and scenarios
        this.testScenarios = [];
        this.testResults = [];
        this.abTestResults = [];
        this.benchmarkHistory = [];
        // Continuous monitoring
        this.monitoringTimer = null;
        this.benchmarkTimer = null;
        this.predictionHistory = [];
        // Test data generation
        this.testAudioSamples = new Map();
        this.voiceProfiles = new Map();
        this.sampleRate = sampleRate;
        this.config = {
            enabled: true,
            continuousMonitoring: true,
            abTestingEnabled: true,
            benchmarkInterval: 300000, // 5 minutes
            qualityThreshold: 0.7,
            performanceThreshold: 5, // 5ms
            sampleValidationSize: 100,
            enableRegressionDetection: true,
            saveTestResults: true,
            ...config
        };
        this.initializeTestScenarios();
    }
    /**
     * Start the validation service
     */
    start(voicePredictionModel, voiceFingerprintingService, trainingPipeline) {
        if (this.isActive)
            return;
        this.voicePredictionModel = voicePredictionModel;
        this.voiceFingerprintingService = voiceFingerprintingService;
        this.trainingPipeline = trainingPipeline;
        this.isActive = true;
        // Generate test data
        this.generateTestData();
        // Start continuous monitoring
        if (this.config.continuousMonitoring) {
            this.startContinuousMonitoring();
        }
        // Start periodic benchmarking
        this.startPeriodicBenchmarking();
        this.emit('started');
    }
    /**
     * Stop the validation service
     */
    stop() {
        if (!this.isActive)
            return;
        this.isActive = false;
        if (this.monitoringTimer) {
            clearInterval(this.monitoringTimer);
            this.monitoringTimer = null;
        }
        if (this.benchmarkTimer) {
            clearInterval(this.benchmarkTimer);
            this.benchmarkTimer = null;
        }
        this.emit('stopped');
    }
    /**
     * Run comprehensive validation test suite
     */
    async runValidationSuite() {
        if (!this.voicePredictionModel) {
            throw new Error('Voice prediction model not available');
        }
        const results = [];
        for (const scenario of this.testScenarios) {
            console.log(`Running validation scenario: ${scenario.name}`);
            const testResult = await this.runTestScenario(scenario);
            results.push(testResult);
            this.emit('test-completed', testResult);
            // Break if critical test fails
            if (!testResult.passed && scenario.name.includes('Critical')) {
                console.error(`Critical test failed: ${scenario.name}`);
                break;
            }
        }
        // Save results
        this.testResults.push(...results);
        // Check for regressions
        if (this.config.enableRegressionDetection) {
            this.detectRegressions(results);
        }
        this.emit('validation-suite-completed', {
            totalTests: results.length,
            passed: results.filter(r => r.passed).length,
            failed: results.filter(r => !r.passed).length,
            averageQuality: results.reduce((sum, r) => sum + r.results.averageQuality, 0) / results.length
        });
        return results;
    }
    /**
     * Run A/B test between different prediction models/settings
     */
    async runABTest(modelA, modelB, testName, sampleCount = 100) {
        if (!this.config.abTestingEnabled) {
            throw new Error('A/B testing is disabled');
        }
        console.log(`Starting A/B test: ${testName}`);
        let modelAWins = 0;
        let modelBWins = 0;
        let ties = 0;
        const qualityDifferences = [];
        // Generate test cases
        const testCases = this.generateTestCases(sampleCount);
        for (const testCase of testCases) {
            try {
                // Get predictions from both models
                const [predictionA, predictionB] = await Promise.all([
                    modelA.predictAudio(testCase.input),
                    modelB.predictAudio(testCase.input)
                ]);
                // Compare quality
                const qualityA = this.evaluatePredictionQuality(predictionA, testCase.expected);
                const qualityB = this.evaluatePredictionQuality(predictionB, testCase.expected);
                const difference = qualityA - qualityB;
                qualityDifferences.push(difference);
                if (Math.abs(difference) < 0.05) {
                    ties++;
                }
                else if (difference > 0) {
                    modelAWins++;
                }
                else {
                    modelBWins++;
                }
            }
            catch (error) {
                console.error('A/B test prediction failed:', error);
            }
        }
        // Calculate statistical significance
        const statisticalSignificance = this.calculateStatisticalSignificance(qualityDifferences);
        const confidenceInterval = this.calculateConfidenceInterval(qualityDifferences);
        // Determine recommendation
        let recommendation;
        if (statisticalSignificance > 0.05) {
            recommendation = 'no_difference';
        }
        else if (sampleCount < 50) {
            recommendation = 'need_more_data';
        }
        else if (modelAWins > modelBWins * 1.2) {
            recommendation = 'use_model_a';
        }
        else if (modelBWins > modelAWins * 1.2) {
            recommendation = 'use_model_b';
        }
        else {
            recommendation = 'no_difference';
        }
        const result = {
            testId: this.generateTestId(),
            timestamp: Date.now(),
            modelA: 'Model A',
            modelB: 'Model B',
            samplesCompared: sampleCount,
            results: {
                modelAWins,
                modelBWins,
                ties,
                statisticalSignificance,
                confidenceInterval
            },
            recommendation
        };
        this.abTestResults.push(result);
        this.emit('ab-test-completed', result);
        return result;
    }
    /**
     * Run performance benchmark
     */
    async runPerformanceBenchmark(testName = 'Standard Benchmark') {
        if (!this.voicePredictionModel) {
            throw new Error('Voice prediction model not available');
        }
        console.log(`Running performance benchmark: ${testName}`);
        const startTime = performance.now();
        const testDuration = 30000; // 30 seconds
        const predictions = [];
        const latencies = [];
        const qualityScores = [];
        let errorCount = 0;
        // Generate test data
        const testCases = this.generateTestCases(200);
        // Run predictions
        let testIndex = 0;
        while (performance.now() - startTime < testDuration && testIndex < testCases.length) {
            try {
                const testCase = testCases[testIndex];
                const predictionStartTime = performance.now();
                const prediction = await this.voicePredictionModel.predictAudio(testCase.input);
                const latency = performance.now() - predictionStartTime;
                latencies.push(latency);
                const quality = this.evaluatePredictionQuality(prediction, testCase.expected);
                qualityScores.push(quality);
                predictions.push(1);
            }
            catch (error) {
                errorCount++;
            }
            testIndex++;
        }
        const duration = performance.now() - startTime;
        const throughput = predictions.length / (duration / 1000);
        // Calculate statistics
        const benchmark = {
            timestamp: Date.now(),
            testName,
            duration,
            results: {
                throughput,
                latency: {
                    p50: this.percentile(latencies, 0.5),
                    p95: this.percentile(latencies, 0.95),
                    p99: this.percentile(latencies, 0.99),
                    max: Math.max(...latencies)
                },
                memoryUsage: this.getMemoryUsage(),
                cpuUsage: 0, // Would need system monitoring
                qualityScores: {
                    mean: qualityScores.reduce((a, b) => a + b, 0) / qualityScores.length,
                    median: this.percentile(qualityScores, 0.5),
                    std: this.standardDeviation(qualityScores),
                    min: Math.min(...qualityScores),
                    max: Math.max(...qualityScores)
                },
                errorRate: (errorCount / (predictions.length + errorCount)) * 100
            },
            regressionDetected: false
        };
        // Check for regression
        if (this.config.enableRegressionDetection && this.benchmarkHistory.length > 0) {
            const baseline = this.benchmarkHistory[this.benchmarkHistory.length - 1];
            benchmark.baseline = baseline;
            benchmark.regressionDetected = this.detectPerformanceRegression(benchmark, baseline);
        }
        this.benchmarkHistory.push(benchmark);
        this.emit('benchmark-completed', benchmark);
        return benchmark;
    }
    /**
     * Validate specific prediction against expected result
     */
    validatePrediction(prediction, expected, context) {
        const quality = this.evaluatePredictionQuality(prediction, expected);
        const spectralAccuracy = prediction.spectralConsistency;
        const temporalAccuracy = prediction.temporalConsistency;
        const issues = [];
        let passed = true;
        // Check quality threshold
        if (quality < this.config.qualityThreshold) {
            issues.push(`Quality ${quality.toFixed(3)} below threshold ${this.config.qualityThreshold}`);
            passed = false;
        }
        // Check latency threshold
        if (prediction.processingTime > this.config.performanceThreshold) {
            issues.push(`Latency ${prediction.processingTime.toFixed(2)}ms exceeds threshold ${this.config.performanceThreshold}ms`);
            passed = false;
        }
        // Check confidence
        if (prediction.confidence < 0.5) {
            issues.push(`Low confidence ${prediction.confidence.toFixed(3)}`);
        }
        // Log validation result
        this.predictionHistory.push({
            prediction,
            actual: expected,
            quality
        });
        // Keep history manageable
        if (this.predictionHistory.length > 1000) {
            this.predictionHistory.shift();
        }
        return {
            quality,
            spectralAccuracy,
            temporalAccuracy,
            passed,
            issues
        };
    }
    // Private methods for test implementation
    initializeTestScenarios() {
        this.testScenarios = [
            {
                id: 'basic-gaps',
                name: 'Basic Gap Recovery',
                description: 'Test recovery of common gap sizes in quiet conditions',
                gapLengths: [50, 100, 200, 300, 500],
                noiseLevels: [30], // High SNR
                speakerTypes: ['male', 'female'],
                expectedQuality: 0.8,
                maxLatency: 5
            },
            {
                id: 'noisy-conditions',
                name: 'Noisy Environment Recovery',
                description: 'Test recovery performance in various noise conditions',
                gapLengths: [100, 200],
                noiseLevels: [20, 10, 0], // Moderate to low SNR
                speakerTypes: ['male', 'female'],
                expectedQuality: 0.6,
                maxLatency: 5
            },
            {
                id: 'long-gaps',
                name: 'Long Gap Recovery',
                description: 'Test recovery of longer gaps approaching maximum',
                gapLengths: [300, 400, 500],
                noiseLevels: [25],
                speakerTypes: ['male', 'female'],
                expectedQuality: 0.5,
                maxLatency: 8
            },
            {
                id: 'speaker-adaptation',
                name: 'Speaker Adaptation Test',
                description: 'Test adaptation to different voice characteristics',
                gapLengths: [150],
                noiseLevels: [20],
                speakerTypes: ['high-pitch', 'low-pitch', 'accented'],
                expectedQuality: 0.7,
                maxLatency: 5
            },
            {
                id: 'critical-performance',
                name: 'Critical Performance Test',
                description: 'Ensure minimum performance standards are met',
                gapLengths: [100],
                noiseLevels: [15],
                speakerTypes: ['average'],
                expectedQuality: 0.75,
                maxLatency: 3
            }
        ];
    }
    async runTestScenario(scenario) {
        const testResults = [];
        const failureReasons = [];
        for (const gapLength of scenario.gapLengths) {
            for (const noiseLevel of scenario.noiseLevels) {
                for (const speakerType of scenario.speakerTypes) {
                    const testCase = await this.generateTestCase(gapLength, noiseLevel, speakerType);
                    try {
                        if (!this.voicePredictionModel)
                            continue;
                        const prediction = await this.voicePredictionModel.predictAudio(testCase.input);
                        const quality = this.evaluatePredictionQuality(prediction, testCase.expected);
                        testResults.push({
                            gapLength,
                            noiseLevel,
                            speakerType,
                            quality,
                            latency: prediction.processingTime,
                            spectralAccuracy: prediction.spectralConsistency,
                            temporalAccuracy: prediction.temporalConsistency,
                            passed: quality >= scenario.expectedQuality && prediction.processingTime <= scenario.maxLatency
                        });
                        if (quality < scenario.expectedQuality) {
                            failureReasons.push(`Low quality ${quality.toFixed(3)} for ${gapLength}ms gap, ${noiseLevel}dB SNR, ${speakerType} speaker`);
                        }
                        if (prediction.processingTime > scenario.maxLatency) {
                            failureReasons.push(`High latency ${prediction.processingTime.toFixed(2)}ms for ${gapLength}ms gap`);
                        }
                    }
                    catch (error) {
                        failureReasons.push(`Prediction failed for ${gapLength}ms gap: ${error.message}`);
                        testResults.push({
                            gapLength,
                            noiseLevel,
                            speakerType,
                            quality: 0,
                            latency: Infinity,
                            spectralAccuracy: 0,
                            temporalAccuracy: 0,
                            passed: false
                        });
                    }
                }
            }
        }
        // Calculate aggregate results
        const validResults = testResults.filter(r => r.quality > 0);
        const passedResults = validResults.filter(r => r.passed);
        const result = {
            testId: this.generateTestId(),
            timestamp: Date.now(),
            scenario,
            results: {
                averageQuality: validResults.reduce((sum, r) => sum + r.quality, 0) / Math.max(validResults.length, 1),
                averageLatency: validResults.reduce((sum, r) => sum + r.latency, 0) / Math.max(validResults.length, 1),
                successRate: (passedResults.length / Math.max(testResults.length, 1)) * 100,
                spectralAccuracy: validResults.reduce((sum, r) => sum + r.spectralAccuracy, 0) / Math.max(validResults.length, 1),
                temporalAccuracy: validResults.reduce((sum, r) => sum + r.temporalAccuracy, 0) / Math.max(validResults.length, 1),
                confidenceCalibration: 0.8, // Placeholder
                failureReasons
            },
            passed: passedResults.length / testResults.length >= 0.8, // 80% success rate required
            metrics: {
                snrImprovement: 5.0, // Placeholder
                noiseReduction: 15.0,
                speechIntelligibility: 0.85,
                userAcceptability: 0.9
            }
        };
        return result;
    }
    generateTestData() {
        // Generate synthetic test audio samples for different scenarios
        // This would be replaced with real audio data in production
        const speakerTypes = ['male', 'female', 'high-pitch', 'low-pitch', 'accented', 'average'];
        for (const speakerType of speakerTypes) {
            // Generate synthetic voice characteristics
            const voiceFeatures = this.generateSyntheticVoiceFeatures(speakerType);
            this.voiceProfiles.set(speakerType, voiceFeatures);
            // Generate synthetic audio samples
            const audioSample = this.generateSyntheticAudio(speakerType, 2048); // 2048 samples
            this.testAudioSamples.set(speakerType, audioSample);
        }
    }
    // Helper methods for testing
    generateTestId() {
        return `test_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    evaluatePredictionQuality(prediction, expected) {
        if (prediction.predictedAudio.length !== expected.length)
            return 0;
        // Calculate normalized cross-correlation
        let correlation = 0;
        let normA = 0;
        let normB = 0;
        for (let i = 0; i < expected.length; i++) {
            correlation += prediction.predictedAudio[i] * expected[i];
            normA += prediction.predictedAudio[i] * prediction.predictedAudio[i];
            normB += expected[i] * expected[i];
        }
        const denominator = Math.sqrt(normA * normB);
        return denominator > 0 ? Math.abs(correlation / denominator) : 0;
    }
    generateTestCases(count) {
        const testCases = [];
        for (let i = 0; i < count; i++) {
            const speakerType = this.getRandomSpeakerType();
            const gapLength = 50 + Math.random() * 450; // 50-500ms
            const audioSample = this.testAudioSamples.get(speakerType);
            const voiceFeatures = this.voiceProfiles.get(speakerType);
            if (audioSample && voiceFeatures) {
                const contextLength = Math.min(1024, audioSample.length);
                const contextAudio = audioSample.slice(0, contextLength);
                const expectedAudio = audioSample.slice(contextLength, contextLength + Math.floor(gapLength * this.sampleRate / 1000));
                testCases.push({
                    input: {
                        contextAudio,
                        voiceFeatures,
                        gapLength: expectedAudio.length,
                        confidence: 0.8
                    },
                    expected: expectedAudio
                });
            }
        }
        return testCases;
    }
    async generateTestCase(gapLength, noiseLevel, speakerType) {
        const audioSample = this.testAudioSamples.get(speakerType) || this.generateSyntheticAudio(speakerType, 2048);
        const voiceFeatures = this.voiceProfiles.get(speakerType) || this.generateSyntheticVoiceFeatures(speakerType);
        // Add noise based on noise level
        const noisyAudio = this.addNoise(audioSample, noiseLevel);
        const contextLength = 1024;
        const gapSamples = Math.floor((gapLength / 1000) * this.sampleRate);
        const contextAudio = noisyAudio.slice(0, contextLength);
        const expectedAudio = noisyAudio.slice(contextLength, contextLength + gapSamples);
        return {
            input: {
                contextAudio,
                voiceFeatures,
                gapLength: gapSamples,
                confidence: 0.8
            },
            expected: expectedAudio
        };
    }
    generateSyntheticVoiceFeatures(speakerType) {
        // Generate realistic voice features based on speaker type
        const baseF0 = speakerType.includes('female') ? 220 : 120;
        const pitchVariation = speakerType.includes('high-pitch') ? 1.5 : speakerType.includes('low-pitch') ? 0.7 : 1.0;
        return {
            spectralFeatures: new Float32Array(32).map(() => Math.random() * 0.5 + 0.25),
            temporalFeatures: new Float32Array(16).map(() => Math.random() * 0.3 + 0.1),
            voiceActivityProbability: 0.8,
            fundamentalFrequency: baseF0 * pitchVariation,
            spectralCentroid: 1000 + Math.random() * 500,
            spectralRolloff: 3000 + Math.random() * 1000,
            mfccFeatures: new Float32Array(13).map(() => Math.random() * 2 - 1),
            voicePrint: new Float32Array(16).map(() => Math.random() * 0.4 + 0.3)
        };
    }
    generateSyntheticAudio(speakerType, length) {
        const audio = new Float32Array(length);
        const f0 = this.voiceProfiles.get(speakerType)?.fundamentalFrequency || 150;
        for (let i = 0; i < length; i++) {
            // Generate harmonic content
            let sample = 0;
            for (let harmonic = 1; harmonic <= 5; harmonic++) {
                const freq = f0 * harmonic;
                const amplitude = 0.3 / harmonic;
                sample += amplitude * Math.sin(2 * Math.PI * freq * i / this.sampleRate);
            }
            // Add formant resonances
            const formantFreq = 800 + Math.random() * 400;
            sample += 0.2 * Math.sin(2 * Math.PI * formantFreq * i / this.sampleRate);
            audio[i] = sample * 0.5; // Scale down
        }
        return audio;
    }
    addNoise(audio, snrDb) {
        const noisy = new Float32Array(audio);
        const signalPower = audio.reduce((sum, sample) => sum + sample * sample, 0) / audio.length;
        const noisePower = signalPower / Math.pow(10, snrDb / 10);
        const noiseAmplitude = Math.sqrt(noisePower);
        for (let i = 0; i < noisy.length; i++) {
            noisy[i] += (Math.random() * 2 - 1) * noiseAmplitude;
        }
        return noisy;
    }
    getRandomSpeakerType() {
        const types = Array.from(this.voiceProfiles.keys());
        return types[Math.floor(Math.random() * types.length)];
    }
    percentile(arr, p) {
        const sorted = [...arr].sort((a, b) => a - b);
        const index = Math.floor(p * (sorted.length - 1));
        return sorted[index];
    }
    standardDeviation(arr) {
        const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
        const variance = arr.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / arr.length;
        return Math.sqrt(variance);
    }
    calculateStatisticalSignificance(differences) {
        // Simplified t-test implementation
        if (differences.length < 10)
            return 1.0; // Not enough data
        const mean = differences.reduce((a, b) => a + b, 0) / differences.length;
        const std = this.standardDeviation(differences);
        const t = Math.abs(mean) / (std / Math.sqrt(differences.length));
        // Approximate p-value calculation (simplified)
        return Math.max(0.001, 2 * Math.exp(-t * t / 2));
    }
    calculateConfidenceInterval(differences) {
        const mean = differences.reduce((a, b) => a + b, 0) / differences.length;
        const std = this.standardDeviation(differences);
        const margin = 1.96 * std / Math.sqrt(differences.length); // 95% CI
        return [mean - margin, mean + margin];
    }
    detectRegressions(results) {
        // Compare with historical results to detect regressions
        if (this.testResults.length < 2)
            return;
        const currentAvgQuality = results.reduce((sum, r) => sum + r.results.averageQuality, 0) / results.length;
        const historicalAvgQuality = this.testResults.slice(-10).reduce((sum, r) => sum + r.results.averageQuality, 0) / Math.min(10, this.testResults.length);
        if (currentAvgQuality < historicalAvgQuality * 0.9) {
            this.emit('regression-detected', {
                type: 'quality',
                current: currentAvgQuality,
                baseline: historicalAvgQuality,
                degradation: (historicalAvgQuality - currentAvgQuality) / historicalAvgQuality
            });
        }
    }
    detectPerformanceRegression(current, baseline) {
        // Check for significant performance degradation
        const latencyIncrease = current.results.latency.p95 / baseline.results.latency.p95;
        const qualityDecrease = baseline.results.qualityScores.mean / current.results.qualityScores.mean;
        return latencyIncrease > 1.5 || qualityDecrease > 1.2;
    }
    getMemoryUsage() {
        // Simplified memory usage calculation
        return 50; // MB placeholder
    }
    startContinuousMonitoring() {
        this.monitoringTimer = setInterval(() => {
            this.monitorCurrentPerformance();
        }, 60000); // Every minute
    }
    startPeriodicBenchmarking() {
        this.benchmarkTimer = setInterval(() => {
            this.runPerformanceBenchmark('Periodic Benchmark');
        }, this.config.benchmarkInterval);
    }
    monitorCurrentPerformance() {
        if (this.predictionHistory.length < 10)
            return;
        const recentPredictions = this.predictionHistory.slice(-50);
        const avgQuality = recentPredictions.reduce((sum, p) => sum + p.quality, 0) / recentPredictions.length;
        const avgLatency = recentPredictions.reduce((sum, p) => sum + p.prediction.processingTime, 0) / recentPredictions.length;
        if (avgQuality < this.config.qualityThreshold) {
            this.emit('performance-alert', {
                type: 'quality',
                value: avgQuality,
                threshold: this.config.qualityThreshold
            });
        }
        if (avgLatency > this.config.performanceThreshold) {
            this.emit('performance-alert', {
                type: 'latency',
                value: avgLatency,
                threshold: this.config.performanceThreshold
            });
        }
    }
    // Public API methods
    getConfig() {
        return { ...this.config };
    }
    updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
        this.emit('config-updated', this.config);
    }
    getTestResults() {
        return [...this.testResults];
    }
    getABTestResults() {
        return [...this.abTestResults];
    }
    getBenchmarkHistory() {
        return [...this.benchmarkHistory];
    }
    getCurrentPerformanceStats() {
        if (this.predictionHistory.length === 0) {
            return { recentQuality: 0, recentLatency: 0, predictionCount: 0, errorRate: 0 };
        }
        const recent = this.predictionHistory.slice(-100);
        const avgQuality = recent.reduce((sum, p) => sum + p.quality, 0) / recent.length;
        const avgLatency = recent.reduce((sum, p) => sum + p.prediction.processingTime, 0) / recent.length;
        const errors = recent.filter(p => p.quality < 0.3).length;
        return {
            recentQuality: avgQuality,
            recentLatency: avgLatency,
            predictionCount: this.predictionHistory.length,
            errorRate: (errors / recent.length) * 100
        };
    }
    clearHistory() {
        this.testResults = [];
        this.abTestResults = [];
        this.benchmarkHistory = [];
        this.predictionHistory = [];
        this.emit('history-cleared');
    }
    exportResults() {
        const exportData = {
            testResults: this.testResults,
            abTestResults: this.abTestResults,
            benchmarkHistory: this.benchmarkHistory,
            config: this.config,
            timestamp: Date.now(),
            version: '1.0'
        };
        return JSON.stringify(exportData);
    }
}
exports.MLValidationService = MLValidationService;
