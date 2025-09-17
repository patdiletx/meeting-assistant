/**
 * Performance Monitor Test Suite
 * Tests for MON-004 Performance Metrics functionality
 */
interface TestResults {
    testName: string;
    passed: boolean;
    error?: string;
    duration?: number;
}
export declare class PerformanceMonitorTest {
    private results;
    /**
     * Run all performance monitor tests
     */
    runAllTests(): Promise<TestResults[]>;
    /**
     * Test basic initialization and lifecycle
     */
    private testBasicInitialization;
    /**
     * Test metrics collection accuracy
     */
    private testMetricsCollection;
    /**
     * Test latency measurement functionality
     */
    private testLatencyMeasurement;
    /**
     * Test buffer event tracking
     */
    private testBufferEventTracking;
    /**
     * Test performance alerts
     */
    private testPerformanceAlerts;
    /**
     * Test trend calculation
     */
    private testTrendCalculation;
    /**
     * Test history management
     */
    private testHistoryManagement;
    /**
     * Test counter reset functionality
     */
    private testCounterReset;
    /**
     * Add test result
     */
    private addResult;
    /**
     * Print test summary
     */
    private printTestSummary;
    /**
     * Get test results
     */
    getResults(): TestResults[];
}
export declare function runPerformanceMonitorTests(): Promise<TestResults[]>;
export {};
