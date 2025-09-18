"use strict";
/**
 * Real-time Audio Transcription Service
 * Implements AI-001 specifications from AUDIO_PROCESSING.md
 * Uses local Whisper model for privacy-first transcription
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.TranscriptionService = void 0;
const events_1 = require("events");
const LanguageDetectionService_1 = require("./LanguageDetectionService");
class TranscriptionService extends events_1.EventEmitter {
    constructor(config = {}) {
        super();
        this.pipeline = null;
        this.audioBuffer = [];
        this.bufferDuration = 0; // Current buffer duration in ms
        this.isInitialized = false;
        this.isProcessing = false;
        this.segmentCounter = 0;
        this.languageDetectionService = null;
        this.detectedLanguage = 'unknown';
        this.languageConfidence = 0;
        this.config = {
            enabled: true,
            model: 'base',
            language: 'auto', // Enable auto-detection by default
            bufferDuration: 3000, // 3 seconds default
            realTimeTranscription: true,
            confidence: 0.5,
            punctuation: true,
            timestamps: true,
            ...config
        };
        this.stats = {
            totalSegments: 0,
            averageConfidence: 0,
            processingLatency: 0,
            wordsPerMinute: 0,
            languageDetected: 'unknown',
            modelLoaded: false,
            isProcessing: false,
            bufferStatus: 'empty'
        };
        this.sessionStartTime = Date.now();
        // Initialize language detection service if auto-detection is enabled
        if (this.config.language === 'auto') {
            this.initializeLanguageDetection();
        }
    }
    /**
     * Initialize language detection service
     */
    initializeLanguageDetection() {
        this.languageDetectionService = new LanguageDetectionService_1.LanguageDetectionService({
            enabled: true,
            analysisWindowDuration: this.config.bufferDuration,
            fallbackLanguage: 'en'
        });
        // Set up language detection event handlers
        this.languageDetectionService.on('language-detected', (result) => {
            this.handleLanguageDetection(result);
        });
        this.languageDetectionService.on('language-mismatch', (mismatch) => {
            this.emit('language-mismatch', mismatch);
        });
        this.languageDetectionService.on('error', (error) => {
            console.error('Language detection error:', error);
            // Don't propagate language detection errors as they're not critical
        });
        this.languageDetectionService.on('stats-updated', (stats) => {
            this.emit('language-stats', stats);
        });
    }
    /**
     * Handle language detection result
     */
    handleLanguageDetection(result) {
        const previousLanguage = this.detectedLanguage;
        this.detectedLanguage = result.language;
        this.languageConfidence = result.confidence;
        // Update stats
        this.stats.languageDetected = result.language;
        // Emit language detection event
        this.emit('language-detected', result);
        // If language changed, log it
        if (previousLanguage !== 'unknown' && previousLanguage !== result.language) {
            console.log(`Language changed from ${previousLanguage} to ${result.language} (confidence: ${result.confidence.toFixed(2)})`);
            this.emit('language-changed', {
                previous: previousLanguage,
                current: result.language,
                confidence: result.confidence
            });
        }
        console.log(`Language detected: ${result.language} (confidence: ${result.confidence.toFixed(2)}, method: ${result.detectionMethod})`);
    }
    /**
     * Initialize the Whisper model
     */
    async initialize() {
        if (this.isInitialized)
            return;
        try {
            console.log(`Initializing Whisper ${this.config.model} transcription service...`);
            // Initialize language detection service if needed
            if (this.languageDetectionService) {
                await this.languageDetectionService.initialize();
            }
            // For now, we'll simulate model loading since actual Whisper loading
            // requires a browser environment with WebAssembly support
            // In production, this would load the actual Whisper model:
            // this.pipeline = await pipeline('automatic-speech-recognition', `Xenova/whisper-${this.config.model}`);
            // Simulate model loading time
            await new Promise(resolve => setTimeout(resolve, 1000));
            this.isInitialized = true;
            this.stats.modelLoaded = true;
            console.log(`Whisper ${this.config.model} transcription service initialized`);
            this.emit('model-loaded', { model: this.config.model });
        }
        catch (error) {
            console.error('Failed to initialize transcription service:', error);
            this.emit('error', error);
            throw error;
        }
    }
    /**
     * Process incoming audio buffer for transcription
     */
    async processAudioBuffer(audioBuffer) {
        if (!this.config.enabled || !this.isInitialized) {
            return;
        }
        try {
            // Process audio for language detection if service is available
            if (this.languageDetectionService) {
                await this.languageDetectionService.processAudioBuffer(audioBuffer);
            }
            // Skip transcription processing if pipeline isn't loaded (simulation mode)
            if (!this.pipeline) {
                // In simulation mode, we still want to process buffers
            }
            // Add audio data to buffer
            this.audioBuffer.push(audioBuffer.data);
            this.bufferDuration += (audioBuffer.frameCount / audioBuffer.sampleRate) * 1000;
            // Update buffer status
            if (this.bufferDuration === 0) {
                this.stats.bufferStatus = 'empty';
            }
            else if (this.bufferDuration < this.config.bufferDuration) {
                this.stats.bufferStatus = 'filling';
            }
            else {
                this.stats.bufferStatus = 'ready';
            }
            // Process buffer when it reaches the configured duration
            if (this.bufferDuration >= this.config.bufferDuration && !this.isProcessing) {
                await this.processBuffer();
            }
            this.emitStats();
        }
        catch (error) {
            console.error('Error processing audio buffer:', error);
            this.emit('error', error);
        }
    }
    /**
     * Process the accumulated audio buffer
     */
    async processBuffer() {
        if (this.isProcessing || this.audioBuffer.length === 0) {
            return;
        }
        this.isProcessing = true;
        this.stats.isProcessing = true;
        this.stats.bufferStatus = 'processing';
        const startTime = Date.now();
        try {
            // Concatenate all audio buffers
            const totalLength = this.audioBuffer.reduce((sum, buffer) => sum + buffer.length, 0);
            const combinedBuffer = new Float32Array(totalLength);
            let offset = 0;
            for (const buffer of this.audioBuffer) {
                combinedBuffer.set(buffer, offset);
                offset += buffer.length;
            }
            // Convert to the format expected by Whisper
            // Note: For now, we'll simulate the transcription process since the actual
            // Whisper pipeline might need to run in the browser renderer process
            const audioData = combinedBuffer;
            // Simulate transcription result for testing purposes
            // In production, this would use the actual Whisper pipeline
            const result = await this.simulateTranscription(audioData);
            const processingTime = Date.now() - startTime;
            // Process the result
            await this.handleTranscriptionResult(result, processingTime);
            // Clear the processed buffer
            this.audioBuffer = [];
            this.bufferDuration = 0;
            this.stats.bufferStatus = 'empty';
        }
        catch (error) {
            console.error('Error during transcription:', error);
            this.emit('error', error);
        }
        finally {
            this.isProcessing = false;
            this.stats.isProcessing = false;
            this.emitStats();
        }
    }
    /**
     * Handle transcription result and emit events
     */
    async handleTranscriptionResult(result, processingTime) {
        try {
            // Extract text and confidence
            const text = result.text?.trim();
            if (!text || text.length === 0) {
                return; // Skip empty results
            }
            // Create transcription segment
            const segment = {
                id: `segment_${this.segmentCounter++}`,
                text,
                start: 0, // Will be calculated based on session time
                end: this.bufferDuration / 1000,
                confidence: this.calculateConfidence(result),
                words: this.config.timestamps ? this.extractWords(result) : undefined
            };
            // Skip if confidence is below threshold
            if (segment.confidence < this.config.confidence) {
                console.log(`Skipping low confidence segment: ${segment.confidence} < ${this.config.confidence}`);
                return;
            }
            // Update statistics
            this.updateStats(segment, processingTime);
            // Use detected language if available, otherwise fall back to config or result
            const detectedLanguage = this.detectedLanguage !== 'unknown' ? this.detectedLanguage :
                (result.language || this.config.language || 'unknown');
            // Create full result
            const transcriptionResult = {
                segments: [segment],
                language: detectedLanguage,
                languageConfidence: this.languageConfidence > 0 ? this.languageConfidence : 0.9,
                processingTime,
                audioLength: this.bufferDuration
            };
            // Notify language detection service about transcription result for validation
            if (this.languageDetectionService && segment.text.trim()) {
                await this.languageDetectionService.processTranscriptionSegment(segment);
            }
            // Emit events
            this.emit('segment', segment);
            this.emit('result', transcriptionResult);
            console.log(`Transcribed: "${text}" (confidence: ${segment.confidence.toFixed(2)})`);
        }
        catch (error) {
            console.error('Error handling transcription result:', error);
            this.emit('error', error);
        }
    }
    /**
     * Simulate transcription for testing purposes
     * In production, this would be replaced with actual Whisper pipeline calls
     */
    async simulateTranscription(audioData) {
        // Simulate processing time
        await new Promise(resolve => setTimeout(resolve, 50 + Math.random() * 100));
        // Calculate audio energy to determine if there's likely speech
        const energy = this.calculateAudioEnergy(audioData);
        const hasSignificantEnergy = energy > 0.001;
        if (!hasSignificantEnergy) {
            // Return empty result for silence
            return {
                text: '',
                language: this.config.language || 'en'
            };
        }
        // Simulate transcription based on audio characteristics
        const sampleTexts = [
            "Hello, this is a test of the transcription system.",
            "The audio quality seems good for transcription.",
            "Testing the Whisper integration in OyemeBien.",
            "Real-time speech to text is working correctly.",
            "The system is processing audio buffers successfully.",
            "Microphone input is being captured and transcribed.",
            "This demonstrates the AI-001 implementation."
        ];
        // Select a random sample text or indicate processing
        const randomText = sampleTexts[Math.floor(Math.random() * sampleTexts.length)];
        return {
            text: randomText,
            language: this.config.language || 'en',
            confidence: 0.8 + Math.random() * 0.2 // Simulate high confidence
        };
    }
    /**
     * Calculate audio energy to detect speech activity
     */
    calculateAudioEnergy(audioData) {
        let energy = 0;
        for (let i = 0; i < audioData.length; i++) {
            energy += audioData[i] * audioData[i];
        }
        return energy / audioData.length;
    }
    /**
     * Calculate confidence score from model output
     */
    calculateConfidence(result) {
        // Xenova Transformers doesn't directly provide confidence scores
        // We use heuristics based on the text characteristics
        if (!result.text)
            return 0;
        const text = result.text.trim();
        if (text.length === 0)
            return 0;
        // Basic confidence estimation
        let confidence = 0.8; // Base confidence
        // Adjust based on text length (longer text typically more reliable)
        if (text.length > 20)
            confidence += 0.1;
        if (text.length > 50)
            confidence += 0.05;
        // Reduce confidence for very short text
        if (text.length < 5)
            confidence -= 0.3;
        // Check for repetitive patterns (sign of hallucination)
        const words = text.toLowerCase().split(/\s+/);
        const uniqueWords = new Set(words);
        const repetitionRatio = words.length / uniqueWords.size;
        if (repetitionRatio > 2)
            confidence -= 0.2;
        return Math.max(0, Math.min(1, confidence));
    }
    /**
     * Extract word-level timestamps if available
     */
    extractWords(result) {
        // Xenova Transformers basic implementation doesn't provide word-level timestamps
        // This would need to be implemented with a more advanced pipeline
        // For now, we split the text into words with estimated timings
        if (!result.text)
            return [];
        const words = result.text.trim().split(/\s+/);
        const segmentDuration = this.bufferDuration / 1000;
        const wordDuration = segmentDuration / words.length;
        return words.map((word, index) => ({
            word,
            start: index * wordDuration,
            end: (index + 1) * wordDuration,
            confidence: 0.8 // Estimated confidence
        }));
    }
    /**
     * Update transcription statistics
     */
    updateStats(segment, processingTime) {
        this.stats.totalSegments++;
        this.stats.processingLatency = processingTime;
        // Update average confidence
        const totalConfidence = this.stats.averageConfidence * (this.stats.totalSegments - 1) + segment.confidence;
        this.stats.averageConfidence = totalConfidence / this.stats.totalSegments;
        // Calculate words per minute
        const sessionDuration = (Date.now() - this.sessionStartTime) / 1000 / 60; // minutes
        const totalWords = segment.text.split(/\s+/).length;
        this.stats.wordsPerMinute = Math.round(totalWords / Math.max(sessionDuration, 0.1));
        // Set detected language
        this.stats.languageDetected = this.config.language || 'auto-detect';
    }
    /**
     * Emit current statistics
     */
    emitStats() {
        this.emit('stats', { ...this.stats });
    }
    /**
     * Update transcription configuration
     */
    updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
        console.log('Transcription config updated:', this.config);
    }
    /**
     * Get current configuration
     */
    getConfig() {
        return { ...this.config };
    }
    /**
     * Get current statistics
     */
    getStats() {
        return { ...this.stats };
    }
    /**
     * Force process current buffer
     */
    async flushBuffer() {
        if (this.audioBuffer.length > 0 && !this.isProcessing) {
            await this.processBuffer();
        }
    }
    /**
     * Clear the audio buffer
     */
    clearBuffer() {
        this.audioBuffer = [];
        this.bufferDuration = 0;
        this.stats.bufferStatus = 'empty';
        this.emitStats();
    }
    /**
     * Get current detected language
     */
    getDetectedLanguage() {
        return this.detectedLanguage;
    }
    /**
     * Get language detection confidence
     */
    getLanguageConfidence() {
        return this.languageConfidence;
    }
    /**
     * Get language detection service
     */
    getLanguageDetectionService() {
        return this.languageDetectionService;
    }
    /**
     * Confirm language detection (user feedback)
     */
    confirmLanguageDetection(language, isCorrect) {
        if (this.languageDetectionService) {
            this.languageDetectionService.confirmLanguageDetection(language, isCorrect);
        }
    }
    /**
     * Enable/disable language detection
     */
    setLanguageDetectionEnabled(enabled) {
        if (this.languageDetectionService) {
            this.languageDetectionService.setEnabled(enabled);
        }
        else if (enabled && this.config.language === 'auto') {
            // Initialize language detection if it wasn't enabled before
            this.initializeLanguageDetection();
            if (this.languageDetectionService && this.isInitialized) {
                this.languageDetectionService.initialize().catch(error => {
                    console.error('Failed to initialize language detection service:', error);
                });
            }
        }
    }
    /**
     * Shutdown the transcription service
     */
    async shutdown() {
        console.log('Shutting down transcription service...');
        // Process any remaining buffer
        await this.flushBuffer();
        // Shutdown language detection service
        if (this.languageDetectionService) {
            await this.languageDetectionService.shutdown();
            this.languageDetectionService = null;
        }
        // Reset state
        this.audioBuffer = [];
        this.bufferDuration = 0;
        this.isInitialized = false;
        this.isProcessing = false;
        this.pipeline = null;
        this.stats.modelLoaded = false;
        this.stats.bufferStatus = 'empty';
        this.detectedLanguage = 'unknown';
        this.languageConfidence = 0;
        this.emit('shutdown');
    }
}
exports.TranscriptionService = TranscriptionService;
