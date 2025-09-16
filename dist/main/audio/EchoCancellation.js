"use strict";
/**
 * Echo Cancellation Module
 * Implements ENH-002 specifications from AUDIO_PROCESSING.md
 * Features adaptive LMS echo cancellation with doubletalk detection
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.EchoCancellation = void 0;
exports.createEchoCancellation = createEchoCancellation;
const events_1 = require("events");
class EchoCancellation extends events_1.EventEmitter {
    constructor(config) {
        super();
        this.isInitialized = false;
        this.vadBufferIndex = 0;
        this.vadBufferSize = 50; // ~50ms of energy samples
        // Doubletalk Detection
        this.nearendPower = 0;
        this.farendPower = 0;
        this.echoPower = 0;
        this.powerSmoothingFactor = 0.95;
        // Residual Echo Suppression
        this.echoSuppressionGain = 1.0;
        this.minSuppressionGain = 0.1;
        // Performance tracking
        this.frameCount = 0;
        this.lastConvergenceCheck = 0;
        this.config = {
            enabled: true,
            filterLength: 2048, // 42.7ms at 48kHz
            stepSize: 0.01,
            doubletalkDetection: true,
            residualEchoSuppression: true,
            convergenceRate: 0.5,
            echoTailLength: 100, // ms
            voiceActivityThreshold: -40, // dBFS
            ...config
        };
        this.stats = {
            inputLevel: -60,
            outputLevel: -60,
            echoReduction: 0,
            erleLevel: 0,
            convergenceStatus: 0,
            doubletalkDetected: false,
            voiceActivityDetected: false,
            filterUpdateCount: 0,
            residualEchoLevel: -60
        };
        this.fftSize = Math.max(1024, this.config.filterLength);
        this.initializeBuffers();
    }
    /**
     * Initialize the echo cancellation module
     */
    async initialize(sampleRate, channelCount = 1) {
        this.sampleRate = sampleRate;
        this.channelCount = channelCount;
        // Validate configuration
        this.validateConfig();
        // Initialize adaptive filter
        this.adaptiveFilter = new Float32Array(this.config.filterLength);
        // Initialize history buffers
        const historyLength = this.config.filterLength * 2;
        this.nearendHistory = new Float32Array(historyLength);
        this.farendHistory = new Float32Array(historyLength);
        this.outputHistory = new Float32Array(historyLength);
        // Initialize VAD buffer
        this.vadEnergyBuffer = new Float32Array(this.vadBufferSize);
        // Initialize FFT components
        this.fftBuffer = new Float32Array(this.fftSize * 2);
        this.fftWindow = this.createHammingWindow(this.fftSize);
        this.isInitialized = true;
        this.emit('initialized', {
            sampleRate: this.sampleRate,
            channelCount: this.channelCount,
            filterLength: this.config.filterLength
        });
    }
    /**
     * Process audio buffer with echo cancellation
     */
    process(nearendBuffer, farendBuffer) {
        if (!this.isInitialized) {
            throw new Error('EchoCancellation not initialized');
        }
        if (!this.config.enabled) {
            return nearendBuffer;
        }
        const startTime = performance.now();
        const inputData = nearendBuffer.data;
        const outputData = new Float32Array(inputData.length);
        // If no farend signal provided, use silence
        const farendData = farendBuffer?.data || new Float32Array(inputData.length);
        // Update input level stats
        this.stats.inputLevel = this.calculateRMSLevel(inputData);
        // Process each sample
        for (let i = 0; i < inputData.length; i++) {
            const nearendSample = inputData[i];
            const farendSample = farendData[i] || 0;
            // Adaptive echo cancellation
            const cancelledSample = this.processAdaptiveFilter(nearendSample, farendSample);
            // Apply residual echo suppression if enabled
            let outputSample = cancelledSample;
            if (this.config.residualEchoSuppression) {
                outputSample = this.applyResidualEchoSuppression(cancelledSample);
            }
            outputData[i] = outputSample;
            // Update history buffers
            this.updateHistoryBuffers(nearendSample, farendSample, outputSample);
        }
        // Update output level stats
        this.stats.outputLevel = this.calculateRMSLevel(outputData);
        // Calculate echo reduction
        this.stats.echoReduction = Math.max(0, this.stats.inputLevel - this.stats.outputLevel);
        // Update performance metrics
        const processingTime = performance.now() - startTime;
        this.updateStats(processingTime);
        // Emit processing event
        this.emit('processed', {
            stats: { ...this.stats },
            processingTime
        });
        return {
            data: outputData,
            sampleRate: nearendBuffer.sampleRate,
            channels: nearendBuffer.channels,
            frameCount: outputData.length,
            timestamp: Date.now()
        };
    }
    /**
     * Adaptive LMS filter processing
     */
    processAdaptiveFilter(nearendSample, farendSample) {
        // Shift farend history
        for (let i = this.config.filterLength - 1; i > 0; i--) {
            this.farendHistory[i] = this.farendHistory[i - 1];
        }
        this.farendHistory[0] = farendSample;
        // Calculate echo estimate using adaptive filter
        let echoEstimate = 0;
        for (let i = 0; i < this.config.filterLength; i++) {
            echoEstimate += this.adaptiveFilter[i] * this.farendHistory[i];
        }
        // Calculate error signal (echo-cancelled output)
        const errorSignal = nearendSample - echoEstimate;
        // Voice Activity Detection
        const voiceActivity = this.detectVoiceActivity(nearendSample);
        this.stats.voiceActivityDetected = voiceActivity;
        // Doubletalk Detection
        const doubletalk = this.detectDoubletalk(nearendSample, farendSample, errorSignal);
        this.stats.doubletalkDetected = doubletalk;
        // Update adaptive filter only if conditions are met
        if (voiceActivity && !doubletalk && Math.abs(farendSample) > 1e-6) {
            this.updateAdaptiveFilter(errorSignal);
            this.stats.filterUpdateCount++;
        }
        // Update echo power estimation
        this.echoPower = this.powerSmoothingFactor * this.echoPower +
            (1 - this.powerSmoothingFactor) * (echoEstimate * echoEstimate);
        return errorSignal;
    }
    /**
     * Update adaptive filter coefficients using LMS algorithm
     */
    updateAdaptiveFilter(errorSignal) {
        const stepSize = this.config.stepSize * this.config.convergenceRate;
        // Normalize step size by farend power to improve stability
        const farendPowerSum = this.calculateFarendPower();
        const normalizedStepSize = farendPowerSum > 1e-6 ?
            stepSize / (farendPowerSum + 1e-6) : stepSize;
        // Update filter coefficients
        for (let i = 0; i < this.config.filterLength; i++) {
            this.adaptiveFilter[i] += normalizedStepSize * errorSignal * this.farendHistory[i];
            // Prevent filter divergence
            this.adaptiveFilter[i] = Math.max(-1.0, Math.min(1.0, this.adaptiveFilter[i]));
        }
    }
    /**
     * Calculate farend signal power for normalization
     */
    calculateFarendPower() {
        let power = 0;
        for (let i = 0; i < Math.min(this.config.filterLength, 128); i++) {
            power += this.farendHistory[i] * this.farendHistory[i];
        }
        return power;
    }
    /**
     * Voice Activity Detection using energy-based method
     */
    detectVoiceActivity(sample) {
        // Calculate current energy
        const energy = sample * sample;
        // Update circular buffer
        this.vadEnergyBuffer[this.vadBufferIndex] = energy;
        this.vadBufferIndex = (this.vadBufferIndex + 1) % this.vadBufferSize;
        // Calculate average energy
        let avgEnergy = 0;
        for (let i = 0; i < this.vadBufferSize; i++) {
            avgEnergy += this.vadEnergyBuffer[i];
        }
        avgEnergy /= this.vadBufferSize;
        // Convert to dB
        const energyDb = avgEnergy > 1e-10 ? 10 * Math.log10(avgEnergy) : -100;
        return energyDb > this.config.voiceActivityThreshold;
    }
    /**
     * Doubletalk detection using power ratio method
     */
    detectDoubletalk(nearendSample, farendSample, errorSignal) {
        if (!this.config.doubletalkDetection) {
            return false;
        }
        // Update power estimates
        this.nearendPower = this.powerSmoothingFactor * this.nearendPower +
            (1 - this.powerSmoothingFactor) * (nearendSample * nearendSample);
        this.farendPower = this.powerSmoothingFactor * this.farendPower +
            (1 - this.powerSmoothingFactor) * (farendSample * farendSample);
        // Doubletalk is detected when both nearend and farend have significant power
        const nearendThreshold = 1e-6;
        const farendThreshold = 1e-6;
        const powerRatioThreshold = 0.1; // -10dB threshold
        const hasNearendPower = this.nearendPower > nearendThreshold;
        const hasFarendPower = this.farendPower > farendThreshold;
        if (!hasNearendPower || !hasFarendPower) {
            return false;
        }
        // Check if nearend power is significant compared to expected echo
        const powerRatio = this.nearendPower / (this.echoPower + 1e-10);
        return powerRatio > powerRatioThreshold;
    }
    /**
     * Apply residual echo suppression
     */
    applyResidualEchoSuppression(sample) {
        // Calculate suppression gain based on echo level estimation
        const currentLevel = Math.abs(sample);
        const echoLevel = Math.sqrt(this.echoPower);
        if (echoLevel > 1e-6 && currentLevel > 1e-6) {
            const suppressionRatio = Math.min(1.0, currentLevel / echoLevel);
            this.echoSuppressionGain = 0.9 * this.echoSuppressionGain +
                0.1 * Math.max(this.minSuppressionGain, suppressionRatio);
        }
        else {
            this.echoSuppressionGain = 0.95 * this.echoSuppressionGain + 0.05;
        }
        return sample * this.echoSuppressionGain;
    }
    /**
     * Update history buffers
     */
    updateHistoryBuffers(nearend, farend, output) {
        // Shift history buffers (simple circular buffer simulation)
        const historyLength = this.nearendHistory.length;
        for (let i = historyLength - 1; i > 0; i--) {
            this.nearendHistory[i] = this.nearendHistory[i - 1];
            this.outputHistory[i] = this.outputHistory[i - 1];
        }
        this.nearendHistory[0] = nearend;
        this.outputHistory[0] = output;
    }
    /**
     * Calculate RMS level in dBFS
     */
    calculateRMSLevel(buffer) {
        let sum = 0;
        for (let i = 0; i < buffer.length; i++) {
            sum += buffer[i] * buffer[i];
        }
        const rms = Math.sqrt(sum / buffer.length);
        return rms > 1e-10 ? 20 * Math.log10(rms) : -100;
    }
    /**
     * Update statistics and performance metrics
     */
    updateStats(processingTime) {
        this.frameCount++;
        // Calculate ERLE (Echo Return Loss Enhancement)
        if (this.echoPower > 1e-10 && this.stats.outputLevel > -80) {
            const inputPower = Math.pow(10, this.stats.inputLevel / 10);
            const outputPower = Math.pow(10, this.stats.outputLevel / 10);
            this.stats.erleLevel = 10 * Math.log10(inputPower / (outputPower + 1e-10));
        }
        // Estimate convergence status based on filter stability
        if (this.frameCount % 100 === 0) {
            this.stats.convergenceStatus = this.estimateConvergence();
        }
        // Update residual echo level
        this.stats.residualEchoLevel = this.echoPower > 1e-10 ?
            10 * Math.log10(this.echoPower) : -100;
    }
    /**
     * Estimate filter convergence status
     */
    estimateConvergence() {
        if (this.stats.filterUpdateCount === 0) {
            return 0;
        }
        // Simple convergence estimation based on ERLE and update count
        const erleContribution = Math.min(100, Math.max(0, (this.stats.erleLevel + 10) * 5));
        const updateContribution = Math.min(100, this.stats.filterUpdateCount / 1000 * 100);
        return Math.min(100, (erleContribution + updateContribution) / 2);
    }
    /**
     * Initialize internal buffers
     */
    initializeBuffers() {
        // Pre-allocate arrays to avoid runtime allocation
        this.vadEnergyBuffer = new Float32Array(this.vadBufferSize);
        this.fftBuffer = new Float32Array(this.fftSize * 2);
    }
    /**
     * Create Hamming window for FFT processing
     */
    createHammingWindow(size) {
        const window = new Float32Array(size);
        for (let i = 0; i < size; i++) {
            window[i] = 0.54 - 0.46 * Math.cos(2 * Math.PI * i / (size - 1));
        }
        return window;
    }
    /**
     * Validate configuration parameters
     */
    validateConfig() {
        const config = this.config;
        if (config.filterLength < 1024 || config.filterLength > 4096) {
            throw new Error(`Invalid filter length: ${config.filterLength}. Must be 1024-4096`);
        }
        if (config.stepSize < 0.001 || config.stepSize > 0.1) {
            throw new Error(`Invalid step size: ${config.stepSize}. Must be 0.001-0.1`);
        }
        if (config.convergenceRate < 0.1 || config.convergenceRate > 1.0) {
            throw new Error(`Invalid convergence rate: ${config.convergenceRate}. Must be 0.1-1.0`);
        }
        if (config.echoTailLength < 10 || config.echoTailLength > 500) {
            throw new Error(`Invalid echo tail length: ${config.echoTailLength}. Must be 10-500ms`);
        }
    }
    /**
     * Get current configuration
     */
    getConfig() {
        return { ...this.config };
    }
    /**
     * Update configuration
     */
    updateConfig(newConfig) {
        const oldConfig = { ...this.config };
        this.config = { ...this.config, ...newConfig };
        // Validate new configuration
        try {
            this.validateConfig();
        }
        catch (error) {
            // Revert on validation failure
            this.config = oldConfig;
            throw error;
        }
        // Reinitialize if critical parameters changed
        const criticalParams = ['filterLength', 'echoTailLength'];
        const needsReinitialization = criticalParams.some(param => oldConfig[param] !==
            this.config[param]);
        if (needsReinitialization && this.isInitialized) {
            this.initialize(this.sampleRate, this.channelCount);
        }
        this.emit('configUpdated', this.config);
    }
    /**
     * Get current statistics
     */
    getStats() {
        return { ...this.stats };
    }
    /**
     * Reset adaptive filter
     */
    reset() {
        if (this.adaptiveFilter) {
            this.adaptiveFilter.fill(0);
        }
        if (this.nearendHistory) {
            this.nearendHistory.fill(0);
        }
        if (this.farendHistory) {
            this.farendHistory.fill(0);
        }
        if (this.outputHistory) {
            this.outputHistory.fill(0);
        }
        this.frameCount = 0;
        this.stats.filterUpdateCount = 0;
        this.stats.convergenceStatus = 0;
        this.nearendPower = 0;
        this.farendPower = 0;
        this.echoPower = 0;
        this.emit('reset');
    }
    /**
     * Enable/disable echo cancellation
     */
    setEnabled(enabled) {
        this.config.enabled = enabled;
        this.emit('enabledChanged', enabled);
    }
    /**
     * Check if echo cancellation is enabled
     */
    isEnabled() {
        return this.config.enabled;
    }
    /**
     * Get processing latency contribution
     */
    getLatencyMs() {
        // Approximate latency contribution from processing
        return this.config.filterLength / this.sampleRate * 1000;
    }
    /**
     * Cleanup resources
     */
    destroy() {
        this.isInitialized = false;
        this.removeAllListeners();
        // Clear buffers to free memory
        if (this.adaptiveFilter)
            this.adaptiveFilter.fill(0);
        if (this.nearendHistory)
            this.nearendHistory.fill(0);
        if (this.farendHistory)
            this.farendHistory.fill(0);
        if (this.outputHistory)
            this.outputHistory.fill(0);
        if (this.vadEnergyBuffer)
            this.vadEnergyBuffer.fill(0);
        if (this.fftBuffer)
            this.fftBuffer.fill(0);
    }
}
exports.EchoCancellation = EchoCancellation;
/**
 * Factory function for creating echo cancellation instances
 */
function createEchoCancellation(config = {}) {
    const defaultConfig = {
        enabled: true,
        filterLength: 2048,
        stepSize: 0.01,
        doubletalkDetection: true,
        residualEchoSuppression: true,
        convergenceRate: 0.5,
        echoTailLength: 100,
        voiceActivityThreshold: -40
    };
    return new EchoCancellation({ ...defaultConfig, ...config });
}
