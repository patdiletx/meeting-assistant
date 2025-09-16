/**
 * Preload script for Electron renderer process
 * Exposes safe APIs to the renderer process
 */

import { contextBridge, ipcRenderer } from 'electron';

// Audio API for the renderer process
const audioAPI = {
  // Device management
  createDevice: (config: any) => ipcRenderer.invoke('audio:create-device', config),
  startStreaming: () => ipcRenderer.invoke('audio:start-streaming'),
  stopStreaming: () => ipcRenderer.invoke('audio:stop-streaming'),
  getDeviceInfo: () => ipcRenderer.invoke('audio:get-device-info'),
  getPerformanceMetrics: () => ipcRenderer.invoke('audio:get-performance-metrics'),
  testDevice: () => ipcRenderer.invoke('audio:test-device'),
  shutdown: () => ipcRenderer.invoke('audio:shutdown'),

  // Event listeners
  onDeviceCreated: (callback: (handle: any) => void) => {
    ipcRenderer.on('audio:device-created', (_, handle) => callback(handle));
  },
  onStreamingStarted: (callback: () => void) => {
    ipcRenderer.on('audio:streaming-started', callback);
  },
  onStreamingStopped: (callback: () => void) => {
    ipcRenderer.on('audio:streaming-stopped', callback);
  },
  onPerformanceUpdate: (callback: (metrics: any) => void) => {
    ipcRenderer.on('audio:performance-update', (_, metrics) => callback(metrics));
  },
  onError: (callback: (error: string) => void) => {
    ipcRenderer.on('audio:error', (_, error) => callback(error));
  },

  // Remove listeners
  removeAllListeners: (channel: string) => {
    ipcRenderer.removeAllListeners(channel);
  }
};

// App API for the renderer process
const appAPI = {
  getVersion: () => ipcRenderer.invoke('app:get-version'),
  quit: () => ipcRenderer.invoke('app:quit')
};

// Expose APIs to renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  audio: audioAPI,
  app: appAPI
});

// Type definitions for TypeScript
export interface ElectronAPI {
  audio: typeof audioAPI;
  app: typeof appAPI;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}