/**
 * Audio device and processing type definitions
 * Based on AUDIO_PROCESSING.md specifications
 */

export interface AudioDeviceConfig {
  sampleRate: number;
  channelCount: number;
  bufferSize: number;
  bitDepth: 16 | 24;
}

export interface VirtualDeviceProperties {
  name: string;
  manufacturer: string;
  deviceId: string;
  sampleRates: number[];
  channelConfigs: AudioChannelConfig[];
  bufferSizes: number[];
  isDefault: boolean;
  isSystemDevice: boolean;
}

export interface AudioChannelConfig {
  channels: number;
  layout: 'mono' | 'stereo' | 'surround';
}

export interface DeviceInfo {
  id: string;
  name: string;
  manufacturer: string;
  sampleRate: number;
  channelCount: number;
  isVirtual: boolean;
  isActive: boolean;
}

export interface AudioMetrics {
  overallScore: number;
  signalToNoiseRatio: number;
  spectralClarity: number;
  temporalStability: number;
  distortionLevel: number;
  dynamicRange: number;
  voiceActivity: number;
}

export enum AudioProblem {
  MUTED_MICROPHONE = 'muted_mic',
  LOW_VOLUME = 'low_volume',
  CLIPPING = 'clipping',
  EXCESSIVE_NOISE = 'excessive_noise',
  PACKET_LOSS = 'packet_loss',
  ECHO_DETECTED = 'echo',
  DISTORTION = 'distortion',
  DEVICE_DISCONNECTED = 'device_disconnected',
  AUDIO_ANOMALY = 'audio_anomaly'
}

export interface ProblemDetectionResult {
  problem: AudioProblem;
  severity: 'low' | 'medium' | 'high' | 'critical';
  confidence: number;
  suggestedAction: string;
  autoFixAvailable: boolean;
}

export interface AudioBuffer {
  data: Float32Array;
  sampleRate: number;
  channels: number;
  frameCount: number;
  timestamp: number;
}

export type AudioCallback = (inputBuffer: AudioBuffer, outputBuffer: AudioBuffer) => void;

export interface VoiceFeatures {
  fundamentalFrequency: number; // Hz - average F0
  formants: number[]; // Hz array - F1, F2, F3, F4
  spectralCentroid: number; // Hz - brightness
  spectralRolloff: number; // Hz - spectral rolloff point
  zeroCrossingRate: number; // rate of zero crossings
  mfcc: Float32Array; // Mel-frequency cepstral coefficients
  energy: number; // dBFS
  voicingProbability: number; // 0.0-1.0 - probability of voiced speech
}

export interface DeviceHandle {
  id: string;
  platform: 'windows' | 'macos' | 'linux';
  nativeHandle: any;
}

export interface PerformanceMetrics {
  cpuUsage: number;
  memoryUsage: number;
  audioLatency: number;
  qualityImprovement: number;
  processingStability: number;
  powerConsumption: number;
}

// Audio Capture related types

export interface AudioCaptureConfig extends AudioDeviceConfig {
  deviceId?: string;
  enableMonitoring?: boolean;
  latencyTarget?: number; // ms
}

export interface CaptureSession {
  id: string;
  deviceId: string;
  config: AudioCaptureConfig;
  isActive: boolean;
  startTime: number;
  framesCaptured: number;
  bytesProcessed: number;
}

export interface CaptureStreamOptions {
  onAudioData: (buffer: AudioBuffer) => void;
  onError?: (error: Error) => void;
  onStreamEnd?: () => void;
}

export interface BufferEvent {
  buffer: Float32Array;
  index: number;
  timestamp: number;
}

// Input device enumeration types

export interface InputDeviceCapabilities {
  supportedSampleRates: number[];
  supportedChannelCounts: number[];
  supportedBufferSizes: number[];
  hasEchoCancellation: boolean;
  hasNoiseSuppression: boolean;
  hasAutoGainControl: boolean;
  maxLatency: number; // ms
  minLatency: number; // ms
}

export interface ExtendedDeviceInfo extends DeviceInfo {
  capabilities?: InputDeviceCapabilities;
  isDefault?: boolean;
  groupId?: string;
}

