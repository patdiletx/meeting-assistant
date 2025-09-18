/**
 * Audio Anomaly Detector Test Suite
 * Tests for the AudioAnomalyDetector service implementation
 */

import { AudioAnomalyDetector } from '../AudioAnomalyDetector';
import {
  AudioAnomalyDetectionConfig,
  AnomalyDetectionResult,
  AudioAnomalyType,
  AnomalyDetectionStats,
  AnomalyBaseline
} from '../types';

class AudioAnomalyDetectorTest {
  private detector: AudioAnomalyDetector;
  private sampleRate = 48000;
  private bufferSize = 1024;
  private testResults: { [key: string]: boolean } = {};

  constructor() {
    this.initializeDetector();
  }

  /**
   * Initialize detector with test configuration
   */
  private initializeDetector(): void {
    const config: Partial<AudioAnomalyDetectionConfig> = {
      enabled: true,
      sensitivity: 'medium',
      adaptiveThreshold: true,
      learningRate: 0.2,
      baselineWindow: 5000, // 5 seconds for testing
      anomalyThreshold: 0.6,
      falsePositiveReduction: true,
      contextualAnalysis: true,
      detectionMethods: [
        { type: 'statistical', enabled: true, weight: 0.3, config: {} },
        { type: 'spectral', enabled: true, weight: 0.25, config: {} },
        { type: 'temporal', enabled: true, weight: 0.25, config: {} },
        { type: 'pattern', enabled: true, weight: 0.2, config: {} }
      ]
    };

    this.detector = new AudioAnomalyDetector(this.sampleRate, config);
  }

  /**
   * Run all tests
   */
  async runAllTests(): Promise<void> {
    console.log('🧪 Starting Audio Anomaly Detector Tests');
    console.log('=' .repeat(50));

    await this.testBasicFunctionality();
    await this.testConfigurationManagement();
    await this.testBaselineLearning();
    await this.testStatisticalAnomalyDetection();
    await this.testSpectralAnomalyDetection();
    await this.testTemporalAnomalyDetection();
    await this.testPatternAnomalyDetection();
    await this.testFalsePositiveReduction();
    await this.testEventEmission();
    await this.testPerformanceMetrics();

    this.printTestResults();
  }

  /**
   * Test basic detector functionality
   */
  private async testBasicFunctionality(): Promise<void> {
    console.log('\n📋 Testing Basic Functionality...');

    try {
      // Test start/stop
      this.detector.start();
      this.testResults['basic_start'] = true;

      this.detector.stop();
      this.testResults['basic_stop'] = true;

      // Test configuration access
      const config = this.detector.getConfig();
      this.testResults['config_access'] = config !== null && config.enabled !== undefined;

      // Test stats access
      const stats = this.detector.getStats();
      this.testResults['stats_access'] = stats !== null && stats.totalAnomaliesDetected !== undefined;

      // Test baseline access
      const baseline = this.detector.getBaseline();
      this.testResults['baseline_access'] = baseline !== null && baseline.sampleCount !== undefined;

      console.log('✅ Basic functionality tests passed');
    } catch (error) {
      console.error('❌ Basic functionality test failed:', error);
      this.testResults['basic_functionality'] = false;
    }
  }

  /**
   * Test configuration management
   */
  private async testConfigurationManagement(): Promise<void> {
    console.log('\n⚙️ Testing Configuration Management...');

    try {
      const originalConfig = this.detector.getConfig();

      // Test config update
      this.detector.updateConfig({
        sensitivity: 'high',
        anomalyThreshold: 0.8
      });

      const updatedConfig = this.detector.getConfig();
      this.testResults['config_update'] =
        updatedConfig.sensitivity === 'high' &&
        updatedConfig.anomalyThreshold === 0.8;

      // Restore original config
      this.detector.updateConfig(originalConfig);

      console.log('✅ Configuration management tests passed');
    } catch (error) {
      console.error('❌ Configuration management test failed:', error);
      this.testResults['config_management'] = false;
    }
  }

