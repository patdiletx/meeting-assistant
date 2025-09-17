/**
 * Noise Reduction Test Suite
 * Tests for RNNoise integration and effectiveness
 * Based on AUDIO_PROCESSING.md testing requirements
 */
import { NoiseReductionStats } from '../types';
export declare class NoiseReductionTest {
    private testResults;
    private stats;
    /**
     * Run comprehensive noise reduction test suite
     */
    runFullTestSuite(): Promise<{
        success: boolean;
        results: any;
    }>;
    /**
     * Test 1: Module Initialization
     */
    private testModuleInitialization;
    /**
     * Test 2: Configuration Management
     */
    private testConfigurationManagement;
    /**
     * Test 3: Basic Noise Reduction
     */
    private testBasicNoiseReduction;
    /**
     * Test 4: Intensity Levels
     */
    private testIntensityLevels;
    /**
     * Test 5: Adaptive Mode
     */
    private testAdaptiveMode;
    /**
     * Test 6: Performance Requirements
     */
    private testPerformanceRequirements;
    /**
     * Test 7: Error Handling
     */
    private testErrorHandling;
    /**
     * Test 8: Noise Profiles
     */
    private testNoiseProfiles;
    /**
     * Test 9: WASM Fallback
     */
    private testWASMFallback;
    /**
     * Generate noisy test audio
     */
    private generateNoisyAudio;
    /**
     * Calculate RMS level in dBFS
     */
    private calculateRMSLevel;
    /**
     * Get test results summary
     */
    getResults(): {
        tests: {
            [key: string]: boolean;
        };
        stats: {
            [key: string]: NoiseReductionStats;
        };
    };
}
/**
 * Run noise reduction tests
 */
export declare function runNoiseReductionTests(): Promise<void>;
