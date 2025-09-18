# 🤖 Guía para Probar ML Packet Loss Recovery Localmente

## 🚀 Inicio Rápido

### Opción 1: Prueba Simple (Recomendada)
```bash
# Desde el directorio del proyecto
node test-simple.js
```

### Opción 2: Aplicación Completa
```bash
# Compilar e iniciar en modo desarrollo
npm run build:main
npm run dev
```

### Opción 3: Script Automático (Windows)
```bash
# Doble clic en el archivo
start-dev-ml.bat
```

## 📋 Configuración ML en la UI

1. **Abrir la aplicación** con `npm run dev`
2. **Hacer clic en "Settings"** (ícono de engranaje)
3. **Navegar a "Packet Loss Recovery"**
4. **Configurar ML:**
   - ✅ Habilitar "Enable Packet Loss Recovery"
   - 🔧 Seleccionar "Neural Network" o "Adaptive" como modelo
   - 🧠 En "Machine Learning Configuration":
     - Neural Network Type: **GRU (Recomendado)**
     - ✅ Enable Voice Adaptation
     - ✅ Enable Continuous Learning
     - ✅ Fallback to Simple Model
     - Latencia máxima: **3ms**
     - Confidence Threshold: **70%**

## 🧪 Cómo Probar

### 1. Probar con Audio Real
- Conecta un micrófono
- Habla normalmente durante 30 segundos para que aprenda tu voz
- Simula problemas de red (desconectar WiFi brevemente)
- Observa las métricas de recuperación

### 2. Métricas a Monitorear
En el dashboard principal observa:
- **Audio Status**: Debe mostrar "Good" o "Excellent"
- **Enhancement Activity**: Logs de recuperación ML
- **Live Metrics**:
  - Gaps detectados y recuperados
  - Progreso de adaptación de voz (0-100%)
  - Latencia de procesamiento ML
  - Confianza de las predicciones

### 3. Indicadores de Funcionamiento ML
- 🟢 **Verde**: ML funcionando correctamente
- 🟡 **Amarillo**: Usando fallback simple
- 🔴 **Rojo**: Error en ML
- 📈 **Progreso**: Adaptación de voz mejorando

## 🔧 Configuraciones Avanzadas

### Ajustar Rendimiento
- **Latencia Alta**: Reducir "Maximum Inference Latency"
- **Calidad Baja**: Aumentar "Confidence Threshold"
- **Aprendizaje Lento**: Verificar "Continuous Learning" habilitado

### Modelos Disponibles
- **GRU**: Balance entre velocidad y calidad (Recomendado)
- **LSTM**: Máxima calidad, mayor latencia
- **RNN**: Máxima velocidad, calidad básica
- **Transformer**: Experimental, alta latencia

## 📊 Interpretación de Métricas

### Calidad de Predicción
- **85-100%**: Excelente calidad
- **70-85%**: Buena calidad
- **50-70%**: Calidad aceptable
- **<50%**: Calidad deficiente (revisar configuración)

### Latencia de Procesamiento
- **<3ms**: Óptimo
- **3-5ms**: Aceptable
- **5-10ms**: Alto pero funcional
- **>10ms**: Muy alto (reducir complejidad)

### Progreso de Adaptación
- **0-25%**: Aprendizaje inicial
- **25-75%**: Adaptación activa
- **75-100%**: Bien adaptado a tu voz

## 🐛 Resolución de Problemas

### ML No Se Inicializa
1. Verificar que el modelo esté seleccionado como "Neural" o "Adaptive"
2. Comprobar que "Fallback to Simple" esté habilitado
3. Revisar logs en la consola de desarrollo (F12)

### Baja Calidad de Predicción
1. Hablar más tiempo para mejorar adaptación
2. Reducir ruido de fondo
3. Aumentar confidence threshold
4. Verificar que el micrófono funcione correctamente

### Alta Latencia
1. Reducir "Maximum Inference Latency"
2. Cambiar modelo a "GRU" o "RNN"
3. Cerrar otras aplicaciones que usen CPU
4. Habilitar "Fallback to Simple Model"

### No Se Detectan Gaps
1. Verificar "Detection Threshold" (50ms por defecto)
2. Comprobar calidad de conexión de red
3. Revisar que el audio esté llegando al sistema

## 📈 Monitoreo Avanzado

### Logs del Sistema
Los eventos ML se registran en la consola:
- `🤖 ML inicializado`
- `🎯 Predicción ML exitosa`
- `🔧 Gap recuperado`
- `📚 Progreso de aprendizaje de voz`

### Métricas de Rendimiento
- CPU usage durante inferencia
- Memoria utilizada por modelos
- Throughput (predicciones/segundo)
- Tasa de éxito de recuperación

## 🎯 Casos de Uso Óptimos

### Mejor Rendimiento
- Voz clara y consistente
- Ambiente silencioso
- Conexión de red estable
- Hardware moderno

### Funciona Bien
- Ruido de fondo moderado
- Múltiples locutores
- Conexión intermitente
- Hardware medio

### Limitaciones
- Ruido excesivo (>20dB)
- Gaps muy largos (>500ms)
- Hardware muy antiguo
- Múltiples aplicaciones ML simultaneas

## 🔄 Comandos Útiles

```bash
# Limpiar y reinstalar
npm clean-install

# Solo compilar backend
npm run build:main

# Solo compilar frontend
npm run build:renderer

# Verificar tipos
npm run typecheck

# Ejecutar tests
npm test

# Prueba simple ML
node test-simple.js
```

## 📞 Soporte

Si encuentras problemas:
1. Revisar esta guía
2. Comprobar logs en consola (F12)
3. Intentar con "Simple" model como fallback
4. Verificar configuración de hardware
5. Reportar issues con logs específicos

¡Happy ML Audio Enhancement! 🎧✨