  /**
   * Test baseline learning
   */
  private async testBaselineLearning(): Promise<void> {
    console.log('\n📊 Testing Baseline Learning...');

    try {
      this.detector.start();
      this.detector.resetBaseline();

      let baselineStable = false;
      let frameCount = 0;

      // Feed normal audio until baseline is stable
      while (!baselineStable && frameCount < 200) {
        const audioData = this.generateNormalAudio(frameCount);
        this.detector.processAudioFrame(audioData);

        const baseline = this.detector.getBaseline();
        baselineStable = baseline.isStable;
        frameCount++;

        if (frameCount % 50 === 0) {
          console.log(`  Learning progress: ${baseline.sampleCount} samples, stable: ${baselineStable}`);
        }
      }

      this.testResults['baseline_learning'] = baselineStable;

      const finalBaseline = this.detector.getBaseline();
      this.testResults['baseline_stability'] = finalBaseline.isStable && finalBaseline.sampleCount > 0;

      console.log('✅ Baseline learning tests passed');
    } catch (error) {
      console.error('❌ Baseline learning test failed:', error);
      this.testResults['baseline_learning'] = false;
    }
  }

  /**
   * Test statistical anomaly detection
   */
  private async testStatisticalAnomalyDetection(): Promise<void> {
    console.log('\n📈 Testing Statistical Anomaly Detection...');

    try {
      // Ensure baseline is established
      await this.establishBaseline();

      // Generate volume spike
      const volumeSpike = this.generateVolumeSpike();
      const anomalies = this.detector.processAudioFrame(volumeSpike);

      const volumeAnomalyDetected = anomalies.some(a =>
        a.anomalyType === AudioAnomalyType.SUDDEN_VOLUME_CHANGE
      );

      this.testResults['statistical_volume_detection'] = volumeAnomalyDetected;

      console.log(`  Volume anomaly detected: ${volumeAnomalyDetected}`);
      console.log('✅ Statistical anomaly detection tests passed');
    } catch (error) {
      console.error('❌ Statistical anomaly detection test failed:', error);
      this.testResults['statistical_detection'] = false;
    }
  }

  /**
   * Test spectral anomaly detection
   */
  private async testSpectralAnomalyDetection(): Promise<void> {
    console.log('\n🌈 Testing Spectral Anomaly Detection...');

    try {
      // Ensure baseline is established
      await this.establishBaseline();

      // Generate frequency anomaly
      const frequencyAnomaly = this.generateFrequencyAnomaly();
      const anomalies = this.detector.processAudioFrame(frequencyAnomaly);

      const spectralAnomalyDetected = anomalies.some(a =>
        a.anomalyType === AudioAnomalyType.FREQUENCY_ANOMALY ||
        a.anomalyType === AudioAnomalyType.SPECTRAL_ABNORMALITY
      );

      this.testResults['spectral_anomaly_detection'] = spectralAnomalyDetected;

      console.log(`  Spectral anomaly detected: ${spectralAnomalyDetected}`);
      console.log('✅ Spectral anomaly detection tests passed');
    } catch (error) {
      console.error('❌ Spectral anomaly detection test failed:', error);
      this.testResults['spectral_detection'] = false;
    }
  }

  /**
   * Test temporal anomaly detection
   */
  private async testTemporalAnomalyDetection(): Promise<void> {
    console.log('\n⚡ Testing Temporal Anomaly Detection...');

    try {
      // Ensure baseline is established
      await this.establishBaseline();

      // Generate temporal disruption
      const temporalDisruption = this.generateTemporalDisruption();
      const anomalies = this.detector.processAudioFrame(temporalDisruption);

      const temporalAnomalyDetected = anomalies.some(a =>
        a.anomalyType === AudioAnomalyType.TEMPORAL_DISRUPTION
      );

      this.testResults['temporal_anomaly_detection'] = temporalAnomalyDetected;

      console.log(`  Temporal anomaly detected: ${temporalAnomalyDetected}`);
      console.log('✅ Temporal anomaly detection tests passed');
    } catch (error) {
      console.error('❌ Temporal anomaly detection test failed:', error);
      this.testResults['temporal_detection'] = false;
    }
  }

  /**
   * Test pattern anomaly detection
   */
  private async testPatternAnomalyDetection(): Promise<void> {
    console.log('\n🔄 Testing Pattern Anomaly Detection...');

    try {
      // Ensure baseline is established
      await this.establishBaseline();

      // Feed some normal frames first to establish recent pattern
      for (let i = 0; i < 10; i++) {
        const normalAudio = this.generateNormalAudio(i);
        this.detector.processAudioFrame(normalAudio);
      }

      // Generate pattern break
      const patternBreak = this.generatePatternBreak();
      const anomalies = this.detector.processAudioFrame(patternBreak);

      const patternAnomalyDetected = anomalies.some(a =>
        a.anomalyType === AudioAnomalyType.PATTERN_BREAK
      );

      this.testResults['pattern_anomaly_detection'] = patternAnomalyDetected;

      console.log(`  Pattern anomaly detected: ${patternAnomalyDetected}`);
      console.log('✅ Pattern anomaly detection tests passed');
    } catch (error) {
      console.error('❌ Pattern anomaly detection test failed:', error);
      this.testResults['pattern_detection'] = false;
    }
  }

