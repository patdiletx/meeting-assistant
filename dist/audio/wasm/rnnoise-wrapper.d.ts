/**
 * WebAssembly RNNoise Wrapper
 * Based on AUDIO_PROCESSING.md specifications for RNNoise integration
 */
export interface RNNoiseWASM {
    init(): number;
    create_denoiser(): number;
    destroy_denoiser(denoiser: number): void;
    process_frame(denoiser: number, input: number, output: number): number;
    get_frame_size(): number;
    memory: WebAssembly.Memory;
    malloc(size: number): number;
    free(ptr: number): void;
}
export declare class RNNoiseWASMWrapper {
    private module;
    private denoiser;
    private frameSize;
    private inputPtr;
    private outputPtr;
    private isInitialized;
    constructor();
    /**
     * Initialize the RNNoise WASM module
     */
    initialize(): Promise<boolean>;
    /**
     * Process audio frame through RNNoise
     */
    processFrame(inputFrame: Float32Array): Float32Array;
    /**
     * Get the required frame size for processing
     */
    getFrameSize(): number;
    /**
     * Check if the module is initialized
     */
    isReady(): boolean;
    /**
     * Load the RNNoise WASM module
     */
    private loadWASMModule;
    /**
     * Create a mock WASM module for development/testing
     */
    private createMockWASMModule;
    /**
     * Cleanup resources
     */
    cleanup(): void;
    /**
     * Destroy the wrapper and cleanup all resources
     */
    destroy(): void;
}
