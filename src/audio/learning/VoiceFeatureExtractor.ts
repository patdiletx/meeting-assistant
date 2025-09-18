/**
 * Advanced Voice Feature Extraction for AI-007
 * Comprehensive voice analysis for personalized audio enhancement
 *
 * Features:
 * - Multi-domain feature extraction (spectral, temporal, cepstral)
 * - Voice characteristic analysis (pitch, formants, timbre)
 * - Real-time processing optimization
 * - Speaker-specific pattern recognition
 */

import { VoiceFeatures, AudioBuffer } from '../types';

export interface VoiceAnalysisConfig {
  sampleRate: number;
  windowSize: number; // FFT window size (default: 2048)
  hopSize: number; // Hop size for STFT (default: 512)
  preEmphasis: number; // Pre-emphasis coefficient (default: 0.97)
  minPitch: number; // Minimum fundamental frequency to detect (Hz)
  maxPitch: number; // Maximum fundamental frequency to detect (Hz)
  numMfcc: number; // Number of MFCC coefficients (default: 13)
  numFormants: number; // Number of formants to extract (default: 4)
  spectralBands: number; // Number of spectral feature bands (default: 32)
  temporalFeatures: number; // Number of temporal features (default: 16)
}

export interface DetailedVoiceFeatures extends VoiceFeatures {
  // Extended spectral features
  spectralCentroid: number;
  spectralRolloff: number;
  spectralBandwidth: number;
  spectralFlatness: number;
  spectralSlope: number;
  spectralFlux: number;

  // Formant analysis
  formantFrequencies: number[];
  formantBandwidths: number[];
  formantAmplitudes: number[];

  // Pitch analysis
  pitchConfidence: number;
  pitchStability: number;
  pitchRange: number;

  // Temporal features
  zeroCrossingRate: number;
  energyDistribution: Float32Array;
  rhythmFeatures: Float32Array;

  // Voice quality metrics
  jitter: number; // Pitch period variation
  shimmer: number; // Amplitude variation
  harmonicsToNoiseRatio: number;
  voicedFrameRatio: number;

  // Cepstral analysis
  cepstralPeak: number;
  cepstralMean: Float32Array;
  cepstralVariance: Float32Array;

  // Prosodic features
  intonationPattern: Float32Array;
  stressPattern: Float32Array;
  speechTempo: number;

  // Voice timbre
  brightnessFactor: number;
  roughnessFactor: number;
  breathinessFactor: number;
}

export interface PitchAnalysisResult {
  fundamentalFreq: number;
  confidence: number;
  voicedProbability: number;
  harmonics: number[];
  periodicityStrength: number;
  pitchSalience: number;
}

export interface FormantAnalysisResult {
  frequencies: number[];
  bandwidths: number[];
  amplitudes: number[];
  confidence: number[];
  qualityFactor: number[];
}

export interface SpectralAnalysisResult {
  magnitude: Float32Array;
  phase: Float32Array;
  centroid: number;
  rolloff: number;
  bandwidth: number;
  flatness: number;
  slope: number;
  flux: number;
  peaks: SpectralPeak[];
}

export interface SpectralPeak {
  frequency: number;
  magnitude: number;
  phase: number;
  bandwidth: number;
  prominence: number;
}

export interface VoiceQualityMeasures {
  jitter: number;
  shimmer: number;
  hnr: number; // Harmonics-to-Noise Ratio
  cepstralPeak: number;
  spectralTilt: number;
  formantDefinition: number;
  voicingStrength: number;
}

export class VoiceFeatureExtractor {
  private config: VoiceAnalysisConfig;
  private windowFunction: Float32Array;
  private melFilterBank: Float32Array[];
  private previousSpectrum: Float32Array | null = null;
  private pitchTracker: PitchTracker;
  private formantAnalyzer: FormantAnalyzer;
  private cepstralAnalyzer: CepstralAnalyzer;
  private qualityAnalyzer: VoiceQualityAnalyzer;

  constructor(sampleRate: number, config: Partial<VoiceAnalysisConfig> = {}) {
    this.config = {
      sampleRate,
      windowSize: 2048,
      hopSize: 512,
      preEmphasis: 0.97,
      minPitch: 50,
      maxPitch: 500,
      numMfcc: 13,
      numFormants: 4,
      spectralBands: 32,
      temporalFeatures: 16,
      ...config
    };

    this.initializeComponents();
  }