// Buffer Management Types (AUD-003)

export interface BufferManagerConfig {
  sampleRate: number;
  channelCount: number;
  initialBufferSize: number; // 128-512 samples
  targetLatency: number; // ms
  maxBuffers: number; // Default 3 for triple buffering
  enableAutoResize: boolean;
  memoryPoolSize: number; // Number of pre-allocated buffers
}

export interface BufferStats {
  activeBuffers: number;
  totalBuffers: number;
  memoryUsed: number; // bytes
  averageLatency: number; // ms
  bufferUnderruns: number;
  bufferOverruns: number;
  currentBufferSize: number;
}

export interface BufferManagementEvent {
  buffer: Float32Array;
  timestamp: number;
  index: number;
  channelCount: number;
}

// Volume Normalization Types (AUD-004)

export interface VolumeNormalizationConfig {
  enabled: boolean;
  targetLevel: number; // dBFS (-12 to -6)
  compressionRatio: number; // 2:1 to 6:1
  attackTime: number; // ms (5-20)
  releaseTime: number; // ms (50-200)
  lookAheadTime: number; // ms for limiting (5-20)
  kneeWidth: number; // dB for soft knee (1-10)
  enableMultiband: boolean; // Enable 3-band compression
  sideChainHighPass: number; // Hz for avoiding pumping on low frequencies
}

export interface VolumeStats {
  inputLevel: number; // dBFS
  outputLevel: number; // dBFS
  gainReduction: number; // dB
  makeupGain: number; // dB
  compressionRatio: number;
  peakLevel: number; // dBFS
  rmsLevel: number; // dBFS
  dynamicRange: number; // dB
}

// Noise Gate Types (AUD-005)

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

// Noise Reduction Types (ENH-001)

export interface NoiseReductionConfig {
  enabled: boolean;
  intensity: 'light' | 'medium' | 'aggressive';
  adaptiveMode: boolean;
  customProfile?: NoiseProfile;
  modelPath?: string; // Path to RNNoise model
  fallbackToJS: boolean; // Use JavaScript fallback if WASM fails
}

export interface NoiseProfile {
  frequencyResponse: Float32Array;
  noiseFloor: number; // dBFS
  spectralMask: Float32Array;
  adaptationRate: number; // 0.0 to 1.0
  noiseType: 'stationary' | 'non-stationary' | 'mixed';
}

export interface NoiseReductionStats {
  inputLevel: number; // dBFS
  outputLevel: number; // dBFS
  noiseReduction: number; // dB reduction applied
  snrImprovement: number; // dB SNR improvement
  processingLatency: number; // ms
  adaptationProgress: number; // 0-100% adaptation to current noise
  isAdapting: boolean; // Whether currently adapting to new noise
}

// Echo Cancellation Types (ENH-002)

export interface EchoCancellationConfig {
  enabled: boolean;
  filterLength: number; // samples (1024-4096)
  stepSize: number; // LMS adaptation rate (0.001-0.1)
  doubletalkDetection: boolean;
  residualEchoSuppression: boolean;
  convergenceRate: number; // 0.1-1.0 - how fast to adapt to new acoustics
  echoTailLength: number; // ms - maximum echo delay to handle
  voiceActivityThreshold: number; // dBFS - threshold for voice activity detection
}

export interface EchoCancellationStats {
  inputLevel: number; // dBFS
  outputLevel: number; // dBFS
  echoReduction: number; // dB echo reduction applied
  erleLevel: number; // dB Echo Return Loss Enhancement
  convergenceStatus: number; // 0-100% filter convergence
  doubletalkDetected: boolean;
  voiceActivityDetected: boolean;
  filterUpdateCount: number; // Number of adaptive filter updates
  residualEchoLevel: number; // dBFS level of remaining echo
}

// Packet Loss Detection Types (ENH-003)

export interface PacketLossRecoveryConfig {
  enabled: boolean;
  detectionThreshold: number; // ms gap detection (default: 50ms)
  maxGapFill: number; // maximum gap to fill in ms (default: 500ms)
  predictionModel: 'simple' | 'neural' | 'adaptive';
  voiceCharacteristics?: VoiceProfile;
  adaptationRate: number; // 0.0 to 1.0 - how fast to adapt to speaker
  confidenceThreshold: number; // 0.0 to 1.0 - minimum confidence for gap filling
}

