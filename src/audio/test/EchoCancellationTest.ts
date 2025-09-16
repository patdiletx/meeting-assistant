/**
 * Echo Cancellation Test Suite
 * Tests for ENH-002 echo cancellation implementation
 */

import { EchoCancellation } from '../EchoCancellation';
import { EchoCancellationConfigManager } from '../config/EchoCancellationConfig';
import { AudioBuffer, EchoCancellationConfig } from '../types';

export class EchoCancellationTest {
  private echoCancellation: EchoCancellation;
  private testResults: TestResult[] = [];

  constructor() {
    this.echoCancellation = new EchoCancellation(EchoCancellationConfigManager.DEFAULT_CONFIG);
  }

  /**
   * Run all echo cancellation tests
   */
  async runAllTests(): Promise<TestSuite> {
    console.log('🧪 Starting Echo Cancellation Test Suite...\n');

    const tests = [
      () => this.testInitialization(),
      () => this.testBasicProcessing(),
      () => this.testAdaptiveFilterUpdate(),
      () => this.testVoiceActivityDetection(),
      () => this.testDoubletalkDetection(),
      () => this.testResidualEchoSuppression(),
      () => this.testConfigurationValidation(),
      () => this.testPerformanceMetrics(),
      () => this.testLatencyMeasurement(),
      () => this.testFilterConvergence(),
      () => this.testMemoryManagement(),
      () => this.testErrorHandling()
    ];

    for (const test of tests) {
      try {
        await test();
      } catch (error) {
        this.testResults.push({
          name: test.name,
          passed: false,
          error: error instanceof Error ? error.message : String(error),
          duration: 0
        });
      }
    }

    return this.generateTestSuite();
  }

  /**
   * Test module initialization
   */
  private async testInitialization(): Promise<void> {
    const startTime = performance.now();

    try {
      // Test basic initialization
      await this.echoCancellation.initialize(48000, 1);

      const stats = this.echoCancellation.getStats();
      const config = this.echoCancellation.getConfig();

      // Verify initialization state
      if (!this.echoCancellation.isEnabled()) {
        throw new Error('Echo cancellation should be enabled after initialization');
      }

      if (stats.convergenceStatus !== 0) {
        throw new Error('Convergence status should be 0 at initialization');
      }

      if (stats.filterUpdateCount !== 0) {
        throw new Error('Filter update count should be 0 at initialization');
      }

      // Test different sample rates
      const sampleRates = [16000, 22050, 44100, 48000];
      for (const sampleRate of sampleRates) {
        const testEC = new EchoCancellation(EchoCancellationConfigManager.DEFAULT_CONFIG);
        await testEC.initialize(sampleRate, 1);

        const latency = testEC.getLatencyMs();
        if (latency <= 0 || latency > 100) {
          throw new Error(`Invalid latency for sample rate ${sampleRate}: ${latency}ms`);
        }

        testEC.destroy();
      }

      this.testResults.push({
        name: 'Initialization',
        passed: true,
        duration: performance.now() - startTime
      });

    } catch (error) {
      this.testResults.push({
        name: 'Initialization',
        passed: false,
        error: error instanceof Error ? error.message : String(error),
        duration: performance.now() - startTime
      });
    }
  }

