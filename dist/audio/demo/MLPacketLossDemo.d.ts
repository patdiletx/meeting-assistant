/**
 * Demo y pruebas locales para ML Packet Loss Recovery
 * Ejecuta este archivo para probar todas las funcionalidades ML
 */
export declare class MLPacketLossDemo {
    private sampleRate;
    private packetLossDetection;
    private validationService;
    constructor();
    /**
     * Ejecutar demo completo
     */
    runDemo(): Promise<void>;
    /**
     * Inicializar todos los servicios ML
     */
    private initializeServices;
    /**
     * Generar audio de prueba sintético
     */
    private generateTestAudio;
    /**
     * Crear audio con gaps artificiales para testing
     */
    private createAudioWithGaps;
    /**
     * Probar recuperación básica de packet loss
     */
    private testBasicRecovery;
    /**
     * Probar aprendizaje de características de voz
     */
    private testVoiceLearning;
    /**
     * Dividir audio en buffers más pequeños
     */
    private splitAudioIntoBuffers;
    /**
     * Ejecutar suite completa de validación
     */
    private runValidationSuite;
    /**
     * Mostrar métricas finales
     */
    private showFinalMetrics;
    /**
     * Configurar listeners para eventos ML
     */
    private setupEventListeners;
    /**
     * Limpiar recursos
     */
    cleanup(): void;
}
export declare function runMLDemo(): Promise<void>;
