/**
 * Comprehensive test suite for AudioQualityScoring
 * Tests all ENH-004 functionality including quality metrics, problem detection,
 * and real-time analysis capabilities
 */

import { AudioQualityScoring, AudioQualityConfig, QualityAnalysisResult } from '../AudioQualityScoring';
import { AudioMetrics, AudioProblem } from '../types';

interface TestCase {
  name: string;
  description: string;
  execute: () => Promise<boolean>;
}

export class AudioQualityScoringTest {
  private qualityScorer: AudioQualityScoring;
  private sampleRate = 48000;
  private testResults: { [key: string]: boolean } = {};
  private verbose = true;

  constructor(verbose = true) {
    this.verbose = verbose;
    this.qualityScorer = new AudioQualityScoring(this.sampleRate);
  }

  /**
   * Run all audio quality scoring tests
   */
  async runAllTests(): Promise<boolean> {
    this.log('🧪 Starting Audio Quality Scoring Tests\n');

    const testCases: TestCase[] = [
      {
        name: 'initialization',
        description: 'Quality scoring system initialization',
        execute: () => this.testInitialization()
      },
      {
        name: 'basic-quality-metrics',
        description: 'Basic quality metrics calculation',
        execute: () => this.testBasicQualityMetrics()
      },
      {
        name: 'snr-calculation',
        description: 'Signal-to-Noise Ratio calculation',
        execute: () => this.testSNRCalculation()
      },
      {
        name: 'spectral-clarity',
        description: 'Spectral clarity analysis',
        execute: () => this.testSpectralClarity()
      },
      {
        name: 'temporal-stability',
        description: 'Temporal stability measurement',
        execute: () => this.testTemporalStability()
      },
      {
        name: 'distortion-detection',
        description: 'Audio distortion detection',
        execute: () => this.testDistortionDetection()
      },
      {
        name: 'dynamic-range',
        description: 'Dynamic range calculation',
        execute: () => this.testDynamicRange()
      },
      {
        name: 'voice-activity',
        description: 'Voice activity detection',
        execute: () => this.testVoiceActivity()
      },
      {
        name: 'overall-scoring',
        description: 'Overall quality score (0-100)',
        execute: () => this.testOverallScoring()
      },
      {
        name: 'problem-detection',
        description: 'Audio problem detection system',
        execute: () => this.testProblemDetection()
      },
      {
        name: 'mute-detection',
        description: 'Muted microphone detection',
        execute: () => this.testMuteDetection()
      },
      {
        name: 'clipping-detection',
        description: 'Audio clipping detection',
        execute: () => this.testClippingDetection()
      },
      {
        name: 'low-volume-detection',
        description: 'Low volume problem detection',
        execute: () => this.testLowVolumeDetection()
      },
      {
        name: 'noise-detection',
        description: 'Excessive noise detection',
        execute: () => this.testNoiseDetection()
      },
      {
        name: 'quality-trends',
        description: 'Quality trend analysis',
        execute: () => this.testQualityTrends()
      },
      {
        name: 'real-time-processing',
        description: 'Real-time audio processing',
        execute: () => this.testRealTimeProcessing()
      },
      {
        name: 'configuration-management',
        description: 'Configuration updates and persistence',
        execute: () => this.testConfigurationManagement()
      },
      {
        name: 'edge-cases',
        description: 'Edge cases and error handling',
        execute: () => this.testEdgeCases()
      },
      {
        name: 'performance',
        description: 'Performance and latency requirements',
        execute: () => this.testPerformance()
      }
    ];

    let passedTests = 0;
    let totalTests = testCases.length;

    for (const testCase of testCases) {
      try {
        this.log(`⏳ Running: ${testCase.description}`);
        const result = await testCase.execute();
        this.testResults[testCase.name] = result;

        if (result) {
          this.log(`✅ PASSED: ${testCase.description}`);
          passedTests++;
        } else {
          this.log(`❌ FAILED: ${testCase.description}`);
        }
      } catch (error) {
        this.log(`💥 ERROR in ${testCase.description}: ${error}`);
        this.testResults[testCase.name] = false;
      }

      this.log(''); // Empty line for readability
    }

    // Print summary
    this.log('📊 Test Summary');
    this.log('═'.repeat(50));
    this.log(`Total Tests: ${totalTests}`);
    this.log(`Passed: ${passedTests}`);
    this.log(`Failed: ${totalTests - passedTests}`);
    this.log(`Success Rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`);

    const allTestsPassed = passedTests === totalTests;
    this.log(`\n${allTestsPassed ? '🎉 All tests passed!' : '⚠️  Some tests failed!'}`);

    return allTestsPassed;
  }

