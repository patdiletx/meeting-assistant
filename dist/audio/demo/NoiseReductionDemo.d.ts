/**
 * Noise Reduction Integration Demo
 * Demonstrates complete RNNoise integration with audio pipeline
 * Based on ENH-001 implementation and AUDIO_PROCESSING.md specifications
 */
export declare class NoiseReductionDemo {
    private captureManager;
    private isRunning;
    private stats;
    constructor();
    /**
     * Run comprehensive noise reduction demonstration
     */
    runDemo(): Promise<void>;
    /**
     * Step 1: Run noise reduction tests
     */
    private runTests;
    /**
     * Step 2: Demonstrate configuration management
     */
    private demonstrateConfiguration;
    /**
     * Step 3: Live audio processing demonstration
     */
    private demonstrateLiveProcessing;
    /**
     * Step 4: Performance benchmarks
     */
    private runPerformanceBenchmarks;
    /**
     * Set up event listeners for audio processing
     */
    private setupEventListeners;
    /**
     * Show processing statistics
     */
    private showStatistics;
    /**
     * Calculate RMS level
     */
    private calculateRMS;
    /**
     * Demonstrate different environment presets
     */
    demonstrateEnvironmentPresets(): Promise<void>;
}
/**
 * Run the complete noise reduction demo
 */
export declare function runNoiseReductionDemo(): Promise<void>;
