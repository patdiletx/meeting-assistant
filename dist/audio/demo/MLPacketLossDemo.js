"use strict";
/**
 * Demo y pruebas locales para ML Packet Loss Recovery
 * Ejecuta este archivo para probar todas las funcionalidades ML
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.MLPacketLossDemo = void 0;
exports.runMLDemo = runMLDemo;
const PacketLossDetection_1 = require("../PacketLossDetection");
const VoiceTrainingPipeline_1 = require("../ml/VoiceTrainingPipeline");
const MLValidationService_1 = require("../ml/MLValidationService");
class MLPacketLossDemo {
    constructor() {
        this.sampleRate = 48000;
        // Configuración para demo con ML habilitado
        const config = {
            enabled: true,
            detectionThreshold: 50,
            maxGapFill: 500,
            predictionModel: 'neural',
            mlConfig: {
                modelType: 'gru',
                enableVoiceAdaptation: true,
                maxInferenceLatency: 5, // Más tiempo para demo
                fallbackToSimple: true,
                enableContinuousLearning: true,
                confidenceThreshold: 0.6
            }
        };
        this.packetLossDetection = new PacketLossDetection_1.PacketLossDetection(this.sampleRate, config);
        this.validationService = new MLValidationService_1.MLValidationService(this.sampleRate, {
            enabled: true,
            continuousMonitoring: true,
            abTestingEnabled: true
        });
        this.setupEventListeners();
    }
    /**
     * Ejecutar demo completo
     */
    async runDemo() {
        console.log('🚀 Iniciando demo de ML Packet Loss Recovery...');
        try {
            // 1. Inicializar servicios
            await this.initializeServices();
            // 2. Generar audio de prueba
            const testAudio = this.generateTestAudio();
            // 3. Probar detección y recuperación básica
            await this.testBasicRecovery(testAudio);
            // 4. Probar aprendizaje de voz
            await this.testVoiceLearning(testAudio);
            // 5. Ejecutar suite de validación
            await this.runValidationSuite();
            // 6. Mostrar métricas finales
            this.showFinalMetrics();
            console.log('✅ Demo completado exitosamente!');
        }
        catch (error) {
            console.error('❌ Error en demo:', error);
        }
    }
    /**
     * Inicializar todos los servicios ML
     */
    async initializeServices() {
        console.log('📋 Inicializando servicios ML...');
        // Iniciar detección de packet loss
        this.packetLossDetection.start();
        console.log('✅ Servicios inicializados');
    }
    /**
     * Generar audio de prueba sintético
     */
    generateTestAudio() {
        const duration = 2; // 2 segundos
        const frameCount = this.sampleRate * duration;
        const audioData = new Float32Array(frameCount);
        // Generar señal de voz sintética con armónicos
        const fundamentalFreq = 120; // Voz masculina típica
        const formants = [700, 1220, 2600]; // Formantes típicos
        for (let i = 0; i < frameCount; i++) {
            const t = i / this.sampleRate;
            let sample = 0;
            // Añadir fundamental y armónicos
            for (let harmonic = 1; harmonic <= 5; harmonic++) {
                const freq = fundamentalFreq * harmonic;
                const amplitude = 0.3 / harmonic;
                sample += amplitude * Math.sin(2 * Math.PI * freq * t);
            }
            // Añadir resonancias de formantes
            for (const formant of formants) {
                sample += 0.1 * Math.sin(2 * Math.PI * formant * t) * Math.exp(-t * 2);
            }
            // Añadir envolvente de amplitud
            const envelope = Math.sin(Math.PI * t / duration);
            audioData[i] = sample * envelope * 0.5;
        }
        return {
            data: audioData,
            sampleRate: this.sampleRate,
            channels: 1,
            frameCount: frameCount,
            timestamp: performance.now()
        };
    }
    /**
     * Crear audio con gaps artificiales para testing
     */
    createAudioWithGaps(originalAudio, gaps) {
        const audioWithGaps = new Float32Array(originalAudio.data);
        for (const gap of gaps) {
            const startSample = Math.floor((gap.start / 1000) * this.sampleRate);
            const lengthSamples = Math.floor((gap.length / 1000) * this.sampleRate);
            // Crear gap (silencio)
            for (let i = startSample; i < Math.min(startSample + lengthSamples, audioWithGaps.length); i++) {
                audioWithGaps[i] = 0;
            }
        }
        return {
            ...originalAudio,
            data: audioWithGaps
        };
    }
    /**
     * Probar recuperación básica de packet loss
     */
    async testBasicRecovery(testAudio) {
        console.log('🧪 Probando recuperación básica de packet loss...');
        // Crear audio con gaps de diferentes tamaños
        const testGaps = [
            { start: 200, length: 50 }, // Gap pequeño de 50ms
            { start: 500, length: 100 }, // Gap mediano de 100ms
            { start: 1000, length: 200 }, // Gap grande de 200ms
        ];
        const audioWithGaps = this.createAudioWithGaps(testAudio, testGaps);
        console.log(`🔍 Procesando audio con ${testGaps.length} gaps artificiales...`);
        // Procesar audio con gaps
        const startTime = performance.now();
        const recoveredAudio = await this.packetLossDetection.processAudioBuffer(audioWithGaps);
        const processingTime = performance.now() - startTime;
        console.log(`⏱️  Tiempo de procesamiento: ${processingTime.toFixed(2)}ms`);
        // Obtener estadísticas
        const stats = this.packetLossDetection.getStats();
        console.log('📊 Estadísticas de recuperación:');
        console.log(`   - Gaps detectados: ${stats.dropletsDetected}`);
        console.log(`   - Gaps recuperados: ${stats.dropletsRecovered}`);
        console.log(`   - Tasa de éxito: ${stats.recoverySuccessRate.toFixed(1)}%`);
        console.log(`   - Gap más largo recuperado: ${stats.longestGapFilled.toFixed(1)}ms`);
        console.log(`   - Confianza actual: ${stats.currentConfidence.toFixed(1)}%`);
    }
    /**
     * Probar aprendizaje de características de voz
     */
    async testVoiceLearning(testAudio) {
        console.log('🎤 Probando aprendizaje de características de voz...');
        // Simular múltiples buffers de audio para aprendizaje
        const learningBuffers = this.splitAudioIntoBuffers(testAudio, 512); // Buffers de 512 samples
        console.log(`📚 Procesando ${learningBuffers.length} buffers para aprendizaje...`);
        for (let i = 0; i < learningBuffers.length; i++) {
            await this.packetLossDetection.processAudioBuffer(learningBuffers[i]);
            // Mostrar progreso cada 10 buffers
            if (i % 10 === 0) {
                const stats = this.packetLossDetection.getStats();
                console.log(`   Buffer ${i}/${learningBuffers.length} - Progreso de adaptación: ${stats.voiceAdaptationProgress.toFixed(1)}%`);
            }
        }
        const finalStats = this.packetLossDetection.getStats();
        console.log(`✅ Aprendizaje completado - Progreso final: ${finalStats.voiceAdaptationProgress.toFixed(1)}%`);
    }
    /**
     * Dividir audio en buffers más pequeños
     */
    splitAudioIntoBuffers(audio, bufferSize) {
        const buffers = [];
        const totalSamples = audio.data.length;
        for (let i = 0; i < totalSamples; i += bufferSize) {
            const end = Math.min(i + bufferSize, totalSamples);
            const bufferData = audio.data.slice(i, end);
            buffers.push({
                data: bufferData,
                sampleRate: audio.sampleRate,
                channels: audio.channels,
                frameCount: bufferData.length,
                timestamp: audio.timestamp + (i / audio.sampleRate) * 1000
            });
        }
        return buffers;
    }
    /**
     * Ejecutar suite completa de validación
     */
    async runValidationSuite() {
        console.log('🔬 Ejecutando suite de validación ML...');
        // Obtener componentes ML del detector de packet loss
        const voicePredictionModel = this.packetLossDetection.voicePredictionModel;
        const voiceFingerprintingService = this.packetLossDetection.voiceFingerprintingService;
        const trainingPipeline = new VoiceTrainingPipeline_1.VoiceTrainingPipeline(this.sampleRate);
        if (voicePredictionModel && voiceFingerprintingService) {
            // Iniciar servicio de validación
            this.validationService.start(voicePredictionModel, voiceFingerprintingService, trainingPipeline);
            // Ejecutar tests de validación
            const results = await this.validationService.runValidationSuite();
            console.log(`📋 Resultados de validación:`);
            console.log(`   - Tests ejecutados: ${results.length}`);
            console.log(`   - Tests pasados: ${results.filter(r => r.passed).length}`);
            console.log(`   - Calidad promedio: ${(results.reduce((sum, r) => sum + r.results.averageQuality, 0) / results.length).toFixed(3)}`);
            console.log(`   - Latencia promedio: ${(results.reduce((sum, r) => sum + r.results.averageLatency, 0) / results.length).toFixed(2)}ms`);
            // Ejecutar benchmark de rendimiento
            const benchmark = await this.validationService.runPerformanceBenchmark('Demo Benchmark');
            console.log(`⚡ Benchmark de rendimiento:`);
            console.log(`   - Throughput: ${benchmark.results.throughput.toFixed(1)} predicciones/segundo`);
            console.log(`   - Latencia P95: ${benchmark.results.latency.p95.toFixed(2)}ms`);
            console.log(`   - Uso de memoria: ${benchmark.results.memoryUsage.toFixed(1)}MB`);
            console.log(`   - Tasa de error: ${benchmark.results.errorRate.toFixed(2)}%`);
            this.validationService.stop();
        }
        else {
            console.log('⚠️  Componentes ML no disponibles para validación');
        }
    }
    /**
     * Mostrar métricas finales
     */
    showFinalMetrics() {
        console.log('\n📈 MÉTRICAS FINALES DEL DEMO:');
        console.log('================================');
        const stats = this.packetLossDetection.getStats();
        console.log(`Gaps detectados: ${stats.dropletsDetected}`);
        console.log(`Gaps recuperados: ${stats.dropletsRecovered}`);
        console.log(`Tasa de éxito: ${stats.recoverySuccessRate.toFixed(1)}%`);
        console.log(`Latencia de procesamiento: ${stats.processingLatency.toFixed(2)}ms`);
        console.log(`Progreso de adaptación de voz: ${stats.voiceAdaptationProgress.toFixed(1)}%`);
        const config = this.packetLossDetection.getConfig();
        console.log(`\nConfiguración actual:`);
        console.log(`- Modelo de predicción: ${config.predictionModel}`);
        console.log(`- Umbral de detección: ${config.detectionThreshold}ms`);
        console.log(`- Máximo gap a rellenar: ${config.maxGapFill}ms`);
        if (config.mlConfig) {
            console.log(`- Tipo de red neuronal: ${config.mlConfig.modelType}`);
            console.log(`- Adaptación de voz: ${config.mlConfig.enableVoiceAdaptation ? 'Sí' : 'No'}`);
            console.log(`- Aprendizaje continuo: ${config.mlConfig.enableContinuousLearning ? 'Sí' : 'No'}`);
        }
    }
    /**
     * Configurar listeners para eventos ML
     */
    setupEventListeners() {
        this.packetLossDetection.on('ml-initialized', (data) => {
            console.log('🤖 ML inicializado:', data);
        });
        this.packetLossDetection.on('ml-prediction-success', (data) => {
            console.log(`🎯 Predicción ML exitosa: ${data.gapLength.toFixed(1)}ms gap, confianza: ${(data.confidence * 100).toFixed(1)}%`);
        });
        this.packetLossDetection.on('gap-recovered', (data) => {
            console.log(`🔧 Gap recuperado: ${data.gap.gapLengthMs.toFixed(1)}ms usando ${data.recovery.method}`);
        });
        this.packetLossDetection.on('voice-learning-progress', (progress) => {
            if (progress % 10 === 0) { // Solo mostrar cada 10%
                console.log(`📚 Progreso de aprendizaje de voz: ${progress.toFixed(1)}%`);
            }
        });
        this.validationService.on('test-completed', (result) => {
            const status = result.passed ? '✅' : '❌';
            console.log(`${status} Test "${result.scenario.name}": calidad ${result.results.averageQuality.toFixed(3)}`);
        });
    }
    /**
     * Limpiar recursos
     */
    cleanup() {
        this.packetLossDetection.stop();
        this.validationService.stop();
    }
}
exports.MLPacketLossDemo = MLPacketLossDemo;
// Función para ejecutar el demo desde línea de comandos
async function runMLDemo() {
    const demo = new MLPacketLossDemo();
    try {
        await demo.runDemo();
    }
    catch (error) {
        console.error('Error ejecutando demo:', error);
    }
    finally {
        demo.cleanup();
    }
}
// Ejecutar si se llama directamente
if (require.main === module) {
    runMLDemo().then(() => {
        console.log('Demo terminado.');
        process.exit(0);
    }).catch((error) => {
        console.error('Demo falló:', error);
        process.exit(1);
    });
}