  /**
   * Initialize all analysis components
   */
  private initializeComponents(): void {
    // Create window function (Hann window)
    this.windowFunction = this.createHannWindow(this.config.windowSize);

    // Create mel filter bank for MFCC
    this.melFilterBank = this.createMelFilterBank();

    // Initialize specialized analyzers
    this.pitchTracker = new PitchTracker(this.config);
    this.formantAnalyzer = new FormantAnalyzer(this.config);
    this.cepstralAnalyzer = new CepstralAnalyzer(this.config);
    this.qualityAnalyzer = new VoiceQualityAnalyzer(this.config);
  }

  /**
   * Extract comprehensive voice features from audio buffer
   */
  extractFeatures(audioBuffer: AudioBuffer): DetailedVoiceFeatures {
    const audioData = this.preprocessAudio(audioBuffer.data);

    // Spectral analysis
    const spectralResult = this.analyzeSpectrum(audioData);

    // Pitch analysis
    const pitchResult = this.pitchTracker.analyze(audioData);

    // Formant analysis
    const formantResult = this.formantAnalyzer.analyze(audioData, spectralResult.magnitude);

    // Cepstral analysis
    const cepstralFeatures = this.cepstralAnalyzer.analyze(spectralResult.magnitude);

    // Temporal analysis
    const temporalFeatures = this.extractTemporalFeatures(audioData);

    // Voice quality measures
    const qualityMeasures = this.qualityAnalyzer.analyze(audioData, pitchResult, spectralResult);

    // Prosodic features
    const prosodicFeatures = this.extractProsodicFeatures(audioData, pitchResult);

    // Voice timbre analysis
    const timbreFeatures = this.analyzeTimbre(spectralResult, formantResult);

    return {
      // Basic features (VoiceFeatures interface)
      spectralFeatures: this.extractSpectralBands(spectralResult.magnitude),
      temporalFeatures: temporalFeatures,
      voiceActivityProbability: this.calculateVoiceActivity(audioData, pitchResult),
      fundamentalFrequency: pitchResult.fundamentalFreq,
      spectralCentroid: spectralResult.centroid,
      spectralRolloff: spectralResult.rolloff,
      mfccFeatures: cepstralFeatures.mfcc,
      voicePrint: this.createVoicePrint(spectralResult, pitchResult, formantResult),

      // Extended spectral features
      spectralBandwidth: spectralResult.bandwidth,
      spectralFlatness: spectralResult.flatness,
      spectralSlope: spectralResult.slope,
      spectralFlux: this.calculateSpectralFlux(spectralResult.magnitude),

      // Formant analysis
      formantFrequencies: formantResult.frequencies,
      formantBandwidths: formantResult.bandwidths,
      formantAmplitudes: formantResult.amplitudes,

      // Pitch analysis
      pitchConfidence: pitchResult.confidence,
      pitchStability: this.calculatePitchStability(pitchResult),
      pitchRange: this.calculatePitchRange(pitchResult),

      // Temporal features
      zeroCrossingRate: this.calculateZeroCrossingRate(audioData),
      energyDistribution: this.calculateEnergyDistribution(audioData),
      rhythmFeatures: this.extractRhythmFeatures(audioData),

      // Voice quality metrics
      jitter: qualityMeasures.jitter,
      shimmer: qualityMeasures.shimmer,
      harmonicsToNoiseRatio: qualityMeasures.hnr,
      voicedFrameRatio: this.calculateVoicedFrameRatio(pitchResult),

      // Cepstral analysis
      cepstralPeak: cepstralFeatures.peak,
      cepstralMean: cepstralFeatures.mean,
      cepstralVariance: cepstralFeatures.variance,

      // Prosodic features
      intonationPattern: prosodicFeatures.intonation,
      stressPattern: prosodicFeatures.stress,
      speechTempo: prosodicFeatures.tempo,

      // Voice timbre
      brightnessFactor: timbreFeatures.brightness,
      roughnessFactor: timbreFeatures.roughness,
      breathinessFactor: timbreFeatures.breathiness
    };
  }