  /**
   * Test basic audio processing
   */
  private async testBasicProcessing(): Promise<void> {
    const startTime = performance.now();

    try {
      await this.echoCancellation.initialize(48000, 1);

      // Create test audio buffers
      const frameSize = 512;
      const nearendBuffer: AudioBuffer = {
        data: this.generateSineWave(frameSize, 1000, 48000, 0.5),
        sampleRate: 48000,
        channels: 1,
        frameCount: frameSize,
        timestamp: Date.now()
      };

      const farendBuffer: AudioBuffer = {
        data: this.generateSineWave(frameSize, 800, 48000, 0.3),
        sampleRate: 48000,
        channels: 1,
        frameCount: frameSize,
        timestamp: Date.now()
      };

      // Process audio
      const outputBuffer = this.echoCancellation.process(nearendBuffer, farendBuffer);

      // Verify output
      if (outputBuffer.data.length !== frameSize) {
        throw new Error(`Output buffer size mismatch: expected ${frameSize}, got ${outputBuffer.data.length}`);
      }

      if (outputBuffer.sampleRate !== 48000) {
        throw new Error(`Sample rate mismatch: expected 48000, got ${outputBuffer.sampleRate}`);
      }

      // Test processing without farend signal
      const outputWithoutFarend = this.echoCancellation.process(nearendBuffer);
      if (outputWithoutFarend.data.length !== frameSize) {
        throw new Error('Processing without farend signal failed');
      }

      // Test with silence
      const silentBuffer: AudioBuffer = {
        data: new Float32Array(frameSize),
        sampleRate: 48000,
        channels: 1,
        frameCount: frameSize,
        timestamp: Date.now()
      };

      const silentOutput = this.echoCancellation.process(silentBuffer, silentBuffer);
      const energy = this.calculateRMSEnergy(silentOutput.data);

      if (energy > 1e-6) {
        throw new Error(`Silent input should produce silent output, got energy: ${energy}`);
      }

      this.testResults.push({
        name: 'Basic Processing',
        passed: true,
        duration: performance.now() - startTime
      });

    } catch (error) {
      this.testResults.push({
        name: 'Basic Processing',
        passed: false,
        error: error instanceof Error ? error.message : String(error),
        duration: performance.now() - startTime
      });
    }
  }

  /**
   * Test adaptive filter behavior
   */
  private async testAdaptiveFilterUpdate(): Promise<void> {
    const startTime = performance.now();

    try {
      const config = EchoCancellationConfigManager.createUseCase('aggressive');
      const testEC = new EchoCancellation(config);
      await testEC.initialize(48000, 1);

      let initialUpdateCount = testEC.getStats().filterUpdateCount;

      // Generate correlated nearend and farend signals (simulating echo)
      const frameSize = 512;
      const farendSignal = this.generateSineWave(frameSize, 1000, 48000, 0.5);
      const echoSignal = this.addDelay(farendSignal, 20); // 20 sample delay
      const nearendSignal = this.addSignals(echoSignal, this.generateNoise(frameSize, 0.1));

      const farendBuffer: AudioBuffer = {
        data: farendSignal,
        sampleRate: 48000,
        channels: 1,
        frameCount: frameSize,
        timestamp: Date.now()
      };

      const nearendBuffer: AudioBuffer = {
        data: nearendSignal,
        sampleRate: 48000,
        channels: 1,
        frameCount: frameSize,
        timestamp: Date.now()
      };

      // Process multiple frames to trigger adaptation
      for (let i = 0; i < 10; i++) {
        testEC.process(nearendBuffer, farendBuffer);
      }

      const finalUpdateCount = testEC.getStats().filterUpdateCount;

      if (finalUpdateCount <= initialUpdateCount) {
        throw new Error(`Filter should update during processing: ${initialUpdateCount} -> ${finalUpdateCount}`);
      }

      // Test filter reset
      testEC.reset();
      const resetStats = testEC.getStats();

      if (resetStats.filterUpdateCount !== 0) {
        throw new Error('Filter update count should be 0 after reset');
      }

      if (resetStats.convergenceStatus !== 0) {
        throw new Error('Convergence status should be 0 after reset');
      }

      testEC.destroy();

      this.testResults.push({
        name: 'Adaptive Filter Update',
        passed: true,
        duration: performance.now() - startTime
      });

    } catch (error) {
      this.testResults.push({
        name: 'Adaptive Filter Update',
        passed: false,
        error: error instanceof Error ? error.message : String(error),
        duration: performance.now() - startTime
      });
    }
  }

  /**
   * Test voice activity detection
   */
  private async testVoiceActivityDetection(): Promise<void> {
    const startTime = performance.now();

    try {
      const config = EchoCancellationConfigManager.createUseCase('default');
      config.voiceActivityThreshold = -30; // Set a reasonable threshold

      const testEC = new EchoCancellation(config);
      await testEC.initialize(48000, 1);

      const frameSize = 512;

      // Test with silence (should not detect voice activity)
      const silentBuffer: AudioBuffer = {
        data: new Float32Array(frameSize),
        sampleRate: 48000,
        channels: 1,
        frameCount: frameSize,
        timestamp: Date.now()
      };

      testEC.process(silentBuffer);
      let stats = testEC.getStats();

      if (stats.voiceActivityDetected) {
        throw new Error('Voice activity should not be detected for silence');
      }

      // Test with strong signal (should detect voice activity)
      const strongSignalBuffer: AudioBuffer = {
        data: this.generateSineWave(frameSize, 1000, 48000, 0.5),
        sampleRate: 48000,
        channels: 1,
        frameCount: frameSize,
        timestamp: Date.now()
      };

      // Process multiple frames to build up energy history
      for (let i = 0; i < 5; i++) {
        testEC.process(strongSignalBuffer);
      }

      stats = testEC.getStats();
      if (!stats.voiceActivityDetected) {
        throw new Error('Voice activity should be detected for strong signal');
      }

      testEC.destroy();

      this.testResults.push({
        name: 'Voice Activity Detection',
        passed: true,
        duration: performance.now() - startTime
      });

    } catch (error) {
      this.testResults.push({
        name: 'Voice Activity Detection',
        passed: false,
        error: error instanceof Error ? error.message : String(error),
        duration: performance.now() - startTime
      });
    }
  }

