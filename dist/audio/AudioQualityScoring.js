"use strict";
/**
 * Audio Quality Scoring System
 * Implements ENH-004 specifications from AUDIO_PROCESSING.md
 *
 * Features:
 * - Real-time quality assessment (0-100 scale)
 * - SNR calculation and spectral clarity analysis
 * - Temporal stability measurement
 * - Distortion detection and dynamic range analysis
 * - Problem detection system for audio issues
 * - PESQ-inspired quality measurement with perceptual weighting
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.AudioQualityScoring = void 0;
const events_1 = require("events");
const types_1 = require("./types");
class AudioQualityScoring extends events_1.EventEmitter {
    constructor(sampleRate, config = {}) {
        super();
        this.isAnalyzing = false;
        // Analysis buffers and state
        this.audioFrames = [];
        this.noiseFrames = [];
        this.silenceThreshold = -60; // dBFS
        this.voiceActivityDetected = false;
        // Quality history for trend analysis
        this.qualityHistory = {
            scores: [],
            timestamps: [],
            snrValues: [],
            distortionLevels: []
        };
        // Current analysis state
        this.currentMetrics = {
            overallScore: 0,
            signalToNoiseRatio: 0,
            spectralClarity: 0,
            temporalStability: 0,
            distortionLevel: 0,
            dynamicRange: 0,
            voiceActivity: 0
        };
        // Problem detection state
        this.lastProblemCheck = 0;
        this.muteStartTime = 0;
        this.clippingFrameCount = 0;
        this.totalFrameCount = 0;
        // FFT for spectral analysis
        this.fftSize = 2048;
        this.sampleRate = sampleRate;
        this.config = {
            enabled: true,
            windowSize: 500,
            overlap: 50,
            smoothingFactor: 0.3,
            problemDetectionEnabled: true,
            enablePerceptualWeighting: true,
            qualityThresholds: {
                excellent: 90,
                good: 70,
                fair: 50,
                poor: 30,
                snrMinimum: 15,
                distortionMaximum: 3
            },
            ...config
        };
        this.initialize();
    }
    /**
     * Initialize the quality scoring system
     */
    initialize() {
        this.createHammingWindow();
        this.emit('initialized');
    }
    /**
     * Create Hamming window for spectral analysis
     */
    createHammingWindow() {
        this.hammingWindow = new Float32Array(this.fftSize);
        for (let i = 0; i < this.fftSize; i++) {
            this.hammingWindow[i] = 0.54 - 0.46 * Math.cos(2 * Math.PI * i / (this.fftSize - 1));
        }
    }
    /**
     * Start audio quality analysis
     */
    start() {
        if (this.isAnalyzing || !this.config.enabled) {
            return;
        }
        this.isAnalyzing = true;
        this.resetAnalysisState();
        this.emit('started');
    }
    /**
     * Stop audio quality analysis
     */
    stop() {
        if (!this.isAnalyzing) {
            return;
        }
        this.isAnalyzing = false;
        this.emit('stopped');
    }
    /**
     * Process audio frame for quality analysis
     */
    processAudioFrame(audioData, timestamp = performance.now()) {
        if (!this.isAnalyzing || !this.config.enabled) {
            return null;
        }
        // Create audio frame with basic analysis
        const frame = this.createAudioFrame(audioData, timestamp);
        this.audioFrames.push(frame);
        this.totalFrameCount++;
        // Detect voice activity
        this.updateVoiceActivity(frame);
        // Collect noise samples during silence
        if (!this.voiceActivityDetected) {
            this.noiseFrames.push(frame);
            if (this.noiseFrames.length > 20) {
                this.noiseFrames.shift();
            }
        }
        // Clean up old frames
        this.cleanupOldFrames(timestamp);
        // Perform analysis if we have enough data
        if (this.audioFrames.length >= 10) {
            this.performQualityAnalysis();
            // Detect problems if enabled
            let problems = [];
            if (this.config.problemDetectionEnabled) {
                problems = this.detectProblems(frame);
            }
            // Update quality history
            this.updateQualityHistory();
            // Determine quality trend
            const qualityTrend = this.determineQualityTrend();
            const result = {
                metrics: { ...this.currentMetrics },
                problems,
                qualityTrend,
                timestamp
            };
            this.emit('quality-updated', result);
            return result;
        }
        return null;
    }
    /**
     * Get current quality metrics
     */
    getCurrentMetrics() {
        return { ...this.currentMetrics };
    }
    /**
     * Get quality scoring configuration
     */
    getConfig() {
        return { ...this.config };
    }
    /**
     * Update quality scoring configuration
     */
    updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
        this.emit('config-updated', this.config);
    }
    /**
     * Reset analysis state
     */
    resetAnalysisState() {
        this.audioFrames = [];
        this.noiseFrames = [];
        this.qualityHistory = {
            scores: [],
            timestamps: [],
            snrValues: [],
            distortionLevels: []
        };
        this.currentMetrics = {
            overallScore: 0,
            signalToNoiseRatio: 0,
            spectralClarity: 0,
            temporalStability: 0,
            distortionLevel: 0,
            dynamicRange: 0,
            voiceActivity: 0
        };
        this.totalFrameCount = 0;
        this.clippingFrameCount = 0;
        this.muteStartTime = 0;
    }
    /**
     * Create audio frame with basic analysis
     */
    createAudioFrame(audioData, timestamp) {
        const rmsLevel = this.calculateRMS(audioData);
        const peakLevel = this.calculatePeak(audioData);
        const spectralData = this.performFFT(audioData);
        return {
            data: new Float32Array(audioData),
            timestamp,
            rmsLevel,
            peakLevel,
            spectralData
        };
    }
    /**
     * Calculate RMS level in dBFS
     */
    calculateRMS(audioData) {
        let sum = 0;
        for (let i = 0; i < audioData.length; i++) {
            sum += audioData[i] * audioData[i];
        }
        const rms = Math.sqrt(sum / audioData.length);
        return rms > 0 ? 20 * Math.log10(rms) : -100;
    }
    /**
     * Calculate peak level in dBFS
     */
    calculatePeak(audioData) {
        let peak = 0;
        for (let i = 0; i < audioData.length; i++) {
            peak = Math.max(peak, Math.abs(audioData[i]));
        }
        return peak > 0 ? 20 * Math.log10(peak) : -100;
    }
    /**
     * Perform FFT for spectral analysis
     */
    performFFT(audioData) {
        // Simple magnitude spectrum calculation
        // In a real implementation, you'd use a proper FFT library
        const spectrumSize = Math.min(this.fftSize / 2, audioData.length / 2);
        const spectrum = new Float32Array(spectrumSize);
        for (let k = 0; k < spectrumSize; k++) {
            let real = 0;
            let imag = 0;
            for (let n = 0; n < Math.min(audioData.length, this.fftSize); n++) {
                const angle = -2 * Math.PI * k * n / this.fftSize;
                const windowedSample = audioData[n] * (n < this.hammingWindow.length ? this.hammingWindow[n] : 1);
                real += windowedSample * Math.cos(angle);
                imag += windowedSample * Math.sin(angle);
            }
            spectrum[k] = Math.sqrt(real * real + imag * imag);
        }
        return spectrum;
    }
    /**
     * Update voice activity detection
     */
    updateVoiceActivity(frame) {
        this.voiceActivityDetected = frame.rmsLevel > this.silenceThreshold;
        if (!this.voiceActivityDetected && this.muteStartTime === 0) {
            this.muteStartTime = frame.timestamp;
        }
        else if (this.voiceActivityDetected) {
            this.muteStartTime = 0;
        }
    }
    /**
     * Clean up old frames to maintain window size
     */
    cleanupOldFrames(currentTime) {
        const maxAge = this.config.windowSize;
        this.audioFrames = this.audioFrames.filter(frame => currentTime - frame.timestamp <= maxAge);
    }
    /**
     * Perform comprehensive quality analysis
     */
    performQualityAnalysis() {
        // Calculate SNR
        this.currentMetrics.signalToNoiseRatio = this.calculateSNR();
        // Calculate spectral clarity
        this.currentMetrics.spectralClarity = this.calculateSpectralClarity();
        // Calculate temporal stability
        this.currentMetrics.temporalStability = this.calculateTemporalStability();
        // Calculate distortion level
        this.currentMetrics.distortionLevel = this.calculateDistortion();
        // Calculate dynamic range
        this.currentMetrics.dynamicRange = this.calculateDynamicRange();
        // Calculate voice activity percentage
        this.currentMetrics.voiceActivity = this.calculateVoiceActivity();
        // Calculate overall score with perceptual weighting
        this.currentMetrics.overallScore = this.calculateOverallScore();
        // Apply smoothing to overall score
        this.applySmoothingToScore();
    }
    /**
     * Calculate Signal-to-Noise Ratio
     */
    calculateSNR() {
        if (this.noiseFrames.length === 0 || this.audioFrames.length === 0) {
            return 0;
        }
        // Calculate average noise level
        const noiseLevel = this.noiseFrames.reduce((sum, frame) => sum + frame.rmsLevel, 0) / this.noiseFrames.length;
        // Calculate average signal level (voice frames only)
        const voiceFrames = this.audioFrames.filter(frame => frame.rmsLevel > this.silenceThreshold);
        if (voiceFrames.length === 0) {
            return 0;
        }
        const signalLevel = voiceFrames.reduce((sum, frame) => sum + frame.rmsLevel, 0) / voiceFrames.length;
        return Math.max(0, signalLevel - noiseLevel);
    }
    /**
     * Calculate spectral clarity (high-frequency content preservation)
     */
    calculateSpectralClarity() {
        if (this.audioFrames.length === 0) {
            return 0;
        }
        let totalClarity = 0;
        let frameCount = 0;
        for (const frame of this.audioFrames) {
            if (!frame.spectralData || frame.rmsLevel <= this.silenceThreshold) {
                continue;
            }
            const spectrumLength = frame.spectralData.length;
            const highFreqStart = Math.floor(spectrumLength * 0.6); // Above 60% of Nyquist
            const midFreqStart = Math.floor(spectrumLength * 0.2); // 20-60% of Nyquist
            let highFreqEnergy = 0;
            let midFreqEnergy = 0;
            for (let i = highFreqStart; i < spectrumLength; i++) {
                highFreqEnergy += frame.spectralData[i] * frame.spectralData[i];
            }
            for (let i = midFreqStart; i < highFreqStart; i++) {
                midFreqEnergy += frame.spectralData[i] * frame.spectralData[i];
            }
            // Clarity is the ratio of high-frequency to mid-frequency energy
            const clarity = midFreqEnergy > 0 ? (highFreqEnergy / midFreqEnergy) * 100 : 0;
            totalClarity += Math.min(100, clarity);
            frameCount++;
        }
        return frameCount > 0 ? totalClarity / frameCount : 0;
    }
    /**
     * Calculate temporal stability (frame-to-frame consistency)
     */
    calculateTemporalStability() {
        if (this.audioFrames.length < 2) {
            return 100;
        }
        let totalVariation = 0;
        let comparisonCount = 0;
        for (let i = 1; i < this.audioFrames.length; i++) {
            const currentFrame = this.audioFrames[i];
            const previousFrame = this.audioFrames[i - 1];
            // Skip silent frames
            if (currentFrame.rmsLevel <= this.silenceThreshold || previousFrame.rmsLevel <= this.silenceThreshold) {
                continue;
            }
            // Calculate RMS variation
            const rmsVariation = Math.abs(currentFrame.rmsLevel - previousFrame.rmsLevel);
            totalVariation += rmsVariation;
            comparisonCount++;
        }
        if (comparisonCount === 0) {
            return 100;
        }
        const averageVariation = totalVariation / comparisonCount;
        // Convert to stability score (lower variation = higher stability)
        return Math.max(0, 100 - (averageVariation * 5));
    }
    /**
     * Calculate distortion level (THD + clipping detection)
     */
    calculateDistortion() {
        if (this.audioFrames.length === 0) {
            return 0;
        }
        let totalDistortion = 0;
        let frameCount = 0;
        for (const frame of this.audioFrames) {
            if (frame.rmsLevel <= this.silenceThreshold) {
                continue;
            }
            // Check for clipping (samples near ±1.0)
            let clippedSamples = 0;
            for (let i = 0; i < frame.data.length; i++) {
                if (Math.abs(frame.data[i]) > 0.95) {
                    clippedSamples++;
                }
            }
            const clippingRatio = clippedSamples / frame.data.length;
            // Estimate THD from spectral data (simplified)
            let harmonicDistortion = 0;
            if (frame.spectralData) {
                // Calculate energy in fundamental vs harmonics
                const fundamentalBin = Math.floor(frame.spectralData.length * 0.1);
                const fundamentalEnergy = frame.spectralData[fundamentalBin] * frame.spectralData[fundamentalBin];
                let harmonicEnergy = 0;
                for (let h = 2; h <= 5; h++) {
                    const harmonicBin = Math.min(fundamentalBin * h, frame.spectralData.length - 1);
                    harmonicEnergy += frame.spectralData[harmonicBin] * frame.spectralData[harmonicBin];
                }
                harmonicDistortion = fundamentalEnergy > 0 ? (harmonicEnergy / fundamentalEnergy) * 100 : 0;
            }
            // Combine clipping and harmonic distortion
            const frameDistortion = Math.max(clippingRatio * 100, harmonicDistortion);
            totalDistortion += frameDistortion;
            frameCount++;
        }
        return frameCount > 0 ? totalDistortion / frameCount : 0;
    }
    /**
     * Calculate dynamic range
     */
    calculateDynamicRange() {
        if (this.audioFrames.length === 0) {
            return 0;
        }
        const voiceFrames = this.audioFrames.filter(frame => frame.rmsLevel > this.silenceThreshold);
        if (voiceFrames.length === 0) {
            return 0;
        }
        const peakLevels = voiceFrames.map(frame => frame.peakLevel);
        const rmsLevels = voiceFrames.map(frame => frame.rmsLevel);
        const maxPeak = Math.max(...peakLevels);
        const minRms = Math.min(...rmsLevels);
        return Math.max(0, maxPeak - minRms);
    }
    /**
     * Calculate voice activity percentage
     */
    calculateVoiceActivity() {
        if (this.audioFrames.length === 0) {
            return 0;
        }
        const voiceFrames = this.audioFrames.filter(frame => frame.rmsLevel > this.silenceThreshold);
        return (voiceFrames.length / this.audioFrames.length) * 100;
    }
    /**
     * Calculate overall quality score with perceptual weighting
     */
    calculateOverallScore() {
        const weights = {
            snr: 0.25,
            spectralClarity: 0.20,
            temporalStability: 0.20,
            distortion: 0.25,
            dynamicRange: 0.10
        };
        // Normalize SNR to 0-100 scale
        const normalizedSNR = Math.min(100, Math.max(0, (this.currentMetrics.signalToNoiseRatio / 40) * 100));
        // Normalize dynamic range to 0-100 scale
        const normalizedDynamicRange = Math.min(100, (this.currentMetrics.dynamicRange / 60) * 100);
        // Distortion penalty (higher distortion = lower score)
        const distortionPenalty = Math.max(0, 100 - (this.currentMetrics.distortionLevel * 10));
        const score = normalizedSNR * weights.snr +
            this.currentMetrics.spectralClarity * weights.spectralClarity +
            this.currentMetrics.temporalStability * weights.temporalStability +
            distortionPenalty * weights.distortion +
            normalizedDynamicRange * weights.dynamicRange;
        return Math.min(100, Math.max(0, score));
    }
    /**
     * Apply smoothing to overall score to prevent jitter
     */
    applySmoothingToScore() {
        if (this.qualityHistory.scores.length > 0) {
            const lastScore = this.qualityHistory.scores[this.qualityHistory.scores.length - 1];
            const smoothingFactor = this.config.smoothingFactor;
            this.currentMetrics.overallScore =
                lastScore * smoothingFactor + this.currentMetrics.overallScore * (1 - smoothingFactor);
        }
    }
    /**
     * Detect audio problems
     */
    detectProblems(currentFrame) {
        const problems = [];
        const now = currentFrame.timestamp;
        // Muted microphone detection
        if (this.muteStartTime > 0 && (now - this.muteStartTime) > 2000) {
            problems.push({
                problem: types_1.AudioProblem.MUTED_MICROPHONE,
                severity: 'critical',
                confidence: 95,
                suggestedAction: 'Check microphone mute button or input device',
                autoFixAvailable: false
            });
        }
        // Low volume detection
        if (currentFrame.rmsLevel < -40 && this.voiceActivityDetected) {
            problems.push({
                problem: types_1.AudioProblem.LOW_VOLUME,
                severity: 'medium',
                confidence: 80,
                suggestedAction: 'Increase microphone gain or move closer to microphone',
                autoFixAvailable: true
            });
        }
        // Clipping detection
        if (currentFrame.peakLevel > -1) {
            this.clippingFrameCount++;
            const clippingRatio = this.clippingFrameCount / this.totalFrameCount;
            if (clippingRatio > 0.1) {
                problems.push({
                    problem: types_1.AudioProblem.CLIPPING,
                    severity: 'high',
                    confidence: 90,
                    suggestedAction: 'Reduce microphone gain or input volume',
                    autoFixAvailable: true
                });
            }
        }
        // Excessive noise detection
        if (this.currentMetrics.signalToNoiseRatio > 0 && this.currentMetrics.signalToNoiseRatio < 10) {
            problems.push({
                problem: types_1.AudioProblem.EXCESSIVE_NOISE,
                severity: 'medium',
                confidence: 75,
                suggestedAction: 'Enable noise reduction or reduce background noise',
                autoFixAvailable: true
            });
        }
        // High distortion detection
        if (this.currentMetrics.distortionLevel > 5) {
            problems.push({
                problem: types_1.AudioProblem.DISTORTION,
                severity: 'high',
                confidence: 85,
                suggestedAction: 'Check microphone connection and reduce input gain',
                autoFixAvailable: false
            });
        }
        return problems;
    }
    /**
     * Update quality history for trend analysis
     */
    updateQualityHistory() {
        const maxHistory = 50;
        this.qualityHistory.scores.push(this.currentMetrics.overallScore);
        this.qualityHistory.timestamps.push(performance.now());
        this.qualityHistory.snrValues.push(this.currentMetrics.signalToNoiseRatio);
        this.qualityHistory.distortionLevels.push(this.currentMetrics.distortionLevel);
        // Trim history to maximum length
        if (this.qualityHistory.scores.length > maxHistory) {
            this.qualityHistory.scores.shift();
            this.qualityHistory.timestamps.shift();
            this.qualityHistory.snrValues.shift();
            this.qualityHistory.distortionLevels.shift();
        }
    }
    /**
     * Determine quality trend
     */
    determineQualityTrend() {
        if (this.qualityHistory.scores.length < 5) {
            return 'stable';
        }
        const recent = this.qualityHistory.scores.slice(-5);
        const older = this.qualityHistory.scores.slice(-10, -5);
        if (older.length === 0) {
            return 'stable';
        }
        const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
        const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;
        const difference = recentAvg - olderAvg;
        if (difference > 5) {
            return 'improving';
        }
        else if (difference < -5) {
            return 'degrading';
        }
        else {
            return 'stable';
        }
    }
}
exports.AudioQualityScoring = AudioQualityScoring;
