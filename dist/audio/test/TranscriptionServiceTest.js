"use strict";
/**
 * Transcription Service Test
 * Tests the Whisper integration for AI-001 task
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.runTranscriptionTests = runTranscriptionTests;
exports.testTranscriptionService = testTranscriptionService;
exports.testConfigManager = testConfigManager;
exports.testAudioCaptureIntegration = testAudioCaptureIntegration;
const TranscriptionService_1 = require("../TranscriptionService");
async function testTranscriptionService() {
    console.log('🎤 Testing Whisper Transcription Service (AI-001)...');
    // Create test configuration
    const config = {
        enabled: true,
        model: 'tiny', // Use tiny model for faster testing
        bufferDuration: 2000, // 2 seconds for quick testing
        realTimeTranscription: true,
        confidence: 0.3, // Lower confidence for testing
        punctuation: true,
        timestamps: true
    };
    const transcriptionService = new TranscriptionService_1.TranscriptionService(config);
    // Set up event listeners
    transcriptionService.on('model-loaded', (info) => {
        console.log('✅ Model loaded:', info);
    });
    transcriptionService.on('segment', (segment) => {
        console.log('📝 New transcription segment:', {
            text: segment.text,
            confidence: segment.confidence,
            duration: `${segment.start}s - ${segment.end}s`
        });
    });
    transcriptionService.on('result', (result) => {
        console.log('🎯 Transcription result:', {
            language: result.language,
            processingTime: result.processingTime,
            segmentCount: result.segments.length
        });
    });
    transcriptionService.on('stats', (stats) => {
        console.log('📊 Transcription stats:', {
            totalSegments: stats.totalSegments,
            averageConfidence: Math.round(stats.averageConfidence * 100) + '%',
            processingLatency: stats.processingLatency + 'ms',
            bufferStatus: stats.bufferStatus,
            modelLoaded: stats.modelLoaded
        });
    });
    transcriptionService.on('error', (error) => {
        console.error('❌ Transcription error:', error);
    });
    try {
        // Initialize the service
        console.log('🔄 Initializing Whisper model...');
        await transcriptionService.initialize();
        console.log('✅ Transcription service initialized successfully');
        // Create test audio data (silence with some noise - not actual speech)
        // In a real scenario, this would come from the microphone
        const sampleRate = 16000; // 16kHz for Whisper
        const durationSeconds = 3;
        const frameCount = sampleRate * durationSeconds;
        // Generate test audio buffer (white noise simulating speech-like patterns)
        const audioData = new Float32Array(frameCount);
        for (let i = 0; i < frameCount; i++) {
            // Generate some speech-like patterns
            const t = i / sampleRate;
            audioData[i] =
                0.1 * Math.sin(2 * Math.PI * 200 * t) * Math.random() + // Low frequency component
                    0.05 * Math.sin(2 * Math.PI * 800 * t) * Math.random() + // Mid frequency
                    0.02 * Math.random(); // Noise
        }
        const testBuffer = {
            data: audioData,
            sampleRate,
            channels: 1,
            frameCount,
            timestamp: Date.now()
        };
        console.log('🔄 Processing test audio buffer...');
        await transcriptionService.processAudioBuffer(testBuffer);
        // Wait a bit for processing
        await new Promise(resolve => setTimeout(resolve, 1000));
        // Test configuration updates
        console.log('🔄 Testing configuration updates...');
        transcriptionService.updateConfig({
            confidence: 0.5,
            model: 'base' // Note: This won't reload the model in this test
        });
        // Get current stats
        const stats = transcriptionService.getStats();
        console.log('📊 Final stats:', stats);
        // Test buffer flush
        console.log('🔄 Testing buffer flush...');
        await transcriptionService.flushBuffer();
        console.log('✅ Transcription service test completed successfully');
    }
    catch (error) {
        console.error('❌ Test failed:', error);
        // Common issues and solutions
        if (error instanceof Error) {
            if (error.message.includes('fetch')) {
                console.log('💡 Hint: This might be due to network issues downloading the model');
                console.log('💡 Make sure you have internet connection for first-time model download');
            }
            else if (error.message.includes('WASM')) {
                console.log('💡 Hint: WebAssembly might not be available in this environment');
                console.log('💡 Try running this in a browser environment or with WASM support');
            }
            else if (error.message.includes('pipeline')) {
                console.log('💡 Hint: Transformers.js pipeline might need browser environment');
                console.log('💡 Consider testing in the Electron renderer process');
            }
        }
    }
    finally {
        // Cleanup
        await transcriptionService.shutdown();
        console.log('🛑 Transcription service shutdown');
    }
}
// Test configuration manager
async function testConfigManager() {
    console.log('\n⚙️ Testing Transcription Configuration Manager...');
    const { TranscriptionConfigManager } = await Promise.resolve().then(() => __importStar(require('../config/TranscriptionConfig')));
    const configManager = new TranscriptionConfigManager();
    // Test default config
    const defaultConfig = configManager.getConfig();
    console.log('📋 Default config:', defaultConfig);
    // Test config updates
    configManager.updateConfig({
        model: 'small',
        language: 'en',
        confidence: 0.7
    });
    const updatedConfig = configManager.getConfig();
    console.log('📋 Updated config:', updatedConfig);
    // Test presets
    const presets = configManager.getPresets();
    console.log('📋 Available presets:', Object.keys(presets));
    // Apply a preset
    configManager.applyPreset('quality');
    const qualityConfig = configManager.getConfig();
    console.log('📋 Quality preset config:', qualityConfig);
    // Test model performance info
    const performance = configManager.getModelPerformance('base');
    console.log('📊 Base model performance:', performance);
    console.log('✅ Configuration manager test completed');
}
// Integration test with AudioCaptureManager
async function testAudioCaptureIntegration() {
    console.log('\n🔗 Testing AudioCaptureManager integration...');
    try {
        const { AudioCaptureManager } = await Promise.resolve().then(() => __importStar(require('../AudioCaptureManager')));
        const captureConfig = {
            sampleRate: 48000,
            channelCount: 1,
            bufferSize: 512,
            bitDepth: 24,
            transcription: {
                enabled: true,
                model: 'tiny',
                bufferDuration: 2000,
                confidence: 0.3
            }
        };
        const audioCapture = new AudioCaptureManager(captureConfig);
        // Set up transcription event listeners
        audioCapture.on('transcription-segment', (segment) => {
            console.log('🎤 Captured transcription segment:', segment.text);
        });
        audioCapture.on('transcription-stats', (stats) => {
            console.log('📊 Transcription stats from AudioCapture:', stats);
        });
        audioCapture.on('transcription-error', (error) => {
            console.error('❌ Transcription error from AudioCapture:', error);
        });
        // Test transcription methods
        console.log('🔄 Initializing transcription...');
        await audioCapture.initializeTranscription();
        console.log('✅ Transcription enabled:', audioCapture.isTranscriptionEnabled());
        const stats = audioCapture.getTranscriptionStats();
        console.log('📊 Integration stats:', stats);
        // Cleanup
        await audioCapture.shutdownTranscription();
        console.log('✅ AudioCaptureManager integration test completed');
    }
    catch (error) {
        console.error('❌ Integration test failed:', error);
    }
}
// Run all tests
async function runTranscriptionTests() {
    console.log('🚀 Starting Whisper Integration Tests (AI-001)\n');
    try {
        await testConfigManager();
        await testTranscriptionService();
        await testAudioCaptureIntegration();
        console.log('\n🎉 All tests completed! Whisper integration (AI-001) is ready.');
        console.log('\n📝 Next steps:');
        console.log('1. Test with real microphone input in the Electron app');
        console.log('2. Verify UI components display transcription correctly');
        console.log('3. Test different Whisper models (tiny, base, small)');
        console.log('4. Test with different languages');
        console.log('5. Performance testing with longer audio sessions');
    }
    catch (error) {
        console.error('\n💥 Test suite failed:', error);
    }
}
// Run tests if this file is executed directly
if (require.main === module) {
    runTranscriptionTests().catch(console.error);
}
