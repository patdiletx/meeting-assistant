/**
 * Adaptive Noise Reduction Test Suite
 * Task AI-006: Test and validate noise adaptation functionality
 * Based on AUDIO_PROCESSING.md section 2.1
 */

import {
  AdaptiveNoiseReduction,
  AdaptiveNoiseReductionConfig
} from '../adaptive/AdaptiveNoiseReduction';
import {
  NoiseProfiler,
  NoiseProfilerConfig,
  AdaptiveNoiseProfile
} from '../adaptive/NoiseProfiler';
import { AudioBuffer } from '../types';

interface TestResult {
  testName: string;
  passed: boolean;
  duration: number;
  error?: string;
  details?: any;
}

interface TestSuite {
  name: string;
  results: TestResult[];
  totalPassed: number;
  totalFailed: number;
  totalDuration: number;
}

export class AdaptiveNoiseReductionTest {
  private sampleRate: number = 48000;
  private frameSize: number = 512;

  constructor() {}

  /**
   * Run all tests
   */
  async runAllTests(): Promise<TestSuite> {
    console.log('🧪 Starting Adaptive Noise Reduction Test Suite...');

    const testSuite: TestSuite = {
      name: 'Adaptive Noise Reduction',
      results: [],
      totalPassed: 0,
      totalFailed: 0,
      totalDuration: 0
    };

    const tests = [
      () => this.testNoiseProfilerInitialization(),
      () => this.testAdaptiveNoiseReductionInitialization(),
      () => this.testProfileCreation(),
      () => this.testEnvironmentDetection(),
      () => this.testProfileSwitching(),
      () => this.testAudioProcessing(),
      () => this.testAdaptationLearning(),
      () => this.testManualProfileOverride(),
      () => this.testConfigurationUpdates(),
      () => this.testResourceCleanup()
    ];

    for (const test of tests) {
      const result = await test();
      testSuite.results.push(result);

      if (result.passed) {
        testSuite.totalPassed++;
        console.log(`✅ ${result.testName} - ${result.duration}ms`);
      } else {
        testSuite.totalFailed++;
        console.log(`❌ ${result.testName} - ${result.error}`);
      }

      testSuite.totalDuration += result.duration;
    }

    this.printTestSummary(testSuite);
    return testSuite;
  }

