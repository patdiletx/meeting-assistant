/**
 * Script de prueba local para ML Packet Loss Recovery
 * Ejecutar con: node test-ml-local.js
 */

const path = require('path');

// Configuración de TypeScript para Node.js
require('ts-node').register({
  project: path.resolve(__dirname, 'tsconfig.json'),
  transpileOnly: true,
  compilerOptions: {
    module: 'commonjs',
    target: 'es2020',
    esModuleInterop: true,
    allowSyntheticDefaultImports: true,
    experimentalDecorators: true,
    emitDecoratorMetadata: true,
    skipLibCheck: true
  }
});

// Importar y ejecutar el demo
const { runMLDemo } = require('./src/audio/demo/MLPacketLossDemo.ts');

console.log('🎧 OyemeBien - ML Packet Loss Recovery Demo');
console.log('==========================================\n');

runMLDemo()
  .then(() => {
    console.log('\n🎉 Demo completado exitosamente!');
    console.log('Para usar en la aplicación Electron, ejecuta: npm run dev');
  })
  .catch((error) => {
    console.error('\n❌ Error en demo:', error.message);
    console.error('Stack trace:', error.stack);
  });