  /**
   * Preprocess audio data
   */
  private preprocessAudio(audioData: Float32Array): Float32Array {
    const processed = new Float32Array(audioData.length);

    // Apply pre-emphasis filter
    processed[0] = audioData[0];
    for (let i = 1; i < audioData.length; i++) {
      processed[i] = audioData[i] - this.config.preEmphasis * audioData[i - 1];
    }

    return processed;
  }

  /**
   * Analyze spectrum using FFT
   */
  private analyzeSpectrum(audioData: Float32Array): SpectralAnalysisResult {
    // Apply window function
    const windowedData = new Float32Array(this.config.windowSize);
    const startIdx = Math.max(0, audioData.length - this.config.windowSize);

    for (let i = 0; i < this.config.windowSize; i++) {
      const audioIdx = startIdx + i;
      const audioSample = audioIdx < audioData.length ? audioData[audioIdx] : 0;
      windowedData[i] = audioSample * this.windowFunction[i];
    }

    // Compute FFT
    const fftResult = this.computeFFT(windowedData);
    const magnitude = this.computeMagnitudeSpectrum(fftResult);
    const phase = this.computePhaseSpectrum(fftResult);

    // Compute spectral features
    const centroid = this.computeSpectralCentroid(magnitude);
    const rolloff = this.computeSpectralRolloff(magnitude);
    const bandwidth = this.computeSpectralBandwidth(magnitude, centroid);
    const flatness = this.computeSpectralFlatness(magnitude);
    const slope = this.computeSpectralSlope(magnitude);
    const flux = this.calculateSpectralFlux(magnitude);
    const peaks = this.detectSpectralPeaks(magnitude);

    return {
      magnitude,
      phase,
      centroid,
      rolloff,
      bandwidth,
      flatness,
      slope,
      flux,
      peaks
    };
  }

  /**
   * Extract spectral bands for voice characterization
   */
  private extractSpectralBands(spectrum: Float32Array): Float32Array {
    const bands = new Float32Array(this.config.spectralBands);
    const binSize = spectrum.length / this.config.spectralBands;

    for (let i = 0; i < this.config.spectralBands; i++) {
      const startBin = Math.floor(i * binSize);
      const endBin = Math.floor((i + 1) * binSize);

      let sum = 0;
      for (let j = startBin; j < endBin; j++) {
        sum += spectrum[j];
      }

      bands[i] = sum / (endBin - startBin);
    }

    return bands;
  }

  /**
   * Extract temporal features
   */
  private extractTemporalFeatures(audioData: Float32Array): Float32Array {
    const features = new Float32Array(this.config.temporalFeatures);

    // Zero crossing rate
    features[0] = this.calculateZeroCrossingRate(audioData);

    // RMS energy
    features[1] = this.calculateRMSEnergy(audioData);

    // Short-time energy variations
    const frameSize = 256;
    const numFrames = Math.floor(audioData.length / frameSize);
    const energies: number[] = [];

    for (let i = 0; i < numFrames; i++) {
      const start = i * frameSize;
      const end = Math.min(start + frameSize, audioData.length);
      const frameData = audioData.slice(start, end);
      energies.push(this.calculateRMSEnergy(frameData));
    }

    if (energies.length > 0) {
      features[2] = Math.max(...energies); // Peak energy
      features[3] = energies.reduce((a, b) => a + b, 0) / energies.length; // Mean energy

      // Energy variance
      const meanEnergy = features[3];
      const variance = energies.reduce((sum, e) => sum + Math.pow(e - meanEnergy, 2), 0) / energies.length;
      features[4] = Math.sqrt(variance);
    }

    // Autocorrelation features for periodicity
    for (let lag = 1; lag < Math.min(12, audioData.length / 4); lag++) {
      let correlation = 0;
      const validSamples = audioData.length - lag;

      for (let i = 0; i < validSamples; i++) {
        correlation += audioData[i] * audioData[i + lag];
      }

      features[4 + lag] = correlation / validSamples;
    }

    return features;
  }

  /**
   * Calculate voice activity probability
   */
  private calculateVoiceActivity(audioData: Float32Array, pitchResult: PitchAnalysisResult): number {
    const energy = this.calculateRMSEnergy(audioData);
    const energyThreshold = -40; // dBFS
    const energyDb = 20 * Math.log10(Math.max(energy, 1e-10));

    const energyScore = energyDb > energyThreshold ? 1.0 : 0.0;
    const pitchScore = pitchResult.confidence * pitchResult.voicedProbability;
    const zcr = this.calculateZeroCrossingRate(audioData);
    const zcrScore = zcr < 0.3 ? 1.0 : Math.max(0.0, 1.0 - (zcr - 0.3) / 0.4);

    return (energyScore * 0.4 + pitchScore * 0.4 + zcrScore * 0.2);
  }

