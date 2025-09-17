"use strict";
/**
 * Demo ejecutable del sistema de audio OyemeBien
 * Muestra todas las funcionalidades implementadas (AUD-001 a AUD-005)
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.AudioSystemDemo = void 0;
exports.runAudioSystemDemo = runAudioSystemDemo;
const VolumeNormalizer_1 = require("../VolumeNormalizer");
const NoiseGate_1 = require("../NoiseGate");
const AudioBufferManager_1 = require("../AudioBufferManager");
class AudioSystemDemo {
    constructor() {
        this.sampleRate = 48000;
        this.channelCount = 1;
        this.bufferSize = 512;
        this.isRunning = false;
        console.log('🎵 Inicializando Sistema de Audio OyemeBien...\n');
        // Inicializar procesadores de audio
        this.initializeProcessors();
        this.setupEventHandlers();
        console.log('✅ Sistema inicializado correctamente\n');
    }
    initializeProcessors() {
        // Buffer Manager (AUD-003)
        this.bufferManager = new AudioBufferManager_1.AudioBufferManager({
            sampleRate: this.sampleRate,
            channelCount: this.channelCount,
            initialBufferSize: this.bufferSize,
            targetLatency: 20, // ms
            maxBuffers: 3,
            enableAutoResize: true,
            memoryPoolSize: 10
        });
        // Volume Normalizer (AUD-004)
        this.volumeNormalizer = new VolumeNormalizer_1.VolumeNormalizer(this.sampleRate, this.channelCount, {
            enabled: true,
            targetLevel: -12, // dBFS
            compressionRatio: 3.0,
            attackTime: 10, // ms
            releaseTime: 100, // ms
            lookAheadTime: 10, // ms
            kneeWidth: 2, // dB
            enableMultiband: true,
            sideChainHighPass: 80 // Hz
        });
        // Noise Gate (AUD-005)
        this.noiseGate = new NoiseGate_1.NoiseGate(this.sampleRate, this.channelCount, {
            enabled: true,
            threshold: -40, // dBFS
            ratio: 10, // 1:10 gating ratio
            attackTime: 5, // ms
            releaseTime: 100, // ms
            holdTime: 50, // ms
            hysteresis: 3, // dB
            lookAheadTime: 5, // ms
            smoothingEnabled: true
        });
    }
    setupEventHandlers() {
        // Buffer Manager events
        this.bufferManager.on('buffer-ready', (event) => {
            if (Math.random() < 0.1) { // Log ocasionalmente
                console.log(`📦 Buffer listo: ${event.buffer.length} samples`);
            }
        });
        this.bufferManager.on('stats-updated', (stats) => {
            if (Math.random() < 0.05) { // Log muy ocasionalmente
                console.log(`📊 Buffer Stats - Memoria: ${(stats.memoryUsed / 1024).toFixed(1)}KB, Latencia: ${stats.averageLatency.toFixed(1)}ms`);
            }
        });
        // Volume Normalizer events
        this.volumeNormalizer.on('processed', (stats) => {
            if (Math.random() < 0.1) {
                console.log(`🎚️  Volume: ${stats.inputLevel.toFixed(1)}dB → ${stats.outputLevel.toFixed(1)}dB (GR: ${stats.gainReduction.toFixed(1)}dB)`);
            }
        });
        // Noise Gate events
        this.noiseGate.on('gate-opened', () => {
            console.log('🔊 Noise Gate: ABIERTO - Audio detectado');
        });
        this.noiseGate.on('gate-closed', () => {
            console.log('🔇 Noise Gate: CERRADO - Silencio detectado');
        });
        this.noiseGate.on('processed', (stats) => {
            if (Math.random() < 0.1) {
                console.log(`🚪 Gate: ${stats.gateState} (${stats.inputLevel.toFixed(1)}dB, Red: ${stats.gateReduction.toFixed(1)}dB)`);
            }
        });
    }
    /**
     * Ejecuta una demostración completa del sistema
     */
    async runDemo() {
        console.log('🚀 Iniciando Demo del Sistema de Audio\n');
        await this.testBufferManagement();
        await this.testAudioProcessingChain();
        await this.testRealTimeScenarios();
        console.log('\n🎉 Demo completado exitosamente!');
        this.showSystemStatus();
    }
    /**
     * Test del sistema de gestión de buffers
     */
    async testBufferManagement() {
        console.log('📦 === TEST: Buffer Management System ===');
        // Simular diferentes tamaños de buffer
        const testSizes = [128, 256, 512, 1024];
        for (const size of testSizes) {
            console.log(`\n🔧 Probando buffer de ${size} samples...`);
            const testBuffer = this.generateTestAudio(size, -20); // -20dB test signal
            // Procesar a través del buffer manager
            const managedBuffer = this.bufferManager.getBuffer(size);
            managedBuffer.set(testBuffer);
            this.bufferManager.releaseBuffer(managedBuffer);
            const stats = this.bufferManager.getStats();
            console.log(`   📊 Buffers activos: ${stats.activeBuffers}/${stats.totalBuffers}`);
            console.log(`   🧠 Memoria usada: ${(stats.memoryUsed / 1024).toFixed(1)}KB`);
            console.log(`   ⏱️  Latencia promedio: ${stats.averageLatency.toFixed(1)}ms`);
        }
        await this.sleep(1000);
    }
    /**
     * Test de la cadena de procesamiento de audio
     */
    async testAudioProcessingChain() {
        console.log('\n🎛️  === TEST: Audio Processing Chain ===');
        const scenarios = [
            { name: 'Silencio', level: -60, description: 'Debe cerrar el noise gate' },
            { name: 'Ruido de fondo', level: -45, description: 'Gate cerrado, ruido filtrado' },
            { name: 'Voz suave', level: -30, description: 'Gate abierto, compresión ligera' },
            { name: 'Voz normal', level: -15, description: 'Gate abierto, compresión activa' },
            { name: 'Voz fuerte', level: -5, description: 'Gate abierto, compresión fuerte' }
        ];
        for (const scenario of scenarios) {
            console.log(`\n🎯 Escenario: ${scenario.name} (${scenario.level}dB)`);
            console.log(`   📝 Esperado: ${scenario.description}`);
            // Generar audio de prueba
            const testAudio = this.generateTestAudio(this.bufferSize * 4, scenario.level);
            // Procesar a través de la cadena completa
            let processedAudio = testAudio;
            // 1. Noise Gate primero
            processedAudio = this.noiseGate.processBuffer(processedAudio);
            // 2. Volume Normalizer después
            processedAudio = this.volumeNormalizer.processBuffer(processedAudio);
            // Mostrar estadísticas
            const gateStats = this.noiseGate.getStats();
            const volumeStats = this.volumeNormalizer.getStats();
            console.log(`   🚪 Gate: ${gateStats.gateState} (Reducción: ${gateStats.gateReduction.toFixed(1)}dB)`);
            console.log(`   🎚️  Volume: ${volumeStats.inputLevel.toFixed(1)}dB → ${volumeStats.outputLevel.toFixed(1)}dB`);
            await this.sleep(800);
        }
    }
    /**
     * Test de escenarios en tiempo real
     */
    async testRealTimeScenarios() {
        console.log('\n🔄 === TEST: Escenarios en Tiempo Real ===');
        console.log('\n🎮 Simulando conversación con ruido de fondo...');
        this.isRunning = true;
        let frameCount = 0;
        const maxFrames = 100; // ~2 segundos a 512 samples/frame
        this.demoInterval = setInterval(() => {
            if (frameCount >= maxFrames) {
                this.stopRealTimeTest();
                return;
            }
            // Simular diferentes condiciones
            let audioLevel;
            let audioType;
            if (frameCount < 10) {
                // Silencio inicial
                audioLevel = -60;
                audioType = 'silencio';
            }
            else if (frameCount < 30) {
                // Ruido de fondo
                audioLevel = -45;
                audioType = 'ruido';
            }
            else if (frameCount < 50) {
                // Persona hablando
                audioLevel = -20 + Math.sin(frameCount * 0.2) * 5; // Variación natural
                audioType = 'voz';
            }
            else if (frameCount < 70) {
                // Pausa en conversación
                audioLevel = -50;
                audioType = 'pausa';
            }
            else {
                // Voz más fuerte
                audioLevel = -10 + Math.sin(frameCount * 0.3) * 8;
                audioType = 'voz fuerte';
            }
            // Generar y procesar audio
            const testBuffer = this.generateTestAudio(this.bufferSize, audioLevel);
            // Procesar através de la cadena
            const gatedBuffer = this.noiseGate.processBuffer(testBuffer);
            const normalizedBuffer = this.volumeNormalizer.processBuffer(gatedBuffer);
            // Mostrar estado cada cierto tiempo
            if (frameCount % 10 === 0) {
                const gateStats = this.noiseGate.getStats();
                const volumeStats = this.volumeNormalizer.getStats();
                console.log(`⏱️  T+${(frameCount * this.bufferSize / this.sampleRate).toFixed(1)}s | ${audioType} | Gate: ${gateStats.gateState} | Vol: ${volumeStats.outputLevel.toFixed(1)}dB`);
            }
            frameCount++;
        }, 50); // ~20fps para simular tiempo real
        // Esperar a que termine
        while (this.isRunning) {
            await this.sleep(100);
        }
    }
    stopRealTimeTest() {
        this.isRunning = false;
        if (this.demoInterval) {
            clearInterval(this.demoInterval);
        }
        console.log('✅ Test en tiempo real completado');
    }
    /**
     * Muestra el estado actual del sistema
     */
    showSystemStatus() {
        console.log('\n📊 === ESTADO ACTUAL DEL SISTEMA ===');
        // Buffer Manager
        const bufferStats = this.bufferManager.getStats();
        console.log('\n📦 Buffer Manager:');
        console.log(`   Buffers activos: ${bufferStats.activeBuffers}/${bufferStats.totalBuffers}`);
        console.log(`   Memoria total: ${(bufferStats.memoryUsed / 1024).toFixed(1)}KB`);
        console.log(`   Latencia: ${bufferStats.averageLatency.toFixed(1)}ms`);
        console.log(`   Underruns: ${bufferStats.bufferUnderruns}`);
        console.log(`   Overruns: ${bufferStats.bufferOverruns}`);
        // Volume Normalizer
        const volumeStats = this.volumeNormalizer.getStats();
        console.log('\n🎚️  Volume Normalizer:');
        console.log(`   Estado: ${this.volumeNormalizer.isEnabled() ? 'ACTIVO' : 'INACTIVO'}`);
        console.log(`   Nivel objetivo: ${this.volumeNormalizer.getConfig().targetLevel}dB`);
        console.log(`   Ratio compresión: ${volumeStats.compressionRatio}:1`);
        console.log(`   Ganancia makeup: ${volumeStats.makeupGain.toFixed(1)}dB`);
        // Noise Gate
        const gateStats = this.noiseGate.getStats();
        console.log('\n🚪 Noise Gate:');
        console.log(`   Estado: ${this.noiseGate.isEnabled() ? 'ACTIVO' : 'INACTIVO'}`);
        console.log(`   Estado actual: ${gateStats.gateState.toUpperCase()}`);
        console.log(`   Umbral: ${this.noiseGate.getConfig().threshold}dB`);
        console.log(`   Activaciones: ${gateStats.activationCount}`);
        console.log(`   Ganancia actual: ${(this.noiseGate.getCurrentGain() * 100).toFixed(1)}%`);
        console.log('\n🎯 === FUNCIONALIDADES IMPLEMENTADAS ===');
        console.log('✅ AUD-001: Virtual Audio Device (base implementada)');
        console.log('✅ AUD-002: Audio Stream Capture (base implementada)');
        console.log('✅ AUD-003: Audio Buffer Management (completamente funcional)');
        console.log('✅ AUD-004: Volume Normalization (completamente funcional)');
        console.log('✅ AUD-005: Noise Gate (completamente funcional)');
    }
    /**
     * Permite ajustar configuraciones en tiempo real
     */
    adjustSettings() {
        console.log('\n🔧 === AJUSTES DISPONIBLES ===');
        console.log('Puedes llamar a estos métodos para ajustar el sistema:');
        console.log('');
        console.log('// Ajustar Volume Normalizer');
        console.log('demo.volumeNormalizer.updateConfig({');
        console.log('  targetLevel: -9,      // Más fuerte');
        console.log('  compressionRatio: 4.0  // Más compresión');
        console.log('});');
        console.log('');
        console.log('// Ajustar Noise Gate');
        console.log('demo.noiseGate.updateConfig({');
        console.log('  threshold: -35,       // Más sensible');
        console.log('  holdTime: 100        // Hold más largo');
        console.log('});');
        console.log('');
        console.log('// Deshabilitar procesadores');
        console.log('demo.volumeNormalizer.setEnabled(false);');
        console.log('demo.noiseGate.setEnabled(false);');
    }
    /**
     * Utilidades
     */
    generateTestAudio(length, levelDb) {
        const buffer = new Float32Array(length);
        const amplitude = Math.pow(10, levelDb / 20);
        for (let i = 0; i < length; i++) {
            // Mezcla de tono y ruido para simular voz
            const tone = Math.sin(2 * Math.PI * 440 * i / this.sampleRate);
            const noise = (Math.random() * 2 - 1) * 0.1;
            buffer[i] = (tone * 0.8 + noise * 0.2) * amplitude;
        }
        return buffer;
    }
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    // Getters para acceso público
    get volumeNormalizer() { return this.volumeNormalizer; }
    get noiseGate() { return this.noiseGate; }
    get bufferManager() { return this.bufferManager; }
}
exports.AudioSystemDemo = AudioSystemDemo;
/**
 * Función principal para ejecutar el demo
 */
async function runAudioSystemDemo() {
    console.clear();
    console.log('🎵 ============================================');
    console.log('🎵 DEMO DEL SISTEMA DE AUDIO OYEMEBIEN');
    console.log('🎵 ============================================\n');
    const demo = new AudioSystemDemo();
    await demo.runDemo();
    console.log('\n💡 CÓMO USAR:');
    console.log('1. const demo = await runAudioSystemDemo();');
    console.log('2. demo.adjustSettings(); // Ver opciones');
    console.log('3. demo.volumeNormalizer.updateConfig({...});');
    console.log('4. demo.noiseGate.updateConfig({...});');
    return demo;
}
// Auto-ejecutar en navegador
if (typeof window !== 'undefined') {
    window.runAudioSystemDemo = runAudioSystemDemo;
    console.log('🎵 Demo cargado. Ejecuta: runAudioSystemDemo()');
}
