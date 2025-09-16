/**
 * Comprehensive test suite for DynamicRangeCompressor
 * Tests all ENH-005 functionality including intelligent compression,
 * content analysis, adaptive parameters, and real-time processing
 */
export declare class DynamicRangeCompressionTest {
    private compressor;
    private configManager;
    private sampleRate;
    private channelCount;
    private testResults;
    private verbose;
    constructor(verbose?: boolean);
    /**
     * Run all dynamic range compression tests
     */
    runAllTests(): Promise<boolean>;
    /**
     * Test compressor initialization
     */
    private testInitialization;
    /**
     * Test basic compression functionality
     */
    private testBasicCompression;
    /**
     * Test content analysis functionality
     */
    private testContentAnalysis;
    /**
     * Test adaptive parameter functionality
     */
    private testAdaptiveParameters;
    /**
     * Test spectral awareness
     */
    private testSpectralAwareness;
    /**
     * Test ducking functionality
     */
    private testDuckingFunctionality;
    /**
     * Test different compression modes
     */
    private testCompressionModes;
    /**
     * Test voice optimization
     */
    private testVoiceOptimization;
    /**
     * Test music optimization
     */
    private testMusicOptimization;
    /**
     * Test crossover adaptation
     */
    private testCrossoverAdaptation;
    /**
     * Test lookahead processing
     */
    private testLookaheadProcessing;
    /**
     * Test automatic makeup gain
     */
    private testMakeupGain;
    /**
     * Test configuration management
     */
    private testConfigurationManagement;
    /**
     * Test real-time adaptation
     */
    private testRealTimeAdaptation;
    /**
     * Test performance under stress
     */
    private testPerformanceStress;
    /**
     * Generate test signals
     */
    private generateTestSignal;
    private generateSpeechLikeSignal;
    private generateMusicLikeSignal;
    private generateComplexSpectralSignal;
    private generateTransientSignal;
    /**
     * Utility functions
     */
    private calculateRMS;
    private linearToDb;
    private measureProcessingLatency;
    private log;
    private printSummary;
    /**
     * Get test results
     */
    getTestResults(): {
        [key: string]: boolean;
    };
}
/**
 * Run all dynamic range compression tests
 */
export declare function runDynamicRangeCompressionTests(verbose?: boolean): Promise<boolean>;
