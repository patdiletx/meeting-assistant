/**
 * Comprehensive test suite for AudioQualityScoring
 * Tests all ENH-004 functionality including quality metrics, problem detection,
 * and real-time analysis capabilities
 */
export declare class AudioQualityScoringTest {
    private qualityScorer;
    private sampleRate;
    private testResults;
    private verbose;
    constructor(verbose?: boolean);
    /**
     * Run all audio quality scoring tests
     */
    runAllTests(): Promise<boolean>;
    /**
     * Test quality scoring system initialization
     */
    private testInitialization;
    /**
     * Test basic quality metrics calculation
     */
    private testBasicQualityMetrics;
    /**
     * Test SNR calculation
     */
    private testSNRCalculation;
    /**
     * Test spectral clarity analysis
     */
    private testSpectralClarity;
    /**
     * Test temporal stability measurement
     */
    private testTemporalStability;
    /**
     * Test audio distortion detection
     */
    private testDistortionDetection;
    /**
     * Test dynamic range calculation
     */
    private testDynamicRange;
    /**
     * Test voice activity detection
     */
    private testVoiceActivity;
    /**
     * Test overall quality scoring (0-100 scale)
     */
    private testOverallScoring;
    /**
     * Test audio problem detection system
     */
    private testProblemDetection;
    /**
     * Test muted microphone detection
     */
    private testMuteDetection;
    /**
     * Test audio clipping detection
     */
    private testClippingDetection;
    /**
     * Test low volume detection
     */
    private testLowVolumeDetection;
    /**
     * Test excessive noise detection
     */
    private testNoiseDetection;
    /**
     * Test quality trend analysis
     */
    private testQualityTrends;
    /**
     * Test real-time processing capabilities
     */
    private testRealTimeProcessing;
    /**
     * Test configuration management
     */
    private testConfigurationManagement;
    /**
     * Test edge cases and error handling
     */
    private testEdgeCases;
    /**
     * Test performance and latency requirements
     */
    private testPerformance;
    private generateTestAudio;
    private generateComplexAudio;
    private generateClippedAudio;
    private generateNoise;
    private generateSilence;
    private log;
    /**
     * Get test results
     */
    getTestResults(): {
        [key: string]: boolean;
    };
    /**
     * Get failed test names
     */
    getFailedTests(): string[];
}
export default AudioQualityScoringTest;
