/**
 * Noise Gate Implementation
 * Implements AUD-005 specifications from AUDIO_PROCESSING.md
 *
 * Features:
 * - Silence detection and cleanup
 * - Configurable threshold and timing parameters
 * - Attack and release smoothing to prevent clicks
 * - Hold time to prevent chattering
 * - RMS and peak level detection
 * - Hysteresis for stable operation
 */

import { EventEmitter } from 'events';

export interface NoiseGateConfig {
  enabled: boolean;
  threshold: number; // dBFS - level below which gate closes (-60 to -20)
  ratio: number; // Gating ratio (1:10 to 1:100, where 1:100 = full gate)
  attackTime: number; // ms - time to open gate (1-50)
  releaseTime: number; // ms - time to close gate (50-1000)
  holdTime: number; // ms - minimum time gate stays open (10-500)
  hysteresis: number; // dB - difference between open/close thresholds (1-6)
  lookAheadTime: number; // ms - look-ahead for smooth transitions (0-20)
  smoothingEnabled: boolean; // Enable attack/release smoothing
}

export interface NoiseGateStats {
  inputLevel: number; // dBFS
  outputLevel: number; // dBFS
  gateState: 'open' | 'closed' | 'opening' | 'closing';
  gateReduction: number; // dB of attenuation applied
  activationCount: number; // Number of times gate has opened
  holdTimeRemaining: number; // ms remaining in hold period
}

export class NoiseGate extends EventEmitter {
  private config: NoiseGateConfig;
  private sampleRate: number;
  private channelCount: number;

  // Gate state
  private gateState: 'open' | 'closed' | 'opening' | 'closing' = 'closed';
  private gateGain = 0; // Current gate gain (0 = closed, 1 = open)
  private targetGain = 0; // Target gate gain

  // Level detection
  private rmsBuffer: Float32Array;
  private rmsBufferIndex = 0;
  private currentLevel = -60; // dBFS
  private peakLevel = -60; // dBFS

  // Timing control
  private attackCoeff = 0;
  private releaseCoeff = 0;
  private holdSamplesRemaining = 0;
  private activationCount = 0;

  // Look-ahead processing
  private lookAheadBuffer: Float32Array;
  private lookAheadIndex = 0;
  private lookAheadSize = 0;

  // Statistics
  private stats: NoiseGateStats;

  constructor(sampleRate: number, channelCount: number, config: Partial<NoiseGateConfig> = {}) {
    super();

    this.sampleRate = sampleRate;
    this.channelCount = channelCount;

    this.config = {
      enabled: true,
      threshold: -40, // dBFS
      ratio: 10, // 1:10 gating ratio
      attackTime: 5, // ms
      releaseTime: 100, // ms
      holdTime: 50, // ms
      hysteresis: 3, // dB
      lookAheadTime: 5, // ms
      smoothingEnabled: true,
      ...config
    };

    this.stats = {
      inputLevel: -60,
      outputLevel: -60,
      gateState: 'closed',
      gateReduction: 0,
      activationCount: 0,
      holdTimeRemaining: 0
    };

    this.initialize();
  }

  /**
   * Initialize the noise gate
   */
  private initialize(): void {
    this.calculateCoefficients();
    this.initializeRMSBuffer();
    this.initializeLookAheadBuffer();

    this.emit('initialized', this.getStats());
  }

  /**
   * Calculate attack and release coefficients
   */
  private calculateCoefficients(): void {
    // Convert time constants to exponential coefficients
    this.attackCoeff = Math.exp(-1 / (this.config.attackTime * this.sampleRate / 1000));
    this.releaseCoeff = Math.exp(-1 / (this.config.releaseTime * this.sampleRate / 1000));
  }

  /**
   * Initialize RMS calculation buffer
   */
  private initializeRMSBuffer(): void {
    // Use 10ms window for RMS calculation
    const rmsWindowSize = Math.floor(this.sampleRate * 0.01);
    this.rmsBuffer = new Float32Array(rmsWindowSize);
    this.rmsBufferIndex = 0;
  }

  /**
   * Initialize look-ahead delay buffer
   */
  private initializeLookAheadBuffer(): void {
    this.lookAheadSize = Math.floor(this.sampleRate * this.config.lookAheadTime / 1000);
    if (this.lookAheadSize > 0) {
      this.lookAheadBuffer = new Float32Array(this.lookAheadSize);
      this.lookAheadIndex = 0;
    }
  }

