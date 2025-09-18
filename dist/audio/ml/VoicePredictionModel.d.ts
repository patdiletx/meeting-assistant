/**
 * Voice Prediction Neural Network Model
 * Implements AI-005 specifications from AUDIO_PROCESSING.md
 *
 * Features:
 * - Lightweight neural network for real-time voice prediction
 * - Voice characteristic learning and adaptation
 * - Spectral and temporal prediction for packet loss recovery
 * - Real-time inference with <3ms latency
 */
export interface VoicePredictionConfig {
    modelType: 'lstm' | 'gru' | 'transformer' | 'rnn';
    sequenceLength: number;
    hiddenSize: number;
    numLayers: number;
    dropoutRate: number;
    learningRate: number;
    spectralFeatures: number;
    temporalFeatures: number;
    enableVoiceAdaptation: boolean;
    adaptationRate: number;
    predictionHorizon: number;
}
export interface VoiceFeatures {
    spectralFeatures: Float32Array;
    temporalFeatures: Float32Array;
    voiceActivityProbability: number;
    fundamentalFrequency: number;
    spectralCentroid: number;
    spectralRolloff: number;
    mfccFeatures: Float32Array;
    voicePrint: Float32Array;
}
export interface PredictionInput {
    contextAudio: Float32Array;
    voiceFeatures: VoiceFeatures;
    gapLength: number;
    confidence: number;
}
export interface PredictionOutput {
    predictedAudio: Float32Array;
    confidence: number;
    uncertainty: Float32Array;
    spectralConsistency: number;
    temporalConsistency: number;
    processingTime: number;
}
export interface TrainingData {
    inputSequences: Float32Array[];
    targetSequences: Float32Array[];
    voiceFeatures: VoiceFeatures[];
    metadata: {
        speakerId?: string;
        language?: string;
        recordingQuality: number;
        timestamp: number;
    };
}
/**
 * Lightweight neural network implementation for voice prediction
 * Optimized for real-time performance with <3ms latency
 */
export declare class VoicePredictionModel {
    private config;
    private sampleRate;
    private isInitialized;
    private isTraining;
    private weights;
    private hiddenState;
    private cellState;
    private previousContext;
    private fftSize;
    private fftBuffer;
    private windowFunction;
    private mfccFilterBank;
    private voiceProfile;
    private adaptationHistory;
    private predictionTimes;
    private predictionAccuracy;
    constructor(sampleRate: number, config?: Partial<VoicePredictionConfig>);
    /**
     * Initialize the neural network model
     */
    private initializeModel;
    /**
     * Predict audio for a given gap using neural network
     */
    predictAudio(input: PredictionInput): Promise<PredictionOutput>;
    /**
     * Extract voice features from audio samples
     */
    extractFeatures(audioSamples: Float32Array): VoiceFeatures;
    /**
     * Forward pass through the neural network
     */
    private forwardPass;
    /**
     * GRU cell implementation
     */
    private gruCell;
    /**
     * LSTM cell implementation
     */
    private lstmCell;
    /**
     * Train the model with voice data for adaptation
     */
    trainModel(trainingData: TrainingData[]): Promise<void>;
    private extractSpectralFeatures;
    private extractTemporalFeatures;
    private extractMFCCFeatures;
    private extractVoicePrint;
    private initializeWeights;
    private initializeRecurrentWeights;
    private matrixMultiply;
    private gateOperation;
    private sigmoid;
    private tanh;
    private elementwiseMultiply;
    private prepareInputSequence;
    private updateInputSequence;
    private calculatePredictionConfidence;
    private calculateSpectralConsistency;
    private calculateTemporalConsistency;
    private estimateUncertainty;
    private updatePerformanceMetrics;
    private performFFT;
    private createHannWindow;
    private createMelFilterBank;
    private detectVoiceActivity;
    private estimateFundamentalFrequency;
    private estimateFormants;
    private calculateSpectralCentroid;
    private calculateSpectralRolloff;
    private applyVoiceAdaptation;
    private calculateLoss;
    private calculateGradients;
    private updateWeights;
    private updateVoiceAdaptation;
    getConfig(): VoicePredictionConfig;
    updateConfig(newConfig: Partial<VoicePredictionConfig>): void;
    getPerformanceMetrics(): {
        averageLatency: number;
        averageAccuracy: number;
        predictions: number;
    };
    getVoiceProfiles(): string[];
    resetModel(): void;
}