  /**
   * Test quality scoring system initialization
   */
  private async testInitialization(): Promise<boolean> {
    try {
      const config: Partial<AudioQualityConfig> = {
        enabled: true,
        windowSize: 500,
        overlap: 50,
        smoothingFactor: 0.3,
        problemDetectionEnabled: true
      };

      const scorer = new AudioQualityScoring(this.sampleRate, config);
      const retrievedConfig = scorer.getConfig();

      // Verify configuration
      if (!retrievedConfig.enabled ||
          retrievedConfig.windowSize !== 500 ||
          retrievedConfig.overlap !== 50) {
        return false;
      }

      // Test initial metrics
      const initialMetrics = scorer.getCurrentMetrics();
      if (initialMetrics.overallScore !== 0) {
        return false;
      }

      return true;
    } catch (error) {
      this.log(`Initialization test error: ${error}`);
      return false;
    }
  }

  /**
   * Test basic quality metrics calculation
   */
  private async testBasicQualityMetrics(): Promise<boolean> {
    try {
      this.qualityScorer.start();

      // Generate test audio with known characteristics
      const audioData = this.generateTestAudio(1024, 440, 0.5); // 440Hz sine wave
      const result = this.qualityScorer.processAudioFrame(audioData);

      // Should not return result immediately (needs multiple frames)
      if (result !== null) {
        return false;
      }

      // Process multiple frames
      for (let i = 0; i < 15; i++) {
        const audio = this.generateTestAudio(1024, 440 + i * 10, 0.5);
        this.qualityScorer.processAudioFrame(audio);
      }

      const metrics = this.qualityScorer.getCurrentMetrics();

      // Verify metrics are calculated
      if (metrics.overallScore === 0 &&
          metrics.signalToNoiseRatio === 0 &&
          metrics.spectralClarity === 0 &&
          metrics.temporalStability === 0) {
        return false;
      }

      this.qualityScorer.stop();
      return true;
    } catch (error) {
      this.log(`Basic metrics test error: ${error}`);
      return false;
    }
  }

  /**
   * Test SNR calculation
   */
  private async testSNRCalculation(): Promise<boolean> {
    try {
      this.qualityScorer.start();

      // First, provide silence frames (noise floor)
      for (let i = 0; i < 10; i++) {
        const noiseAudio = this.generateNoise(1024, 0.01); // Low level noise
        this.qualityScorer.processAudioFrame(noiseAudio);
      }

      // Then provide signal frames
      for (let i = 0; i < 15; i++) {
        const signalAudio = this.generateTestAudio(1024, 440, 0.3); // Clear signal
        this.qualityScorer.processAudioFrame(signalAudio);
      }

      const metrics = this.qualityScorer.getCurrentMetrics();

      // Should have positive SNR with clean signal over noise
      if (metrics.signalToNoiseRatio <= 0) {
        return false;
      }

      this.qualityScorer.stop();
      return true;
    } catch (error) {
      this.log(`SNR test error: ${error}`);
      return false;
    }
  }

  /**
   * Test spectral clarity analysis
   */
  private async testSpectralClarity(): Promise<boolean> {
    try {
      this.qualityScorer.start();

      // Generate audio with good high-frequency content
      for (let i = 0; i < 15; i++) {
        const audio = this.generateComplexAudio(1024);
        this.qualityScorer.processAudioFrame(audio);
      }

      const metrics = this.qualityScorer.getCurrentMetrics();

      // Should have reasonable spectral clarity
      if (metrics.spectralClarity < 0 || metrics.spectralClarity > 100) {
        return false;
      }

      this.qualityScorer.stop();
      return true;
    } catch (error) {
      this.log(`Spectral clarity test error: ${error}`);
      return false;
    }
  }

  /**
   * Test temporal stability measurement
   */
  private async testTemporalStability(): Promise<boolean> {
    try {
      this.qualityScorer.start();

      // Generate stable audio signal
      const baseAmplitude = 0.3;
      for (let i = 0; i < 15; i++) {
        const audio = this.generateTestAudio(1024, 440, baseAmplitude);
        this.qualityScorer.processAudioFrame(audio);
      }

      const stableMetrics = this.qualityScorer.getCurrentMetrics();
      this.qualityScorer.stop();

      // Generate unstable audio signal
      this.qualityScorer.start();
      for (let i = 0; i < 15; i++) {
        const amplitude = baseAmplitude * (0.5 + Math.random()); // Varying amplitude
        const audio = this.generateTestAudio(1024, 440, amplitude);
        this.qualityScorer.processAudioFrame(audio);
      }

      const unstableMetrics = this.qualityScorer.getCurrentMetrics();
      this.qualityScorer.stop();

      // Stable signal should have higher temporal stability
      return stableMetrics.temporalStability > unstableMetrics.temporalStability;
    } catch (error) {
      this.log(`Temporal stability test error: ${error}`);
      return false;
    }
  }