  /**
   * Process audio buffer through noise gate
   */
  processBuffer(inputBuffer: Float32Array): Float32Array {
    if (!this.config.enabled) {
      return new Float32Array(inputBuffer);
    }

    const outputBuffer = new Float32Array(inputBuffer.length);

    for (let i = 0; i < inputBuffer.length; i++) {
      const sample = inputBuffer[i];

      // Update level detection
      this.updateLevelDetection(sample);

      // Determine gate state based on current level
      this.updateGateState();

      // Process sample with look-ahead if enabled
      let processedSample: number;

      if (this.lookAheadSize > 0) {
        // Store current sample in look-ahead buffer
        this.lookAheadBuffer[this.lookAheadIndex] = sample;

        // Get delayed sample for processing
        const delayedIndex = (this.lookAheadIndex - this.lookAheadSize + 1 + this.lookAheadSize) % this.lookAheadSize;
        processedSample = this.lookAheadBuffer[delayedIndex];

        this.lookAheadIndex = (this.lookAheadIndex + 1) % this.lookAheadSize;
      } else {
        processedSample = sample;
      }

      // Apply gate gain with smoothing
      this.updateGateGain();
      outputBuffer[i] = processedSample * this.gateGain;
    }

    // Update output statistics
    this.updateOutputStats(outputBuffer);

    this.emit('processed', {
      inputLevel: this.stats.inputLevel,
      outputLevel: this.stats.outputLevel,
      gateState: this.stats.gateState,
      gateReduction: this.stats.gateReduction
    });

    return outputBuffer;
  }

  /**
   * Update level detection (RMS and peak)
   */
  private updateLevelDetection(sample: number): void {
    // Update RMS calculation
    this.rmsBuffer[this.rmsBufferIndex] = sample * sample;
    this.rmsBufferIndex = (this.rmsBufferIndex + 1) % this.rmsBuffer.length;

    // Calculate current RMS level
    let rmsSum = 0;
    for (let i = 0; i < this.rmsBuffer.length; i++) {
      rmsSum += this.rmsBuffer[i];
    }
    const rmsValue = Math.sqrt(rmsSum / this.rmsBuffer.length);
    this.currentLevel = this.linearToDb(rmsValue);

    // Update peak level
    const currentPeak = Math.abs(sample);
    this.peakLevel = Math.max(this.peakLevel * 0.999, this.linearToDb(currentPeak));

    this.stats.inputLevel = this.currentLevel;
  }

  /**
   * Update gate state based on input level and hysteresis
   */
  private updateGateState(): void {
    const openThreshold = this.config.threshold;
    const closeThreshold = this.config.threshold - this.config.hysteresis;

    switch (this.gateState) {
      case 'closed':
        if (this.currentLevel > openThreshold) {
          this.gateState = 'opening';
          this.targetGain = 1.0;
          this.holdSamplesRemaining = Math.floor(this.config.holdTime * this.sampleRate / 1000);
          this.activationCount++;
          this.emit('gate-opened');
        }
        break;

      case 'opening':
        // Check if we've reached target gain
        if (Math.abs(this.gateGain - this.targetGain) < 0.01) {
          this.gateState = 'open';
        }
        // If level drops before fully open, start closing
        if (this.currentLevel < closeThreshold) {
          this.gateState = 'closing';
          this.targetGain = this.calculateGateReduction();
        }
        break;

      case 'open':
        // Decrement hold time
        if (this.holdSamplesRemaining > 0) {
          this.holdSamplesRemaining--;
        }

        // Check if we should start closing
        if (this.currentLevel < closeThreshold && this.holdSamplesRemaining <= 0) {
          this.gateState = 'closing';
          this.targetGain = this.calculateGateReduction();
          this.emit('gate-closing');
        }
        break;

      case 'closing':
        // If level goes back up, reopen
        if (this.currentLevel > openThreshold) {
          this.gateState = 'opening';
          this.targetGain = 1.0;
          this.holdSamplesRemaining = Math.floor(this.config.holdTime * this.sampleRate / 1000);
        }
        // Check if fully closed
        else if (Math.abs(this.gateGain - this.targetGain) < 0.01) {
          this.gateState = 'closed';
          this.emit('gate-closed');
        }
        break;
    }

    this.stats.gateState = this.gateState;
    this.stats.activationCount = this.activationCount;
    this.stats.holdTimeRemaining = this.holdSamplesRemaining / this.sampleRate * 1000;
  }

