"use strict";
/**
 * WebAssembly RNNoise Wrapper
 * Based on AUDIO_PROCESSING.md specifications for RNNoise integration
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.RNNoiseWASMWrapper = void 0;
class RNNoiseWASMWrapper {
    constructor() {
        this.module = null;
        this.denoiser = 0;
        this.frameSize = 480; // 10ms at 48kHz
        this.inputPtr = 0;
        this.outputPtr = 0;
        this.isInitialized = false;
    }
    /**
     * Initialize the RNNoise WASM module
     */
    async initialize() {
        try {
            // Load the RNNoise WASM module
            this.module = await this.loadWASMModule();
            if (!this.module) {
                throw new Error('Failed to load RNNoise WASM module');
            }
            // Initialize the module
            const initResult = this.module.init();
            if (initResult !== 0) {
                throw new Error(`RNNoise init failed with code: ${initResult}`);
            }
            // Create denoiser instance
            this.denoiser = this.module.create_denoiser();
            if (this.denoiser === 0) {
                throw new Error('Failed to create RNNoise denoiser');
            }
            // Get frame size from the module
            this.frameSize = this.module.get_frame_size();
            // Allocate input and output buffers
            this.inputPtr = this.module.malloc(this.frameSize * 4); // 4 bytes per float
            this.outputPtr = this.module.malloc(this.frameSize * 4);
            if (this.inputPtr === 0 || this.outputPtr === 0) {
                throw new Error('Failed to allocate WASM memory buffers');
            }
            this.isInitialized = true;
            console.log(`[RNNoiseWASM] Initialized with frame size: ${this.frameSize}`);
            return true;
        }
        catch (error) {
            console.error('[RNNoiseWASM] Initialization failed:', error);
            this.cleanup();
            return false;
        }
    }
    /**
     * Process audio frame through RNNoise
     */
    processFrame(inputFrame) {
        if (!this.isInitialized || !this.module || this.denoiser === 0) {
            return inputFrame;
        }
        try {
            // Ensure frame is correct size
            if (inputFrame.length !== this.frameSize) {
                console.warn(`[RNNoiseWASM] Frame size mismatch: expected ${this.frameSize}, got ${inputFrame.length}`);
                return inputFrame;
            }
            // Copy input data to WASM memory
            const inputBuffer = new Float32Array(this.module.memory.buffer, this.inputPtr, this.frameSize);
            inputBuffer.set(inputFrame);
            // Process the frame
            const vad = this.module.process_frame(this.denoiser, this.inputPtr, this.outputPtr);
            // Copy output data from WASM memory
            const outputBuffer = new Float32Array(this.module.memory.buffer, this.outputPtr, this.frameSize);
            // Return copy of the output buffer
            return new Float32Array(outputBuffer);
        }
        catch (error) {
            console.error('[RNNoiseWASM] Frame processing failed:', error);
            return inputFrame;
        }
    }
    /**
     * Get the required frame size for processing
     */
    getFrameSize() {
        return this.frameSize;
    }
    /**
     * Check if the module is initialized
     */
    isReady() {
        return this.isInitialized;
    }
    /**
     * Load the RNNoise WASM module
     */
    async loadWASMModule() {
        try {
            // In a real implementation, this would load the actual RNNoise WASM binary
            // For now, we'll create a mock implementation
            return this.createMockWASMModule();
        }
        catch (error) {
            console.error('[RNNoiseWASM] Failed to load WASM module:', error);
            return null;
        }
    }
    /**
     * Create a mock WASM module for development/testing
     */
    createMockWASMModule() {
        const memory = new WebAssembly.Memory({ initial: 1 }); // 64KB initial
        let nextPtr = 1024; // Start allocations after first KB
        return {
            init: () => 0, // Success
            create_denoiser: () => 12345, // Mock denoiser handle
            destroy_denoiser: (denoiser) => {
                // Mock cleanup
            },
            process_frame: (denoiser, input, output) => {
                // Mock processing - copy input to output with simple noise reduction
                const frameSize = 480;
                const inputBuffer = new Float32Array(memory.buffer, input, frameSize);
                const outputBuffer = new Float32Array(memory.buffer, output, frameSize);
                // Simple mock noise reduction
                for (let i = 0; i < frameSize; i++) {
                    const sample = inputBuffer[i];
                    // Simple high-pass filter effect as mock noise reduction
                    const reduced = sample * 0.8 + (i > 0 ? inputBuffer[i - 1] * -0.2 : 0);
                    outputBuffer[i] = Math.max(-1, Math.min(1, reduced));
                }
                return 1; // Mock VAD result
            },
            get_frame_size: () => 480,
            memory,
            malloc: (size) => {
                const ptr = nextPtr;
                nextPtr += size;
                // Expand memory if needed
                const pagesNeeded = Math.ceil(nextPtr / 65536);
                if (memory.buffer.byteLength < pagesNeeded * 65536) {
                    memory.grow(pagesNeeded - memory.buffer.byteLength / 65536);
                }
                return ptr;
            },
            free: (ptr) => {
                // Mock free - in real implementation would manage memory
            }
        };
    }
    /**
     * Cleanup resources
     */
    cleanup() {
        if (this.module && this.denoiser !== 0) {
            this.module.destroy_denoiser(this.denoiser);
            this.denoiser = 0;
        }
        if (this.module) {
            if (this.inputPtr !== 0) {
                this.module.free(this.inputPtr);
                this.inputPtr = 0;
            }
            if (this.outputPtr !== 0) {
                this.module.free(this.outputPtr);
                this.outputPtr = 0;
            }
        }
        this.module = null;
        this.isInitialized = false;
    }
    /**
     * Destroy the wrapper and cleanup all resources
     */
    destroy() {
        this.cleanup();
    }
}
exports.RNNoiseWASMWrapper = RNNoiseWASMWrapper;