  /**
   * Test audio distortion detection
   */
  private async testDistortionDetection(): Promise<boolean> {
    try {
      this.qualityScorer.start();

      // Generate clipped/distorted audio
      for (let i = 0; i < 15; i++) {
        const audio = this.generateClippedAudio(1024, 440, 1.2); // Clipped signal
        this.qualityScorer.processAudioFrame(audio);
      }

      const metrics = this.qualityScorer.getCurrentMetrics();

      // Should detect distortion
      if (metrics.distortionLevel <= 0) {
        return false;
      }

      this.qualityScorer.stop();
      return true;
    } catch (error) {
      this.log(`Distortion detection test error: ${error}`);
      return false;
    }
  }

  /**
   * Test dynamic range calculation
   */
  private async testDynamicRange(): Promise<boolean> {
    try {
      this.qualityScorer.start();

      // Generate audio with varying levels
      const amplitudes = [0.1, 0.3, 0.7, 0.9, 0.2];
      for (let i = 0; i < 15; i++) {
        const amplitude = amplitudes[i % amplitudes.length];
        const audio = this.generateTestAudio(1024, 440, amplitude);
        this.qualityScorer.processAudioFrame(audio);
      }

      const metrics = this.qualityScorer.getCurrentMetrics();

      // Should have positive dynamic range
      if (metrics.dynamicRange <= 0) {
        return false;
      }

      this.qualityScorer.stop();
      return true;
    } catch (error) {
      this.log(`Dynamic range test error: ${error}`);
      return false;
    }
  }

  /**
   * Test voice activity detection
   */
  private async testVoiceActivity(): Promise<boolean> {
    try {
      this.qualityScorer.start();

      // Mix of silence and voice
      for (let i = 0; i < 10; i++) {
        const audio = i < 5 ?
          this.generateSilence(1024) :
          this.generateTestAudio(1024, 440, 0.3);
        this.qualityScorer.processAudioFrame(audio);
      }

      const metrics = this.qualityScorer.getCurrentMetrics();

      // Should detect approximately 50% voice activity
      if (metrics.voiceActivity < 30 || metrics.voiceActivity > 70) {
        return false;
      }

      this.qualityScorer.stop();
      return true;
    } catch (error) {
      this.log(`Voice activity test error: ${error}`);
      return false;
    }
  }

  /**
   * Test overall quality scoring (0-100 scale)
   */
  private async testOverallScoring(): Promise<boolean> {
    try {
      this.qualityScorer.start();

      // Generate high-quality audio
      for (let i = 0; i < 15; i++) {
        const audio = this.generateTestAudio(1024, 440, 0.3);
        this.qualityScorer.processAudioFrame(audio);
      }

      const metrics = this.qualityScorer.getCurrentMetrics();

      // Overall score should be within valid range
      if (metrics.overallScore < 0 || metrics.overallScore > 100) {
        return false;
      }

      // High-quality audio should score reasonably well
      if (metrics.overallScore < 30) {
        return false;
      }

      this.qualityScorer.stop();
      return true;
    } catch (error) {
      this.log(`Overall scoring test error: ${error}`);
      return false;
    }
  }

  /**
   * Test audio problem detection system
   */
  private async testProblemDetection(): Promise<boolean> {
    try {
      this.qualityScorer.start();

      // Generate problematic audio
      for (let i = 0; i < 15; i++) {
        const audio = this.generateClippedAudio(1024, 440, 1.5); // Severe clipping
        const result = this.qualityScorer.processAudioFrame(audio);

        if (result && result.problems.length > 0) {
          // Found problems, which is expected
          this.qualityScorer.stop();
          return true;
        }
      }

      this.qualityScorer.stop();
      return false; // Should have detected problems
    } catch (error) {
      this.log(`Problem detection test error: ${error}`);
      return false;
    }
  }

  /**
   * Test muted microphone detection
   */
  private async testMuteDetection(): Promise<boolean> {
    try {
      this.qualityScorer.start();

      // Simulate muted microphone (silence for extended period)
      const startTime = performance.now();

      for (let i = 0; i < 20; i++) {
        const audio = this.generateSilence(1024);
        const result = this.qualityScorer.processAudioFrame(audio, startTime + i * 100);

        // After enough silent frames, should detect mute
        if (result && result.problems.some(p => p.problem === AudioProblem.MUTED_MICROPHONE)) {
          this.qualityScorer.stop();
          return true;
        }
      }

      this.qualityScorer.stop();
      return false;
    } catch (error) {
      this.log(`Mute detection test error: ${error}`);
      return false;
    }
  }

