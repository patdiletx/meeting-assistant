/**
 * Lightweight Neural Network Inference Engine
 * Optimized for real-time voice prediction with <3ms latency
 *
 * Features:
 * - Optimized matrix operations with SIMD when available
 * - Memory pool management for zero-allocation inference
 * - Quantized model support for reduced memory footprint
 * - Parallel processing for multi-core systems
 * - Hardware acceleration detection and utilization
 */
export interface InferenceConfig {
    enableSIMD: boolean;
    enableQuantization: boolean;
    batchSize: number;
    maxLatency: number;
    enableProfiling: boolean;
    memoryPoolSize: number;
    threadCount: number;
    enableHardwareAcceleration: boolean;
}
export interface ModelWeights {
    embedding: {
        weights: Float32Array;
        bias: Float32Array;
        inputSize: number;
        outputSize: number;
    };
    recurrent: {
        layers: RecurrentLayer[];
        type: 'gru' | 'lstm' | 'rnn';
    };
    output: {
        weights: Float32Array;
        bias: Float32Array;
        inputSize: number;
        outputSize: number;
    };
    quantization?: {
        scale: number;
        zeroPoint: number;
        enabled: boolean;
    };
}
export interface RecurrentLayer {
    weights: {
        input: Float32Array;
        hidden: Float32Array;
        bias: Float32Array;
    };
    size: number;
    gates: number;
}
export interface InferenceInput {
    features: Float32Array;
    hiddenState?: Float32Array;
    cellState?: Float32Array;
}
export interface InferenceOutput {
    prediction: number;
    hiddenState: Float32Array;
    cellState?: Float32Array;
    confidence: number;
    latency: number;
}
export interface PerformanceStats {
    averageLatency: number;
    maxLatency: number;
    minLatency: number;
    throughput: number;
    memoryUsage: number;
    cacheHitRate: number;
    totalInferences: number;
    errors: number;
}
/**
 * Lightweight neural network inference engine
 */
export declare class NeuralInferenceEngine {
    private config;
    private weights;
    private memoryPool;
    private stats;
    private embeddingOutput;
    private hiddenStates;
    private cellStates;
    private gateOutputs;
    private latencyHistory;
    private inferenceCount;
    private errorCount;
    constructor(weights: ModelWeights, config?: Partial<InferenceConfig>);
    private initializeBuffers;
    /**
     * Perform inference with optimized execution
     */
    infer(input: InferenceInput): Promise<InferenceOutput>;
    private forwardEmbedding;
    private forwardRecurrent;
    private forwardGRU;
    private forwardLSTM;
    private forwardRNN;
    private computeGate;
    private forwardOutput;
    private calculateConfidence;
    private updateStats;
    /**
     * Batch inference for multiple inputs
     */
    inferBatch(inputs: InferenceInput[]): Promise<InferenceOutput[]>;
    /**
     * Optimize model for target hardware
     */
    optimize(): void;
    /**
     * Load quantized model weights
     */
    loadQuantizedWeights(quantizedWeights: ModelWeights): void;
    /**
     * Reset internal state
     */
    reset(): void;
    getConfig(): InferenceConfig;
    updateConfig(newConfig: Partial<InferenceConfig>): void;
    getStats(): PerformanceStats;
    getMemoryUsage(): number;
    isOptimized(): boolean;
    getBenchmarkResults(): {
        latencyPercentiles: {
            p50: number;
            p95: number;
            p99: number;
        };
        throughputStats: {
            avg: number;
            peak: number;
        };
        efficiency: number;
    };
}
