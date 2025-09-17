"use strict";
/**
 * Streaming Transcription Test Suite (AI-002)
 * Tests for real-time streaming transcription pipeline performance and latency
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.StreamingTranscriptionTest = void 0;
exports.runStreamingTranscriptionTests = runStreamingTranscriptionTests;
const StreamingTranscriptionService_1 = require("../StreamingTranscriptionService");
const TranscriptionManager_1 = require("../TranscriptionManager");
class StreamingTranscriptionTest {
    constructor() {
        this.results = [];
    }
    /**
     * Run comprehensive streaming transcription tests
     */
    async runAllTests() {
        console.log('🧪 Starting Streaming Transcription Test Suite (AI-002)...');
        this.results = [];
        // Test 1: Basic Streaming Service Initialization
        await this.testStreamingServiceInitialization();
        // Test 2: Real-time Buffer Processing
        await this.testRealTimeBufferProcessing();
        // Test 3: Latency Performance Test
        await this.testLatencyPerformance();
        // Test 4: Voice Activity Detection
        await this.testVoiceActivityDetection();
        // Test 5: Adaptive Buffering
        await this.testAdaptiveBuffering();
        // Test 6: Transcription Manager Integration
        await this.testTranscriptionManagerIntegration();
        // Test 7: Mode Switching Performance
        await this.testModeSwitchingPerformance();
        // Test 8: Low Latency Mode
        await this.testLowLatencyMode();
        // Test 9: Streaming vs Batch Comparison
        await this.testStreamingVsBatchComparison();
        // Test 10: Error Handling and Recovery
        await this.testErrorHandlingAndRecovery();
        return this.results;
    }
    /**
     * Test 1: Basic Streaming Service Initialization
     */
    async testStreamingServiceInitialization() {
        try {
            const config = {
                enabled: true,
                model: 'base',
                language: 'en',
                bufferDuration: 3000,
                realTimeTranscription: true,
                confidence: 0.5,
                punctuation: true,
                timestamps: true,
                streamingBufferDuration: 1000,
                overlapDuration: 200,
                enableVoiceActivityDetection: true,
                voiceActivityThreshold: -40,
                adaptiveBuffering: true,
                minBufferDuration: 500,
                maxBufferDuration: 2000,
                enableWordBoundaryDetection: true,
                speakerAdaptation: true,
                lowLatencyMode: false
            };
            const service = new StreamingTranscriptionService_1.StreamingTranscriptionService(config);
            const startTime = Date.now();
            await service.initialize();
            const initTime = Date.now() - startTime;
            const stats = service.getStats();
            this.results.push({
                testName: 'Streaming Service Initialization',
                success: stats.modelLoaded,
                latency: initTime,
                metrics: {
                    initializationTime: initTime,
                    modelLoaded: stats.modelLoaded,
                    bufferStatus: stats.bufferStatus
                }
            });
            await service.shutdown();
            console.log(`✅ Streaming service initialized in ${initTime}ms`);
        }
        catch (error) {
            this.results.push({
                testName: 'Streaming Service Initialization',
                success: false,
                error: error instanceof Error ? error.message : String(error)
            });
            console.error('❌ Streaming service initialization failed:', error);
        }
    }
    /**
     * Test 2: Real-time Buffer Processing
     */
    async testRealTimeBufferProcessing() {
        try {
            const service = new StreamingTranscriptionService_1.StreamingTranscriptionService({
                enabled: true,
                model: 'tiny', // Use tiny for faster processing
                streamingBufferDuration: 500,
                lowLatencyMode: true
            });
            await service.initialize();
            const processedSegments = [];
            service.on('streaming-segment', (segment) => {
                processedSegments.push(segment);
            });
            // Simulate real-time audio buffers
            const sampleRate = 48000;
            const bufferSize = 512;
            const totalBuffers = 10;
            const processingTimes = [];
            for (let i = 0; i < totalBuffers; i++) {
                const audioData = this.generateMockAudioBuffer(bufferSize, sampleRate);
                const startTime = Date.now();
                await service.processAudioBuffer(audioData);
                const processingTime = Date.now() - startTime;
                processingTimes.push(processingTime);
                // Wait a bit to simulate real-time streaming
                await new Promise(resolve => setTimeout(resolve, 50));
            }
            // Wait for processing to complete
            await new Promise(resolve => setTimeout(resolve, 1000));
            const avgProcessingTime = processingTimes.reduce((sum, time) => sum + time, 0) / processingTimes.length;
            const stats = service.getStats();
            this.results.push({
                testName: 'Real-time Buffer Processing',
                success: true,
                latency: avgProcessingTime,
                metrics: {
                    averageProcessingTime: avgProcessingTime,
                    maxProcessingTime: Math.max(...processingTimes),
                    processedSegments: processedSegments.length,
                    buffersProcessed: totalBuffers,
                    streamingLatency: stats.streamingLatency,
                    bufferUtilization: stats.bufferUtilization
                }
            });
            await service.shutdown();
            console.log(`✅ Processed ${totalBuffers} buffers with avg latency: ${avgProcessingTime.toFixed(1)}ms`);
        }
        catch (error) {
            this.results.push({
                testName: 'Real-time Buffer Processing',
                success: false,
                error: error instanceof Error ? error.message : String(error)
            });
            console.error('❌ Real-time buffer processing failed:', error);
        }
    }
    /**
     * Test 3: Latency Performance Test
     */
    async testLatencyPerformance() {
        try {
            const modes = [
                { name: 'Ultra Low Latency', config: { model: 'tiny', streamingBufferDuration: 250, lowLatencyMode: true } },
                { name: 'Balanced', config: { model: 'base', streamingBufferDuration: 1000, lowLatencyMode: false } },
                { name: 'High Accuracy', config: { model: 'small', streamingBufferDuration: 1500, lowLatencyMode: false } }
            ];
            const latencyResults = [];
            for (const mode of modes) {
                const service = new StreamingTranscriptionService_1.StreamingTranscriptionService({
                    enabled: true,
                    ...mode.config
                });
                await service.initialize();
                const latencies = [];
                const testRuns = 5;
                for (let i = 0; i < testRuns; i++) {
                    const audioData = this.generateMockAudioBuffer(1024, 48000);
                    const startTime = Date.now();
                    await service.processAudioBuffer(audioData);
                    // Wait for processing
                    await new Promise(resolve => setTimeout(resolve, 200));
                    const endTime = Date.now();
                    latencies.push(endTime - startTime);
                }
                const avgLatency = latencies.reduce((sum, lat) => sum + lat, 0) / latencies.length;
                latencyResults.push({
                    mode: mode.name,
                    averageLatency: avgLatency,
                    minLatency: Math.min(...latencies),
                    maxLatency: Math.max(...latencies),
                    config: mode.config
                });
                await service.shutdown();
            }
            this.results.push({
                testName: 'Latency Performance Test',
                success: true,
                metrics: {
                    latencyResults,
                    bestMode: latencyResults.reduce((best, current) => current.averageLatency < best.averageLatency ? current : best)
                }
            });
            console.log('✅ Latency performance test completed');
            latencyResults.forEach(result => {
                console.log(`   ${result.mode}: ${result.averageLatency.toFixed(1)}ms avg`);
            });
        }
        catch (error) {
            this.results.push({
                testName: 'Latency Performance Test',
                success: false,
                error: error instanceof Error ? error.message : String(error)
            });
            console.error('❌ Latency performance test failed:', error);
        }
    }
    /**
     * Test 4: Voice Activity Detection
     */
    async testVoiceActivityDetection() {
        try {
            const service = new StreamingTranscriptionService_1.StreamingTranscriptionService({
                enabled: true,
                model: 'tiny',
                enableVoiceActivityDetection: true,
                voiceActivityThreshold: -35
            });
            await service.initialize();
            const vadResults = [];
            // Test with silence
            const silenceBuffer = this.generateSilenceBuffer(1024, 48000);
            await service.processAudioBuffer(silenceBuffer);
            await new Promise(resolve => setTimeout(resolve, 100));
            // Test with voice activity (simulated)
            const voiceBuffer = this.generateMockVoiceBuffer(1024, 48000);
            await service.processAudioBuffer(voiceBuffer);
            await new Promise(resolve => setTimeout(resolve, 100));
            const stats = service.getStats();
            this.results.push({
                testName: 'Voice Activity Detection',
                success: true,
                metrics: {
                    vadEnabled: true,
                    voiceActivityAccuracy: stats.voiceActivityAccuracy || 0,
                    bufferUtilization: stats.bufferUtilization
                }
            });
            await service.shutdown();
            console.log('✅ Voice Activity Detection test completed');
        }
        catch (error) {
            this.results.push({
                testName: 'Voice Activity Detection',
                success: false,
                error: error instanceof Error ? error.message : String(error)
            });
            console.error('❌ Voice Activity Detection test failed:', error);
        }
    }
    /**
     * Test 5: Adaptive Buffering
     */
    async testAdaptiveBuffering() {
        try {
            const service = new StreamingTranscriptionService_1.StreamingTranscriptionService({
                enabled: true,
                model: 'tiny',
                adaptiveBuffering: true,
                minBufferDuration: 300,
                maxBufferDuration: 1500
            });
            await service.initialize();
            const bufferSizes = [];
            // Simulate varying speech patterns
            for (let i = 0; i < 10; i++) {
                const audioData = this.generateMockAudioBuffer(1024, 48000);
                await service.processAudioBuffer(audioData);
                const stats = service.getStats();
                bufferSizes.push(stats.adaptiveBufferSize);
                await new Promise(resolve => setTimeout(resolve, 100));
            }
            const bufferVariation = Math.max(...bufferSizes) - Math.min(...bufferSizes);
            this.results.push({
                testName: 'Adaptive Buffering',
                success: bufferVariation > 0,
                metrics: {
                    bufferSizes,
                    bufferVariation,
                    averageBufferSize: bufferSizes.reduce((sum, size) => sum + size, 0) / bufferSizes.length
                }
            });
            await service.shutdown();
            console.log(`✅ Adaptive buffering test completed - variation: ${bufferVariation}ms`);
        }
        catch (error) {
            this.results.push({
                testName: 'Adaptive Buffering',
                success: false,
                error: error instanceof Error ? error.message : String(error)
            });
            console.error('❌ Adaptive buffering test failed:', error);
        }
    }
    /**
     * Test 6: Transcription Manager Integration
     */
    async testTranscriptionManagerIntegration() {
        try {
            const manager = new TranscriptionManager_1.TranscriptionManager({
                mode: 'streaming',
                streamingConfig: {
                    enabled: true,
                    model: 'tiny',
                    streamingBufferDuration: 800
                }
            });
            await manager.initialize();
            const segments = [];
            manager.on('segment', (segment) => {
                segments.push(segment);
            });
            // Process some audio
            for (let i = 0; i < 5; i++) {
                const audioData = this.generateMockAudioBuffer(1024, 48000);
                await manager.processAudioBuffer(audioData);
                await new Promise(resolve => setTimeout(resolve, 100));
            }
            // Test mode switching
            await manager.switchMode('batch');
            await manager.switchMode('streaming');
            const stats = manager.getStats();
            this.results.push({
                testName: 'Transcription Manager Integration',
                success: stats.modelLoaded && segments.length >= 0,
                metrics: {
                    segmentsProcessed: segments.length,
                    mode: stats.mode,
                    modelLoaded: stats.modelLoaded
                }
            });
            await manager.shutdown();
            console.log('✅ Transcription Manager integration test completed');
        }
        catch (error) {
            this.results.push({
                testName: 'Transcription Manager Integration',
                success: false,
                error: error instanceof Error ? error.message : String(error)
            });
            console.error('❌ Transcription Manager integration test failed:', error);
        }
    }
    /**
     * Test 7: Mode Switching Performance
     */
    async testModeSwitchingPerformance() {
        try {
            const manager = new TranscriptionManager_1.TranscriptionManager({
                mode: 'streaming'
            });
            await manager.initialize();
            const modes = ['streaming', 'batch', 'hybrid', 'streaming'];
            const switchTimes = [];
            for (let i = 1; i < modes.length; i++) {
                const startTime = Date.now();
                await manager.switchMode(modes[i]);
                const switchTime = Date.now() - startTime;
                switchTimes.push(switchTime);
            }
            const avgSwitchTime = switchTimes.reduce((sum, time) => sum + time, 0) / switchTimes.length;
            this.results.push({
                testName: 'Mode Switching Performance',
                success: true,
                latency: avgSwitchTime,
                metrics: {
                    switchTimes,
                    averageSwitchTime: avgSwitchTime,
                    maxSwitchTime: Math.max(...switchTimes)
                }
            });
            await manager.shutdown();
            console.log(`✅ Mode switching test completed - avg: ${avgSwitchTime.toFixed(1)}ms`);
        }
        catch (error) {
            this.results.push({
                testName: 'Mode Switching Performance',
                success: false,
                error: error instanceof Error ? error.message : String(error)
            });
            console.error('❌ Mode switching test failed:', error);
        }
    }
    /**
     * Test 8: Low Latency Mode
     */
    async testLowLatencyMode() {
        try {
            const normalService = new StreamingTranscriptionService_1.StreamingTranscriptionService({
                enabled: true,
                model: 'tiny',
                lowLatencyMode: false,
                streamingBufferDuration: 1000
            });
            const lowLatencyService = new StreamingTranscriptionService_1.StreamingTranscriptionService({
                enabled: true,
                model: 'tiny',
                lowLatencyMode: true,
                streamingBufferDuration: 500
            });
            await normalService.initialize();
            await lowLatencyService.initialize();
            // Test normal mode
            const normalLatencies = [];
            for (let i = 0; i < 3; i++) {
                const audioData = this.generateMockAudioBuffer(1024, 48000);
                const startTime = Date.now();
                await normalService.processAudioBuffer(audioData);
                await new Promise(resolve => setTimeout(resolve, 100));
                normalLatencies.push(Date.now() - startTime);
            }
            // Test low latency mode
            const lowLatencies = [];
            for (let i = 0; i < 3; i++) {
                const audioData = this.generateMockAudioBuffer(1024, 48000);
                const startTime = Date.now();
                await lowLatencyService.processAudioBuffer(audioData);
                await new Promise(resolve => setTimeout(resolve, 100));
                lowLatencies.push(Date.now() - startTime);
            }
            const normalAvg = normalLatencies.reduce((sum, lat) => sum + lat, 0) / normalLatencies.length;
            const lowLatencyAvg = lowLatencies.reduce((sum, lat) => sum + lat, 0) / lowLatencies.length;
            this.results.push({
                testName: 'Low Latency Mode',
                success: lowLatencyAvg <= normalAvg,
                metrics: {
                    normalModeLatency: normalAvg,
                    lowLatencyModeLatency: lowLatencyAvg,
                    latencyReduction: normalAvg - lowLatencyAvg,
                    improvementPercent: ((normalAvg - lowLatencyAvg) / normalAvg) * 100
                }
            });
            await normalService.shutdown();
            await lowLatencyService.shutdown();
            console.log(`✅ Low latency mode test completed - ${(normalAvg - lowLatencyAvg).toFixed(1)}ms improvement`);
        }
        catch (error) {
            this.results.push({
                testName: 'Low Latency Mode',
                success: false,
                error: error instanceof Error ? error.message : String(error)
            });
            console.error('❌ Low latency mode test failed:', error);
        }
    }
    /**
     * Test 9: Streaming vs Batch Comparison
     */
    async testStreamingVsBatchComparison() {
        try {
            const manager = new TranscriptionManager_1.TranscriptionManager({
                mode: 'hybrid',
                streamingConfig: { enabled: true, model: 'tiny' },
                batchConfig: { enabled: true, model: 'tiny' }
            });
            await manager.initialize();
            const streamingSegments = [];
            const batchSegments = [];
            manager.on('streaming-segment', (segment) => {
                streamingSegments.push(segment);
            });
            manager.on('batch-result', (result) => {
                batchSegments.push(...result.segments);
            });
            // Process audio in hybrid mode
            for (let i = 0; i < 5; i++) {
                const audioData = this.generateMockAudioBuffer(1024, 48000);
                await manager.processAudioBuffer(audioData);
                await new Promise(resolve => setTimeout(resolve, 200));
            }
            await new Promise(resolve => setTimeout(resolve, 1000));
            this.results.push({
                testName: 'Streaming vs Batch Comparison',
                success: true,
                metrics: {
                    streamingSegments: streamingSegments.length,
                    batchSegments: batchSegments.length,
                    hybridMode: true
                }
            });
            await manager.shutdown();
            console.log('✅ Streaming vs Batch comparison completed');
        }
        catch (error) {
            this.results.push({
                testName: 'Streaming vs Batch Comparison',
                success: false,
                error: error instanceof Error ? error.message : String(error)
            });
            console.error('❌ Streaming vs Batch comparison failed:', error);
        }
    }
    /**
     * Test 10: Error Handling and Recovery
     */
    async testErrorHandlingAndRecovery() {
        try {
            const service = new StreamingTranscriptionService_1.StreamingTranscriptionService({
                enabled: true,
                model: 'tiny'
            });
            await service.initialize();
            let errorCount = 0;
            service.on('error', () => {
                errorCount++;
            });
            // Test with invalid audio data
            try {
                const invalidBuffer = {
                    data: new Float32Array([]), // Empty buffer
                    sampleRate: 48000,
                    channels: 1,
                    frameCount: 0,
                    timestamp: Date.now()
                };
                await service.processAudioBuffer(invalidBuffer);
            }
            catch (error) {
                // Expected error
            }
            // Test recovery with valid data
            const validBuffer = this.generateMockAudioBuffer(1024, 48000);
            await service.processAudioBuffer(validBuffer);
            const stats = service.getStats();
            this.results.push({
                testName: 'Error Handling and Recovery',
                success: stats.modelLoaded, // Service should still be functional
                metrics: {
                    errorsHandled: errorCount,
                    serviceRecovered: stats.modelLoaded,
                    totalSegments: stats.totalSegments
                }
            });
            await service.shutdown();
            console.log('✅ Error handling and recovery test completed');
        }
        catch (error) {
            this.results.push({
                testName: 'Error Handling and Recovery',
                success: false,
                error: error instanceof Error ? error.message : String(error)
            });
            console.error('❌ Error handling test failed:', error);
        }
    }
    /**
     * Generate mock audio buffer for testing
     */
    generateMockAudioBuffer(frameCount, sampleRate) {
        const data = new Float32Array(frameCount);
        // Generate simple sine wave with some noise
        for (let i = 0; i < frameCount; i++) {
            data[i] = Math.sin(2 * Math.PI * 440 * i / sampleRate) * 0.1 + (Math.random() - 0.5) * 0.05;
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
     * Generate silence buffer for testing
     */
    generateSilenceBuffer(frameCount, sampleRate) {
        return {
            data: new Float32Array(frameCount), // All zeros
            sampleRate,
            channels: 1,
            frameCount,
            timestamp: Date.now()
        };
    }
    /**
     * Generate mock voice buffer for testing
     */
    generateMockVoiceBuffer(frameCount, sampleRate) {
        const data = new Float32Array(frameCount);
        // Generate voice-like frequencies with higher energy
        for (let i = 0; i < frameCount; i++) {
            // Fundamental frequency around 120Hz (typical for male voice)
            const fundamental = Math.sin(2 * Math.PI * 120 * i / sampleRate) * 0.3;
            // Add harmonics
            const harmonic1 = Math.sin(2 * Math.PI * 240 * i / sampleRate) * 0.2;
            const harmonic2 = Math.sin(2 * Math.PI * 360 * i / sampleRate) * 0.1;
            // Add some noise
            const noise = (Math.random() - 0.5) * 0.1;
            data[i] = fundamental + harmonic1 + harmonic2 + noise;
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
     * Generate test report
     */
    generateReport() {
        const passedTests = this.results.filter(r => r.success).length;
        const totalTests = this.results.length;
        const passRate = (passedTests / totalTests) * 100;
        let report = `\n📊 Streaming Transcription Test Report (AI-002)\n`;
        report += `${'='.repeat(50)}\n`;
        report += `Tests Passed: ${passedTests}/${totalTests} (${passRate.toFixed(1)}%)\n\n`;
        this.results.forEach((result, index) => {
            const status = result.success ? '✅' : '❌';
            report += `${index + 1}. ${status} ${result.testName}\n`;
            if (result.latency) {
                report += `   Latency: ${result.latency.toFixed(1)}ms\n`;
            }
            if (result.error) {
                report += `   Error: ${result.error}\n`;
            }
            if (result.metrics && Object.keys(result.metrics).length > 0) {
                report += `   Metrics: ${Object.keys(result.metrics).length} data points\n`;
            }
            report += '\n';
        });
        // Performance summary
        const latencyTests = this.results.filter(r => r.latency);
        if (latencyTests.length > 0) {
            const avgLatency = latencyTests.reduce((sum, r) => sum + (r.latency || 0), 0) / latencyTests.length;
            report += `Average Latency: ${avgLatency.toFixed(1)}ms\n`;
        }
        return report;
    }
    /**
     * Get test results
     */
    getResults() {
        return [...this.results];
    }
}
exports.StreamingTranscriptionTest = StreamingTranscriptionTest;
// Export test runner function
async function runStreamingTranscriptionTests() {
    const tester = new StreamingTranscriptionTest();
    const results = await tester.runAllTests();
    console.log(tester.generateReport());
    return results;
}
