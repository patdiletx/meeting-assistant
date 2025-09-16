/**
 * Virtual Audio Device Driver Demonstration
 * Shows real-world usage and testing of the audio driver implementation
 */
export declare class VirtualDeviceDemo {
    private deviceManager;
    private isRunning;
    constructor();
    /**
     * Run complete virtual device demonstration
     */
    runDemo(): Promise<void>;
    /**
     * Show available audio devices on the system
     */
    private showAvailableDevices;
    /**
     * Test virtual device creation and basic functionality
     */
    private testVirtualDevice;
    /**
     * Demonstrate real-time audio processing
     */
    private demonstrateAudioProcessing;
    /**
     * Show performance metrics
     */
    private showPerformanceMetrics;
    /**
     * Set up event handlers for monitoring
     */
    private setupEventHandlers;
    /**
     * Cleanup resources
     */
    private cleanup;
    /**
     * Run performance benchmarks
     */
    runPerformanceBenchmark(): Promise<void>;
}