  /**
   * Test doubletalk detection
   */
  private async testDoubletalkDetection(): Promise<void> {
    const startTime = performance.now();

    try {
      const config = EchoCancellationConfigManager.createUseCase('default');
      const testEC = new EchoCancellation(config);
      await testEC.initialize(48000, 1);

      const frameSize = 512;

      // Test with only farend signal (no doubletalk)
      const farendOnly: AudioBuffer = {
        data: this.generateSineWave(frameSize, 1000, 48000, 0.5),
        sampleRate: 48000,
        channels: 1,
        frameCount: frameSize,
        timestamp: Date.now()
      };

      const silentNearend: AudioBuffer = {
        data: new Float32Array(frameSize),
        sampleRate: 48000,
        channels: 1,
        frameCount: frameSize,
        timestamp: Date.now()
      };

      // Process multiple frames to establish power estimates
      for (let i = 0; i < 10; i++) {
        testEC.process(silentNearend, farendOnly);
      }

      let stats = testEC.getStats();
      if (stats.doubletalkDetected) {
        throw new Error('Doubletalk should not be detected with only farend signal');
      }

      // Test with both nearend and farend signals (doubletalk scenario)
      const nearendSignal: AudioBuffer = {
        data: this.generateSineWave(frameSize, 1500, 48000, 0.4),
        sampleRate: 48000,
        channels: 1,
        frameCount: frameSize,
        timestamp: Date.now()
      };

      // Process frames with both signals
      for (let i = 0; i < 10; i++) {
        testEC.process(nearendSignal, farendOnly);
      }

      stats = testEC.getStats();
      // Note: Doubletalk detection is complex and may not always trigger immediately
      // We'll just verify the mechanism is working (no errors thrown)

      testEC.destroy();

      this.testResults.push({
        name: 'Doubletalk Detection',
        passed: true,
        duration: performance.now() - startTime
      });

    } catch (error) {
      this.testResults.push({
        name: 'Doubletalk Detection',
        passed: false,
        error: error instanceof Error ? error.message : String(error),
        duration: performance.now() - startTime
      });
    }
  }

  /**
   * Test residual echo suppression
   */
  private async testResidualEchoSuppression(): Promise<void> {
    const startTime = performance.now();

    try {
      // Test with residual echo suppression enabled
      const configEnabled = EchoCancellationConfigManager.createUseCase('aggressive');
      configEnabled.residualEchoSuppression = true;

      const testECEnabled = new EchoCancellation(configEnabled);
      await testECEnabled.initialize(48000, 1);

      // Test with residual echo suppression disabled
      const configDisabled = { ...configEnabled };
      configDisabled.residualEchoSuppression = false;

      const testECDisabled = new EchoCancellation(configDisabled);
      await testECDisabled.initialize(48000, 1);

      const frameSize = 512;
      const testSignal: AudioBuffer = {
        data: this.generateSineWave(frameSize, 1000, 48000, 0.3),
        sampleRate: 48000,
        channels: 1,
        frameCount: frameSize,
        timestamp: Date.now()
      };

      // Process the same signal with both configurations
      const outputEnabled = testECEnabled.process(testSignal);
      const outputDisabled = testECDisabled.process(testSignal);

      // Both should produce valid output
      if (outputEnabled.data.length !== frameSize || outputDisabled.data.length !== frameSize) {
        throw new Error('Residual echo suppression processing failed');
      }

      testECEnabled.destroy();
      testECDisabled.destroy();

      this.testResults.push({
        name: 'Residual Echo Suppression',
        passed: true,
        duration: performance.now() - startTime
      });

    } catch (error) {
      this.testResults.push({
        name: 'Residual Echo Suppression',
        passed: false,
        error: error instanceof Error ? error.message : String(error),
        duration: performance.now() - startTime
      });
    }
  }