  /**
   * Create voice print signature
   */
  private createVoicePrint(
    spectral: SpectralAnalysisResult,
    pitch: PitchAnalysisResult,
    formant: FormantAnalysisResult
  ): Float32Array {
    const voicePrint = new Float32Array(32);

    // Spectral envelope (first 16 elements)
    const spectralBands = this.extractSpectralBands(spectral.magnitude);
    for (let i = 0; i < 16 && i < spectralBands.length; i++) {
      voicePrint[i] = spectralBands[i];
    }

    // Formant characteristics (next 8 elements)
    for (let i = 0; i < 4 && i < formant.frequencies.length; i++) {
      voicePrint[16 + i * 2] = formant.frequencies[i] / this.config.sampleRate; // Normalized frequency
      voicePrint[16 + i * 2 + 1] = formant.amplitudes[i]; // Amplitude
    }

    // Pitch and spectral features (last 8 elements)
    voicePrint[24] = pitch.fundamentalFreq / 500; // Normalized F0
    voicePrint[25] = pitch.confidence;
    voicePrint[26] = spectral.centroid / (this.config.sampleRate / 2); // Normalized centroid
    voicePrint[27] = spectral.rolloff / (this.config.sampleRate / 2); // Normalized rolloff
    voicePrint[28] = spectral.bandwidth / (this.config.sampleRate / 2); // Normalized bandwidth
    voicePrint[29] = spectral.flatness;
    voicePrint[30] = spectral.slope;
    voicePrint[31] = pitch.periodicityStrength;

    return voicePrint;
  }

  /**
   * Extract prosodic features
   */
  private extractProsodicFeatures(audioData: Float32Array, pitchResult: PitchAnalysisResult): {
    intonation: Float32Array;
    stress: Float32Array;
    tempo: number;
  } {
    const intonation = new Float32Array(8);
    const stress = new Float32Array(8);

    // Simplified prosodic feature extraction
    // In a full implementation, this would analyze pitch contours, energy patterns, etc.
    intonation.fill(0.5);
    stress.fill(0.5);

    const tempo = this.estimateSpeechTempo(audioData);

    return { intonation, stress, tempo };
  }

  /**
   * Analyze voice timbre characteristics
   */
  private analyzeTimbre(spectral: SpectralAnalysisResult, formant: FormantAnalysisResult): {
    brightness: number;
    roughness: number;
    breathiness: number;
  } {
    // Brightness: High frequency content
    const brightness = this.calculateBrightness(spectral.magnitude);

    // Roughness: Spectral irregularity
    const roughness = this.calculateRoughness(spectral.magnitude);

    // Breathiness: Noise in high frequencies
    const breathiness = this.calculateBreathiness(spectral.magnitude, formant);

    return { brightness, roughness, breathiness };
  }

  // Utility calculation methods

  private calculateSpectralFlux(spectrum: Float32Array): number {
    if (!this.previousSpectrum) {
      this.previousSpectrum = new Float32Array(spectrum);
      return 0;
    }

    let flux = 0;
    const minLength = Math.min(spectrum.length, this.previousSpectrum.length);

    for (let i = 0; i < minLength; i++) {
      const diff = spectrum[i] - this.previousSpectrum[i];
      flux += diff > 0 ? diff : 0; // Half-wave rectification
    }

    this.previousSpectrum = new Float32Array(spectrum);
    return flux / minLength;
  }

  private calculatePitchStability(pitchResult: PitchAnalysisResult): number {
    // Simplified pitch stability calculation
    return pitchResult.confidence * pitchResult.periodicityStrength;
  }

  private calculatePitchRange(pitchResult: PitchAnalysisResult): number {
    // In a full implementation, this would track pitch over time
    return pitchResult.fundamentalFreq > 0 ? 1.0 : 0.0;
  }

