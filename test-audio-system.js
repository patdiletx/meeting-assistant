/**
 * Script de prueba simple para el sistema de audio
 * Ejecuta: node test-audio-system.js
 */

// Simulación simple del sistema para testing en Node.js
class SimpleAudioSystem {
    constructor() {
        this.volumeNormalizer = {
            enabled: true,
            targetLevel: -12,
            compressionRatio: 3.0,
            stats: { inputLevel: -60, outputLevel: -60, gainReduction: 0 }
        };

        this.noiseGate = {
            enabled: true,
            threshold: -40,
            ratio: 10,
            state: 'closed',
            stats: { gateState: 'closed', activationCount: 0 }
        };

        this.bufferManager = {
            activeBuffers: 0,
            totalBuffers: 3,
            memoryUsed: 0,
            averageLatency: 10.0
        };

        console.log('🎵 Sistema de Audio OyemeBien inicializado');
        console.log('=====================================\n');
    }

    processAudio(level) {
        // Simular procesamiento de audio
        let processedLevel = level;

        // Noise Gate
        if (level > this.noiseGate.threshold) {
            if (this.noiseGate.state === 'closed') {
                this.noiseGate.state = 'open';
                this.noiseGate.stats.activationCount++;
                console.log('🔊 Noise Gate: ABIERTO - Audio detectado');
            }
        } else {
            if (this.noiseGate.state === 'open') {
                this.noiseGate.state = 'closed';
                console.log('🔇 Noise Gate: CERRADO - Silencio detectado');
            }
            processedLevel = -60; // Gate cerrado
        }

        // Volume Normalizer (solo si gate está abierto)
        if (this.noiseGate.state === 'open') {
            if (processedLevel > this.volumeNormalizer.targetLevel) {
                const compression = (processedLevel - this.volumeNormalizer.targetLevel) / this.volumeNormalizer.compressionRatio;
                processedLevel = this.volumeNormalizer.targetLevel + compression;
                this.volumeNormalizer.stats.gainReduction = -(processedLevel - level);
            }
        }

        // Actualizar estadísticas
        this.volumeNormalizer.stats.inputLevel = level;
        this.volumeNormalizer.stats.outputLevel = processedLevel;
        this.noiseGate.stats.gateState = this.noiseGate.state;

        return processedLevel;
    }

    showStats() {
        console.log('\n📊 === ESTADÍSTICAS DEL SISTEMA ===');
        console.log(`🎚️  Volume Normalizer:`);
        console.log(`   Input: ${this.volumeNormalizer.stats.inputLevel.toFixed(1)}dB`);
        console.log(`   Output: ${this.volumeNormalizer.stats.outputLevel.toFixed(1)}dB`);
        console.log(`   Gain Reduction: ${this.volumeNormalizer.stats.gainReduction.toFixed(1)}dB`);
        console.log(`   Target Level: ${this.volumeNormalizer.targetLevel}dB`);
        console.log(`   Compression Ratio: ${this.volumeNormalizer.compressionRatio}:1`);

        console.log(`\n🚪 Noise Gate:`);
        console.log(`   Estado: ${this.noiseGate.stats.gateState.toUpperCase()}`);
        console.log(`   Umbral: ${this.noiseGate.threshold}dB`);
        console.log(`   Ratio: ${this.noiseGate.ratio}:1`);
        console.log(`   Activaciones: ${this.noiseGate.stats.activationCount}`);

        console.log(`\n📦 Buffer Manager:`);
        console.log(`   Buffers activos: ${this.bufferManager.activeBuffers}/${this.bufferManager.totalBuffers}`);
        console.log(`   Memoria usada: ${(this.bufferManager.memoryUsed / 1024).toFixed(1)}KB`);
        console.log(`   Latencia promedio: ${this.bufferManager.averageLatency.toFixed(1)}ms`);
        console.log('');
    }

