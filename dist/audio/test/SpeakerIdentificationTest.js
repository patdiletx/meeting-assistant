"use strict";
/**
 * Speaker Identification Service Test (AI-003)
 * Tests the multi-speaker detection and labeling functionality
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.SpeakerIdentificationTest = void 0;
exports.runSpeakerIdentificationTests = runSpeakerIdentificationTests;
const SpeakerIdentificationService_1 = require("../SpeakerIdentificationService");
class SpeakerIdentificationTest {
    constructor() {
        this.testResults = [];
        const config = {
            enabled: true,
            minSegmentDuration: 500,
            speakerSimilarityThreshold: 0.75,
            newSpeakerThreshold: 0.6,
            maxSpeakers: 5,
            voiceProfileUpdateRate: 0.1,
            confidenceThreshold: 0.5,
            speakerMemoryDuration: 60000, // 1 minute for testing
            enableVoiceActivityDetection: true,
            adaptiveThresholds: true
        };
        this.service = new SpeakerIdentificationService_1.SpeakerIdentificationService(config);
    }
    /**
     * Run all speaker identification tests
     */
    async runAllTests() {
        console.log('🎙️ Starting Speaker Identification Tests (AI-003)...\n');
        try {
            await this.service.initialize();
            console.log('✅ Service initialized successfully');
            await this.testBasicSpeakerDetection();
            await this.testMultipleSpeakers();
            await this.testSpeakerProfileUpdates();
            await this.testTranscriptionIntegration();
            await this.testSpeakerMemoryCleanup();
            await this.testConfiguration();
            await this.testStatistics();
            await this.service.shutdown();
            console.log('✅ Service shutdown successfully');
        }
        catch (error) {
            console.error('❌ Test initialization failed:', error);
            this.testResults.push({
                test: 'Service Initialization',
                passed: false,
                message: `Failed to initialize: ${error}`
            });
        }
        this.printTestResults();
    }
    /**
     * Test basic speaker detection functionality
     */
    async testBasicSpeakerDetection() {
        console.log('Testing basic speaker detection...');
        try {
            // Create test audio buffer with voice characteristics
            const audioBuffer = this.createTestAudioBuffer(150, 1000); // Male voice characteristics
            // Process audio buffer
            await this.service.processAudioBuffer(audioBuffer);
            // Wait a bit for processing
            await this.delay(100);
            // Check if speaker was detected
            const profiles = this.service.getSpeakerProfiles();
            const segments = this.service.getSpeakerSegments();
            if (profiles.length === 1 && segments.length >= 1) {
                this.testResults.push({
                    test: 'Basic Speaker Detection',
                    passed: true,
                    message: `Successfully detected 1 speaker with ${segments.length} segments`
                });
                console.log('✅ Basic speaker detection passed');
            }
            else {
                this.testResults.push({
                    test: 'Basic Speaker Detection',
                    passed: false,
                    message: `Expected 1 speaker, got ${profiles.length}. Expected >= 1 segment, got ${segments.length}`
                });
                console.log('❌ Basic speaker detection failed');
            }
        }
        catch (error) {
            this.testResults.push({
                test: 'Basic Speaker Detection',
                passed: false,
                message: `Error: ${error}`
            });
            console.log('❌ Basic speaker detection error:', error);
        }
    }
    /**
     * Test multiple speaker detection
     */
    async testMultipleSpeakers() {
        console.log('Testing multiple speaker detection...');
        try {
            // Clear existing speakers
            this.service.clearSpeakers();
            // Create audio buffers for different speakers
            const speaker1Buffer = this.createTestAudioBuffer(150, 1000); // Male voice
            const speaker2Buffer = this.createTestAudioBuffer(250, 1500); // Female voice
            const speaker3Buffer = this.createTestAudioBuffer(180, 1200); // Different male voice
            // Process each speaker with some delay
            await this.service.processAudioBuffer(speaker1Buffer);
            await this.delay(100);
            await this.service.processAudioBuffer(speaker2Buffer);
            await this.delay(100);
            await this.service.processAudioBuffer(speaker3Buffer);
            await this.delay(100);
            // Return to first speaker to test recognition
            await this.service.processAudioBuffer(speaker1Buffer);
            await this.delay(100);
            const profiles = this.service.getSpeakerProfiles();
            const segments = this.service.getSpeakerSegments();
            if (profiles.length === 3 && segments.length >= 4) {
                this.testResults.push({
                    test: 'Multiple Speaker Detection',
                    passed: true,
                    message: `Successfully detected 3 speakers with ${segments.length} segments`
                });
                console.log('✅ Multiple speaker detection passed');
            }
            else {
                this.testResults.push({
                    test: 'Multiple Speaker Detection',
                    passed: false,
                    message: `Expected 3 speakers, got ${profiles.length}. Expected >= 4 segments, got ${segments.length}`
                });
                console.log('❌ Multiple speaker detection failed');
            }
        }
        catch (error) {
            this.testResults.push({
                test: 'Multiple Speaker Detection',
                passed: false,
                message: `Error: ${error}`
            });
            console.log('❌ Multiple speaker detection error:', error);
        }
    }
    /**
     * Test speaker profile updates
     */
    async testSpeakerProfileUpdates() {
        console.log('Testing speaker profile updates...');
        try {
            const profiles = this.service.getSpeakerProfiles();
            if (profiles.length === 0) {
                // Create a speaker first
                const audioBuffer = this.createTestAudioBuffer(150, 1000);
                await this.service.processAudioBuffer(audioBuffer);
                await this.delay(100);
            }
            const profilesBefore = this.service.getSpeakerProfiles();
            const initialSegmentCount = profilesBefore[0]?.segmentCount || 0;
            // Process more audio for the same speaker
            const audioBuffer = this.createTestAudioBuffer(155, 1050); // Similar characteristics
            await this.service.processAudioBuffer(audioBuffer);
            await this.delay(100);
            const profilesAfter = this.service.getSpeakerProfiles();
            const finalSegmentCount = profilesAfter[0]?.segmentCount || 0;
            if (finalSegmentCount > initialSegmentCount) {
                this.testResults.push({
                    test: 'Speaker Profile Updates',
                    passed: true,
                    message: `Profile updated: segment count increased from ${initialSegmentCount} to ${finalSegmentCount}`
                });
                console.log('✅ Speaker profile updates passed');
            }
            else {
                this.testResults.push({
                    test: 'Speaker Profile Updates',
                    passed: false,
                    message: `Profile not updated: segment count remained ${finalSegmentCount}`
                });
                console.log('❌ Speaker profile updates failed');
            }
        }
        catch (error) {
            this.testResults.push({
                test: 'Speaker Profile Updates',
                passed: false,
                message: `Error: ${error}`
            });
            console.log('❌ Speaker profile updates error:', error);
        }
    }
    /**
     * Test transcription integration
     */
    async testTranscriptionIntegration() {
        console.log('Testing transcription integration...');
        try {
            // Create a mock transcription segment
            const transcriptionSegment = {
                id: 'test_segment_1',
                text: 'Hello, this is a test transcription',
                start: 1.0,
                end: 3.0,
                confidence: 0.9
            };
            // Process transcription segment
            const result = await this.service.processTranscriptionSegment(transcriptionSegment);
            if (result) {
                this.testResults.push({
                    test: 'Transcription Integration',
                    passed: true,
                    message: `Successfully matched transcription with speaker ${result.speakerId}`
                });
                console.log('✅ Transcription integration passed');
            }
            else {
                this.testResults.push({
                    test: 'Transcription Integration',
                    passed: false,
                    message: 'No speaker segment found for transcription'
                });
                console.log('❌ Transcription integration failed');
            }
        }
        catch (error) {
            this.testResults.push({
                test: 'Transcription Integration',
                passed: false,
                message: `Error: ${error}`
            });
            console.log('❌ Transcription integration error:', error);
        }
    }
    /**
     * Test speaker memory cleanup
     */
    async testSpeakerMemoryCleanup() {
        console.log('Testing speaker memory cleanup...');
        try {
            // Get initial speaker count
            const initialProfiles = this.service.getSpeakerProfiles();
            const initialCount = initialProfiles.length;
            // Clear speakers to test cleanup
            this.service.clearSpeakers();
            await this.delay(100);
            const clearedProfiles = this.service.getSpeakerProfiles();
            const clearedCount = clearedProfiles.length;
            if (clearedCount === 0 && initialCount > 0) {
                this.testResults.push({
                    test: 'Speaker Memory Cleanup',
                    passed: true,
                    message: `Successfully cleared ${initialCount} speakers`
                });
                console.log('✅ Speaker memory cleanup passed');
            }
            else {
                this.testResults.push({
                    test: 'Speaker Memory Cleanup',
                    passed: false,
                    message: `Failed to clear speakers: ${initialCount} -> ${clearedCount}`
                });
                console.log('❌ Speaker memory cleanup failed');
            }
        }
        catch (error) {
            this.testResults.push({
                test: 'Speaker Memory Cleanup',
                passed: false,
                message: `Error: ${error}`
            });
            console.log('❌ Speaker memory cleanup error:', error);
        }
    }
    /**
     * Test configuration updates
     */
    async testConfiguration() {
        console.log('Testing configuration updates...');
        try {
            const originalConfig = this.service.getConfig();
            const originalThreshold = originalConfig.speakerSimilarityThreshold;
            // Update configuration
            this.service.updateConfig({
                speakerSimilarityThreshold: 0.8
            });
            const updatedConfig = this.service.getConfig();
            const updatedThreshold = updatedConfig.speakerSimilarityThreshold;
            if (updatedThreshold === 0.8 && originalThreshold !== 0.8) {
                this.testResults.push({
                    test: 'Configuration Updates',
                    passed: true,
                    message: `Successfully updated threshold from ${originalThreshold} to ${updatedThreshold}`
                });
                console.log('✅ Configuration updates passed');
            }
            else {
                this.testResults.push({
                    test: 'Configuration Updates',
                    passed: false,
                    message: `Failed to update configuration: ${originalThreshold} -> ${updatedThreshold}`
                });
                console.log('❌ Configuration updates failed');
            }
        }
        catch (error) {
            this.testResults.push({
                test: 'Configuration Updates',
                passed: false,
                message: `Error: ${error}`
            });
            console.log('❌ Configuration updates error:', error);
        }
    }
    /**
     * Test statistics collection
     */
    async testStatistics() {
        console.log('Testing statistics collection...');
        try {
            // Process some audio to generate stats
            const audioBuffer = this.createTestAudioBuffer(150, 1000);
            await this.service.processAudioBuffer(audioBuffer);
            await this.delay(100);
            const stats = this.service.getStats();
            const hasValidStats = (typeof stats.totalSpeakers === 'number' &&
                typeof stats.activeSpeakers === 'number' &&
                typeof stats.segmentsProcessed === 'number' &&
                typeof stats.averageConfidence === 'number' &&
                typeof stats.processingLatency === 'number');
            if (hasValidStats && stats.segmentsProcessed > 0) {
                this.testResults.push({
                    test: 'Statistics Collection',
                    passed: true,
                    message: `Stats collected: ${stats.segmentsProcessed} segments, ${stats.totalSpeakers} speakers`
                });
                console.log('✅ Statistics collection passed');
            }
            else {
                this.testResults.push({
                    test: 'Statistics Collection',
                    passed: false,
                    message: `Invalid stats: segments=${stats.segmentsProcessed}, speakers=${stats.totalSpeakers}`
                });
                console.log('❌ Statistics collection failed');
            }
        }
        catch (error) {
            this.testResults.push({
                test: 'Statistics Collection',
                passed: false,
                message: `Error: ${error}`
            });
            console.log('❌ Statistics collection error:', error);
        }
    }
    /**
     * Create test audio buffer with simulated voice characteristics
     */
    createTestAudioBuffer(fundamentalFreq, duration) {
        const sampleRate = 44100;
        const frameCount = Math.floor(sampleRate * duration / 1000);
        const data = new Float32Array(frameCount);
        // Generate synthetic audio with fundamental frequency
        for (let i = 0; i < frameCount; i++) {
            const t = i / sampleRate;
            // Fundamental frequency
            let sample = 0.3 * Math.sin(2 * Math.PI * fundamentalFreq * t);
            // Add harmonics to simulate voice characteristics
            sample += 0.2 * Math.sin(2 * Math.PI * fundamentalFreq * 2 * t);
            sample += 0.1 * Math.sin(2 * Math.PI * fundamentalFreq * 3 * t);
            sample += 0.05 * Math.sin(2 * Math.PI * fundamentalFreq * 4 * t);
            // Add some noise to make it more realistic
            sample += 0.01 * (Math.random() - 0.5);
            // Apply envelope to avoid clicks
            const envelope = Math.min(1, Math.min(t * 10, (duration / 1000 - t) * 10));
            data[i] = sample * envelope;
        }
        return {
            data,
            sampleRate,
            channels: 1,
            frameCount,
            timestamp: Date.now()
        };
    }
    /**
     * Utility function to delay execution
     */
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    /**
     * Print test results summary
     */
    printTestResults() {
        console.log('\n' + '='.repeat(60));
        console.log('🎙️ SPEAKER IDENTIFICATION TEST RESULTS (AI-003)');
        console.log('='.repeat(60));
        const passed = this.testResults.filter(r => r.passed).length;
        const total = this.testResults.length;
        this.testResults.forEach(result => {
            const icon = result.passed ? '✅' : '❌';
            console.log(`${icon} ${result.test}: ${result.message}`);
        });
        console.log('\n' + '-'.repeat(60));
        console.log(`Total: ${passed}/${total} tests passed`);
        if (passed === total) {
            console.log('🎉 All Speaker Identification tests passed! AI-003 implementation is working correctly.');
        }
        else {
            console.log(`⚠️  ${total - passed} test(s) failed. Please review the implementation.`);
        }
        console.log('='.repeat(60) + '\n');
    }
    /**
     * Get test results for external consumption
     */
    getTestResults() {
        return [...this.testResults];
    }
}
exports.SpeakerIdentificationTest = SpeakerIdentificationTest;
// Export for standalone testing
async function runSpeakerIdentificationTests() {
    const test = new SpeakerIdentificationTest();
    await test.runAllTests();
}