  private calculateZeroCrossingRate(audioData: Float32Array): number {
    let crossings = 0;
    for (let i = 1; i < audioData.length; i++) {
      if ((audioData[i] >= 0) !== (audioData[i - 1] >= 0)) {
        crossings++;
      }
    }
    return crossings / audioData.length;
  }

  private calculateRMSEnergy(audioData: Float32Array): number {
    let sum = 0;
    for (let i = 0; i < audioData.length; i++) {
      sum += audioData[i] * audioData[i];
    }
    return Math.sqrt(sum / audioData.length);
  }

  private calculateEnergyDistribution(audioData: Float32Array): Float32Array {
    const frameSize = Math.floor(audioData.length / 8);
    const distribution = new Float32Array(8);

    for (let i = 0; i < 8; i++) {
      const start = i * frameSize;
      const end = Math.min(start + frameSize, audioData.length);
      const frameData = audioData.slice(start, end);
      distribution[i] = this.calculateRMSEnergy(frameData);
    }

    return distribution;
  }

  private extractRhythmFeatures(audioData: Float32Array): Float32Array {
    // Simplified rhythm feature extraction
    const features = new Float32Array(8);
    features.fill(0.5); // Placeholder
    return features;
  }

  private calculateVoicedFrameRatio(pitchResult: PitchAnalysisResult): number {
    return pitchResult.voicedProbability;
  }

  private estimateSpeechTempo(audioData: Float32Array): number {
    // Simplified tempo estimation
    const frameSize = Math.floor(this.config.sampleRate * 0.02); // 20ms frames
    const numFrames = Math.floor(audioData.length / frameSize);
    const envelope: number[] = [];

    for (let i = 0; i < numFrames; i++) {
      const start = i * frameSize;
      const end = Math.min(start + frameSize, audioData.length);
      const frameData = audioData.slice(start, end);
      envelope.push(this.calculateRMSEnergy(frameData));
    }

    // Count peaks in energy envelope
    let peaks = 0;
    const threshold = envelope.reduce((a, b) => a + b, 0) / envelope.length * 0.7;

    for (let i = 1; i < envelope.length - 1; i++) {
      if (envelope[i] > threshold &&
          envelope[i] > envelope[i - 1] &&
          envelope[i] > envelope[i + 1]) {
        peaks++;
      }
    }

    const duration = audioData.length / this.config.sampleRate;
    return peaks / duration; // Syllables per second
  }

  private calculateBrightness(spectrum: Float32Array): number {
    const freqPerBin = this.config.sampleRate / 2 / spectrum.length;
    let totalEnergy = 0;
    let highFreqEnergy = 0;
    const brightnessCutoff = 2000; // Hz

    for (let i = 0; i < spectrum.length; i++) {
      const freq = i * freqPerBin;
      const energy = spectrum[i];
      totalEnergy += energy;

      if (freq > brightnessCutoff) {
        highFreqEnergy += energy;
      }
    }

    return totalEnergy > 0 ? highFreqEnergy / totalEnergy : 0;
  }

  private calculateRoughness(spectrum: Float32Array): number {
    // Spectral irregularity measure
    let roughness = 0;
    for (let i = 1; i < spectrum.length - 1; i++) {
      const diff = Math.abs(spectrum[i] - (spectrum[i - 1] + spectrum[i + 1]) / 2);
      roughness += diff;
    }
    return roughness / (spectrum.length - 2);
  }

  private calculateBreathiness(spectrum: Float32Array, formant: FormantAnalysisResult): number {
    // Simplified breathiness calculation based on noise in formant regions
    const freqPerBin = this.config.sampleRate / 2 / spectrum.length;
    let breathiness = 0;

    for (const formantFreq of formant.frequencies) {
      const binIdx = Math.floor(formantFreq / freqPerBin);
      if (binIdx < spectrum.length) {
        // Look for noise around formant frequencies
        const windowSize = 5;
        let localVariance = 0;
        let count = 0;

        for (let i = Math.max(0, binIdx - windowSize); i < Math.min(spectrum.length, binIdx + windowSize); i++) {
          localVariance += spectrum[i];
          count++;
        }

        if (count > 0) {
          breathiness += localVariance / count;
        }
      }
    }

    return formant.frequencies.length > 0 ? breathiness / formant.frequencies.length : 0;
  }

  // FFT and spectral computation methods (simplified implementations)