  /**
   * Test audio clipping detection
   */
  private async testClippingDetection(): Promise<boolean> {
    try {
      this.qualityScorer.start();

      // Generate clipped audio
      for (let i = 0; i < 15; i++) {
        const audio = this.generateClippedAudio(1024, 440, 1.2);
        const result = this.qualityScorer.processAudioFrame(audio);

        if (result && result.problems.some(p => p.problem === AudioProblem.CLIPPING)) {
          this.qualityScorer.stop();
          return true;
        }
      }

      this.qualityScorer.stop();
      return false;
    } catch (error) {
      this.log(`Clipping detection test error: ${error}`);
      return false;
    }
  }

  /**
   * Test low volume detection
   */
  private async testLowVolumeDetection(): Promise<boolean> {
    try {
      this.qualityScorer.start();

      // Generate very low volume audio
      for (let i = 0; i < 15; i++) {
        const audio = this.generateTestAudio(1024, 440, 0.001); // Very low amplitude
        const result = this.qualityScorer.processAudioFrame(audio);

        if (result && result.problems.some(p => p.problem === AudioProblem.LOW_VOLUME)) {
          this.qualityScorer.stop();
          return true;
        }
      }

      this.qualityScorer.stop();
      return false;
    } catch (error) {
      this.log(`Low volume detection test error: ${error}`);
      return false;
    }
  }

  /**
   * Test excessive noise detection
   */
  private async testNoiseDetection(): Promise<boolean> {
    try {
      this.qualityScorer.start();

      // First establish noise floor
      for (let i = 0; i < 5; i++) {
        const noise = this.generateNoise(1024, 0.001);
        this.qualityScorer.processAudioFrame(noise);
      }

      // Then add signal with poor SNR
      for (let i = 0; i < 15; i++) {
        const signal = this.generateTestAudio(1024, 440, 0.005); // Very weak signal
        const result = this.qualityScorer.processAudioFrame(signal);

        if (result && result.problems.some(p => p.problem === AudioProblem.EXCESSIVE_NOISE)) {
          this.qualityScorer.stop();
          return true;
        }
      }

      this.qualityScorer.stop();
      return false;
    } catch (error) {
      this.log(`Noise detection test error: ${error}`);
      return false;
    }
  }

  /**
   * Test quality trend analysis
   */
  private async testQualityTrends(): Promise<boolean> {
    try {
      this.qualityScorer.start();

      let lastResult: QualityAnalysisResult | null = null;

      // Generate improving quality over time
      for (let i = 0; i < 25; i++) {
        const amplitude = 0.1 + (i / 25) * 0.4; // Gradually increasing quality
        const audio = this.generateTestAudio(1024, 440, amplitude);
        const result = this.qualityScorer.processAudioFrame(audio);

        if (result) {
          lastResult = result;
        }
      }

      if (!lastResult) {
        return false;
      }

      // Should detect improving trend
      const trendCorrect = lastResult.qualityTrend === 'improving' ||
                          lastResult.qualityTrend === 'stable';

      this.qualityScorer.stop();
      return trendCorrect;
    } catch (error) {
      this.log(`Quality trends test error: ${error}`);
      return false;
    }
  }

  /**
   * Test real-time processing capabilities
   */
  private async testRealTimeProcessing(): Promise<boolean> {
    try {
      this.qualityScorer.start();

      const startTime = performance.now();
      let processedFrames = 0;

      // Process frames rapidly
      for (let i = 0; i < 50; i++) {
        const audio = this.generateTestAudio(1024, 440, 0.3);
        const result = this.qualityScorer.processAudioFrame(audio);

        if (result) {
          processedFrames++;
        }
      }

      const endTime = performance.now();
      const processingTime = endTime - startTime;

      this.qualityScorer.stop();

      // Should process frames quickly (under 100ms total for 50 frames)
      if (processingTime > 100) {
        return false;
      }

      // Should have processed multiple frames
      return processedFrames > 0;
    } catch (error) {
      this.log(`Real-time processing test error: ${error}`);
      return false;
    }
  }