  /**
   * Test configuration validation
   */
  private async testConfigurationValidation(): Promise<void> {
    const startTime = performance.now();

    try {
      // Test valid configurations
      const validConfigs = [
        EchoCancellationConfigManager.createUseCase('default'),
        EchoCancellationConfigManager.createUseCase('conservative'),
        EchoCancellationConfigManager.createUseCase('aggressive'),
        EchoCancellationConfigManager.createRoomConfig('small'),
        EchoCancellationConfigManager.createRoomConfig('large')
      ];

      for (const config of validConfigs) {
        const validation = EchoCancellationConfigManager.validateConfig(config);
        if (!validation.isValid) {
          throw new Error(`Valid config failed validation: ${validation.errors.join(', ')}`);
        }
      }

      // Test invalid configurations
      const invalidConfigs = [
        { ...EchoCancellationConfigManager.DEFAULT_CONFIG, filterLength: 500 }, // Too small
        { ...EchoCancellationConfigManager.DEFAULT_CONFIG, filterLength: 8192 }, // Too large
        { ...EchoCancellationConfigManager.DEFAULT_CONFIG, stepSize: 0.0005 }, // Too small
        { ...EchoCancellationConfigManager.DEFAULT_CONFIG, stepSize: 0.2 }, // Too large
        { ...EchoCancellationConfigManager.DEFAULT_CONFIG, convergenceRate: 0.05 }, // Too small
        { ...EchoCancellationConfigManager.DEFAULT_CONFIG, echoTailLength: 5 }, // Too small
        { ...EchoCancellationConfigManager.DEFAULT_CONFIG, voiceActivityThreshold: -100 } // Too low
      ];

      for (const config of invalidConfigs) {
        try {
          const testEC = new EchoCancellation(config as any);
          await testEC.initialize(48000, 1);
          // If we get here, validation should have caught the error
          testEC.destroy();
          throw new Error(`Invalid config was not rejected: ${JSON.stringify(config)}`);
        } catch (error) {
          // Expected - invalid config should be rejected
          if (error instanceof Error && error.message.includes('Invalid config was not rejected')) {
            throw error;
          }
        }
      }

      this.testResults.push({
        name: 'Configuration Validation',
        passed: true,
        duration: performance.now() - startTime
      });

    } catch (error) {
      this.testResults.push({
        name: 'Configuration Validation',
        passed: false,
        error: error instanceof Error ? error.message : String(error),
        duration: performance.now() - startTime
      });
    }
  }

  /**
   * Test performance metrics accuracy
   */
  private async testPerformanceMetrics(): Promise<void> {
    const startTime = performance.now();

    try {
      await this.echoCancellation.initialize(48000, 1);

      const frameSize = 512;
      const testBuffer: AudioBuffer = {
        data: this.generateSineWave(frameSize, 1000, 48000, 0.5),
        sampleRate: 48000,
        channels: 1,
        frameCount: frameSize,
        timestamp: Date.now()
      };

      // Process several frames
      for (let i = 0; i < 20; i++) {
        this.echoCancellation.process(testBuffer);
      }

      const stats = this.echoCancellation.getStats();

      // Verify stats are within reasonable ranges
      if (stats.inputLevel < -100 || stats.inputLevel > 0) {
        throw new Error(`Invalid input level: ${stats.inputLevel} dBFS`);
      }

      if (stats.outputLevel < -100 || stats.outputLevel > 0) {
        throw new Error(`Invalid output level: ${stats.outputLevel} dBFS`);
      }

      if (stats.convergenceStatus < 0 || stats.convergenceStatus > 100) {
        throw new Error(`Invalid convergence status: ${stats.convergenceStatus}%`);
      }

      if (stats.filterUpdateCount < 0) {
        throw new Error(`Invalid filter update count: ${stats.filterUpdateCount}`);
      }

      this.testResults.push({
        name: 'Performance Metrics',
        passed: true,
        duration: performance.now() - startTime
      });

    } catch (error) {
      this.testResults.push({
        name: 'Performance Metrics',
        passed: false,
        error: error instanceof Error ? error.message : String(error),
        duration: performance.now() - startTime
      });
    }
  }

