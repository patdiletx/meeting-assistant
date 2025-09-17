/**
 * Echo Cancellation Test Suite
 * Tests for ENH-002 echo cancellation implementation
 */
export declare class EchoCancellationTest {
    private echoCancellation;
    private testResults;
    constructor();
    /**
     * Run all echo cancellation tests
     */
    runAllTests(): Promise<TestSuite>;
    /**
     * Test module initialization
     */
    private testInitialization;
    /**
     * Test basic audio processing
     */
    private testBasicProcessing;
    /**
     * Test adaptive filter behavior
     */
    private testAdaptiveFilterUpdate;
    /**
     * Test voice activity detection
     */
    private testVoiceActivityDetection;
    /**
     * Test doubletalk detection
     */
    private testDoubletalkDetection;
    /**
     * Test residual echo suppression
     */
    private testResidualEchoSuppression;
    /**
     * Test configuration validation
     */
    private testConfigurationValidation;
    /**
     * Test performance metrics accuracy
     */
    private testPerformanceMetrics;
    /**
     * Test latency measurement
     */
    private testLatencyMeasurement;
    /**
     * Test filter convergence behavior
     */
    private testFilterConvergence;
    /**
     * Test memory management
     */
    private testMemoryManagement;
    /**
     * Test error handling
     */
    private testErrorHandling;
    private generateSineWave;
    private generateNoise;
    private addDelay;
    private addSignals;
    private calculateRMSEnergy;
    private generateTestSuite;
}
interface TestResult {
    name: string;
    passed: boolean;
    error?: string;
    duration: number;
}
interface TestSuite {
    name: string;
    totalTests: number;
    passedTests: number;
    failedTests: number;
    duration: number;
    results: TestResult[];
}
export declare function runEchoCancellationTests(): Promise<TestSuite>;
export {};
