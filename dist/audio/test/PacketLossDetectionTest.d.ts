/**
 * Unit tests for Packet Loss Detection module
 * Tests ENH-003 implementation
 */
export declare class PacketLossDetectionTest {
    private packetLossDetector;
    private sampleRate;
    private testResults;
    constructor();
    /**
     * Run all tests
     */
    runAllTests(): Promise<boolean>;
    /**
     * Test basic initialization
     */
    private testBasicInitialization;
    /**
     * Test configuration management
     */
    private testConfigurationManagement;
    /**
     * Test gap detection functionality
     */
    private testGapDetection;
    /**
     * Test gap recovery functionality
     */
    private testGapRecovery;
    /**
     * Test voice learning functionality
     */
    private testVoiceLearning;
    /**
     * Test performance metrics
     */
    private testPerformanceMetrics;
    /**
     * Test edge cases
     */
    private testEdgeCases;
    /**
     * Create test audio buffer with sine wave
     */
    private createTestAudio;
    /**
     * Create silent audio buffer
     */
    private createSilentAudio;
    /**
     * Create audio buffer with a gap (silence) in the middle
     */
    private createAudioWithGap;
    /**
     * Cleanup resources
     */
    cleanup(): void;
}
export default PacketLossDetectionTest;