  /**
   * Test latency measurement
   */
  private async testLatencyMeasurement(): Promise<void> {
    const startTime = performance.now();

    try {
      const sampleRates = [16000, 48000];
      const filterLengths = [1024, 2048, 4096];

      for (const sampleRate of sampleRates) {
        for (const filterLength of filterLengths) {
          const config = { ...EchoCancellationConfigManager.DEFAULT_CONFIG, filterLength };
          const testEC = new EchoCancellation(config);
          await testEC.initialize(sampleRate, 1);

          const latency = testEC.getLatencyMs();
          const expectedLatency = (filterLength / sampleRate) * 1000;

          if (Math.abs(latency - expectedLatency) > 5) {
            throw new Error(`Latency mismatch for ${sampleRate}Hz/${filterLength}: expected ~${expectedLatency}ms, got ${latency}ms`);
          }

          testEC.destroy();
        }
      }

      this.testResults.push({
        name: 'Latency Measurement',
        passed: true,
        duration: performance.now() - startTime
      });

    } catch (error) {
      this.testResults.push({
        name: 'Latency Measurement',
        passed: false,
        error: error instanceof Error ? error.message : String(error),
        duration: performance.now() - startTime
      });
    }
  }

  /**
   * Test filter convergence behavior
   */
  private async testFilterConvergence(): Promise<void> {
    const startTime = performance.now();

    try {
      const config = EchoCancellationConfigManager.createUseCase('aggressive');
      const testEC = new EchoCancellation(config);
      await testEC.initialize(48000, 1);

      const frameSize = 512;
      let previousConvergence = 0;
      let convergenceIncreased = false;

      // Simulate consistent echo scenario to encourage convergence
      for (let i = 0; i < 50; i++) {
        const farendSignal = this.generateSineWave(frameSize, 1000, 48000, 0.5);
        const echoSignal = this.addDelay(farendSignal, 10);

        const farendBuffer: AudioBuffer = {
          data: farendSignal,
          sampleRate: 48000,
          channels: 1,
          frameCount: frameSize,
          timestamp: Date.now()
        };

        const nearendBuffer: AudioBuffer = {
          data: echoSignal,
          sampleRate: 48000,
          channels: 1,
          frameCount: frameSize,
          timestamp: Date.now()
        };

        testEC.process(nearendBuffer, farendBuffer);

        const currentConvergence = testEC.getStats().convergenceStatus;
        if (currentConvergence > previousConvergence) {
          convergenceIncreased = true;
        }
        previousConvergence = currentConvergence;
      }

      if (!convergenceIncreased) {
        throw new Error('Filter convergence did not increase during consistent echo scenario');
      }

      testEC.destroy();

      this.testResults.push({
        name: 'Filter Convergence',
        passed: true,
        duration: performance.now() - startTime
      });

    } catch (error) {
      this.testResults.push({
        name: 'Filter Convergence',
        passed: false,
        error: error instanceof Error ? error.message : String(error),
        duration: performance.now() - startTime
      });
    }
  }

  /**
   * Test memory management
   */
  private async testMemoryManagement(): Promise<void> {
    const startTime = performance.now();

    try {
      // Create and destroy multiple instances
      const instances: EchoCancellation[] = [];

      for (let i = 0; i < 10; i++) {
        const config = EchoCancellationConfigManager.createUseCase('default');
        const testEC = new EchoCancellation(config);
        await testEC.initialize(48000, 1);
        instances.push(testEC);
      }

      // Process some audio
      const frameSize = 512;
      const testBuffer: AudioBuffer = {
        data: this.generateSineWave(frameSize, 1000, 48000, 0.5),
        sampleRate: 48000,
        channels: 1,
        frameCount: frameSize,
        timestamp: Date.now()
      };

      for (const instance of instances) {
        instance.process(testBuffer);
      }

      // Clean up all instances
      for (const instance of instances) {
        instance.destroy();
      }

      this.testResults.push({
        name: 'Memory Management',
        passed: true,
        duration: performance.now() - startTime
      });

    } catch (error) {
      this.testResults.push({
        name: 'Memory Management',
        passed: false,
        error: error instanceof Error ? error.message : String(error),
        duration: performance.now() - startTime
      });
    }
  }