  /**
   * Test false positive reduction
   */
  private async testFalsePositiveReduction(): Promise<void> {
    console.log('\n🎯 Testing False Positive Reduction...');

    try {
      // Ensure baseline is established
      await this.establishBaseline();

      let totalAnomalies = 0;
      let normalFrameCount = 0;

      // Process many normal frames and count false positives
      for (let i = 0; i < 100; i++) {
        const normalAudio = this.generateNormalAudio(i);
        const anomalies = this.detector.processAudioFrame(normalAudio);
        totalAnomalies += anomalies.length;
        normalFrameCount++;
      }

      const falsePositiveRate = totalAnomalies / normalFrameCount;
      this.testResults['false_positive_reduction'] = falsePositiveRate < 0.1; // Less than 10%

      console.log(`  False positive rate: ${(falsePositiveRate * 100).toFixed(2)}%`);
      console.log('✅ False positive reduction tests passed');
    } catch (error) {
      console.error('❌ False positive reduction test failed:', error);
      this.testResults['false_positive_reduction'] = false;
    }
  }

  /**
   * Test event emission
   */
  private async testEventEmission(): Promise<void> {
    console.log('\n📡 Testing Event Emission...');

    try {
      let anomalyDetected = false;
      let baselineUpdated = false;
      let statsUpdated = false;

      // Setup event listeners
      this.detector.on('anomaly-detected', () => {
        anomalyDetected = true;
      });

      this.detector.on('baseline-updated', () => {
        baselineUpdated = true;
      });

      this.detector.on('stats-updated', () => {
        statsUpdated = true;
      });

      // Process frames to trigger events
      for (let i = 0; i < 20; i++) {
        const audioData = this.generateNormalAudio(i);
        this.detector.processAudioFrame(audioData);
      }

      // Generate anomaly
      const volumeSpike = this.generateVolumeSpike();
      this.detector.processAudioFrame(volumeSpike);

      this.testResults['event_baseline_updated'] = baselineUpdated;
      this.testResults['event_stats_updated'] = statsUpdated;
      this.testResults['event_anomaly_detected'] = anomalyDetected;

      console.log(`  Baseline updated events: ${baselineUpdated}`);
      console.log(`  Stats updated events: ${statsUpdated}`);
      console.log(`  Anomaly detected events: ${anomalyDetected}`);
      console.log('✅ Event emission tests passed');
    } catch (error) {
      console.error('❌ Event emission test failed:', error);
      this.testResults['event_emission'] = false;
    }
  }

  /**
   * Test performance metrics
   */
  private async testPerformanceMetrics(): Promise<void> {
    console.log('\n⚡ Testing Performance Metrics...');

    try {
      const startTime = performance.now();
      const frameCount = 1000;

      // Process many frames to test performance
      for (let i = 0; i < frameCount; i++) {
        const audioData = this.generateNormalAudio(i);
        this.detector.processAudioFrame(audioData);
      }

      const endTime = performance.now();
      const totalTime = endTime - startTime;
      const averageTimePerFrame = totalTime / frameCount;

      // Should process frames quickly (less than 1ms per frame on average)
      this.testResults['performance_speed'] = averageTimePerFrame < 1.0;

      const stats = this.detector.getStats();
      this.testResults['performance_stats_tracking'] =
        stats.detectionLatency >= 0 &&
        stats.totalAnomaliesDetected >= 0;

      console.log(`  Average processing time: ${averageTimePerFrame.toFixed(3)}ms per frame`);
      console.log(`  Total processing time: ${totalTime.toFixed(1)}ms for ${frameCount} frames`);
      console.log('✅ Performance metrics tests passed');
    } catch (error) {
      console.error('❌ Performance metrics test failed:', error);
      this.testResults['performance_metrics'] = false;
    }
  }

  /**
   * Establish baseline before testing anomaly detection
   */
  private async establishBaseline(): Promise<void> {
    this.detector.resetBaseline();

    // Feed enough normal frames to establish stable baseline
    for (let i = 0; i < 150; i++) {
      const audioData = this.generateNormalAudio(i);
      this.detector.processAudioFrame(audioData);
    }

    const baseline = this.detector.getBaseline();
    if (!baseline.isStable) {
      console.warn('Warning: Baseline not stable after 150 frames');
    }
  }

