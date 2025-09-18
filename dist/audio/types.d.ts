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
export declare enum AudioProblem {
    MUTED_MICROPHONE = "muted_mic",
    LOW_VOLUME = "low_volume",
    CLIPPING = "clipping",
    EXCESSIVE_NOISE = "excessive_noise",
    PACKET_LOSS = "packet_loss",
    ECHO_DETECTED = "echo",
    DISTORTION = "distortion",
    DEVICE_DISCONNECTED = "device_disconnected"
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
export interface AudioCaptureConfig extends AudioDeviceConfig {
    deviceId?: string;
    enableMonitoring?: boolean;
    latencyTarget?: number;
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
export interface InputDeviceCapabilities {
    supportedSampleRates: number[];
    supportedChannelCounts: number[];
    supportedBufferSizes: number[];
    hasEchoCancellation: boolean;
    hasNoiseSuppression: boolean;
    hasAutoGainControl: boolean;
    maxLatency: number;
    minLatency: number;
}
export interface ExtendedDeviceInfo extends DeviceInfo {
    capabilities?: InputDeviceCapabilities;
    isDefault?: boolean;
    groupId?: string;
}
export interface BufferManagerConfig {
    sampleRate: number;
    channelCount: number;
    initialBufferSize: number;
    targetLatency: number;
    maxBuffers: number;
    enableAutoResize: boolean;
    memoryPoolSize: number;
}
export interface BufferStats {
    activeBuffers: number;
    totalBuffers: number;
    memoryUsed: number;
    averageLatency: number;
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
export interface VolumeNormalizationConfig {
    enabled: boolean;
    targetLevel: number;
    compressionRatio: number;
    attackTime: number;
    releaseTime: number;
    lookAheadTime: number;
    kneeWidth: number;
    enableMultiband: boolean;
    sideChainHighPass: number;
}
export interface VolumeStats {
    inputLevel: number;
    outputLevel: number;
    gainReduction: number;
    makeupGain: number;
    compressionRatio: number;
    peakLevel: number;
    rmsLevel: number;
    dynamicRange: number;
}
export interface NoiseGateConfig {
    enabled: boolean;
    threshold: number;
    ratio: number;
    attackTime: number;
    releaseTime: number;
    holdTime: number;
    hysteresis: number;
    lookAheadTime: number;
    smoothingEnabled: boolean;
}
export interface NoiseGateStats {
    inputLevel: number;
    outputLevel: number;
    gateState: 'open' | 'closed' | 'opening' | 'closing';
    gateReduction: number;
    activationCount: number;
    holdTimeRemaining: number;
}
export interface NoiseReductionConfig {
    enabled: boolean;
    intensity: 'light' | 'medium' | 'aggressive';
    adaptiveMode: boolean;
    customProfile?: NoiseProfile;
    modelPath?: string;
    fallbackToJS: boolean;
}
export interface NoiseProfile {
    frequencyResponse: Float32Array;
    noiseFloor: number;
    spectralMask: Float32Array;
    adaptationRate: number;
    noiseType: 'stationary' | 'non-stationary' | 'mixed';
}
export interface NoiseReductionStats {
    inputLevel: number;
    outputLevel: number;
    noiseReduction: number;
    snrImprovement: number;
    processingLatency: number;
    adaptationProgress: number;
    isAdapting: boolean;
}
export interface EchoCancellationConfig {
    enabled: boolean;
    filterLength: number;
    stepSize: number;
    doubletalkDetection: boolean;
    residualEchoSuppression: boolean;
    convergenceRate: number;
    echoTailLength: number;
    voiceActivityThreshold: number;
}
export interface EchoCancellationStats {
    inputLevel: number;
    outputLevel: number;
    echoReduction: number;
    erleLevel: number;
    convergenceStatus: number;
    doubletalkDetected: boolean;
    voiceActivityDetected: boolean;
    filterUpdateCount: number;
    residualEchoLevel: number;
}
export interface PacketLossRecoveryConfig {
    enabled: boolean;
    detectionThreshold: number;
    maxGapFill: number;
    predictionModel: 'simple' | 'neural' | 'adaptive';
    voiceCharacteristics?: VoiceProfile;
    adaptationRate: number;
    confidenceThreshold: number;
}
export interface VoiceProfile {
    fundamentalFreq: number;
    formantFrequencies: number[];
    spectralEnvelope: Float32Array;
    temporalPatterns: Float32Array;
    energyProfile: number;
    lastUpdated: number;
}
export interface PacketLossStats {
    dropletsDetected: number;
    dropletsRecovered: number;
    averageGapLength: number;
    longestGapFilled: number;
    recoverySuccessRate: number;
    voiceAdaptationProgress: number;
    currentConfidence: number;
    processingLatency: number;
}
export interface DynamicRangeCompressionConfig {
    enabled: boolean;
    mode: 'gentle' | 'standard' | 'aggressive' | 'auto';
    targetLevel: number;
    maxCompressionRatio: number;
    adaptiveThreshold: boolean;
    spectralAwareness: boolean;
    voiceOptimization: boolean;
    musicOptimization: boolean;
    dynamicAttackRelease: boolean;
    intelligentLookahead: number;
    crossoverAdaptation: boolean;
    ducking: {
        enabled: boolean;
        threshold: number;
        ratio: number;
        speed: number;
    };
    automakeupGain: boolean;
}
export interface DynamicRangeStats extends VolumeStats {
    compressionMode: string;
    spectralBalance: number;
    contentType: 'speech' | 'music' | 'mixed' | 'silence';
    adaptationLevel: number;
    duckingActive: boolean;
    duckingReduction: number;
    intelligentGainReduction: number;
    crossoverFrequencies: number[];
    bandEnergies: number[];
}
export interface TranscriptionConfig {
    enabled: boolean;
    model: 'tiny' | 'base' | 'small' | 'medium' | 'large';
    language?: string;
    bufferDuration: number;
    realTimeTranscription: boolean;
    confidence: number;
    punctuation: boolean;
    timestamps: boolean;
}
export interface TranscriptionSegment {
    id: string;
    text: string;
    start: number;
    end: number;
    confidence: number;
    words?: TranscriptionWord[];
}
export interface TranscriptionWord {
    word: string;
    start: number;
    end: number;
    confidence: number;
}
export interface TranscriptionResult {
    segments: TranscriptionSegment[];
    language: string;
    languageConfidence: number;
    processingTime: number;
    audioLength: number;
}
export interface TranscriptionStats {
    totalSegments: number;
    averageConfidence: number;
    processingLatency: number;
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
    lastSeen: number;
}
export interface SpeakerIdentificationResult {
    speakerId: string;
    confidence: number;
    isNewSpeaker: boolean;
    profile?: SpeakerProfile;
}
export interface StreamingTranscriptionConfig extends TranscriptionConfig {
    streamingBufferDuration: number;
    overlapDuration: number;
    enableVoiceActivityDetection: boolean;
    voiceActivityThreshold: number;
    adaptiveBuffering: boolean;
    minBufferDuration: number;
    maxBufferDuration: number;
    enableWordBoundaryDetection: boolean;
    speakerAdaptation: boolean;
    lowLatencyMode: boolean;
}
export interface StreamingTranscriptionStats extends TranscriptionStats {
    streamingLatency: number;
    bufferUtilization: number;
    voiceActivityAccuracy: number;
    droppedBuffers: number;
    adaptiveBufferSize: number;
    speakerAdaptationProgress: number;
    wordBoundaryAccuracy: number;
}
export type TranscriptionMode = 'batch' | 'streaming' | 'hybrid';
export interface LanguageDetectionConfig {
    enabled: boolean;
    detectionThreshold: number;
    analysisWindowDuration: number;
    minAnalysisSamples: number;
    supportedLanguages: string[];
    fallbackLanguage: string;
    adaptiveDetection: boolean;
    confidenceBoostFactor: number;
    historyWeight: number;
}
export interface LanguageDetectionResult {
    language: string;
    confidence: number;
    alternativeLanguages: LanguageAlternative[];
    detectionMethod: 'spectral' | 'phonetic' | 'hybrid' | 'historical';
    audioFeatures: AudioLanguageFeatures;
    processingTime: number;
    sampleCount: number;
}
export interface LanguageAlternative {
    language: string;
    confidence: number;
    score: number;
}
export interface AudioLanguageFeatures {
    spectralCentroid: number;
    formantFrequencies: number[];
    fundamentalFrequency: number;
    rhythmPattern: number[];
    phonemeDistribution: Map<string, number>;
    energyDistribution: number[];
    speechRate: number;
}
export interface LanguageStats {
    totalDetections: number;
    correctDetections: number;
    accuracyRate: number;
    averageConfidence: number;
    languageDistribution: Map<string, number>;
    averageProcessingTime: number;
    adaptationProgress: number;
    isAdapting: boolean;
}
export interface LanguageAdaptationData {
    language: string;
    voiceCharacteristics: VoiceProfile;
    confirmationCount: number;
    lastConfirmed: number;
    adaptationScore: number;
}
