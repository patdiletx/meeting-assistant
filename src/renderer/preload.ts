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
  getDetailedPerformanceMetrics: () => ipcRenderer.invoke('audio:get-detailed-performance-metrics'),
  getPerformanceHistory: () => ipcRenderer.invoke('audio:get-performance-history'),
  resetPerformanceCounters: () => ipcRenderer.invoke('audio:reset-performance-counters'),
  testDevice: () => ipcRenderer.invoke('audio:test-device'),
  shutdown: () => ipcRenderer.invoke('audio:shutdown'),

  // Additional APIs for onboarding
  getAvailableDevices: () => ipcRenderer.invoke('audio:get-available-devices'),
  requestMicrophonePermission: () => ipcRenderer.invoke('audio:request-microphone-permission'),
  startAudioTest: () => ipcRenderer.invoke('audio:start-audio-test'),
  getTestResults: () => ipcRenderer.invoke('audio:get-test-results'),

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
  onPerformanceAlert: (callback: (alert: any) => void) => {
    ipcRenderer.on('audio:performance-alert', (_, alert) => callback(alert));
  },
  onBufferUnderrun: (callback: (count: number) => void) => {
    ipcRenderer.on('audio:buffer-underrun', (_, count) => callback(count));
  },
  onBufferOverrun: (callback: (count: number) => void) => {
    ipcRenderer.on('audio:buffer-overrun', (_, count) => callback(count));
  },
  onDroppedFrame: (callback: (count: number) => void) => {
    ipcRenderer.on('audio:dropped-frame', (_, count) => callback(count));
  },
  onError: (callback: (error: string) => void) => {
    ipcRenderer.on('audio:error', (_, error) => callback(error));
  },
  onAudioDataUpdate: (callback: (audioData: any) => void) => {
    ipcRenderer.on('audio:data-update', (_, audioData) => callback(audioData));
  },

  // Remove listeners
  removeAllListeners: (channel: string) => {
    ipcRenderer.removeAllListeners(channel);
  },

  // Generic event listener methods
  on: (channel: string, callback: (...args: any[]) => void) => {
    ipcRenderer.on(channel, (_, ...args) => callback(...args));
  },
  off: (channel: string, callback?: (...args: any[]) => void) => {
    if (callback) {
      ipcRenderer.off(channel, callback);
    } else {
      ipcRenderer.removeAllListeners(channel);
    }
  }
};

// Permissions API for the renderer process
const permissionsAPI = {
  // Permission management
  checkMicrophone: () => ipcRenderer.invoke('permissions:check-microphone'),
  requestMicrophone: (request?: any) => ipcRenderer.invoke('permissions:request-microphone', request),
  testMicrophone: (durationMs?: number) => ipcRenderer.invoke('permissions:test-microphone', durationMs),
  getStatus: () => ipcRenderer.invoke('permissions:get-status'),
  clearCache: () => ipcRenderer.invoke('permissions:clear-cache'),
  showSystemInstructions: () => ipcRenderer.invoke('permissions:show-system-instructions'),
  showDialog: (request: any) => ipcRenderer.invoke('permissions:show-dialog', request),

  // Event listeners
  onStatusChanged: (callback: (result: any) => void) => {
    ipcRenderer.on('permissions:status-changed', (_, result) => callback(result));
  },
  onRequestCompleted: (callback: (result: any) => void) => {
    ipcRenderer.on('permissions:request-completed', (_, result) => callback(result));
  },
  onTestStarted: (callback: () => void) => {
    ipcRenderer.on('permissions:test-started', callback);
  },
  onTestCompleted: (callback: (result: any) => void) => {
    ipcRenderer.on('permissions:test-completed', (_, result) => callback(result));
  },
  onTestFailed: (callback: (result: any) => void) => {
    ipcRenderer.on('permissions:test-failed', (_, result) => callback(result));
  },
  onCheckError: (callback: (error: string) => void) => {
    ipcRenderer.on('permissions:check-error', (_, error) => callback(error));
  },
  onRequestError: (callback: (error: string) => void) => {
    ipcRenderer.on('permissions:request-error', (_, error) => callback(error));
  },

  // Remove listeners
  removeAllListeners: (channel: string) => {
    ipcRenderer.removeAllListeners(`permissions:${channel}`);
  }
};

// App API for the renderer process
const appAPI = {
  getVersion: () => ipcRenderer.invoke('app:get-version'),
  quit: () => ipcRenderer.invoke('app:quit')
};

// Settings API for the renderer process
const settingsAPI = {
  get: (key: string) => ipcRenderer.invoke('settings:get', key),
  set: (key: string, value: any) => ipcRenderer.invoke('settings:set', key, value),
  getAll: () => ipcRenderer.invoke('settings:get-all'),
  clear: () => ipcRenderer.invoke('settings:clear'),
  has: (key: string) => ipcRenderer.invoke('settings:has', key)
};

// Expose APIs to renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  audio: audioAPI,
  permissions: permissionsAPI,
  app: appAPI,
  settings: settingsAPI,
  // Generic invoke and on methods for flexibility
  invoke: (channel: string, ...args: any[]) => ipcRenderer.invoke(channel, ...args),
  on: (channel: string, callback: (...args: any[]) => void) => {
    ipcRenderer.on(channel, (_, ...args) => callback(...args));
  },
  removeAllListeners: (channel: string) => ipcRenderer.removeAllListeners(channel)
});

// Type definitions for TypeScript
export interface ElectronAPI {
  audio: typeof audioAPI;
  permissions: typeof permissionsAPI;
  app: typeof appAPI;
  settings: typeof settingsAPI;
  invoke: (channel: string, ...args: any[]) => Promise<any>;
  on: (channel: string, callback: (...args: any[]) => void) => void;
  removeAllListeners: (channel: string) => void;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}