export interface VoiceProfile {
  fundamentalFreq: number; // Hz - speaker's fundamental frequency
  formantFrequencies: number[]; // Hz array - speaker's formant frequencies
  spectralEnvelope: Float32Array; // Speaker's average spectral envelope
  temporalPatterns: Float32Array; // Speaker's temporal speech patterns
  energyProfile: number; // Average energy level
  lastUpdated: number; // Timestamp of last profile update
}

export interface PacketLossStats {
  dropletsDetected: number; // Total number of gaps detected
  dropletsRecovered: number; // Number of gaps successfully filled
  averageGapLength: number; // Average length of detected gaps (ms)
  longestGapFilled: number; // Longest gap successfully filled (ms)
  recoverySuccessRate: number; // % of gaps successfully recovered
  voiceAdaptationProgress: number; // 0-100% voice learning progress
  currentConfidence: number; // 0-100% current prediction confidence
  processingLatency: number; // ms latency added by processing
}

// Dynamic Range Compression Types (ENH-005)

export interface DynamicRangeCompressionConfig {
  enabled: boolean;
  mode: 'gentle' | 'standard' | 'aggressive' | 'auto';
  targetLevel: number; // dBFS (-18 to -6)
  maxCompressionRatio: number; // 2:1 to 20:1
  adaptiveThreshold: boolean; // Auto-adjust threshold based on content
  spectralAwareness: boolean; // Use spectral analysis for intelligent compression
  voiceOptimization: boolean; // Optimize for speech content
  musicOptimization: boolean; // Optimize for music content
  dynamicAttackRelease: boolean; // Adaptive attack/release times
  intelligentLookahead: number; // ms (5-50)
  crossoverAdaptation: boolean; // Adaptive multiband crossovers
  ducking: {
    enabled: boolean;
    threshold: number; // dBFS
    ratio: number; // Amount of ducking
    speed: number; // Response speed (0.1-1.0)
  };
  automakeupGain: boolean; // Intelligent makeup gain calculation
}

export interface DynamicRangeStats extends VolumeStats {
  compressionMode: string;
  spectralBalance: number; // 0-100 (balance of frequency content)
  contentType: 'speech' | 'music' | 'mixed' | 'silence';
  adaptationLevel: number; // 0-100 (how adapted the compressor is)
  duckingActive: boolean;
  duckingReduction: number; // dB
  intelligentGainReduction: number; // dB from intelligent processing
  crossoverFrequencies: number[]; // Current adaptive crossover points
  bandEnergies: number[]; // Energy levels per band
}

// Transcription Types (AI-001)

export interface TranscriptionConfig {
  enabled: boolean;
  model: 'tiny' | 'base' | 'small' | 'medium' | 'large';
  language?: string; // Auto-detect if not specified
  bufferDuration: number; // ms of audio to buffer before processing (default: 3000)
  realTimeTranscription: boolean; // Enable streaming transcription
  confidence: number; // Minimum confidence threshold (0.0-1.0)
  punctuation: boolean; // Enable automatic punctuation
  timestamps: boolean; // Include word-level timestamps
}

export interface TranscriptionSegment {
  id: string;
  text: string;
  start: number; // Start time in seconds
  end: number; // End time in seconds
  confidence: number; // Confidence score (0.0-1.0)
  words?: TranscriptionWord[]; // Word-level details if enabled
}

export interface TranscriptionWord {
  word: string;
  start: number; // Start time in seconds
  end: number; // End time in seconds
  confidence: number; // Confidence score (0.0-1.0)
}

export interface TranscriptionResult {
  segments: TranscriptionSegment[];
  language: string; // Detected or specified language
  languageConfidence: number; // Language detection confidence
  processingTime: number; // Time taken to process (ms)
  audioLength: number; // Length of processed audio (ms)
}

export interface TranscriptionStats {
  totalSegments: number;
  averageConfidence: number;
  processingLatency: number; // ms
  wordsPerMinute: number;
  languageDetected: string;
  modelLoaded: boolean;
  isProcessing: boolean;
  bufferStatus: 'empty' | 'filling' | 'ready' | 'processing';
}

