import React from 'react';
export interface AudioVisualizerProps {
    audioData?: Float32Array | null;
    sampleRate?: number;
    isActive?: boolean;
    width?: number;
    height?: number;
    showWaveform?: boolean;
    showSpectrum?: boolean;
    backgroundColor?: string;
    waveformColor?: string;
    spectrumColor?: string;
}
export interface VisualizationConfig {
    mode: 'waveform' | 'spectrum' | 'both';
    sensitivity: number;
    smoothing: number;
    fftSize: number;
    frequencyRange: [number, number];
    timeWindow: number;
}
declare const AudioVisualizer: React.FC<AudioVisualizerProps>;
export default AudioVisualizer;