  /**
   * Test noise profiler initialization
   */
  private async testNoiseProfilerInitialization(): Promise<TestResult> {
    const startTime = performance.now();

    try {
      const config: NoiseProfilerConfig = {
        enabled: true,
        learningRate: 0.05,
        profileSwitchThreshold: 0.8,
        maxProfiles: 10,
        minLearningDuration: 1000, // Shorter for testing
        adaptationWindow: 1000,
        stabilityThreshold: 0.7,
        autoCreateProfiles: true,
        profileRetentionDays: 30,
        spectralAnalysisBands: 32
      };

      const profiler = new NoiseProfiler(config);
      const initialized = await profiler.initialize(this.sampleRate);

      if (!initialized) {
        throw new Error('Profiler initialization failed');
      }

      const profiles = profiler.getProfiles();
      if (profiles.length === 0) {
        throw new Error('No default profiles created');
      }

      profiler.destroy();

      return {
        testName: 'Noise Profiler Initialization',
        passed: true,
        duration: performance.now() - startTime,
        details: { profilesCreated: profiles.length }
      };

    } catch (error) {
      return {
        testName: 'Noise Profiler Initialization',
        passed: false,
        duration: performance.now() - startTime,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  }

  /**
   * Test adaptive noise reduction initialization
   */
  private async testAdaptiveNoiseReductionInitialization(): Promise<TestResult> {
    const startTime = performance.now();

    try {
      const config: AdaptiveNoiseReductionConfig = {
        enabled: true,
        intensity: 'medium',
        adaptiveMode: true,
        fallbackToJS: true,
        enableAdaptiveProfile: true,
        profileSwitchSmoothness: 0.7,
        environmentLearningEnabled: true,
        manualProfileOverride: false,
        adaptationSensitivity: 0.6,
        profileConfidenceThreshold: 0.75,
        profiler: {
          enabled: true,
          learningRate: 0.05,
          profileSwitchThreshold: 0.8,
          maxProfiles: 10,
          minLearningDuration: 1000,
          adaptationWindow: 1000,
          stabilityThreshold: 0.7,
          autoCreateProfiles: true,
          profileRetentionDays: 30,
          spectralAnalysisBands: 32
        }
      };

      const adaptiveNR = new AdaptiveNoiseReduction(config);
      const initialized = await adaptiveNR.initialize(this.sampleRate);

      if (!initialized) {
        throw new Error('Adaptive noise reduction initialization failed');
      }

      const stats = adaptiveNR.getStats();
      if (stats.availableProfiles === 0) {
        throw new Error('No noise profiles available');
      }

      adaptiveNR.destroy();

      return {
        testName: 'Adaptive Noise Reduction Initialization',
        passed: true,
        duration: performance.now() - startTime,
        details: { availableProfiles: stats.availableProfiles }
      };

    } catch (error) {
      return {
        testName: 'Adaptive Noise Reduction Initialization',
        passed: false,
        duration: performance.now() - startTime,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  }

  /**
   * Test profile creation
   */
  private async testProfileCreation(): Promise<TestResult> {
    const startTime = performance.now();

    try {
      const profiler = new NoiseProfiler({
        enabled: true,
        learningRate: 0.1,
        profileSwitchThreshold: 0.8,
        maxProfiles: 10,
        minLearningDuration: 500,
        adaptationWindow: 500,
        stabilityThreshold: 0.7,
        autoCreateProfiles: true,
        profileRetentionDays: 30,
        spectralAnalysisBands: 32
      });

      await profiler.initialize(this.sampleRate);

      const initialProfiles = profiler.getProfiles().length;

      // Simulate audio that should create a new profile
      const audioBuffer = this.createTestAudioBuffer('noisy');

      // Process audio multiple times to trigger profile creation
      for (let i = 0; i < 10; i++) {
        profiler.processAudio(audioBuffer);
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      const finalProfiles = profiler.getProfiles().length;
      profiler.destroy();

      // Should have same or more profiles (might not create new if matches existing)
      if (finalProfiles < initialProfiles) {
        throw new Error('Profile count decreased unexpectedly');
      }

      return {
        testName: 'Profile Creation',
        passed: true,
        duration: performance.now() - startTime,
        details: { initialProfiles, finalProfiles }
      };

    } catch (error) {
      return {
        testName: 'Profile Creation',
        passed: false,
        duration: performance.now() - startTime,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  }

  /**
   * Test environment detection
   */
  private async testEnvironmentDetection(): Promise<TestResult> {
    const startTime = performance.now();

    try {
      const profiler = new NoiseProfiler({
        enabled: true,
        learningRate: 0.1,
        profileSwitchThreshold: 0.5, // Lower threshold for testing
        maxProfiles: 10,
        minLearningDuration: 500,
        adaptationWindow: 500,
        stabilityThreshold: 0.7,
        autoCreateProfiles: false, // Disable auto-creation for this test
        profileRetentionDays: 30,
        spectralAnalysisBands: 32
      });

      await profiler.initialize(this.sampleRate);

      // Test different audio environments
      const environments = ['quiet', 'noisy', 'office'];
      const detections: string[] = [];

      for (const env of environments) {
        const audioBuffer = this.createTestAudioBuffer(env);
        const detection = profiler.processAudio(audioBuffer);

        if (detection.environmentType) {
          detections.push(detection.environmentType);
        }

        await new Promise(resolve => setTimeout(resolve, 100));
      }

      profiler.destroy();

      if (detections.length === 0) {
        throw new Error('No environment detections occurred');
      }

      return {
        testName: 'Environment Detection',
        passed: true,
        duration: performance.now() - startTime,
        details: { detections }
      };

    } catch (error) {
      return {
        testName: 'Environment Detection',
        passed: false,
        duration: performance.now() - startTime,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  }

  /**
   * Test profile switching
   */
  private async testProfileSwitching(): Promise<TestResult> {
    const startTime = performance.now();

    try {
      const adaptiveNR = new AdaptiveNoiseReduction({
        enabled: true,
        intensity: 'medium',
        adaptiveMode: true,
        fallbackToJS: true,
        enableAdaptiveProfile: true,
        profileSwitchSmoothness: 0.7,
        environmentLearningEnabled: true,
        manualProfileOverride: false,
        adaptationSensitivity: 0.6,
        profileConfidenceThreshold: 0.5, // Lower for testing
        profiler: {
          enabled: true,
          learningRate: 0.1,
          profileSwitchThreshold: 0.5,
          maxProfiles: 10,
          minLearningDuration: 500,
          adaptationWindow: 500,
          stabilityThreshold: 0.7,
          autoCreateProfiles: false,
          profileRetentionDays: 30,
          spectralAnalysisBands: 32
        }
      });

      await adaptiveNR.initialize(this.sampleRate);

      const profiles = adaptiveNR.getProfiles();
      if (profiles.length < 2) {
        throw new Error('Need at least 2 profiles for switching test');
      }

      // Test manual profile switching
      const profile1 = profiles[0];
      const profile2 = profiles[1];

      const switched1 = adaptiveNR.setActiveProfile(profile1.id);
      if (!switched1) {
        throw new Error('Failed to switch to first profile');
      }

      const currentProfile1 = adaptiveNR.getCurrentProfile();
      if (!currentProfile1 || currentProfile1.id !== profile1.id) {
        throw new Error('Profile switch did not take effect');
      }

      const switched2 = adaptiveNR.setActiveProfile(profile2.id);
      if (!switched2) {
        throw new Error('Failed to switch to second profile');
      }

      const stats = adaptiveNR.getStats();
      adaptiveNR.destroy();

      return {
        testName: 'Profile Switching',
        passed: true,
        duration: performance.now() - startTime,
        details: { profileSwitches: stats.totalProfileSwitches }
      };

    } catch (error) {
      return {
        testName: 'Profile Switching',
        passed: false,
        duration: performance.now() - startTime,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  }

  /**
   * Test audio processing
   */
  private async testAudioProcessing(): Promise<TestResult> {
    const startTime = performance.now();

    try {
      const adaptiveNR = new AdaptiveNoiseReduction({
        enabled: true,
        intensity: 'medium',
        adaptiveMode: true,
        fallbackToJS: true,
        enableAdaptiveProfile: true,
        profileSwitchSmoothness: 0.7,
        environmentLearningEnabled: true,
        manualProfileOverride: false,
        adaptationSensitivity: 0.6,
        profileConfidenceThreshold: 0.75,
        profiler: {
          enabled: true,
          learningRate: 0.05,
          profileSwitchThreshold: 0.8,
          maxProfiles: 10,
          minLearningDuration: 500,
          adaptationWindow: 500,
          stabilityThreshold: 0.7,
          autoCreateProfiles: true,
          profileRetentionDays: 30,
          spectralAnalysisBands: 32
        }
      });

      await adaptiveNR.initialize(this.sampleRate);

      const inputBuffer = this.createTestAudioBuffer('noisy');
      const outputBuffer = adaptiveNR.process(inputBuffer);

      if (!outputBuffer) {
        throw new Error('No output buffer returned');
      }

      if (outputBuffer.data.length !== inputBuffer.data.length) {
        throw new Error('Output buffer size mismatch');
      }

      if (outputBuffer.sampleRate !== inputBuffer.sampleRate) {
        throw new Error('Sample rate mismatch');
      }

      const stats = adaptiveNR.getStats();
      adaptiveNR.destroy();

      return {
        testName: 'Audio Processing',
        passed: true,
        duration: performance.now() - startTime,
        details: {
          inputSize: inputBuffer.data.length,
          outputSize: outputBuffer.data.length,
          processingLatency: stats.processingLatency
        }
      };

    } catch (error) {
      return {
        testName: 'Audio Processing',
        passed: false,
        duration: performance.now() - startTime,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  }

  /**
   * Test adaptation learning
   */
  private async testAdaptationLearning(): Promise<TestResult> {
    const startTime = performance.now();

    try {
      const adaptiveNR = new AdaptiveNoiseReduction({
        enabled: true,
        intensity: 'medium',
        adaptiveMode: true,
        fallbackToJS: true,
        enableAdaptiveProfile: true,
        profileSwitchSmoothness: 0.7,
        environmentLearningEnabled: true,
        manualProfileOverride: false,
        adaptationSensitivity: 0.8,
        profileConfidenceThreshold: 0.75,
        profiler: {
          enabled: true,
          learningRate: 0.1,
          profileSwitchThreshold: 0.8,
          maxProfiles: 10,
          minLearningDuration: 500,
          adaptationWindow: 500,
          stabilityThreshold: 0.7,
          autoCreateProfiles: true,
          profileRetentionDays: 30,
          spectralAnalysisBands: 32
        }
      });

      await adaptiveNR.initialize(this.sampleRate);

      const initialStats = adaptiveNR.getStats();
      const audioBuffer = this.createTestAudioBuffer('office');

      // Process multiple buffers to trigger learning
      for (let i = 0; i < 20; i++) {
        adaptiveNR.process(audioBuffer);
        await new Promise(resolve => setTimeout(resolve, 50));
      }

      const finalStats = adaptiveNR.getStats();
      adaptiveNR.destroy();

      // Check if learning occurred (processing should have improved)
      if (finalStats.totalProcessedFrames <= initialStats.totalProcessedFrames) {
        throw new Error('No frames were processed for learning');
      }

      return {
        testName: 'Adaptation Learning',
        passed: true,
        duration: performance.now() - startTime,
        details: {
          framesProcessed: finalStats.totalProcessedFrames,
          learningProgress: finalStats.learningProgress
        }
      };

    } catch (error) {
      return {
        testName: 'Adaptation Learning',
        passed: false,
        duration: performance.now() - startTime,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  }

  /**
   * Test manual profile override
   */
  private async testManualProfileOverride(): Promise<TestResult> {
    const startTime = performance.now();

    try {
      const adaptiveNR = new AdaptiveNoiseReduction({
        enabled: true,
        intensity: 'medium',
        adaptiveMode: true,
        fallbackToJS: true,
        enableAdaptiveProfile: true,
        profileSwitchSmoothness: 0.7,
        environmentLearningEnabled: true,
        manualProfileOverride: true,
        adaptationSensitivity: 0.6,
        profileConfidenceThreshold: 0.75,
        profiler: {
          enabled: true,
          learningRate: 0.05,
          profileSwitchThreshold: 0.8,
          maxProfiles: 10,
          minLearningDuration: 500,
          adaptationWindow: 500,
          stabilityThreshold: 0.7,
          autoCreateProfiles: false,
          profileRetentionDays: 30,
          spectralAnalysisBands: 32
        }
      });

      await adaptiveNR.initialize(this.sampleRate);

      const profiles = adaptiveNR.getProfiles();
      if (profiles.length === 0) {
        throw new Error('No profiles available for override test');
      }

      // Set manual override
      const targetProfile = profiles[0];
      adaptiveNR.setActiveProfile(targetProfile.id);

      const currentProfile = adaptiveNR.getCurrentProfile();
      if (!currentProfile || currentProfile.id !== targetProfile.id) {
        throw new Error('Manual override did not work');
      }

      // Clear override
      adaptiveNR.clearManualOverride();

      adaptiveNR.destroy();

      return {
        testName: 'Manual Profile Override',
        passed: true,
        duration: performance.now() - startTime,
        details: { profileId: targetProfile.id }
      };

    } catch (error) {
      return {
        testName: 'Manual Profile Override',
        passed: false,
        duration: performance.now() - startTime,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  }

  /**
   * Test configuration updates
   */
  private async testConfigurationUpdates(): Promise<TestResult> {
    const startTime = performance.now();

    try {
      const adaptiveNR = new AdaptiveNoiseReduction({
        enabled: true,
        intensity: 'medium',
        adaptiveMode: true,
        fallbackToJS: true,
        enableAdaptiveProfile: true,
        profileSwitchSmoothness: 0.7,
        environmentLearningEnabled: true,
        manualProfileOverride: false,
        adaptationSensitivity: 0.6,
        profileConfidenceThreshold: 0.75,
        profiler: {
          enabled: true,
          learningRate: 0.05,
          profileSwitchThreshold: 0.8,
          maxProfiles: 10,
          minLearningDuration: 1000,
          adaptationWindow: 1000,
          stabilityThreshold: 0.7,
          autoCreateProfiles: true,
          profileRetentionDays: 30,
          spectralAnalysisBands: 32
        }
      });

      await adaptiveNR.initialize(this.sampleRate);

      // Test configuration update
      adaptiveNR.updateConfig({
        intensity: 'aggressive',
        enableAdaptiveProfile: false
      });

      const updatedConfig = adaptiveNR.getConfig();

      if (updatedConfig.intensity !== 'aggressive') {
        throw new Error('Intensity update failed');
      }

      if (updatedConfig.enableAdaptiveProfile !== false) {
        throw new Error('Adaptive profile setting update failed');
      }

      adaptiveNR.destroy();

      return {
        testName: 'Configuration Updates',
        passed: true,
        duration: performance.now() - startTime,
        details: { updatedIntensity: updatedConfig.intensity }
      };

    } catch (error) {
      return {
        testName: 'Configuration Updates',
        passed: false,
        duration: performance.now() - startTime,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  }

  /**
   * Test resource cleanup
   */
  private async testResourceCleanup(): Promise<TestResult> {
    const startTime = performance.now();

    try {
      const adaptiveNR = new AdaptiveNoiseReduction({
        enabled: true,
        intensity: 'medium',
        adaptiveMode: true,
        fallbackToJS: true,
        enableAdaptiveProfile: true,
        profileSwitchSmoothness: 0.7,
        environmentLearningEnabled: true,
        manualProfileOverride: false,
        adaptationSensitivity: 0.6,
        profileConfidenceThreshold: 0.75,
        profiler: {
          enabled: true,
          learningRate: 0.05,
          profileSwitchThreshold: 0.8,
          maxProfiles: 10,
          minLearningDuration: 1000,
          adaptationWindow: 1000,
          stabilityThreshold: 0.7,
          autoCreateProfiles: true,
          profileRetentionDays: 30,
          spectralAnalysisBands: 32
        }
      });

      await adaptiveNR.initialize(this.sampleRate);

      // Process some audio
      const audioBuffer = this.createTestAudioBuffer('quiet');
      adaptiveNR.process(audioBuffer);

      // Cleanup
      adaptiveNR.destroy();

      // No specific assertions for cleanup, just ensuring no errors
      return {
        testName: 'Resource Cleanup',
        passed: true,
        duration: performance.now() - startTime
      };

    } catch (error) {
      return {
        testName: 'Resource Cleanup',
        passed: false,
        duration: performance.now() - startTime,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  }

  /**
   * Create test audio buffer with specific characteristics
   */
  private createTestAudioBuffer(type: 'quiet' | 'noisy' | 'office'): AudioBuffer {
    const data = new Float32Array(this.frameSize);

    switch (type) {
      case 'quiet':
        // Very low amplitude noise
        for (let i = 0; i < this.frameSize; i++) {
          data[i] = (Math.random() - 0.5) * 0.01;
        }
        break;

      case 'noisy':
        // Higher amplitude noise
        for (let i = 0; i < this.frameSize; i++) {
          data[i] = (Math.random() - 0.5) * 0.3;
        }
        break;

      case 'office':
        // Mid-frequency emphasis (simulating office environment)
        for (let i = 0; i < this.frameSize; i++) {
          const freq = i / this.frameSize;
          const amplitude = Math.exp(-Math.pow(freq - 0.3, 2) * 10) * 0.1;
          data[i] = (Math.random() - 0.5) * amplitude;
        }
        break;
    }

    return {
      data,
      sampleRate: this.sampleRate,
      channels: 1,
      frameCount: this.frameSize,
      timestamp: Date.now()
    };
  }

  /**
   * Print test summary
   */
  private printTestSummary(testSuite: TestSuite): void {
    console.log('\n📊 Test Suite Summary:');
    console.log(`Suite: ${testSuite.name}`);
    console.log(`Total Tests: ${testSuite.results.length}`);
    console.log(`Passed: ${testSuite.totalPassed}`);
    console.log(`Failed: ${testSuite.totalFailed}`);
    console.log(`Success Rate: ${((testSuite.totalPassed / testSuite.results.length) * 100).toFixed(1)}%`);
    console.log(`Total Duration: ${testSuite.totalDuration.toFixed(2)}ms`);

    if (testSuite.totalFailed > 0) {
      console.log('\n❌ Failed Tests:');
      testSuite.results.filter(r => !r.passed).forEach(result => {
        console.log(`   - ${result.testName}: ${result.error}`);
      });
    }
  }
}

/**
 * Run the test suite
 */
export async function runAdaptiveNoiseReductionTests(): Promise<TestSuite> {
  const testRunner = new AdaptiveNoiseReductionTest();
  return await testRunner.runAllTests();
}

// Export for standalone execution
if (require.main === module) {
  runAdaptiveNoiseReductionTests()
    .then(result => {
      process.exit(result.totalFailed > 0 ? 1 : 0);
    })
    .catch(error => {
      console.error('Test suite failed:', error);
      process.exit(1);
    });
}