export interface SpeakerProfile {
  id: string;
  name?: string;
  voiceCharacteristics: VoiceProfile;
  segmentCount: number;
  averageConfidence: number;
  lastSeen: number; // Timestamp
}

export interface SpeakerIdentificationResult {
  speakerId: string;
  confidence: number; // 0.0-1.0
  isNewSpeaker: boolean;
  profile?: SpeakerProfile;
}

// Streaming Transcription Types (AI-002)

export interface StreamingTranscriptionConfig extends TranscriptionConfig {
  // Streaming-specific configurations
  streamingBufferDuration: number; // ms - smaller buffer for streaming (default: 1000ms)
  overlapDuration: number; // ms - overlap between buffers for continuity (default: 200ms)
  enableVoiceActivityDetection: boolean; // VAD to optimize processing
  voiceActivityThreshold: number; // dBFS threshold for VAD
  adaptiveBuffering: boolean; // Dynamically adjust buffer size based on speech patterns
  minBufferDuration: number; // ms - minimum buffer size (default: 500ms)
  maxBufferDuration: number; // ms - maximum buffer size (default: 2000ms)
  enableWordBoundaryDetection: boolean; // Attempt to break at word boundaries
  speakerAdaptation: boolean; // Learn speaker characteristics for better accuracy
  lowLatencyMode: boolean; // Optimize for minimal latency over accuracy
}

export interface StreamingTranscriptionStats extends TranscriptionStats {
  // Streaming-specific stats
  streamingLatency: number; // ms - actual streaming latency
  bufferUtilization: number; // % - how full buffers are getting
  voiceActivityAccuracy: number; // % - VAD accuracy
  droppedBuffers: number; // Number of buffers dropped due to overload
  adaptiveBufferSize: number; // Current adaptive buffer size
  speakerAdaptationProgress: number; // % - Speaker learning progress
  wordBoundaryAccuracy: number; // % - Word boundary detection accuracy
}

export type TranscriptionMode = 'batch' | 'streaming' | 'hybrid';

// Language Detection Types (AI-004)

export interface LanguageDetectionConfig {
  enabled: boolean;
  detectionThreshold: number; // Minimum confidence required (0.0-1.0)
  analysisWindowDuration: number; // ms - audio buffer duration for analysis (default: 3000ms)
  minAnalysisSamples: number; // Minimum audio samples before detection
  supportedLanguages: string[]; // List of supported language codes
  fallbackLanguage: string; // Default language if detection fails
  adaptiveDetection: boolean; // Learn from user corrections
  confidenceBoostFactor: number; // Factor to boost confidence for familiar languages
  historyWeight: number; // Weight given to previously detected languages (0.0-1.0)
}

export interface LanguageDetectionResult {
  language: string; // ISO 639-1 language code (e.g., 'en', 'es', 'fr')
  confidence: number; // Detection confidence (0.0-1.0)
  alternativeLanguages: LanguageAlternative[]; // Other possible languages
  detectionMethod: 'spectral' | 'phonetic' | 'hybrid' | 'historical';
  audioFeatures: AudioLanguageFeatures;
  processingTime: number; // ms taken for detection
  sampleCount: number; // Number of audio samples analyzed
}

export interface LanguageAlternative {
  language: string;
  confidence: number;
  score: number; // Raw detection score
}

export interface AudioLanguageFeatures {
  spectralCentroid: number; // Hz - center frequency of speech
  formantFrequencies: number[]; // Hz - detected formant frequencies
  fundamentalFrequency: number; // Hz - detected F0
  rhythmPattern: number[]; // Temporal rhythm characteristics
  phonemeDistribution: Map<string, number>; // Detected phoneme patterns
  energyDistribution: number[]; // Energy distribution across frequency bands
  speechRate: number; // Estimated syllables per second
}

export interface LanguageStats {
  totalDetections: number;
  correctDetections: number; // Based on user feedback
  accuracyRate: number; // Percentage (0-100)
  averageConfidence: number;
  languageDistribution: Map<string, number>; // Language usage statistics
  averageProcessingTime: number; // ms
  adaptationProgress: number; // Learning progress (0-100)
  isAdapting: boolean;
}

