@echo off
echo 🎧 Iniciando OyemeBien con ML habilitado...
echo ==========================================
echo.

echo 📋 1. Ejecutando prueba simple del sistema ML...
node test-simple.js
echo.

echo 📋 2. Compilando proyecto (modo desarrollo)...
npm run build:main
echo.

echo 📋 3. Iniciando aplicación en modo desarrollo...
echo    - La aplicación se abrirá en una ventana Electron
echo    - Ve a Configuración para habilitar ML
echo    - Selecciona "Neural Network" o "Adaptive" como modelo
echo    - Habilita "Voice Adaptation" y "Continuous Learning"
echo.

npm run dev

pause