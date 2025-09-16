/**
 * Jest test setup file
 * Global test configuration and mocks
 */

// Mock Node.js specific modules for testing
jest.mock('fs', () => ({
  promises: {
    readFile: jest.fn(),
    writeFile: jest.fn(),
    mkdir: jest.fn(),
    access: jest.fn()
  },
  readFileSync: jest.fn(),
  writeFileSync: jest.fn(),
  existsSync: jest.fn()
}));

// Mock Electron modules
jest.mock('electron', () => ({
  app: {
    getPath: jest.fn(() => '/mock/path'),
    getName: jest.fn(() => 'OyemeBien'),
    getVersion: jest.fn(() => '0.1.0')
  },
  ipcMain: {
    on: jest.fn(),
    handle: jest.fn(),
    removeAllListeners: jest.fn()
  },
  ipcRenderer: {
    invoke: jest.fn(),
    on: jest.fn(),
    removeAllListeners: jest.fn()
  },
  BrowserWindow: jest.fn(() => ({
    loadFile: jest.fn(),
    on: jest.fn(),
    webContents: {
      send: jest.fn()
    }
  }))
}));

// Mock native audio modules
jest.mock('portaudio', () => ({
  getDevices: jest.fn(() => []),
  AudioIO: jest.fn(() => ({
    start: jest.fn(),
    stop: jest.fn(),
    write: jest.fn(),
    read: jest.fn()
  }))
}));

// Set up global test timeout
jest.setTimeout(10000);

// Global test utilities
global.mockAudioBuffer = (size: number = 512, channels: number = 1): Float32Array => {
  return new Float32Array(size * channels);
};

global.mockAudioConfig = () => ({
  sampleRate: 48000,
  channelCount: 1,
  bufferSize: 512,
  bitDepth: 24 as const
});

// Clean up after each test
afterEach(() => {
  jest.clearAllMocks();
});