export interface LanguageAdaptationData {
  language: string;
  voiceCharacteristics: VoiceProfile;
  confirmationCount: number;
  lastConfirmed: number; // Timestamp
  adaptationScore: number; // 0.0-1.0
}

// Audio Anomaly Detection Types (AI-008)

export interface AudioAnomalyDetectionConfig {
  enabled: boolean;
  sensitivity: 'low' | 'medium' | 'high' | 'adaptive';
  detectionMethods: AnomalyDetectionMethod[];
  adaptiveThreshold: boolean;
  learningRate: number; // 0.0-1.0 for adaptive algorithms
  baselineWindow: number; // ms for establishing normal patterns
  anomalyThreshold: number; // 0.0-1.0 statistical threshold
  falsePositiveReduction: boolean;
  contextualAnalysis: boolean; // Consider surrounding audio context
}

export interface AnomalyDetectionMethod {
  type: 'statistical' | 'spectral' | 'temporal' | 'ml' | 'pattern';
  enabled: boolean;
  weight: number; // 0.0-1.0 contribution to overall anomaly score
  config: any; // Method-specific configuration
}

export enum AudioAnomalyType {
  SUDDEN_VOLUME_CHANGE = 'sudden_volume_change',
  FREQUENCY_ANOMALY = 'frequency_anomaly',
  TEMPORAL_DISRUPTION = 'temporal_disruption',
  SPECTRAL_ABNORMALITY = 'spectral_abnormality',
  PATTERN_BREAK = 'pattern_break',
  DEVICE_MALFUNCTION = 'device_malfunction',
  INTERFERENCE_DETECTED = 'interference_detected',
  FEEDBACK_LOOP = 'feedback_loop',
  AUDIO_DROPOUT = 'audio_dropout',
  UNUSUAL_NOISE = 'unusual_noise'
}

export interface AnomalyDetectionResult {
  anomalyType: AudioAnomalyType;
  severity: 'low' | 'medium' | 'high' | 'critical';
  confidence: number; // 0.0-1.0
  timestamp: number;
  duration?: number; // ms - how long the anomaly lasted
  description: string;
  affectedFrequencyRange?: [number, number]; // Hz range if applicable
  suggestedAction?: string;
  canAutoResolve: boolean;
  metadata: AnomalyMetadata;
}

export interface AnomalyMetadata {
  detectionMethod: string;
  baselineDeviation: number; // How much it deviates from baseline
  affectedChannels: number[]; // Which audio channels are affected
  contextualFactors: string[]; // Environmental or situational context
  relatedAnomalies: string[]; // IDs of related anomalies
  audioFeatures: {
    rmsLevel: number;
    peakLevel: number;
    spectralCentroid: number;
    spectralSpread: number;
    zeroCrossingRate: number;
    spectralEntropy: number;
  };
}

export interface AnomalyDetectionStats {
  totalAnomaliesDetected: number;
  anomaliesByType: Map<AudioAnomalyType, number>;
  falsePositiveRate: number; // 0.0-1.0 estimated false positive rate
  detectionLatency: number; // ms - time to detect anomaly
  resolutionSuccessRate: number; // % of anomalies successfully resolved
  adaptationProgress: number; // 0-100% learning progress
  baselineStability: number; // 0-100% how stable the baseline is
  isLearning: boolean;
  lastAnomalyDetected: number; // Timestamp
  averageConfidence: number;
}

export interface AnomalyBaseline {
  rmsLevelBaseline: {
    mean: number;
    standardDeviation: number;
    range: [number, number];
  };
  spectralBaseline: {
    centroidMean: number;
    centroidStdDev: number;
    spreadMean: number;
    spreadStdDev: number;
    entropyMean: number;
    entropyStdDev: number;
  };
  temporalBaseline: {
    zcr: number;
    zcrStdDev: number;
    energyVariation: number;
    rhythmPattern: number[];
  };
  lastUpdated: number; // Timestamp
  sampleCount: number; // Number of samples used to build baseline
  isStable: boolean; // Whether baseline is reliable for detection
}