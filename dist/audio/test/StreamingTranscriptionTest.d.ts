/**
 * Streaming Transcription Test Suite (AI-002)
 * Tests for real-time streaming transcription pipeline performance and latency
 */
interface TestResult {
    testName: string;
    success: boolean;
    latency?: number;
    accuracy?: number;
    error?: string;
    metrics?: any;
}
export declare class StreamingTranscriptionTest {
    private results;
    /**
     * Run comprehensive streaming transcription tests
     */
    runAllTests(): Promise<TestResult[]>;
    /**
     * Test 1: Basic Streaming Service Initialization
     */
    private testStreamingServiceInitialization;
    /**
     * Test 2: Real-time Buffer Processing
     */
    private testRealTimeBufferProcessing;
    /**
     * Test 3: Latency Performance Test
     */
    private testLatencyPerformance;
    /**
     * Test 4: Voice Activity Detection
     */
    private testVoiceActivityDetection;
    /**
     * Test 5: Adaptive Buffering
     */
    private testAdaptiveBuffering;
    /**
     * Test 6: Transcription Manager Integration
     */
    private testTranscriptionManagerIntegration;
    /**
     * Test 7: Mode Switching Performance
     */
    private testModeSwitchingPerformance;
    /**
     * Test 8: Low Latency Mode
     */
    private testLowLatencyMode;
    /**
     * Test 9: Streaming vs Batch Comparison
     */
    private testStreamingVsBatchComparison;
    /**
     * Test 10: Error Handling and Recovery
     */
    private testErrorHandlingAndRecovery;
    /**
     * Generate mock audio buffer for testing
     */
    private generateMockAudioBuffer;
    /**
     * Generate silence buffer for testing
     */
    private generateSilenceBuffer;
    /**
     * Generate mock voice buffer for testing
     */
    private generateMockVoiceBuffer;
    /**
     * Generate test report
     */
    generateReport(): string;
    /**
     * Get test results
     */
    getResults(): TestResult[];
}
export declare function runStreamingTranscriptionTests(): Promise<TestResult[]>;
export {};
