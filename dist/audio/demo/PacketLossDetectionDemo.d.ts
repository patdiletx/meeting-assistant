/**
 * Packet Loss Detection Demo
 * Demonstrates ENH-003 functionality with real-world scenarios
 */
import { PacketLossRecoveryConfig } from '../PacketLossDetection';
export declare class PacketLossDetectionDemo {
    private packetLossDetector;
    private configManager;
    private sampleRate;
    private isRunning;
    constructor();
    /**
     * Setup event listeners for demo monitoring
     */
    private setupEventListeners;
    /**
     * Run the complete demo
     */
    runDemo(): Promise<void>;
    /**
     * Demonstrate basic packet loss detection and recovery
     */
    private demonstrateBasicFunctionality;
    /**
     * Demonstrate different configuration presets
     */
    private demonstrateConfigurationPresets;
    /**
     * Demonstrate voice learning functionality
     */
    private demonstrateVoiceLearning;
    /**
     * Demonstrate different network condition scenarios
     */
    private demonstrateNetworkScenarios;
    /**
     * Demonstrate performance metrics and optimization
     */
    private demonstratePerformanceMetrics;
    /**
     * Create speech-like audio with fundamental frequency
     */
    private createSpeechAudio;
    /**
     * Create more complex speech audio with formants
     */
    private createComplexSpeechAudio;
    /**
     * Create audio buffer with a gap (silence) in the middle
     */
    private createAudioWithGap;
    /**
     * Helper function to pause execution
     */
    private sleep;
    /**
     * Stop the demo and cleanup
     */
    stop(): void;
    /**
     * Get current statistics
     */
    getStats(): import("../PacketLossDetection").PacketLossStats;
    /**
     * Get current configuration
     */
    getConfig(): PacketLossRecoveryConfig;
}
export default PacketLossDetectionDemo;