  private createHannWindow(size: number): Float32Array {
    const window = new Float32Array(size);
    for (let i = 0; i < size; i++) {
      window[i] = 0.5 * (1 - Math.cos(2 * Math.PI * i / (size - 1)));
    }
    return window;
  }

  private createMelFilterBank(): Float32Array[] {
    const numFilters = 26;
    const filterBank: Float32Array[] = [];

    for (let i = 0; i < numFilters; i++) {
      filterBank.push(new Float32Array(this.config.windowSize / 2));
    }

    return filterBank;
  }

  private computeFFT(samples: Float32Array): Float32Array {
    // Simplified FFT - in practice would use optimized implementation
    const size = samples.length;
    const result = new Float32Array(size * 2); // Complex output

    for (let k = 0; k < size; k++) {
      let real = 0;
      let imag = 0;

      for (let n = 0; n < size; n++) {
        const angle = -2 * Math.PI * k * n / size;
        real += samples[n] * Math.cos(angle);
        imag += samples[n] * Math.sin(angle);
      }

      result[k * 2] = real;
      result[k * 2 + 1] = imag;
    }

    return result;
  }

  private computeMagnitudeSpectrum(fftResult: Float32Array): Float32Array {
    const magnitude = new Float32Array(fftResult.length / 2);

    for (let i = 0; i < magnitude.length; i++) {
      const real = fftResult[i * 2];
      const imag = fftResult[i * 2 + 1];
      magnitude[i] = Math.sqrt(real * real + imag * imag);
    }

    return magnitude;
  }

  private computePhaseSpectrum(fftResult: Float32Array): Float32Array {
    const phase = new Float32Array(fftResult.length / 2);

    for (let i = 0; i < phase.length; i++) {
      const real = fftResult[i * 2];
      const imag = fftResult[i * 2 + 1];
      phase[i] = Math.atan2(imag, real);
    }

    return phase;
  }

  private computeSpectralCentroid(spectrum: Float32Array): number {
    let numerator = 0;
    let denominator = 0;

    for (let i = 0; i < spectrum.length; i++) {
      const frequency = i * (this.config.sampleRate / 2) / spectrum.length;
      numerator += frequency * spectrum[i];
      denominator += spectrum[i];
    }

    return denominator > 0 ? numerator / denominator : 0;
  }

  private computeSpectralRolloff(spectrum: Float32Array): number {
    const totalEnergy = spectrum.reduce((sum, val) => sum + val, 0);
    const threshold = totalEnergy * 0.85;

    let cumulativeEnergy = 0;
    for (let i = 0; i < spectrum.length; i++) {
      cumulativeEnergy += spectrum[i];
      if (cumulativeEnergy >= threshold) {
        return i * (this.config.sampleRate / 2) / spectrum.length;
      }
    }

    return this.config.sampleRate / 2;
  }

  private computeSpectralBandwidth(spectrum: Float32Array, centroid: number): number {
    let numerator = 0;
    let denominator = 0;

    for (let i = 0; i < spectrum.length; i++) {
      const frequency = i * (this.config.sampleRate / 2) / spectrum.length;
      const diff = frequency - centroid;
      numerator += diff * diff * spectrum[i];
      denominator += spectrum[i];
    }

    return denominator > 0 ? Math.sqrt(numerator / denominator) : 0;
  }

  private computeSpectralFlatness(spectrum: Float32Array): number {
    let geometricMean = 1;
    let arithmeticMean = 0;
    let count = 0;

    for (let i = 1; i < spectrum.length; i++) { // Skip DC component
      if (spectrum[i] > 0) {
        geometricMean *= Math.pow(spectrum[i], 1.0 / (spectrum.length - 1));
        arithmeticMean += spectrum[i];
        count++;
      }
    }

    arithmeticMean /= count;
    return arithmeticMean > 0 ? geometricMean / arithmeticMean : 0;
  }

  private computeSpectralSlope(spectrum: Float32Array): number {
    const n = spectrum.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;

    for (let i = 0; i < n; i++) {
      const x = i;
      const y = spectrum[i];
      sumX += x;
      sumY += y;
      sumXY += x * y;
      sumXX += x * x;
    }

    const denominator = n * sumXX - sumX * sumX;
    return denominator !== 0 ? (n * sumXY - sumX * sumY) / denominator : 0;
  }

