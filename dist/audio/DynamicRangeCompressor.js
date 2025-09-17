"use strict";
/**
 * Dynamic Range Compressor Module (ENH-005)
 * Implements intelligent audio leveling with advanced compression features
 *
 * Features:
 * - Intelligent gain control with auto-sensing
 * - Advanced multi-band compression with adaptive crossovers
 * - Spectral-aware compression based on content analysis
 * - Dynamic adaptation to speaker characteristics
 * - Lookahead compression with smooth transitions
 * - Intelligent ducking and automatic level management
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DynamicRangeCompressor = void 0;
const events_1 = require("events");
const VolumeNormalizer_1 = require("./VolumeNormalizer");
class DynamicRangeCompressor extends events_1.EventEmitter {
    constructor(sampleRate, channelCount, config = {}) {
        super();
        this.historyIndex = 0;
        this.historySize = 1000; // Number of processing cycles to remember
        // Dynamic crossover frequencies
        this.adaptiveCrossovers = [200, 800, 3200]; // Low-Mid, Mid-High, High-VHigh
        this.crossoverUpdateCounter = 0;
        this.crossoverUpdateInterval = 480; // Update every ~10ms at 48kHz
        // Ducking detector
        this.duckingEnvelope = 0;
        this.duckingDetector = 0;
        this.analysisFrameSize = 2048;
        this.analysisHopSize = 512;
        this.analysisBufferIndex = 0;
        this.sampleRate = sampleRate;
        this.channelCount = channelCount;
        this.config = {
            enabled: true,
            mode: 'auto',
            targetLevel: -12,
            maxCompressionRatio: 8.0,
            adaptiveThreshold: true,
            spectralAwareness: true,
            voiceOptimization: true,
            musicOptimization: true,
            dynamicAttackRelease: true,
            intelligentLookahead: 20,
            crossoverAdaptation: true,
            ducking: {
                enabled: true,
                threshold: -6,
                ratio: 0.3,
                speed: 0.7
            },
            automakeupGain: true,
            ...config
        };
        // Initialize base volume normalizer with conservative settings
        const baseConfig = {
            enabled: false, // We'll control it manually
            targetLevel: this.config.targetLevel,
            compressionRatio: 2.0, // Start conservative
            attackTime: 15,
            releaseTime: 80,
            lookAheadTime: this.config.intelligentLookahead,
            enableMultiband: true
        };
        this.volumeNormalizer = new VolumeNormalizer_1.VolumeNormalizer(sampleRate, channelCount, baseConfig);
        this.stats = {
            inputLevel: -60,
            outputLevel: -60,
            gainReduction: 0,
            makeupGain: 0,
            compressionRatio: 2.0,
            peakLevel: -60,
            rmsLevel: -60,
            dynamicRange: 40,
            compressionMode: this.config.mode,
            spectralBalance: 50,
            contentType: 'silence',
            adaptationLevel: 0,
            duckingActive: false,
            duckingReduction: 0,
            intelligentGainReduction: 0,
            crossoverFrequencies: [...this.adaptiveCrossovers],
            bandEnergies: [0, 0, 0, 0]
        };
        this.initialize();
    }
    /**
     * Initialize the dynamic range compressor
     */
    initialize() {
        this.initializeSpectralAnalyzer();
        this.initializeContentAnalyzer();
        this.initializeAdaptiveParameters();
        this.initializeProcessingHistory();
        this.initializeAnalysisBuffer();
        this.emit('initialized', this.getStats());
    }
    /**
     * Initialize spectral analysis components
     */
    initializeSpectralAnalyzer() {
        this.spectralAnalyzer = {
            fftSize: 1024,
            fftBuffer: new Float32Array(1024),
            fftInput: new Float32Array(1024),
            fftOutput: new Float32Array(1024),
            hanningWindow: new Float32Array(1024),
            spectralHistory: [],
            spectralHistoryIndex: 0
        };
        // Create Hanning window
        for (let i = 0; i < 1024; i++) {
            this.spectralAnalyzer.hanningWindow[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / 1023);
        }
        // Initialize spectral history (last 10 frames)
        for (let i = 0; i < 10; i++) {
            this.spectralAnalyzer.spectralHistory.push(new Float32Array(512)); // Half of FFT size
        }
    }
    /**
     * Initialize content analyzer
     */
    initializeContentAnalyzer() {
        this.contentAnalyzer = {
            speechProbability: 0,
            musicProbability: 0,
            silenceProbability: 1,
            spectralCentroid: 0,
            spectralRolloff: 0,
            zeroCrossingRate: 0,
            mfccCoefficients: new Float32Array(13)
        };
    }
    /**
     * Initialize adaptive parameters
     */
    initializeAdaptiveParameters() {
        this.adaptiveParams = {
            currentThreshold: this.config.targetLevel + 6, // Start 6dB above target
            currentRatio: 2.0,
            currentAttackTime: 15,
            currentReleaseTime: 80,
            adaptationSpeed: 0.01,
            learningRate: 0.001
        };
    }
    /**
     * Initialize processing history buffers
     */
    initializeProcessingHistory() {
        this.processingHistory = new Float32Array(this.historySize);
        this.gainHistory = new Float32Array(this.historySize);
    }
    /**
     * Initialize analysis buffer
     */
    initializeAnalysisBuffer() {
        this.analysisBuffer = new Float32Array(this.analysisFrameSize);
    }
    /**
     * Process audio buffer through dynamic range compression
     */
    processBuffer(inputBuffer) {
        if (!this.config.enabled) {
            return new Float32Array(inputBuffer);
        }
        // First, collect samples for analysis
        this.collectAnalysisSamples(inputBuffer);
        // Perform content analysis
        this.analyzeContent();
        // Update adaptive parameters based on analysis
        this.updateAdaptiveParameters();
        // Update volume normalizer configuration
        this.updateVolumeNormalizerConfig();
        // Process through enhanced volume normalizer
        const processedBuffer = this.volumeNormalizer.processBuffer(inputBuffer);
        // Apply intelligent post-processing
        const finalBuffer = this.applyIntelligentPostProcessing(processedBuffer, inputBuffer);
        // Update statistics
        this.updateStatistics(inputBuffer, finalBuffer);
        // Update processing history
        this.updateProcessingHistory(inputBuffer, finalBuffer);
        this.emit('processed', this.getStats());
        return finalBuffer;
    }
    /**
     * Collect samples for spectral analysis
     */
    collectAnalysisSamples(buffer) {
        for (let i = 0; i < buffer.length; i++) {
            this.analysisBuffer[this.analysisBufferIndex] = buffer[i];
            this.analysisBufferIndex = (this.analysisBufferIndex + 1) % this.analysisFrameSize;
            // When buffer is full, trigger analysis
            if (this.analysisBufferIndex === 0) {
                this.performSpectralAnalysis();
            }
        }
    }
    /**
     * Perform FFT-based spectral analysis
     */
    performSpectralAnalysis() {
        if (!this.config.spectralAwareness)
            return;
        // Copy analysis buffer and apply window
        for (let i = 0; i < this.analysisFrameSize; i++) {
            if (i < this.spectralAnalyzer.fftSize) {
                this.spectralAnalyzer.fftInput[i] = this.analysisBuffer[i] * this.spectralAnalyzer.hanningWindow[i];
            }
        }
        // Simplified FFT (in real implementation, use a proper FFT library)
        this.performSimplifiedFFT();
        // Store in history
        const spectrum = this.spectralAnalyzer.spectralHistory[this.spectralAnalyzer.spectralHistoryIndex];
        for (let i = 0; i < spectrum.length; i++) {
            spectrum[i] = this.spectralAnalyzer.fftOutput[i];
        }
        this.spectralAnalyzer.spectralHistoryIndex =
            (this.spectralAnalyzer.spectralHistoryIndex + 1) % this.spectralAnalyzer.spectralHistory.length;
        // Calculate spectral features
        this.calculateSpectralFeatures();
    }
    /**
     * Simplified FFT implementation (placeholder for real FFT)
     */
    performSimplifiedFFT() {
        // This is a placeholder - in a real implementation, use a proper FFT library like FFT.js
        // For now, calculate a simplified power spectrum
        const binSize = this.sampleRate / this.spectralAnalyzer.fftSize;
        for (let bin = 0; bin < this.spectralAnalyzer.fftSize / 2; bin++) {
            let real = 0;
            let imag = 0;
            for (let n = 0; n < this.spectralAnalyzer.fftSize; n++) {
                const angle = -2 * Math.PI * bin * n / this.spectralAnalyzer.fftSize;
                real += this.spectralAnalyzer.fftInput[n] * Math.cos(angle);
                imag += this.spectralAnalyzer.fftInput[n] * Math.sin(angle);
            }
            this.spectralAnalyzer.fftOutput[bin] = Math.sqrt(real * real + imag * imag);
        }
    }
    /**
     * Calculate spectral features for content analysis
     */
    calculateSpectralFeatures() {
        const spectrum = this.spectralAnalyzer.fftOutput;
        const binSize = this.sampleRate / this.spectralAnalyzer.fftSize;
        // Calculate spectral centroid
        let weightedSum = 0;
        let magnitudeSum = 0;
        for (let i = 1; i < spectrum.length / 2; i++) {
            const frequency = i * binSize;
            const magnitude = spectrum[i];
            weightedSum += frequency * magnitude;
            magnitudeSum += magnitude;
        }
        this.contentAnalyzer.spectralCentroid = magnitudeSum > 0 ? weightedSum / magnitudeSum : 0;
        // Calculate spectral rolloff (frequency below which 85% of energy is contained)
        let energySum = 0;
        let totalEnergy = magnitudeSum;
        this.contentAnalyzer.spectralRolloff = 0;
        for (let i = 1; i < spectrum.length / 2; i++) {
            energySum += spectrum[i];
            if (energySum >= 0.85 * totalEnergy) {
                this.contentAnalyzer.spectralRolloff = i * binSize;
                break;
            }
        }
        // Calculate band energies for multiband adaptation
        const numBands = 4;
        const bandWidth = (spectrum.length / 2) / numBands;
        for (let band = 0; band < numBands; band++) {
            let bandEnergy = 0;
            const startBin = Math.floor(band * bandWidth);
            const endBin = Math.floor((band + 1) * bandWidth);
            for (let bin = startBin; bin < endBin; bin++) {
                bandEnergy += spectrum[bin] * spectrum[bin];
            }
            this.stats.bandEnergies[band] = this.linearToDb(Math.sqrt(bandEnergy / (endBin - startBin)));
        }
    }
    /**
     * Analyze content type and characteristics
     */
    analyzeContent() {
        if (!this.config.spectralAwareness)
            return;
        // Speech detection based on spectral characteristics
        const speechIndicators = [
            this.contentAnalyzer.spectralCentroid > 500 && this.contentAnalyzer.spectralCentroid < 3000,
            this.contentAnalyzer.spectralRolloff > 2000 && this.contentAnalyzer.spectralRolloff < 8000,
            this.stats.bandEnergies[1] > this.stats.bandEnergies[0] + 3, // Mid frequency dominance
            this.stats.bandEnergies[1] > this.stats.bandEnergies[3] + 3 // Mid over high frequency
        ];
        const speechScore = speechIndicators.filter(Boolean).length / speechIndicators.length;
        this.contentAnalyzer.speechProbability = speechScore;
        // Music detection (broader frequency content, higher energy in extremes)
        const musicIndicators = [
            this.contentAnalyzer.spectralRolloff > 5000,
            this.stats.bandEnergies[0] > -40, // Significant low frequency content
            this.stats.bandEnergies[3] > -30, // Significant high frequency content
            Math.abs(this.stats.bandEnergies[0] - this.stats.bandEnergies[3]) < 15 // Balanced spectrum
        ];
        const musicScore = musicIndicators.filter(Boolean).length / musicIndicators.length;
        this.contentAnalyzer.musicProbability = musicScore;
        // Silence detection
        const averageEnergy = this.stats.bandEnergies.reduce((sum, energy) => sum + energy, 0) / this.stats.bandEnergies.length;
        this.contentAnalyzer.silenceProbability = averageEnergy < -50 ? 1.0 : 0.0;
        // Determine dominant content type
        if (this.contentAnalyzer.silenceProbability > 0.8) {
            this.stats.contentType = 'silence';
        }
        else if (this.contentAnalyzer.speechProbability > this.contentAnalyzer.musicProbability) {
            this.stats.contentType = 'speech';
        }
        else if (this.contentAnalyzer.musicProbability > 0.3) {
            this.stats.contentType = 'music';
        }
        else {
            this.stats.contentType = 'mixed';
        }
        // Calculate spectral balance
        const lowEnergy = this.stats.bandEnergies[0];
        const highEnergy = this.stats.bandEnergies[3];
        this.stats.spectralBalance = Math.max(0, Math.min(100, 50 + (highEnergy - lowEnergy) * 2));
    }
    /**
     * Update adaptive parameters based on content analysis
     */
    updateAdaptiveParameters() {
        if (this.config.mode === 'auto') {
            // Adapt based on content type
            switch (this.stats.contentType) {
                case 'speech':
                    this.adaptForSpeech();
                    break;
                case 'music':
                    this.adaptForMusic();
                    break;
                case 'mixed':
                    this.adaptForMixed();
                    break;
                case 'silence':
                    this.adaptForSilence();
                    break;
            }
        }
        else {
            // Use fixed mode settings
            this.applyFixedModeSettings();
        }
        // Update adaptive crossovers if enabled
        if (this.config.crossoverAdaptation) {
            this.updateAdaptiveCrossovers();
        }
        // Apply learning and smoothing
        this.smoothAdaptiveParameters();
    }
    /**
     * Adapt parameters for speech content
     */
    adaptForSpeech() {
        if (!this.config.voiceOptimization)
            return;
        // Speech-optimized parameters
        const targetRatio = Math.min(4.0, this.config.maxCompressionRatio);
        const targetAttack = 8; // Fast attack for speech transients
        const targetRelease = 60; // Medium release for natural speech flow
        const targetThreshold = this.config.targetLevel + 3; // Closer to target for speech
        this.adaptParameter('currentRatio', targetRatio);
        this.adaptParameter('currentAttackTime', targetAttack);
        this.adaptParameter('currentReleaseTime', targetRelease);
        this.adaptParameter('currentThreshold', targetThreshold);
        this.stats.compressionMode = 'speech-optimized';
    }
    /**
     * Adapt parameters for music content
     */
    adaptForMusic() {
        if (!this.config.musicOptimization)
            return;
        // Music-optimized parameters
        const targetRatio = Math.min(3.0, this.config.maxCompressionRatio);
        const targetAttack = 20; // Slower attack to preserve transients
        const targetRelease = 120; // Longer release for musical flow
        const targetThreshold = this.config.targetLevel + 6; // Higher threshold for music dynamics
        this.adaptParameter('currentRatio', targetRatio);
        this.adaptParameter('currentAttackTime', targetAttack);
        this.adaptParameter('currentReleaseTime', targetRelease);
        this.adaptParameter('currentThreshold', targetThreshold);
        this.stats.compressionMode = 'music-optimized';
    }
    /**
     * Adapt parameters for mixed content
     */
    adaptForMixed() {
        // Balanced parameters for mixed content
        const targetRatio = Math.min(3.5, this.config.maxCompressionRatio);
        const targetAttack = 12;
        const targetRelease = 80;
        const targetThreshold = this.config.targetLevel + 4;
        this.adaptParameter('currentRatio', targetRatio);
        this.adaptParameter('currentAttackTime', targetAttack);
        this.adaptParameter('currentReleaseTime', targetRelease);
        this.adaptParameter('currentThreshold', targetThreshold);
        this.stats.compressionMode = 'mixed-content';
    }
    /**
     * Adapt parameters for silence
     */
    adaptForSilence() {
        // Gentle parameters for silence/noise
        const targetRatio = 1.5;
        const targetAttack = 30;
        const targetRelease = 200;
        const targetThreshold = this.config.targetLevel + 10;
        this.adaptParameter('currentRatio', targetRatio);
        this.adaptParameter('currentAttackTime', targetAttack);
        this.adaptParameter('currentReleaseTime', targetRelease);
        this.adaptParameter('currentThreshold', targetThreshold);
        this.stats.compressionMode = 'silence-gentle';
    }
    /**
     * Apply fixed mode settings
     */
    applyFixedModeSettings() {
        switch (this.config.mode) {
            case 'gentle':
                this.adaptiveParams.currentRatio = 2.0;
                this.adaptiveParams.currentAttackTime = 25;
                this.adaptiveParams.currentReleaseTime = 150;
                this.stats.compressionMode = 'gentle';
                break;
            case 'standard':
                this.adaptiveParams.currentRatio = 3.0;
                this.adaptiveParams.currentAttackTime = 15;
                this.adaptiveParams.currentReleaseTime = 80;
                this.stats.compressionMode = 'standard';
                break;
            case 'aggressive':
                this.adaptiveParams.currentRatio = Math.min(6.0, this.config.maxCompressionRatio);
                this.adaptiveParams.currentAttackTime = 5;
                this.adaptiveParams.currentReleaseTime = 40;
                this.stats.compressionMode = 'aggressive';
                break;
        }
    }
    /**
     * Update adaptive crossover frequencies
     */
    updateAdaptiveCrossovers() {
        this.crossoverUpdateCounter++;
        if (this.crossoverUpdateCounter < this.crossoverUpdateInterval)
            return;
        this.crossoverUpdateCounter = 0;
        // Adapt crossovers based on spectral content
        if (this.stats.contentType === 'speech') {
            // Speech-optimized crossovers (emphasize vocal range)
            this.adaptiveCrossovers[0] = 150; // Lower low-mid split
            this.adaptiveCrossovers[1] = 1000; // Keep mid-high at vocal range
            this.adaptiveCrossovers[2] = 4000; // Higher high split for speech clarity
        }
        else if (this.stats.contentType === 'music') {
            // Music-optimized crossovers
            this.adaptiveCrossovers[0] = 250; // Standard low-mid
            this.adaptiveCrossovers[1] = 2000; // Standard mid-high
            this.adaptiveCrossovers[2] = 6000; // Higher for music content
        }
        this.stats.crossoverFrequencies = [...this.adaptiveCrossovers];
    }
    /**
     * Adapt a parameter smoothly towards a target
     */
    adaptParameter(param, target) {
        const current = this.adaptiveParams[param];
        const rate = this.adaptiveParams.adaptationSpeed;
        this.adaptiveParams[param] = current + (target - current) * rate;
    }
    /**
     * Smooth adaptive parameters to avoid abrupt changes
     */
    smoothAdaptiveParameters() {
        // Gradually increase adaptation level
        this.stats.adaptationLevel = Math.min(100, this.stats.adaptationLevel + 0.1);
    }
    /**
     * Update volume normalizer configuration with adaptive parameters
     */
    updateVolumeNormalizerConfig() {
        const config = {
            enabled: true,
            targetLevel: this.adaptiveParams.currentThreshold,
            compressionRatio: this.adaptiveParams.currentRatio,
            attackTime: this.adaptiveParams.currentAttackTime,
            releaseTime: this.adaptiveParams.currentReleaseTime
        };
        this.volumeNormalizer.updateConfig(config);
        this.stats.compressionRatio = this.adaptiveParams.currentRatio;
    }
    /**
     * Apply intelligent post-processing
     */
    applyIntelligentPostProcessing(processedBuffer, originalBuffer) {
        const output = new Float32Array(processedBuffer);
        // Apply ducking if enabled
        if (this.config.ducking.enabled) {
            this.applyIntelligentDucking(output, originalBuffer);
        }
        // Apply spectral enhancement if needed
        if (this.config.spectralAwareness) {
            this.applySpectralEnhancement(output);
        }
        return output;
    }
    /**
     * Apply intelligent ducking
     */
    applyIntelligentDucking(buffer, originalBuffer) {
        // Calculate input energy for ducking detection
        let energy = 0;
        for (let i = 0; i < originalBuffer.length; i++) {
            energy += originalBuffer[i] * originalBuffer[i];
        }
        energy = this.linearToDb(Math.sqrt(energy / originalBuffer.length));
        // Update ducking detector
        if (energy > this.config.ducking.threshold) {
            this.duckingDetector = 1.0;
        }
        else {
            this.duckingDetector *= 0.999; // Slow decay
        }
        // Calculate ducking gain
        const duckingTarget = this.duckingDetector > 0.1 ? (1.0 - this.config.ducking.ratio) : 1.0;
        const speed = this.config.ducking.speed;
        this.duckingEnvelope = this.duckingEnvelope * (1 - speed) + duckingTarget * speed;
        // Apply ducking
        const duckingGain = this.duckingEnvelope;
        for (let i = 0; i < buffer.length; i++) {
            buffer[i] *= duckingGain;
        }
        this.stats.duckingActive = this.duckingDetector > 0.1;
        this.stats.duckingReduction = this.linearToDb(duckingGain);
    }
    /**
     * Apply spectral enhancement
     */
    applySpectralEnhancement(buffer) {
        // Placeholder for spectral enhancement
        // In a real implementation, this could apply EQ based on content analysis
        // For now, just track that intelligent processing occurred
        this.stats.intelligentGainReduction = this.stats.gainReduction;
    }
    /**
     * Update processing history
     */
    updateProcessingHistory(inputBuffer, outputBuffer) {
        // Calculate RMS for this frame
        let inputRms = 0;
        let outputRms = 0;
        for (let i = 0; i < inputBuffer.length; i++) {
            inputRms += inputBuffer[i] * inputBuffer[i];
            outputRms += outputBuffer[i] * outputBuffer[i];
        }
        inputRms = Math.sqrt(inputRms / inputBuffer.length);
        outputRms = Math.sqrt(outputRms / outputBuffer.length);
        // Store in history
        this.processingHistory[this.historyIndex] = this.linearToDb(inputRms);
        this.gainHistory[this.historyIndex] = this.linearToDb(outputRms / Math.max(inputRms, 1e-10));
        this.historyIndex = (this.historyIndex + 1) % this.historySize;
    }
    /**
     * Update statistics
     */
    updateStatistics(inputBuffer, outputBuffer) {
        // Get base stats from volume normalizer
        const baseStats = this.volumeNormalizer.getStats();
        // Update our extended stats
        this.stats.inputLevel = baseStats.inputLevel;
        this.stats.outputLevel = baseStats.outputLevel;
        this.stats.gainReduction = baseStats.gainReduction;
        this.stats.makeupGain = baseStats.makeupGain;
        this.stats.peakLevel = baseStats.peakLevel;
        this.stats.rmsLevel = baseStats.rmsLevel;
        this.stats.dynamicRange = baseStats.dynamicRange;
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
     * Get current statistics
     */
    getStats() {
        return { ...this.stats };
    }
    /**
     * Update configuration
     */
    updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
        // Reset adaptation if mode changed
        if (newConfig.mode !== undefined) {
            this.stats.adaptationLevel = 0;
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
        this.volumeNormalizer.setEnabled(enabled);
        if (!enabled) {
            // Reset state
            this.duckingEnvelope = 1.0;
            this.duckingDetector = 0;
            this.stats.adaptationLevel = 0;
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
        this.volumeNormalizer.reset();
        this.duckingEnvelope = 1.0;
        this.duckingDetector = 0;
        this.historyIndex = 0;
        this.processingHistory.fill(0);
        this.gainHistory.fill(0);
        this.analysisBufferIndex = 0;
        this.analysisBuffer.fill(0);
        this.crossoverUpdateCounter = 0;
        this.stats.adaptationLevel = 0;
        this.emit('reset');
    }
}
exports.DynamicRangeCompressor = DynamicRangeCompressor;