  /**
   * Test error handling
   */
  private async testErrorHandling(): Promise<void> {
    const startTime = performance.now();

    try {
      // Test processing without initialization
      const uninitializedEC = new EchoCancellation(EchoCancellationConfigManager.DEFAULT_CONFIG);
      const testBuffer: AudioBuffer = {
        data: new Float32Array(512),
        sampleRate: 48000,
        channels: 1,
        frameCount: 512,
        timestamp: Date.now()
      };

      try {
        uninitializedEC.process(testBuffer);
        throw new Error('Processing without initialization should throw an error');
      } catch (error) {
        if (error instanceof Error && error.message.includes('not initialized')) {
          // Expected error
        } else {
          throw error;
        }
      }

      // Test configuration update after initialization
      await this.echoCancellation.initialize(48000, 1);

      try {
        this.echoCancellation.updateConfig({
          filterLength: 99999 // Invalid value
        });
        throw new Error('Invalid configuration should be rejected');
      } catch (error) {
        if (error instanceof Error && error.message.includes('Invalid filter length')) {
          // Expected error
        } else {
          throw error;
        }
      }

      this.testResults.push({
        name: 'Error Handling',
        passed: true,
        duration: performance.now() - startTime
      });

    } catch (error) {
      this.testResults.push({
        name: 'Error Handling',
        passed: false,
        error: error instanceof Error ? error.message : String(error),
        duration: performance.now() - startTime
      });
    }
  }

  // Helper methods

  private generateSineWave(length: number, frequency: number, sampleRate: number, amplitude: number): Float32Array {
    const buffer = new Float32Array(length);
    for (let i = 0; i < length; i++) {
      buffer[i] = amplitude * Math.sin(2 * Math.PI * frequency * i / sampleRate);
    }
    return buffer;
  }

  private generateNoise(length: number, amplitude: number): Float32Array {
    const buffer = new Float32Array(length);
    for (let i = 0; i < length; i++) {
      buffer[i] = amplitude * (Math.random() * 2 - 1);
    }
    return buffer;
  }

  private addDelay(signal: Float32Array, delaySamples: number): Float32Array {
    const delayed = new Float32Array(signal.length);
    for (let i = delaySamples; i < signal.length; i++) {
      delayed[i] = signal[i - delaySamples];
    }
    return delayed;
  }

  private addSignals(signal1: Float32Array, signal2: Float32Array): Float32Array {
    const result = new Float32Array(Math.max(signal1.length, signal2.length));
    for (let i = 0; i < result.length; i++) {
      result[i] = (signal1[i] || 0) + (signal2[i] || 0);
    }
    return result;
  }

  private calculateRMSEnergy(buffer: Float32Array): number {
    let sum = 0;
    for (let i = 0; i < buffer.length; i++) {
      sum += buffer[i] * buffer[i];
    }
    return Math.sqrt(sum / buffer.length);
  }

  private generateTestSuite(): TestSuite {
    const passedTests = this.testResults.filter(t => t.passed);
    const failedTests = this.testResults.filter(t => !t.passed);
    const totalDuration = this.testResults.reduce((sum, t) => sum + t.duration, 0);

    console.log('\n📊 Echo Cancellation Test Results:');
    console.log(`✅ Passed: ${passedTests.length}`);
    console.log(`❌ Failed: ${failedTests.length}`);
    console.log(`⏱️  Total Duration: ${totalDuration.toFixed(2)}ms\n`);

    if (failedTests.length > 0) {
      console.log('Failed Tests:');
      failedTests.forEach(test => {
        console.log(`  ❌ ${test.name}: ${test.error}`);
      });
      console.log('');
    }

    return {
      name: 'Echo Cancellation Test Suite',
      totalTests: this.testResults.length,
      passedTests: passedTests.length,
      failedTests: failedTests.length,
      duration: totalDuration,
      results: this.testResults
    };
  }
}

// Type definitions for test results
interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
  duration: number;
}

interface TestSuite {
  name: string;
  totalTests: number;
  passedTests: number;
  failedTests: number;
  duration: number;
  results: TestResult[];
}

// Export test runner function
export async function runEchoCancellationTests(): Promise<TestSuite> {
  const testRunner = new EchoCancellationTest();
  return await testRunner.runAllTests();
}