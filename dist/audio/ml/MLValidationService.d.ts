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
import { EventEmitter } from 'events';
import { VoicePredictionModel, PredictionOutput } from './VoicePredictionModel';
import { VoiceFingerprintingService } from './VoiceFingerprintingService';
import { VoiceTrainingPipeline } from './VoiceTrainingPipeline';
export interface ValidationConfig {
    enabled: boolean;
    continuousMonitoring: boolean;
    abTestingEnabled: boolean;
    benchmarkInterval: number;
    qualityThreshold: number;
    performanceThreshold: number;
    sampleValidationSize: number;
    enableRegressionDetection: boolean;
    saveTestResults: boolean;
}
export interface TestScenario {
    id: string;
    name: string;
    description: string;
    gapLengths: number[];
    noiseLevels: number[];
    speakerTypes: string[];
    expectedQuality: number;
    maxLatency: number;
}
export interface ValidationTestResult {
    testId: string;
    timestamp: number;
    scenario: TestScenario;
    results: {
        averageQuality: number;
        averageLatency: number;
        successRate: number;
        spectralAccuracy: number;
        temporalAccuracy: number;
        confidenceCalibration: number;
        failureReasons: string[];
    };
    passed: boolean;
    metrics: {
        snrImprovement: number;
        noiseReduction: number;
        speechIntelligibility: number;
        userAcceptability: number;
    };
}
export interface ABTestResult {
    testId: string;
    timestamp: number;
    modelA: string;
    modelB: string;
    samplesCompared: number;
    results: {
        modelAWins: number;
        modelBWins: number;
        ties: number;
        statisticalSignificance: number;
        confidenceInterval: [number, number];
    };
    recommendation: 'use_model_a' | 'use_model_b' | 'no_difference' | 'need_more_data';
}
export interface PerformanceBenchmark {
    timestamp: number;
    testName: string;
    duration: number;
    results: {
        throughput: number;
        latency: {
            p50: number;
            p95: number;
            p99: number;
            max: number;
        };
        memoryUsage: number;
        cpuUsage: number;
        qualityScores: {
            mean: number;
            median: number;
            std: number;
            min: number;
            max: number;
        };
        errorRate: number;
    };
    regressionDetected: boolean;
    baseline?: PerformanceBenchmark;
}
/**
 * Comprehensive ML validation and testing service
 */
export declare class MLValidationService extends EventEmitter {
    private config;
    private sampleRate;
    private isActive;
    private voicePredictionModel;
    private voiceFingerprintingService;
    private trainingPipeline;
    private testScenarios;
    private testResults;
    private abTestResults;
    private benchmarkHistory;
    private monitoringTimer;
    private benchmarkTimer;
    private predictionHistory;
    private testAudioSamples;
    private voiceProfiles;
    constructor(sampleRate: number, config?: Partial<ValidationConfig>);
    /**
     * Start the validation service
     */
    start(voicePredictionModel: VoicePredictionModel, voiceFingerprintingService: VoiceFingerprintingService, trainingPipeline: VoiceTrainingPipeline): void;
    /**
     * Stop the validation service
     */
    stop(): void;
    /**
     * Run comprehensive validation test suite
     */
    runValidationSuite(): Promise<ValidationTestResult[]>;
    /**
     * Run A/B test between different prediction models/settings
     */
    runABTest(modelA: VoicePredictionModel, modelB: VoicePredictionModel, testName: string, sampleCount?: number): Promise<ABTestResult>;
    /**
     * Run performance benchmark
     */
    runPerformanceBenchmark(testName?: string): Promise<PerformanceBenchmark>;
    /**
     * Validate specific prediction against expected result
     */
    validatePrediction(prediction: PredictionOutput, expected: Float32Array, context: {
        gapLength: number;
        noiseLevel: number;
        speakerId: string;
    }): {
        quality: number;
        spectralAccuracy: number;
        temporalAccuracy: number;
        passed: boolean;
        issues: string[];
    };
    private initializeTestScenarios;
    private runTestScenario;
    private generateTestData;
    private generateTestId;
    private evaluatePredictionQuality;
    private generateTestCases;
    private generateTestCase;
    private generateSyntheticVoiceFeatures;
    private generateSyntheticAudio;
    private addNoise;
    private getRandomSpeakerType;
    private percentile;
    private standardDeviation;
    private calculateStatisticalSignificance;
    private calculateConfidenceInterval;
    private detectRegressions;
    private detectPerformanceRegression;
    private getMemoryUsage;
    private startContinuousMonitoring;
    private startPeriodicBenchmarking;
    private monitorCurrentPerformance;
    getConfig(): ValidationConfig;
    updateConfig(newConfig: Partial<ValidationConfig>): void;
    getTestResults(): ValidationTestResult[];
    getABTestResults(): ABTestResult[];
    getBenchmarkHistory(): PerformanceBenchmark[];
    getCurrentPerformanceStats(): {
        recentQuality: number;
        recentLatency: number;
        predictionCount: number;
        errorRate: number;
    };
    clearHistory(): void;
    exportResults(): string;
}