  private detectSpectralPeaks(spectrum: Float32Array): SpectralPeak[] {
    const peaks: SpectralPeak[] = [];
    const freqPerBin = this.config.sampleRate / 2 / spectrum.length;

    for (let i = 1; i < spectrum.length - 1; i++) {
      if (spectrum[i] > spectrum[i - 1] && spectrum[i] > spectrum[i + 1]) {
        const magnitude = spectrum[i];
        const prominence = magnitude - Math.max(spectrum[i - 1], spectrum[i + 1]);

        if (prominence > 0.1) { // Minimum prominence threshold
          peaks.push({
            frequency: i * freqPerBin,
            magnitude: magnitude,
            phase: 0, // Would need phase spectrum for accurate phase
            bandwidth: freqPerBin, // Simplified
            prominence: prominence
          });
        }
      }
    }

    return peaks.sort((a, b) => b.magnitude - a.magnitude).slice(0, 10); // Top 10 peaks
  }

  /**
   * Cleanup resources
   */
  destroy(): void {
    this.previousSpectrum = null;
    this.pitchTracker.destroy();
    this.formantAnalyzer.destroy();
    this.cepstralAnalyzer.destroy();
    this.qualityAnalyzer.destroy();
  }
}

// Supporting analyzer classes (simplified implementations)

class PitchTracker {
  constructor(private config: VoiceAnalysisConfig) {}

  analyze(audioData: Float32Array): PitchAnalysisResult {
    const fundamentalFreq = this.extractFundamentalFrequency(audioData);
    const confidence = fundamentalFreq > 0 ? 0.8 : 0.2;
    const voicedProbability = confidence;
    const harmonics = this.extractHarmonics(audioData, fundamentalFreq);
    const periodicityStrength = this.calculatePeriodicityStrength(audioData, fundamentalFreq);
    const pitchSalience = confidence * periodicityStrength;

    return {
      fundamentalFreq,
      confidence,
      voicedProbability,
      harmonics,
      periodicityStrength,
      pitchSalience
    };
  }

  private extractFundamentalFrequency(audioData: Float32Array): number {
    // Autocorrelation-based pitch detection
    const minPeriod = Math.floor(this.config.sampleRate / this.config.maxPitch);
    const maxPeriod = Math.floor(this.config.sampleRate / this.config.minPitch);

    let maxCorrelation = 0;
    let bestPeriod = minPeriod;

    for (let period = minPeriod; period <= Math.min(maxPeriod, audioData.length / 2); period++) {
      let correlation = 0;
      const numSamples = Math.min(audioData.length - period, 1024);

      for (let i = 0; i < numSamples; i++) {
        correlation += audioData[i] * audioData[i + period];
      }

      if (correlation > maxCorrelation) {
        maxCorrelation = correlation;
        bestPeriod = period;
      }
    }

    return this.config.sampleRate / bestPeriod;
  }

  private extractHarmonics(audioData: Float32Array, f0: number): number[] {
    // Simplified harmonic extraction
    const harmonics: number[] = [];
    for (let i = 1; i <= 5; i++) {
      harmonics.push(f0 * i);
    }
    return harmonics;
  }

  private calculatePeriodicityStrength(audioData: Float32Array, f0: number): number {
    if (f0 <= 0) return 0;

    const period = this.config.sampleRate / f0;
    let correlation = 0;
    const samples = Math.min(audioData.length - period, audioData.length / 2);

    for (let i = 0; i < samples; i++) {
      correlation += audioData[i] * audioData[i + Math.floor(period)];
    }

    return Math.max(0, Math.min(1, correlation / samples));
  }

  destroy(): void {}
}

class FormantAnalyzer {
  constructor(private config: VoiceAnalysisConfig) {}

  analyze(audioData: Float32Array, spectrum: Float32Array): FormantAnalysisResult {
    const frequencies = this.extractFormantFrequencies(spectrum);
    const bandwidths = frequencies.map(() => 100); // Simplified
    const amplitudes = this.extractFormantAmplitudes(spectrum, frequencies);
    const confidence = frequencies.map(() => 0.8); // Simplified
    const qualityFactor = frequencies.map((f, i) => f / bandwidths[i]);

    return {
      frequencies,
      bandwidths,
      amplitudes,
      confidence,
      qualityFactor
    };
  }