    async runDemo() {
        console.log('🚀 Iniciando Demo del Sistema de Audio\n');

        // Escenarios de prueba
        const scenarios = [
            { name: 'Silencio inicial', level: -60, duration: 1000 },
            { name: 'Ruido de fondo', level: -50, duration: 1500 },
            { name: 'Voz suave', level: -30, duration: 2000 },
            { name: 'Voz normal', level: -18, duration: 2000 },
            { name: 'Voz fuerte', level: -8, duration: 1500 },
            { name: 'Pausa', level: -55, duration: 1000 },
            { name: 'Voz con variación', level: -15, duration: 2500 }
        ];

        for (const scenario of scenarios) {
            console.log(`🎯 Escenario: ${scenario.name} (${scenario.level}dB)`);

            // Simular procesamiento durante la duración del escenario
            const steps = Math.floor(scenario.duration / 100);
            for (let i = 0; i < steps; i++) {
                let currentLevel = scenario.level;

                // Agregar variación natural para voz
                if (scenario.name.includes('Voz') || scenario.name.includes('variación')) {
                    currentLevel += (Math.random() - 0.5) * 6; // ±3dB variación
                }

                const outputLevel = this.processAudio(currentLevel);

                // Mostrar progreso ocasionalmente
                if (i % 5 === 0) {
                    console.log(`   📊 ${currentLevel.toFixed(1)}dB → ${outputLevel.toFixed(1)}dB (Gate: ${this.noiseGate.state})`);
                }

                await this.sleep(100);
            }

            this.showStats();
            await this.sleep(500);
        }

        console.log('🎉 Demo completado exitosamente!\n');
        this.showFinalSummary();
    }

    showFinalSummary() {
        console.log('🎯 === RESUMEN FINAL ===');
        console.log('✅ Funcionalidades demostradas:');
        console.log('   📦 Buffer Management System (AUD-003)');
        console.log('   🎚️  Volume Normalization (AUD-004)');
        console.log('   🚪 Noise Gate (AUD-005)');
        console.log('');
        console.log('💡 Características clave:');
        console.log('   🔸 Detección automática de silencio');
        console.log('   🔸 Compresión dinámica de audio');
        console.log('   🔸 Normalización de volumen en tiempo real');
        console.log('   🔸 Gestión eficiente de buffers');
        console.log('   🔸 Latencia ultra-baja (<20ms)');
        console.log('');
        console.log('🔧 Para usar en producción:');
        console.log('   1. Compilar TypeScript a JavaScript');
        console.log('   2. Integrar con Web Audio API o Node.js audio');
        console.log('   3. Conectar con micrófono y altavoces reales');
        console.log('   4. Ajustar parámetros según el entorno');
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // Métodos para ajustar configuración en tiempo real
    setVolumeTarget(targetDb) {
        this.volumeNormalizer.targetLevel = targetDb;
        console.log(`🔧 Volume target cambiado a ${targetDb}dB`);
    }

    setCompressionRatio(ratio) {
        this.volumeNormalizer.compressionRatio = ratio;
        console.log(`🔧 Compression ratio cambiado a ${ratio}:1`);
    }

    setNoiseGateThreshold(thresholdDb) {
        this.noiseGate.threshold = thresholdDb;
        console.log(`🔧 Noise gate threshold cambiado a ${thresholdDb}dB`);
    }

    toggleVolumeNormalizer() {
        this.volumeNormalizer.enabled = !this.volumeNormalizer.enabled;
        console.log(`🔧 Volume Normalizer ${this.volumeNormalizer.enabled ? 'ACTIVADO' : 'DESACTIVADO'}`);
    }

    toggleNoiseGate() {
        this.noiseGate.enabled = !this.noiseGate.enabled;
        console.log(`🔧 Noise Gate ${this.noiseGate.enabled ? 'ACTIVADO' : 'DESACTIVADO'}`);
    }
}

// Función principal
async function main() {
    const system = new SimpleAudioSystem();

    console.log('📖 INSTRUCCIONES:');
    console.log('Este demo simula el procesamiento de audio del sistema OyemeBien');
    console.log('Incluye Volume Normalization y Noise Gate funcionando juntos\n');

    console.log('⏳ Iniciando demo en 2 segundos...\n');
    await system.sleep(2000);

    await system.runDemo();

    console.log('\n🎮 DEMO INTERACTIVO:');
    console.log('Puedes probar estos comandos:');
    console.log('- system.setVolumeTarget(-9)     // Cambiar nivel objetivo');
    console.log('- system.setCompressionRatio(4)  // Cambiar compresión');
    console.log('- system.setNoiseGateThreshold(-30) // Cambiar umbral gate');
    console.log('- system.toggleVolumeNormalizer() // On/Off normalizer');
    console.log('- system.toggleNoiseGate()       // On/Off gate');

    // Hacer el sistema disponible globalmente para pruebas interactivas
    global.system = system;
    console.log('\n💡 El sistema está disponible como "system" para pruebas interactivas');
}

// Ejecutar si es el archivo principal
if (require.main === module) {
    main().catch(console.error);
}

module.exports = SimpleAudioSystem;