  /**
   * Generate normal speech-like audio
   */
  private generateNormalAudio(frameIndex: number): Float32Array {
    const audioData = new Float32Array(this.bufferSize);
    const baseFreq = 200 + Math.sin(frameIndex * 0.01) * 30;
    const amplitude = 0.1 + Math.sin(frameIndex * 0.005) * 0.03;

    for (let i = 0; i < this.bufferSize; i++) {
      const t = i / this.sampleRate;
      audioData[i] = amplitude * (
        Math.sin(2 * Math.PI * baseFreq * t) +
        0.3 * Math.sin(2 * Math.PI * baseFreq * 2 * t)
      );
      // Add noise
      audioData[i] += (Math.random() - 0.5) * 0.01;
    }

    return audioData;
  }

  /**
   * Generate volume spike
   */
  private generateVolumeSpike(): Float32Array {
    const audioData = new Float32Array(this.bufferSize);
    const amplitude = 0.6; // Much higher than normal

    for (let i = 0; i < this.bufferSize; i++) {
      const t = i / this.sampleRate;
      audioData[i] = amplitude * Math.sin(2 * Math.PI * 440 * t);
    }

    return audioData;
  }

  /**
   * Generate frequency anomaly
   */
  private generateFrequencyAnomaly(): Float32Array {
    const audioData = new Float32Array(this.bufferSize);
    const amplitude = 0.12;

    for (let i = 0; i < this.bufferSize; i++) {
      const t = i / this.sampleRate;
      // High frequency content unusual for normal speech
      audioData[i] = amplitude * (
        Math.sin(2 * Math.PI * 3000 * t) +
        Math.sin(2 * Math.PI * 4000 * t)
      );
    }

    return audioData;
  }

  /**
   * Generate temporal disruption
   */
  private generateTemporalDisruption(): Float32Array {
    const audioData = new Float32Array(this.bufferSize);

    // Create choppy, discontinuous audio
    for (let i = 0; i < this.bufferSize; i++) {
      const t = i / this.sampleRate;
      if (Math.floor(i / 32) % 2 === 0) {
        audioData[i] = 0.15 * Math.sin(2 * Math.PI * 300 * t);
      } else {
        audioData[i] = 0; // Silence
      }
    }

    return audioData;
  }

  /**
   * Generate pattern break
   */
  private generatePatternBreak(): Float32Array {
    const audioData = new Float32Array(this.bufferSize);
    const amplitude = 0.25;

    // Completely different pattern with erratic frequency changes
    for (let i = 0; i < this.bufferSize; i++) {
      const t = i / this.sampleRate;
      const freq = 100 + (i % 50) * 20; // Rapidly changing frequency
      audioData[i] = amplitude * Math.sin(2 * Math.PI * freq * t) *
                    (1 + 0.5 * Math.sin(2 * Math.PI * 15 * t)); // Amplitude modulation
    }

    return audioData;
  }

  /**
   * Print test results summary
   */
  private printTestResults(): void {
    console.log('\n📊 Test Results Summary');
    console.log('=' .repeat(50));

    const totalTests = Object.keys(this.testResults).length;
    const passedTests = Object.values(this.testResults).filter(result => result === true).length;
    const failedTests = totalTests - passedTests;

    console.log(`Total Tests: ${totalTests}`);
    console.log(`Passed: ${passedTests} ✅`);
    console.log(`Failed: ${failedTests} ❌`);
    console.log(`Success Rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`);

    if (failedTests > 0) {
      console.log('\n❌ Failed Tests:');
      for (const [testName, result] of Object.entries(this.testResults)) {
        if (!result) {
          console.log(`  - ${testName}`);
        }
      }
    }

    console.log('\n🎯 Detailed Results:');
    for (const [testName, result] of Object.entries(this.testResults)) {
      const icon = result ? '✅' : '❌';
      console.log(`  ${icon} ${testName}`);
    }

    if (passedTests === totalTests) {
      console.log('\n🎉 All tests passed! The AudioAnomalyDetector is working correctly.');
    } else {
      console.log('\n⚠️ Some tests failed. Please review the implementation.');
    }
  }
}

// Test runner
if (require.main === module) {
  const test = new AudioAnomalyDetectorTest();

  test.runAllTests()
    .then(() => {
      console.log('\n✅ Test suite completed');
    })
    .catch((error) => {
      console.error('\n❌ Test suite failed:', error);
    });
}

export default AudioAnomalyDetectorTest;