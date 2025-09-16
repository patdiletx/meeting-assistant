/**
 * Interactive Demo for Audio Quality Scoring System
 * Demonstrates ENH-004 capabilities including real-time quality metrics,
 * problem detection, and quality trends visualization
 */
import { AudioQualityConfig } from '../AudioQualityScoring';
interface DemoScenario {
    name: string;
    description: string;
    duration: number;
    audioGenerator: (frameIndex: number, frameSize: number) => Float32Array;
    expectedOutcome: string;
}
interface QualityVisualization {
    timestamp: number;
    overallScore: number;
    snr: number;
    spectralClarity: number;
    temporalStability: number;
    distortionLevel: number;
    dynamicRange: number;
    voiceActivity: number;
    problems: string[];
    trend: string;
}
export declare class AudioQualityScoringDemo {
    private qualityScorer;
    private sampleRate;
    private frameSize;
    private frameInterval;
    private isRunning;
    private currentScenario;
    private visualizationData;
    private scenarioStartTime;
    private frameIndex;
    private onUpdateCallback?;
    private onScenarioCompleteCallback?;
    constructor();
    /**
     * Set up event handlers for quality scoring updates
     */
    private setupEventHandlers;
    /**
     * Set callback for real-time visualization updates
     */
    setUpdateCallback(callback: (data: QualityVisualization) => void): void;
    /**
     * Set callback for scenario completion
     */
    setScenarioCompleteCallback(callback: (scenarioName: string, data: QualityVisualization[]) => void): void;
    /**
     * Get available demo scenarios
     */
    getAvailableScenarios(): DemoScenario[];
    /**
     * Start a specific demo scenario
     */
    startScenario(scenarioName: string): Promise<void>;
    /**
     * Start all scenarios in sequence
     */
    runAllScenarios(): Promise<void>;
    /**
     * Stop the current demo
     */
    stopDemo(): void;
    /**
     * Process frame loop for the current scenario
     */
    private processFrameLoop;
    /**
     * Handle quality scoring updates
     */
    private handleQualityUpdate;
    /**
     * Log quality updates to console
     */
    private logQualityUpdate;
    /**
     * Complete the current scenario
     */
    private completeCurrentScenario;
    /**
     * Print scenario summary
     */
    private printScenarioSummary;
    /**
     * Print comprehensive summary report
     */
    private printSummaryReport;
    /**
     * Wait for current scenario to complete
     */
    private waitForScenarioCompletion;
    /**
     * Utility delay function
     */
    private delay;
    private generateCleanSpeech;
    private generateNoisySpeech;
    private generateProblematicAudio;
    private generateImprovingQuality;
    private generatePacketLoss;
    private generateSpeechWithPauses;
    private generateEchoAudio;
    private generateDynamicAudio;
    /**
     * Get current visualization data
     */
    getVisualizationData(): QualityVisualization[];
    /**
     * Get quality scorer configuration
     */
    getConfig(): AudioQualityConfig;
    /**
     * Update quality scorer configuration
     */
    updateConfig(config: Partial<AudioQualityConfig>): void;
}
export default AudioQualityScoringDemo;
