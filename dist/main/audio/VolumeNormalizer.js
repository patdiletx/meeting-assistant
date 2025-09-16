"use strict";
/**
 * Volume Normalization Module
 * Implements AUD-004 specifications from AUDIO_PROCESSING.md
 *
 * Features:
 * - Adaptive Gain Control (AGC) with look-ahead limiting
 * - Multi-band compressor (3 bands: low, mid, high)
 * - Dynamic range compression with soft knee
 * - Automatic makeup gain calculation
 * - RMS and peak level detection
 * - Configurable target levels and compression ratios
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.VolumeNormalizer = void 0;
const events_1 = require("events");
class VolumeNormalizer extends events_1.EventEmitter {
    constructor(sampleRate, channelCount, config = {}) {
        super();
        this.rmsBufferIndex = 0;
        this.peakHoldValue = 0;
        this.peakHoldTime = 0;
        // Compression envelope followers
        this.attackCoeff = 0;
        this.releaseCoeff = 0;
        this.envelopeLevel = 0;
        this.delayBufferIndex = 0;
        this.delayBufferSize = 0;
        // Multi-band processing
        this.bands = [];
        this.crossoverFreqs = [250, 2000]; // Low-Mid, Mid-High crossover points
        this.isProcessing = false;
        // Gain smoothing
        this.currentGain = 1.0;
        this.targetGain = 1.0;
        this.gainSmoothingCoeff = 0;
        this.sampleRate = sampleRate;
        this.channelCount = channelCount;
        this.config = {
            enabled: true,
            targetLevel: -12, // dBFS
            compressionRatio: 3.0, // 3:1
            attackTime: 10, // ms
            releaseTime: 100, // ms
            lookAheadTime: 10, // ms
            kneeWidth: 2, // dB
            enableMultiband: true,
            sideChainHighPass: 80, // Hz
            ...config
        };
        this.stats = {
            inputLevel: -60,
            outputLevel: -60,
            gainReduction: 0,
            makeupGain: 0,
            compressionRatio: this.config.compressionRatio,
            peakLevel: -60,
            rmsLevel: -60,
            dynamicRange: 40
        };
        this.initialize();
    }
    /**
     * Initialize the volume normalizer
     */
    initialize() {
        this.calculateCoefficients();
        this.initializeRMSBuffer();
        this.initializeLookAheadBuffer();
        this.initializeMultibandFilters();
        this.calculateMakeupGain();
        this.emit('initialized', this.getStats());
    }
    /**
     * Calculate attack, release, and smoothing coefficients
     */
    calculateCoefficients() {
        // Attack and release coefficients for exponential envelope followers
        this.attackCoeff = Math.exp(-1 / (this.config.attackTime * this.sampleRate / 1000));
        this.releaseCoeff = Math.exp(-1 / (this.config.releaseTime * this.sampleRate / 1000));
        // Gain smoothing coefficient (faster than release for smooth transitions)
        const gainSmoothingTime = Math.min(this.config.releaseTime / 4, 20); // ms
        this.gainSmoothingCoeff = Math.exp(-1 / (gainSmoothingTime * this.sampleRate / 1000));
    }
    /**
     * Initialize RMS calculation buffer
     */
    initializeRMSBuffer() {
        const rmsWindowSize = Math.floor(this.sampleRate * 0.01); // 10ms window
        this.rmsBuffer = new Float32Array(rmsWindowSize);
        this.rmsBufferIndex = 0;
    }
    /**
     * Initialize look-ahead delay buffer
     */
    initializeLookAheadBuffer() {
        this.delayBufferSize = Math.floor(this.sampleRate * this.config.lookAheadTime / 1000);
        this.delayBuffer = new Float32Array(this.delayBufferSize);
        this.delayBufferIndex = 0;
    }
    /**
     * Initialize multiband filters
     */
    initializeMultibandFilters() {
        if (!this.config.enableMultiband) {
            return;
        }
        this.bands = [
            {
                frequency: this.crossoverFreqs[0], // Low band (up to 250Hz)
                gain: 1.0,
                envelope: 0,
                filter: this.createHighPassFilter(this.crossoverFreqs[0])
            },
            {
                frequency: this.crossoverFreqs[1], // Mid band (250Hz - 2kHz)
                gain: 1.0,
                envelope: 0,
                filter: this.createBandPassFilter(this.crossoverFreqs[0], this.crossoverFreqs[1])
            },
            {
                frequency: 8000, // High band (above 2kHz)
                gain: 1.0,
                envelope: 0,
                filter: this.createLowPassFilter(this.crossoverFreqs[1])
            }
        ];
    }
    /**
     * Create a biquad high-pass filter
     */
    createHighPassFilter(frequency) {
        const omega = 2 * Math.PI * frequency / this.sampleRate;
        const sin = Math.sin(omega);
        const cos = Math.cos(omega);
        const alpha = sin / (2 * 0.707); // Q = 0.707 for Butterworth response
        const b0 = (1 + cos) / 2;
        const b1 = -(1 + cos);
        const b2 = (1 + cos) / 2;
        const a0 = 1 + alpha;
        const a1 = -2 * cos;
        const a2 = 1 - alpha;
        return {
            a0: b0 / a0, a1: b1 / a0, a2: b2 / a0,
            b1: a1 / a0, b2: a2 / a0,
            x1: 0, x2: 0, y1: 0, y2: 0
        };
    }
    /**
     * Create a biquad low-pass filter
     */
    createLowPassFilter(frequency) {
        const omega = 2 * Math.PI * frequency / this.sampleRate;
        const sin = Math.sin(omega);
        const cos = Math.cos(omega);
        const alpha = sin / (2 * 0.707);
        const b0 = (1 - cos) / 2;
        const b1 = 1 - cos;
        const b2 = (1 - cos) / 2;
        const a0 = 1 + alpha;
        const a1 = -2 * cos;
        const a2 = 1 - alpha;
        return {
            a0: b0 / a0, a1: b1 / a0, a2: b2 / a0,
            b1: a1 / a0, b2: a2 / a0,
            x1: 0, x2: 0, y1: 0, y2: 0
        };
    }
    /**
     * Create a biquad band-pass filter
     */
    createBandPassFilter(lowFreq, highFreq) {
        // Simplified: use high-pass filter at lowFreq
        // In practice, you'd want a proper band-pass implementation
        return this.createHighPassFilter(lowFreq);
    }
    /**
     * Calculate automatic makeup gain based on compression settings
     */
    calculateMakeupGain() {
        // Estimate makeup gain based on compression ratio and target level
        const compressionGainReduction = (this.config.compressionRatio - 1) / this.config.compressionRatio;
        const estimatedGainReduction = compressionGainReduction * 10; // Rough estimate
        // Calculate makeup gain to reach target level
        this.stats.makeupGain = estimatedGainReduction * 0.7; // Conservative approach
    }
    /**
     * Process audio buffer through volume normalization
     */
    processBuffer(inputBuffer) {
        if (!this.config.enabled) {
            return new Float32Array(inputBuffer);
        }
        const outputBuffer = new Float32Array(inputBuffer.length);
        this.isProcessing = true;
        for (let i = 0; i < inputBuffer.length; i++) {
            const sample = inputBuffer[i];
            // Update level detection
            this.updateLevelDetection(sample);
            // Look-ahead processing: store current sample in delay buffer
            this.delayBuffer[this.delayBufferIndex] = sample;
            // Get delayed sample for processing
            const delayedIndex = (this.delayBufferIndex - this.delayBufferSize + 1 + this.delayBufferSize) % this.delayBufferSize;
            const delayedSample = this.delayBuffer[delayedIndex];
            // Calculate compression gain
            let compressionGain = 1.0;
            if (this.config.enableMultiband) {
                compressionGain = this.processMultibandCompression(sample);
            }
            else {
                compressionGain = this.processSingleBandCompression(sample);
            }
            // Apply makeup gain
            const makeupGainLinear = this.dbToLinear(this.stats.makeupGain);
            compressionGain *= makeupGainLinear;
            // Smooth gain changes
            this.targetGain = compressionGain;
            this.currentGain = this.currentGain * this.gainSmoothingCoeff +
                this.targetGain * (1 - this.gainSmoothingCoeff);
            // Apply gain to delayed sample
            outputBuffer[i] = delayedSample * this.currentGain;
            // Advance delay buffer index
            this.delayBufferIndex = (this.delayBufferIndex + 1) % this.delayBufferSize;
        }
        // Update output level statistics
        this.updateOutputStats(outputBuffer);
        this.emit('processed', {
            inputLevel: this.stats.inputLevel,
            outputLevel: this.stats.outputLevel,
            gainReduction: this.stats.gainReduction
        });
        return outputBuffer;
    }
    /**
     * Process single-band compression
     */
    processSingleBandCompression(sample) {
        // Calculate input level in dB
        const inputLevelDb = this.linearToDb(Math.abs(sample));
        // Calculate compression
        let gain = 1.0;
        if (inputLevelDb > this.config.targetLevel) {
            // Calculate gain reduction
            const overTarget = inputLevelDb - this.config.targetLevel;
            // Soft knee processing
            let compressionAmount;
            if (overTarget < this.config.kneeWidth / 2) {
                // In knee region - soft compression
                const kneeRatio = overTarget / (this.config.kneeWidth / 2);
                compressionAmount = overTarget * kneeRatio / this.config.compressionRatio;
            }
            else {
                // Above knee - full compression
                const kneeCompression = (this.config.kneeWidth / 2) / this.config.compressionRatio;
                const linearCompression = (overTarget - this.config.kneeWidth / 2) / this.config.compressionRatio;
                compressionAmount = kneeCompression + linearCompression;
            }
            const targetGainDb = -compressionAmount;
            const targetGainLinear = this.dbToLinear(targetGainDb);
            // Envelope follower for smooth gain changes
            if (targetGainLinear < this.envelopeLevel) {
                // Attack (gain reduction)
                this.envelopeLevel = this.envelopeLevel * this.attackCoeff +
                    targetGainLinear * (1 - this.attackCoeff);
            }
            else {
                // Release (gain restoration)
                this.envelopeLevel = this.envelopeLevel * this.releaseCoeff +
                    targetGainLinear * (1 - this.releaseCoeff);
            }
            gain = this.envelopeLevel;
            this.stats.gainReduction = this.linearToDb(gain);
        }
        else {
            // Below target - no compression needed
            this.envelopeLevel = this.envelopeLevel * this.releaseCoeff + 1.0 * (1 - this.releaseCoeff);
            gain = this.envelopeLevel;
            this.stats.gainReduction = 0;
        }
        return Math.max(gain, 0.01); // Minimum gain to prevent complete silence
    }
    /**
     * Process multiband compression
     */
    processMultibandCompression(sample) {
        let totalGain = 1.0;
        // Process each frequency band
        for (let bandIndex = 0; bandIndex < this.bands.length; bandIndex++) {
            const band = this.bands[bandIndex];
            // Filter sample for this band
            const filteredSample = this.applyBiquadFilter(sample, band.filter);
            // Calculate compression for this band
            const bandLevel = this.linearToDb(Math.abs(filteredSample));
            let bandGain = 1.0;
            if (bandLevel > this.config.targetLevel) {
                const overTarget = bandLevel - this.config.targetLevel;
                const compressionAmount = overTarget / this.config.compressionRatio;
                const targetGainDb = -compressionAmount;
                const targetGainLinear = this.dbToLinear(targetGainDb);
                // Band-specific envelope follower
                if (targetGainLinear < band.envelope) {
                    band.envelope = band.envelope * this.attackCoeff +
                        targetGainLinear * (1 - this.attackCoeff);
                }
                else {
                    band.envelope = band.envelope * this.releaseCoeff +
                        targetGainLinear * (1 - this.releaseCoeff);
                }
                bandGain = band.envelope;
            }
            else {
                band.envelope = band.envelope * this.releaseCoeff + 1.0 * (1 - this.releaseCoeff);
                bandGain = band.envelope;
            }
            band.gain = bandGain;
            totalGain *= Math.pow(bandGain, 1 / this.bands.length); // Geometric mean
        }
        return Math.max(totalGain, 0.01);
    }
    /**
     * Apply biquad filter to sample
     */
    applyBiquadFilter(input, filter) {
        const output = filter.a0 * input + filter.a1 * filter.x1 + filter.a2 * filter.x2 -
            filter.b1 * filter.y1 - filter.b2 * filter.y2;
        // Update delay line
        filter.x2 = filter.x1;
        filter.x1 = input;
        filter.y2 = filter.y1;
        filter.y1 = output;
        return output;
    }
    /**
     * Update level detection (RMS and peak)
     */
    updateLevelDetection(sample) {
        // Update RMS calculation
        this.rmsBuffer[this.rmsBufferIndex] = sample * sample;
        this.rmsBufferIndex = (this.rmsBufferIndex + 1) % this.rmsBuffer.length;
        // Calculate RMS level
        let rmsSum = 0;
        for (let i = 0; i < this.rmsBuffer.length; i++) {
            rmsSum += this.rmsBuffer[i];
        }
        const rmsValue = Math.sqrt(rmsSum / this.rmsBuffer.length);
        this.stats.rmsLevel = this.linearToDb(rmsValue);
        // Update peak detection with hold
        const currentPeak = Math.abs(sample);
        if (currentPeak > this.peakHoldValue) {
            this.peakHoldValue = currentPeak;
            this.peakHoldTime = 0;
        }
        else {
            this.peakHoldTime++;
            if (this.peakHoldTime > this.sampleRate * 0.5) { // 500ms hold time
                this.peakHoldValue *= 0.999; // Slow decay
            }
        }
        this.stats.peakLevel = this.linearToDb(this.peakHoldValue);
        this.stats.inputLevel = this.stats.rmsLevel; // Use RMS as primary level indicator
    }
    /**
     * Update output statistics
     */
    updateOutputStats(outputBuffer) {
        let outputRms = 0;
        let outputPeak = 0;
        for (let i = 0; i < outputBuffer.length; i++) {
            const sample = outputBuffer[i];
            outputRms += sample * sample;
            outputPeak = Math.max(outputPeak, Math.abs(sample));
        }
        outputRms = Math.sqrt(outputRms / outputBuffer.length);
        this.stats.outputLevel = this.linearToDb(outputRms);
        // Calculate dynamic range
        this.stats.dynamicRange = this.stats.peakLevel - this.stats.rmsLevel;
    }
    /**
     * Utility functions
     */
    linearToDb(linear) {
        return linear > 0 ? 20 * Math.log10(linear) : -60;
    }
    dbToLinear(db) {
        return Math.pow(10, db / 20);
    }
    /**
     * Get current volume statistics
     */
    getStats() {
        return { ...this.stats };
    }
    /**
     * Update configuration
     */
    updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
        // Recalculate coefficients if timing parameters changed
        if (newConfig.attackTime !== undefined || newConfig.releaseTime !== undefined) {
            this.calculateCoefficients();
        }
        // Recalculate makeup gain if compression settings changed
        if (newConfig.compressionRatio !== undefined || newConfig.targetLevel !== undefined) {
            this.calculateMakeupGain();
            this.stats.compressionRatio = this.config.compressionRatio;
        }
        // Reinitialize look-ahead buffer if timing changed
        if (newConfig.lookAheadTime !== undefined) {
            this.initializeLookAheadBuffer();
        }
        // Reinitialize multiband filters if settings changed
        if (newConfig.enableMultiband !== undefined) {
            this.initializeMultibandFilters();
        }
        this.emit('config-updated', this.config);
    }
    /**
     * Get current configuration
     */
    getConfig() {
        return { ...this.config };
    }
    /**
     * Enable/disable processing
     */
    setEnabled(enabled) {
        this.config.enabled = enabled;
        if (!enabled) {
            // Reset state when disabled
            this.envelopeLevel = 1.0;
            this.currentGain = 1.0;
            this.targetGain = 1.0;
            this.bands.forEach(band => {
                band.envelope = 1.0;
                band.gain = 1.0;
            });
        }
        this.emit('enabled-changed', enabled);
    }
    /**
     * Check if processing is enabled
     */
    isEnabled() {
        return this.config.enabled;
    }
    /**
     * Reset all internal state
     */
    reset() {
        this.envelopeLevel = 1.0;
        this.currentGain = 1.0;
        this.targetGain = 1.0;
        this.peakHoldValue = 0;
        this.peakHoldTime = 0;
        this.rmsBufferIndex = 0;
        this.delayBufferIndex = 0;
        // Clear buffers
        this.rmsBuffer.fill(0);
        this.delayBuffer.fill(0);
        // Reset band states
        this.bands.forEach(band => {
            band.envelope = 1.0;
            band.gain = 1.0;
            band.filter.x1 = band.filter.x2 = 0;
            band.filter.y1 = band.filter.y2 = 0;
        });
        this.emit('reset');
    }
}
exports.VolumeNormalizer = VolumeNormalizer;
