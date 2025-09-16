const mainConfig = require('./tsconfig.main.json');
const rendererConfig = require('./webpack.renderer.config.js');

module.exports = [
  // Main process doesn't need webpack for basic TypeScript compilation
  // It's handled by tsc directly
  rendererConfig
];