"use strict";
/**
 * Performance Monitor Test Suite
 * Tests for MON-004 Performance Metrics functionality
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PerformanceMonitorTest = void 0;
exports.runPerformanceMonitorTests = runPerformanceMonitorTests;
const PerformanceMonitor_1 = require("../PerformanceMonitor");
class PerformanceMonitorTest {
    constructor() {
        this.results = [];
    }
    /**
     * Run all performance monitor tests
     */
    async runAllTests() {
        console.log('🧪 Starting Performance Monitor Tests...');
        // Reset results
        this.results = [];
        // Run individual tests
        await this.testBasicInitialization();
        await this.testMetricsCollection();
        await this.testLatencyMeasurement();
        await this.testBufferEventTracking();
        await this.testPerformanceAlerts();
        await this.testTrendCalculation();
        await this.testHistoryManagement();
        await this.testCounterReset();
        // Print summary
        this.printTestSummary();
        return this.results;
    }
    /**
     * Test basic initialization and lifecycle
     */
    async testBasicInitialization() {
        const startTime = performance.now();
        try {
            const monitor = new PerformanceMonitor_1.PerformanceMonitor(100, 10); // Fast update for testing
            // Test initial state
            const initialMetrics = monitor.getCurrentMetrics();
            if (initialMetrics.cpuUsage < 0 || initialMetrics.cpuUsage > 100) {
                throw new Error('CPU usage out of valid range');
            }
            if (initialMetrics.memoryUsage < 0) {
                throw new Error('Memory usage negative');
            }
            if (initialMetrics.audioLatency < 0) {
                throw new Error('Audio latency negative');
            }
            // Test start/stop
            monitor.start();
            await new Promise(resolve => setTimeout(resolve, 150)); // Wait for at least one update
            monitor.stop();
            const duration = performance.now() - startTime;
            this.addResult('Basic Initialization', true, undefined, duration);
        }
        catch (error) {
            const duration = performance.now() - startTime;
            this.addResult('Basic Initialization', false, error.message, duration);
        }
    }
    /**
     * Test metrics collection accuracy
     */
    async testMetricsCollection() {
        const startTime = performance.now();
        try {
            const monitor = new PerformanceMonitor_1.PerformanceMonitor(100, 10);
            monitor.start();
            // Let it collect some data
            await new Promise(resolve => setTimeout(resolve, 250));
            const basicMetrics = monitor.getCurrentMetrics();
            const detailedMetrics = monitor.getDetailedMetrics();
            // Verify basic metrics structure
            const requiredBasicFields = ['cpuUsage', 'memoryUsage', 'audioLatency', 'processingStability'];
            for (const field of requiredBasicFields) {
                if (!(field in basicMetrics)) {
                    throw new Error(`Missing basic metric: ${field}`);
                }
            }
            // Verify detailed metrics structure
            const requiredDetailedFields = ['cpuCores', 'totalMemory', 'appMemoryUsage', 'timestamp', 'uptime'];
            for (const field of requiredDetailedFields) {
                if (!(field in detailedMetrics)) {
                    throw new Error(`Missing detailed metric: ${field}`);
                }
            }
            // Verify data consistency
            if (detailedMetrics.appMemoryUsage.rss !== basicMetrics.memoryUsage) {
                console.warn('Memory usage mismatch between basic and detailed metrics');
            }
            monitor.stop();
            const duration = performance.now() - startTime;
            this.addResult('Metrics Collection', true, undefined, duration);
        }
        catch (error) {
            const duration = performance.now() - startTime;
            this.addResult('Metrics Collection', false, error.message, duration);
        }
    }
    /**
     * Test latency measurement functionality
     */
    async testLatencyMeasurement() {
        const startTime = performance.now();
        try {
            const monitor = new PerformanceMonitor_1.PerformanceMonitor(100, 10);
            monitor.start();
            // Record some latency measurements
            const inputTime = performance.now();
            await new Promise(resolve => setTimeout(resolve, 10)); // Simulate processing delay
            const outputTime = performance.now();
            monitor.recordLatencyMeasurement(inputTime, outputTime, 256);
            // Record a few more measurements
            for (let i = 0; i < 5; i++) {
                const input = performance.now();
                await new Promise(resolve => setTimeout(resolve, 5 + Math.random() * 10));
                const output = performance.now();
                monitor.recordLatencyMeasurement(input, output, 256);
            }
            await new Promise(resolve => setTimeout(resolve, 150));
            const metrics = monitor.getCurrentMetrics();
            if (metrics.audioLatency <= 0) {
                throw new Error('Audio latency not calculated correctly');
            }
            if (metrics.audioLatency > 100) {
                throw new Error('Audio latency suspiciously high');
            }
            monitor.stop();
            const duration = performance.now() - startTime;
            this.addResult('Latency Measurement', true, undefined, duration);
        }
        catch (error) {
            const duration = performance.now() - startTime;
            this.addResult('Latency Measurement', false, error.message, duration);
        }
    }
    /**
     * Test buffer event tracking
     */
    async testBufferEventTracking() {
        const startTime = performance.now();
        try {
            const monitor = new PerformanceMonitor_1.PerformanceMonitor(100, 10);
            monitor.start();
            // Record some buffer events
            monitor.reportBufferUnderrun();
            monitor.reportBufferUnderrun();
            monitor.reportBufferOverrun();
            monitor.reportDroppedFrame();
            await new Promise(resolve => setTimeout(resolve, 150));
            const detailedMetrics = monitor.getDetailedMetrics();
            if (detailedMetrics.bufferUnderruns !== 2) {
                throw new Error(`Expected 2 buffer underruns, got ${detailedMetrics.bufferUnderruns}`);
            }
            if (detailedMetrics.bufferOverruns !== 1) {
                throw new Error(`Expected 1 buffer overrun, got ${detailedMetrics.bufferOverruns}`);
            }
            if (detailedMetrics.droppedFrames !== 1) {
                throw new Error(`Expected 1 dropped frame, got ${detailedMetrics.droppedFrames}`);
            }
            monitor.stop();
            const duration = performance.now() - startTime;
            this.addResult('Buffer Event Tracking', true, undefined, duration);
        }
        catch (error) {
            const duration = performance.now() - startTime;
            this.addResult('Buffer Event Tracking', false, error.message, duration);
        }
    }
    /**
     * Test performance alerts
     */
    async testPerformanceAlerts() {
        const startTime = performance.now();
        try {
            // Create monitor with very low thresholds to trigger alerts
            const monitor = new PerformanceMonitor_1.PerformanceMonitor(100, 10, {
                cpu: { warning: 0.1, critical: 0.2 },
                memory: { warning: 10, critical: 20 },
                latency: { warning: 1, critical: 2 },
                stability: { minimum: 99.9 }
            });
            let alertsReceived = [];
            monitor.on('performance-alert', (alert) => {
                alertsReceived.push(alert);
            });
            monitor.start();
            // Wait for alerts to be generated
            await new Promise(resolve => setTimeout(resolve, 300));
            monitor.stop();
            if (alertsReceived.length === 0) {
                throw new Error('No performance alerts were generated');
            }
            // Verify alert structure
            const alert = alertsReceived[0];
            const requiredAlertFields = ['type', 'severity', 'message', 'currentValue', 'threshold', 'suggestion', 'timestamp'];
            for (const field of requiredAlertFields) {
                if (!(field in alert)) {
                    throw new Error(`Missing alert field: ${field}`);
                }
            }
            const duration = performance.now() - startTime;
            this.addResult('Performance Alerts', true, undefined, duration);
        }
        catch (error) {
            const duration = performance.now() - startTime;
            this.addResult('Performance Alerts', false, error.message, duration);
        }
    }
    /**
     * Test trend calculation
     */
    async testTrendCalculation() {
        const startTime = performance.now();
        try {
            const monitor = new PerformanceMonitor_1.PerformanceMonitor(50, 20); // Faster updates for trend testing
            monitor.start();
            // Generate enough data points for trend calculation
            await new Promise(resolve => setTimeout(resolve, 1200)); // Wait for ~24 updates
            const detailedMetrics = monitor.getDetailedMetrics();
            // Verify trend fields exist
            const trendFields = ['cpuTrend', 'memoryTrend', 'latencyTrend'];
            for (const field of trendFields) {
                if (!(field in detailedMetrics)) {
                    throw new Error(`Missing trend field: ${field}`);
                }
                const trendValue = detailedMetrics[field];
                if (!['rising', 'stable', 'falling'].includes(trendValue)) {
                    throw new Error(`Invalid trend value: ${trendValue}`);
                }
            }
            monitor.stop();
            const duration = performance.now() - startTime;
            this.addResult('Trend Calculation', true, undefined, duration);
        }
        catch (error) {
            const duration = performance.now() - startTime;
            this.addResult('Trend Calculation', false, error.message, duration);
        }
    }
    /**
     * Test history management
     */
    async testHistoryManagement() {
        const startTime = performance.now();
        try {
            const monitor = new PerformanceMonitor_1.PerformanceMonitor(50, 5); // Small history size for testing
            monitor.start();
            // Generate more data than history size
            await new Promise(resolve => setTimeout(resolve, 400));
            const history = monitor.getHistory();
            // Verify history structure
            const requiredHistoryFields = ['timestamps', 'cpuValues', 'memoryValues', 'latencyValues', 'stabilityValues'];
            for (const field of requiredHistoryFields) {
                if (!(field in history)) {
                    throw new Error(`Missing history field: ${field}`);
                }
            }
            // Verify history size limit
            if (history.timestamps.length > 5) {
                throw new Error(`History exceeded size limit: ${history.timestamps.length}`);
            }
            // Verify all arrays have same length
            const lengths = [
                history.timestamps.length,
                history.cpuValues.length,
                history.memoryValues.length,
                history.latencyValues.length,
                history.stabilityValues.length
            ];
            if (!lengths.every(len => len === lengths[0])) {
                throw new Error('History arrays have different lengths');
            }
            monitor.stop();
            const duration = performance.now() - startTime;
            this.addResult('History Management', true, undefined, duration);
        }
        catch (error) {
            const duration = performance.now() - startTime;
            this.addResult('History Management', false, error.message, duration);
        }
    }
    /**
     * Test counter reset functionality
     */
    async testCounterReset() {
        const startTime = performance.now();
        try {
            const monitor = new PerformanceMonitor_1.PerformanceMonitor(100, 10);
            monitor.start();
            // Add some events
            monitor.reportBufferUnderrun();
            monitor.reportBufferOverrun();
            monitor.reportDroppedFrame();
            await new Promise(resolve => setTimeout(resolve, 150));
            let metrics = monitor.getDetailedMetrics();
            if (metrics.bufferUnderruns === 0 && metrics.bufferOverruns === 0 && metrics.droppedFrames === 0) {
                throw new Error('Events not recorded before reset');
            }
            // Reset counters
            monitor.resetCounters();
            await new Promise(resolve => setTimeout(resolve, 100));
            metrics = monitor.getDetailedMetrics();
            if (metrics.bufferUnderruns !== 0 || metrics.bufferOverruns !== 0 || metrics.droppedFrames !== 0) {
                throw new Error('Counters not reset properly');
            }
            monitor.stop();
            const duration = performance.now() - startTime;
            this.addResult('Counter Reset', true, undefined, duration);
        }
        catch (error) {
            const duration = performance.now() - startTime;
            this.addResult('Counter Reset', false, error.message, duration);
        }
    }
    /**
     * Add test result
     */
    addResult(testName, passed, error, duration) {
        this.results.push({
            testName,
            passed,
            error,
            duration
        });
        const status = passed ? '✅' : '❌';
        const durationStr = duration ? ` (${duration.toFixed(1)}ms)` : '';
        console.log(`${status} ${testName}${durationStr}`);
        if (!passed && error) {
            console.log(`   Error: ${error}`);
        }
    }
    /**
     * Print test summary
     */
    printTestSummary() {
        const totalTests = this.results.length;
        const passedTests = this.results.filter(r => r.passed).length;
        const failedTests = totalTests - passedTests;
        console.log('\n📊 Performance Monitor Test Summary:');
        console.log(`   Total Tests: ${totalTests}`);
        console.log(`   Passed: ${passedTests}`);
        console.log(`   Failed: ${failedTests}`);
        console.log(`   Success Rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`);
        if (failedTests > 0) {
            console.log('\n❌ Failed Tests:');
            this.results.filter(r => !r.passed).forEach(result => {
                console.log(`   - ${result.testName}: ${result.error}`);
            });
        }
        const totalDuration = this.results.reduce((sum, r) => sum + (r.duration || 0), 0);
        console.log(`\n⏱️  Total Test Duration: ${totalDuration.toFixed(1)}ms`);
    }
    /**
     * Get test results
     */
    getResults() {
        return [...this.results];
    }
}
exports.PerformanceMonitorTest = PerformanceMonitorTest;
// Export a function to run the tests
async function runPerformanceMonitorTests() {
    const tester = new PerformanceMonitorTest();
    return await tester.runAllTests();
}
