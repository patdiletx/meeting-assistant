/**
 * Audio Anomaly Detector Demo
 * Demonstrates the capabilities of the AudioAnomalyDetector service
 */

import { AudioAnomalyDetector } from '../AudioAnomalyDetector';
import { AudioAnomalyDetectionConfig, AnomalyDetectionResult, AudioAnomalyType } from '../types';

class AudioAnomalyDetectorDemo {
  private detector: AudioAnomalyDetector;
  private sampleRate = 48000;
  private bufferSize = 1024;
  private isRunning = false;

  constructor() {
    const config: Partial<AudioAnomalyDetectionConfig> = {
      enabled: true,
      sensitivity: 'medium',
      adaptiveThreshold: true,
      learningRate: 0.15,
      baselineWindow: 10000, // 10 seconds for demo
      anomalyThreshold: 0.7,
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
    this.setupEventListeners();
  }

  /**
   * Setup event listeners for the detector
   */
  private setupEventListeners(): void {
    this.detector.on('anomaly-detected', (result: AnomalyDetectionResult) => {
      console.log('🚨 Anomaly Detected:', {
        type: result.anomalyType,
        severity: result.severity,
        confidence: `${(result.confidence * 100).toFixed(1)}%`,
        description: result.description,
        timestamp: new Date(result.timestamp).toISOString(),
        canAutoResolve: result.canAutoResolve,
        detectionMethod: result.metadata.detectionMethod
      });

      if (result.severity === 'critical' || result.severity === 'high') {
        console.log('🔧 Suggested Action:', result.suggestedAction);
      }
    });

    this.detector.on('baseline-updated', (baseline) => {
      console.log('📊 Baseline Updated:', {
        sampleCount: baseline.sampleCount,
        isStable: baseline.isStable,
        rmsBaseline: {
          mean: baseline.rmsLevelBaseline.mean.toFixed(2),
          stdDev: baseline.rmsLevelBaseline.standardDeviation.toFixed(2)
        },
        spectralBaseline: {
          centroidMean: baseline.spectralBaseline.centroidMean.toFixed(0),
          entropyMean: baseline.spectralBaseline.entropyMean.toFixed(2)
        }
      });
    });

    this.detector.on('stats-updated', (stats) => {
      if (stats.totalAnomaliesDetected % 5 === 0 && stats.totalAnomaliesDetected > 0) {
        console.log('📈 Detection Stats:', {
          totalAnomalies: stats.totalAnomaliesDetected,
          averageConfidence: `${(stats.averageConfidence * 100).toFixed(1)}%`,
          baselineStability: `${stats.baselineStability.toFixed(1)}%`,
          isLearning: stats.isLearning,
          adaptationProgress: `${stats.adaptationProgress.toFixed(1)}%`
        });
      }
    });

    this.detector.on('problem-detected', (problem) => {
      console.log('⚠️ Problem Detected:', {
        problem: problem.problem,
        severity: problem.severity,
        confidence: `${problem.confidence}%`,
        autoFixAvailable: problem.autoFixAvailable,
        action: problem.suggestedAction
      });
    });
  }

  /**
   * Start the demo
   */
  start(): void {
    if (this.isRunning) {
      console.log('Demo is already running');
      return;
    }

    this.isRunning = true;
    this.detector.start();

    console.log('🎵 Audio Anomaly Detector Demo Started');
    console.log('📚 Learning baseline patterns...');

    // Simulate audio processing
    this.simulateAudioProcessing();
  }

  /**
   * Stop the demo
   */
  stop(): void {
    if (!this.isRunning) {
      return;
    }

    this.isRunning = false;
    this.detector.stop();
    console.log('🛑 Audio Anomaly Detector Demo Stopped');
  }

  /**
   * Simulate various audio scenarios for demonstration
   */
  private simulateAudioProcessing(): void {
    let frameCount = 0;
    const frameDuration = (this.bufferSize / this.sampleRate) * 1000; // ms

    const processFrame = () => {
      if (!this.isRunning) {
        return;
      }

      frameCount++;
      const timestamp = performance.now();

      let audioData: Float32Array;

      // Generate different types of audio scenarios
      if (frameCount < 100) {
        // Normal speech-like audio for baseline learning
        audioData = this.generateNormalSpeech(frameCount);
      } else if (frameCount < 120) {
        // Sudden volume increase
        audioData = this.generateVolumeSpike();
        console.log('🔊 Simulating volume spike...');
      } else if (frameCount < 140) {
        // Return to normal
        audioData = this.generateNormalSpeech(frameCount);
      } else if (frameCount < 160) {
        // Frequency anomaly
        audioData = this.generateFrequencyAnomaly();
        console.log('🎚️ Simulating frequency anomaly...');
      } else if (frameCount < 180) {
        // Temporal disruption
        audioData = this.generateTemporalDisruption();
        console.log('⚡ Simulating temporal disruption...');
      } else if (frameCount < 200) {
        // Pattern break
        audioData = this.generatePatternBreak(frameCount);
        console.log('🔄 Simulating pattern break...');
      } else if (frameCount < 220) {
        // Return to normal
        audioData = this.generateNormalSpeech(frameCount);
      } else if (frameCount < 240) {
        // Audio dropout
        audioData = this.generateAudioDropout();
        console.log('📡 Simulating audio dropout...');
      } else if (frameCount < 280) {
        // Normal speech
        audioData = this.generateNormalSpeech(frameCount);
      } else {
        // End demo
        this.stop();
        this.showFinalStats();
        return;
      }

      // Process the frame
      const anomalies = this.detector.processAudioFrame(audioData, timestamp);

      // Continue processing
      setTimeout(processFrame, frameDuration);
    };

    // Start processing
    setTimeout(processFrame, frameDuration);
  }

  /**
   * Generate normal speech-like audio
   */
  private generateNormalSpeech(frameCount: number): Float32Array {
    const audioData = new Float32Array(this.bufferSize);
    const baseFreq = 200 + Math.sin(frameCount * 0.01) * 50; // Varying fundamental frequency
    const amplitude = 0.1 + Math.sin(frameCount * 0.005) * 0.05; // Varying amplitude

    for (let i = 0; i < this.bufferSize; i++) {
      const t = i / this.sampleRate;
      // Fundamental + harmonics
      audioData[i] = amplitude * (
        Math.sin(2 * Math.PI * baseFreq * t) +
        0.5 * Math.sin(2 * Math.PI * baseFreq * 2 * t) +
        0.25 * Math.sin(2 * Math.PI * baseFreq * 3 * t)
      );

      // Add some noise
      audioData[i] += (Math.random() - 0.5) * 0.02;
    }

    return audioData;
  }

  /**
   * Generate a volume spike
   */
  private generateVolumeSpike(): Float32Array {
    const audioData = new Float32Array(this.bufferSize);
    const amplitude = 0.8; // Much higher than normal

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
    const amplitude = 0.15;

    for (let i = 0; i < this.bufferSize; i++) {
      const t = i / this.sampleRate;
      // High frequency content unusual for speech
      audioData[i] = amplitude * (
        Math.sin(2 * Math.PI * 2000 * t) +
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
      if (Math.floor(i / 64) % 2 === 0) {
        audioData[i] = 0.2 * Math.sin(2 * Math.PI * 300 * t);
      } else {
        audioData[i] = 0; // Silence
      }
    }

    return audioData;
  }

  /**
   * Generate pattern break
   */
  private generatePatternBreak(frameCount: number): Float32Array {
    const audioData = new Float32Array(this.bufferSize);

    // Completely different pattern from normal speech
    const amplitude = 0.3;
    const freq = 100 + (frameCount % 10) * 50; // Erratic frequency changes

    for (let i = 0; i < this.bufferSize; i++) {
      const t = i / this.sampleRate;
      audioData[i] = amplitude * Math.sin(2 * Math.PI * freq * t) *
                    (1 + Math.sin(2 * Math.PI * 10 * t)); // Amplitude modulation
    }

    return audioData;
  }

  /**
   * Generate audio dropout (silence)
   */
  private generateAudioDropout(): Float32Array {
    const audioData = new Float32Array(this.bufferSize);
    audioData.fill(0); // Complete silence
    return audioData;
  }

  /**
   * Show final statistics
   */
  private showFinalStats(): void {
    const stats = this.detector.getStats();
    const baseline = this.detector.getBaseline();

    console.log('\n📊 Final Demo Statistics:');
    console.log('=' .repeat(50));

    console.log(`Total Anomalies Detected: ${stats.totalAnomaliesDetected}`);
    console.log(`Average Confidence: ${(stats.averageConfidence * 100).toFixed(1)}%`);
    console.log(`Baseline Stability: ${stats.baselineStability.toFixed(1)}%`);
    console.log(`Adaptation Progress: ${stats.adaptationProgress.toFixed(1)}%`);
    console.log(`Learning Status: ${stats.isLearning ? 'Learning' : 'Stable'}`);

    console.log('\n📈 Anomalies by Type:');
    if (stats.anomaliesByType.size > 0) {
      stats.anomaliesByType.forEach((count, type) => {
        console.log(`  ${type}: ${count}`);
      });
    } else {
      console.log('  No anomalies detected');
    }

    console.log('\n🎯 Baseline Information:');
    console.log(`  Samples Used: ${baseline.sampleCount}`);
    console.log(`  RMS Baseline: ${baseline.rmsLevelBaseline.mean.toFixed(2)} dBFS`);
    console.log(`  Spectral Centroid: ${baseline.spectralBaseline.centroidMean.toFixed(0)} Hz`);
    console.log(`  Is Stable: ${baseline.isStable}`);

    console.log('\n✅ Demo completed successfully!');
  }

  /**
   * Test specific anomaly detection
   */
  testSpecificAnomaly(type: 'volume' | 'frequency' | 'temporal' | 'pattern' | 'dropout'): void {
    console.log(`\n🧪 Testing ${type} anomaly detection...`);

    let audioData: Float32Array;

    switch (type) {
      case 'volume':
        audioData = this.generateVolumeSpike();
        break;
      case 'frequency':
        audioData = this.generateFrequencyAnomaly();
        break;
      case 'temporal':
        audioData = this.generateTemporalDisruption();
        break;
      case 'pattern':
        audioData = this.generatePatternBreak(100);
        break;
      case 'dropout':
        audioData = this.generateAudioDropout();
        break;
    }

    const anomalies = this.detector.processAudioFrame(audioData);

    if (anomalies.length > 0) {
      console.log(`✅ Successfully detected ${anomalies.length} anomalies`);
      anomalies.forEach((anomaly, index) => {
        console.log(`  Anomaly ${index + 1}:`, {
          type: anomaly.anomalyType,
          confidence: `${(anomaly.confidence * 100).toFixed(1)}%`,
          severity: anomaly.severity
        });
      });
    } else {
      console.log('❌ No anomalies detected');
    }
  }

  /**
   * Get current detector configuration
   */
  getConfig(): void {
    const config = this.detector.getConfig();
    console.log('\n⚙️ Current Configuration:');
    console.log(JSON.stringify(config, null, 2));
  }
}

// Demo usage
if (require.main === module) {
  const demo = new AudioAnomalyDetectorDemo();

  console.log('Audio Anomaly Detector Demo');
  console.log('============================');
  console.log('This demo will simulate various audio scenarios and demonstrate');
  console.log('the anomaly detection capabilities of the AudioAnomalyDetector.\n');

  // Start the comprehensive demo
  demo.start();

  // Handle process termination
  process.on('SIGINT', () => {
    console.log('\n\n🛑 Demo interrupted by user');
    demo.stop();
    process.exit(0);
  });
}

export default AudioAnomalyDetectorDemo;