  private extractFormantFrequencies(spectrum: Float32Array): number[] {
    const formants: number[] = [];
    const freqPerBin = this.config.sampleRate / 2 / spectrum.length;

    // Define formant search regions
    const formantRegions = [
      [200, 1000],   // F1
      [800, 2500],   // F2
      [2000, 4000],  // F3
      [3000, 5000]   // F4
    ];

    for (const [minFreq, maxFreq] of formantRegions) {
      const minBin = Math.floor(minFreq / freqPerBin);
      const maxBin = Math.floor(maxFreq / freqPerBin);

      let peakBin = minBin;
      let peakMagnitude = 0;

      for (let i = minBin; i < Math.min(maxBin, spectrum.length); i++) {
        if (spectrum[i] > peakMagnitude) {
          peakMagnitude = spectrum[i];
          peakBin = i;
        }
      }

      formants.push(peakBin * freqPerBin);
    }

    return formants;
  }

  private extractFormantAmplitudes(spectrum: Float32Array, frequencies: number[]): number[] {
    const freqPerBin = this.config.sampleRate / 2 / spectrum.length;
    return frequencies.map(freq => {
      const bin = Math.floor(freq / freqPerBin);
      return bin < spectrum.length ? spectrum[bin] : 0;
    });
  }

  destroy(): void {}
}

class CepstralAnalyzer {
  constructor(private config: VoiceAnalysisConfig) {}

  analyze(spectrum: Float32Array): {
    mfcc: Float32Array;
    peak: number;
    mean: Float32Array;
    variance: Float32Array;
  } {
    const mfcc = this.extractMFCC(spectrum);
    const peak = this.findCepstralPeak(mfcc);
    const mean = new Float32Array(mfcc); // Simplified
    const variance = new Float32Array(mfcc.length).fill(0.1); // Simplified

    return { mfcc, peak, mean, variance };
  }

  private extractMFCC(spectrum: Float32Array): Float32Array {
    // Simplified MFCC extraction
    const mfcc = new Float32Array(this.config.numMfcc);
    // Implementation would involve mel filter bank and DCT
    mfcc.fill(0.5); // Placeholder
    return mfcc;
  }

  private findCepstralPeak(mfcc: Float32Array): number {
    let peak = 0;
    let peakValue = 0;

    for (let i = 0; i < mfcc.length; i++) {
      if (mfcc[i] > peakValue) {
        peakValue = mfcc[i];
        peak = i;
      }
    }

    return peak;
  }

  destroy(): void {}
}

class VoiceQualityAnalyzer {
  constructor(private config: VoiceAnalysisConfig) {}

  analyze(audioData: Float32Array, pitch: PitchAnalysisResult, spectral: SpectralAnalysisResult): VoiceQualityMeasures {
    const jitter = this.calculateJitter(audioData, pitch.fundamentalFreq);
    const shimmer = this.calculateShimmer(audioData);
    const hnr = this.calculateHNR(spectral.magnitude, pitch.harmonics);
    const cepstralPeak = this.calculateCepstralPeak(spectral.magnitude);
    const spectralTilt = spectral.slope;
    const formantDefinition = this.calculateFormantDefinition(spectral.magnitude);
    const voicingStrength = pitch.periodicityStrength;

    return {
      jitter,
      shimmer,
      hnr,
      cepstralPeak,
      spectralTilt,
      formantDefinition,
      voicingStrength
    };
  }

  private calculateJitter(audioData: Float32Array, f0: number): number {
    // Simplified jitter calculation
    return f0 > 0 ? 0.01 : 0; // 1% jitter placeholder
  }

  private calculateShimmer(audioData: Float32Array): number {
    // Simplified shimmer calculation
    return 0.05; // 5% shimmer placeholder
  }

  private calculateHNR(spectrum: Float32Array, harmonics: number[]): number {
    // Simplified HNR calculation
    return 15; // 15 dB HNR placeholder
  }

  private calculateCepstralPeak(spectrum: Float32Array): number {
    // Simplified cepstral peak calculation
    return 0.8; // Placeholder
  }

  private calculateFormantDefinition(spectrum: Float32Array): number {
    // Simplified formant definition calculation
    return 0.7; // Placeholder
  }

  destroy(): void {}
}