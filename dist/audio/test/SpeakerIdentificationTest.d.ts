/**
 * Speaker Identification Service Test (AI-003)
 * Tests the multi-speaker detection and labeling functionality
 */
export declare class SpeakerIdentificationTest {
    private service;
    private testResults;
    constructor();
    /**
     * Run all speaker identification tests
     */
    runAllTests(): Promise<void>;
    /**
     * Test basic speaker detection functionality
     */
    private testBasicSpeakerDetection;
    /**
     * Test multiple speaker detection
     */
    private testMultipleSpeakers;
    /**
     * Test speaker profile updates
     */
    private testSpeakerProfileUpdates;
    /**
     * Test transcription integration
     */
    private testTranscriptionIntegration;
    /**
     * Test speaker memory cleanup
     */
    private testSpeakerMemoryCleanup;
    /**
     * Test configuration updates
     */
    private testConfiguration;
    /**
     * Test statistics collection
     */
    private testStatistics;
    /**
     * Create test audio buffer with simulated voice characteristics
     */
    private createTestAudioBuffer;
    /**
     * Utility function to delay execution
     */
    private delay;
    /**
     * Print test results summary
     */
    private printTestResults;
    /**
     * Get test results for external consumption
     */
    getTestResults(): Array<{
        test: string;
        passed: boolean;
        message: string;
    }>;
}
export declare function runSpeakerIdentificationTests(): Promise<void>;
