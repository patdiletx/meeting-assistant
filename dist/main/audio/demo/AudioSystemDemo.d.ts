/**
 * Demo ejecutable del sistema de audio OyemeBien
 * Muestra todas las funcionalidades implementadas (AUD-001 a AUD-005)
 */
import { VolumeNormalizer } from '../VolumeNormalizer';
import { NoiseGate } from '../NoiseGate';
import { AudioBufferManager } from '../AudioBufferManager';
export declare class AudioSystemDemo {
    private sampleRate;
    private channelCount;
    private bufferSize;
    private volumeNormalizer;
    private noiseGate;
    private bufferManager;
    private isRunning;
    private demoInterval?;
    constructor();
    private initializeProcessors;
    private setupEventHandlers;
    /**
     * Ejecuta una demostración completa del sistema
     */
    runDemo(): Promise<void>;
    /**
     * Test del sistema de gestión de buffers
     */
    private testBufferManagement;
    /**
     * Test de la cadena de procesamiento de audio
     */
    private testAudioProcessingChain;
    /**
     * Test de escenarios en tiempo real
     */
    private testRealTimeScenarios;
    private stopRealTimeTest;
    /**
     * Muestra el estado actual del sistema
     */
    private showSystemStatus;
    /**
     * Permite ajustar configuraciones en tiempo real
     */
    adjustSettings(): void;
    /**
     * Utilidades
     */
    private generateTestAudio;
    private sleep;
    get volumeNormalizer(): VolumeNormalizer;
    get noiseGate(): NoiseGate;
    get bufferManager(): AudioBufferManager;
}
/**
 * Función principal para ejecutar el demo
 */
export declare function runAudioSystemDemo(): Promise<AudioSystemDemo>;