  /**
   * Test configuration management
   */
  private async testConfigurationManagement(): Promise<boolean> {
    try {
      const initialConfig = this.qualityScorer.getConfig();

      // Update configuration
      const newConfig: Partial<AudioQualityConfig> = {
        windowSize: 1000,
        smoothingFactor: 0.5,
        problemDetectionEnabled: false
      };

      this.qualityScorer.updateConfig(newConfig);
      const updatedConfig = this.qualityScorer.getConfig();

      // Verify updates
      if (updatedConfig.windowSize !== 1000 ||
          updatedConfig.smoothingFactor !== 0.5 ||
          updatedConfig.problemDetectionEnabled !== false) {
        return false;
      }

      // Restore original config
      this.qualityScorer.updateConfig(initialConfig);

      return true;
    } catch (error) {
      this.log(`Configuration test error: ${error}`);
      return false;
    }
  }

  /**
   * Test edge cases and error handling
   */
  private async testEdgeCases(): Promise<boolean> {
    try {
      // Test with empty audio
      const emptyAudio = new Float32Array(0);
      let result = this.qualityScorer.processAudioFrame(emptyAudio);

      // Test with extremely large audio
      const largeAudio = new Float32Array(100000);
      result = this.qualityScorer.processAudioFrame(largeAudio);

      // Test processing while stopped
      this.qualityScorer.stop();
      result = this.qualityScorer.processAudioFrame(this.generateTestAudio(1024, 440, 0.3));

      if (result !== null) {
        return false; // Should not process when stopped
      }

      // Test invalid configuration
      try {
        this.qualityScorer.updateConfig({ windowSize: -1 });
        // Should handle gracefully
      } catch (error) {
        // Expected for invalid config
      }

      return true;
    } catch (error) {
      this.log(`Edge cases test error: ${error}`);
      return false;
    }
  }

  /**
   * Test performance and latency requirements
   */
  private async testPerformance(): Promise<boolean> {
    try {
      this.qualityScorer.start();

      const frameSize = 1024;
      const numFrames = 100;
      const startTime = performance.now();

      // Process multiple frames and measure time
      for (let i = 0; i < numFrames; i++) {
        const audio = this.generateTestAudio(frameSize, 440, 0.3);
        this.qualityScorer.processAudioFrame(audio);
      }

      const endTime = performance.now();
      const totalTime = endTime - startTime;
      const avgTimePerFrame = totalTime / numFrames;

      this.qualityScorer.stop();

      // Should process each frame in under 1ms on average (well under real-time requirements)
      if (avgTimePerFrame > 1.0) {
        this.log(`Performance concern: ${avgTimePerFrame.toFixed(2)}ms per frame`);
        return false;
      }

      return true;
    } catch (error) {
      this.log(`Performance test error: ${error}`);
      return false;
    }
  }

  // Audio generation helper methods

  private generateTestAudio(length: number, frequency: number, amplitude: number): Float32Array {
    const audio = new Float32Array(length);
    for (let i = 0; i < length; i++) {
      audio[i] = amplitude * Math.sin(2 * Math.PI * frequency * i / this.sampleRate);
    }
    return audio;
  }

  private generateComplexAudio(length: number): Float32Array {
    const audio = new Float32Array(length);
    // Generate complex waveform with multiple harmonics
    for (let i = 0; i < length; i++) {
      const t = i / this.sampleRate;
      audio[i] = 0.3 * Math.sin(2 * Math.PI * 440 * t) +
                 0.2 * Math.sin(2 * Math.PI * 880 * t) +
                 0.1 * Math.sin(2 * Math.PI * 1320 * t) +
                 0.05 * Math.sin(2 * Math.PI * 2200 * t);
    }
    return audio;
  }

  private generateClippedAudio(length: number, frequency: number, amplitude: number): Float32Array {
    const audio = new Float32Array(length);
    for (let i = 0; i < length; i++) {
      const sample = amplitude * Math.sin(2 * Math.PI * frequency * i / this.sampleRate);
      audio[i] = Math.max(-1, Math.min(1, sample)); // Hard clipping
    }
    return audio;
  }

  private generateNoise(length: number, amplitude: number): Float32Array {
    const audio = new Float32Array(length);
    for (let i = 0; i < length; i++) {
      audio[i] = amplitude * (Math.random() * 2 - 1);
    }
    return audio;
  }

  private generateSilence(length: number): Float32Array {
    return new Float32Array(length); // All zeros
  }

  private log(message: string): void {
    if (this.verbose) {
      console.log(message);
    }
  }

  /**
   * Get test results
   */
  getTestResults(): { [key: string]: boolean } {
    return { ...this.testResults };
  }

  /**
   * Get failed test names
   */
  getFailedTests(): string[] {
    return Object.entries(this.testResults)
      .filter(([_, passed]) => !passed)
      .map(([name, _]) => name);
  }
}

// Export for standalone usage
export default AudioQualityScoringTest;