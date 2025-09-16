/**
 * Dynamic Range Compression Demo (ENH-005)
 * Demonstrates intelligent audio leveling capabilities
 */
export declare class DynamicRangeCompressionDemo {
    private compressor;
    private configManager;
    private sampleRate;
    private channelCount;
    constructor();
    /**
     * Setup event listeners for demonstration
     */
    private setupEventListeners;
    /**
     * Run complete demonstration
     */
    runDemo(): Promise<void>;
    /**
     * Demonstrate basic compression functionality
     */
    private demonstrateBasicCompression;
    /**
     * Demonstrate content adaptation
     */
    private demonstrateContentAdaptation;
    /**
     * Demonstrate different compression modes
     */
    private demonstrateCompressionModes;
    /**
     * Demonstrate preset system
     */
    private demonstratePresets;
    /**
     * Demonstrate ducking functionality
     */
    private demonstrateDucking;
    /**
     * Demonstrate spectral awareness
     */
    private demonstrateSpectralAwareness;
    /**
     * Demonstrate real-time adaptation
     */
    private demonstrateRealTimeAdaptation;
    /**
     * Generate test signals
     */
    private generateTestSignal;
    private generateSpeechSignal;
    private generateMusicSignal;
    private generateComplexSpectralSignal;
    /**
     * Utility functions
     */
    private calculateLevel;
    private formatStats;
}
/**
 * Run the dynamic range compression demo
 */
export declare function runDynamicRangeCompressionDemo(): Promise<void>;
