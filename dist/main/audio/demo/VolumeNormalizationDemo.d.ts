/**
 * Volume Normalization and Noise Gate Demo
 * Tests and demonstrates AUD-004 and AUD-005 implementations
 */
export declare class VolumeNormalizationDemo {
    private volumeNormalizer;
    private noiseGate;
    private captureManager;
    private sampleRate;
    constructor();
    private setupEventHandlers;
    /**
     * Test volume normalization with synthetic audio signals
     */
    testSyntheticSignals(): Promise<boolean>;
    /**
     * Test different compression ratios
     */
    testCompressionRatios(): Promise<boolean>;
    /**
     * Test multiband vs single-band processing
     */
    testMultibandProcessing(): Promise<boolean>;
    /**
     * Test integration with audio capture
     */
    testCaptureIntegration(): Promise<boolean>;
    /**
     * Run all volume normalization tests
     */
    runAllTests(): Promise<void>;
    private sleep;
}
export declare function runVolumeNormalizationDemo(): Promise<void>;
