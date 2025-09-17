/**
 * Transcription Service Test
 * Tests the Whisper integration for AI-001 task
 */
declare function testTranscriptionService(): Promise<void>;
declare function testConfigManager(): Promise<void>;
declare function testAudioCaptureIntegration(): Promise<void>;
export declare function runTranscriptionTests(): Promise<void>;
export { testTranscriptionService, testConfigManager, testAudioCaptureIntegration };