  /**
   * Calculate gate reduction based on ratio setting
   */
  private calculateGateReduction(): number {
    if (this.config.ratio >= 100) {
      return 0; // Full gate (complete silence)
    }

    // Calculate attenuation based on ratio
    // For 1:10 ratio, reduce by ~20dB when closed
    const attenuation = 20 * Math.log10(this.config.ratio);
    const reductionLinear = this.dbToLinear(-Math.min(attenuation, 60)); // Cap at -60dB

    return reductionLinear;
  }

  /**
   * Update gate gain with smoothing
   */
  private updateGateGain(): void {
    if (!this.config.smoothingEnabled) {
      this.gateGain = this.targetGain;
      return;
    }

    // Apply attack or release smoothing
    if (this.targetGain > this.gateGain) {
      // Opening - use attack time
      this.gateGain = this.gateGain * this.attackCoeff + this.targetGain * (1 - this.attackCoeff);
    } else if (this.targetGain < this.gateGain) {
      // Closing - use release time
      this.gateGain = this.gateGain * this.releaseCoeff + this.targetGain * (1 - this.releaseCoeff);
    }

    // Calculate gate reduction in dB
    this.stats.gateReduction = this.gateGain < 1.0 ? this.linearToDb(this.gateGain) : 0;
  }

  /**
   * Update output statistics
   */
  private updateOutputStats(outputBuffer: Float32Array): void {
    let outputRms = 0;

    for (let i = 0; i < outputBuffer.length; i++) {
      const sample = outputBuffer[i];
      outputRms += sample * sample;
    }

    outputRms = Math.sqrt(outputRms / outputBuffer.length);
    this.stats.outputLevel = this.linearToDb(outputRms);
  }

  /**
   * Utility functions
   */
  private linearToDb(linear: number): number {
    return linear > 0 ? 20 * Math.log10(linear) : -60;
  }

  private dbToLinear(db: number): number {
    return Math.pow(10, db / 20);
  }

  /**
   * Get current noise gate statistics
   */
  getStats(): NoiseGateStats {
    return { ...this.stats };
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<NoiseGateConfig>): void {
    this.config = { ...this.config, ...newConfig };

    // Recalculate coefficients if timing parameters changed
    if (newConfig.attackTime !== undefined || newConfig.releaseTime !== undefined) {
      this.calculateCoefficients();
    }

    // Reinitialize look-ahead buffer if timing changed
    if (newConfig.lookAheadTime !== undefined) {
      this.initializeLookAheadBuffer();
    }

    this.emit('config-updated', this.config);
  }

  /**
   * Get current configuration
   */
  getConfig(): NoiseGateConfig {
    return { ...this.config };
  }

  /**
   * Enable/disable processing
   */
  setEnabled(enabled: boolean): void {
    this.config.enabled = enabled;
    if (!enabled) {
      // Reset state when disabled
      this.gateState = 'open';
      this.gateGain = 1.0;
      this.targetGain = 1.0;
      this.holdSamplesRemaining = 0;
    }
    this.emit('enabled-changed', enabled);
  }

  /**
   * Check if processing is enabled
   */
  isEnabled(): boolean {
    return this.config.enabled;
  }

  /**
   * Reset all internal state
   */
  reset(): void {
    this.gateState = 'closed';
    this.gateGain = 0;
    this.targetGain = 0;
    this.holdSamplesRemaining = 0;
    this.activationCount = 0;
    this.currentLevel = -60;
    this.peakLevel = -60;
    this.rmsBufferIndex = 0;
    this.lookAheadIndex = 0;

    // Clear buffers
    this.rmsBuffer.fill(0);
    if (this.lookAheadBuffer) {
      this.lookAheadBuffer.fill(0);
    }

    this.emit('reset');
  }

  /**
   * Force gate to open (useful for testing or manual override)
   */
  forceOpen(): void {
    this.gateState = 'opening';
    this.targetGain = 1.0;
    this.holdSamplesRemaining = Math.floor(this.config.holdTime * this.sampleRate / 1000);
    this.emit('force-opened');
  }

  /**
   * Force gate to close
   */
  forceClose(): void {
    this.gateState = 'closing';
    this.targetGain = this.calculateGateReduction();
    this.holdSamplesRemaining = 0;
    this.emit('force-closed');
  }

  /**
   * Check if gate is currently reducing signal
   */
  isGating(): boolean {
    return this.gateState === 'closed' || this.gateState === 'closing';
  }

  /**
   * Get current gate gain (0 = closed, 1 = open)
   */
  getCurrentGain(): number {
    return this.gateGain;
  }
}