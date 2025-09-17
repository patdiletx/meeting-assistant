"use strict";
/**
 * Preload script for Electron renderer process
 * Exposes safe APIs to the renderer process
 */
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
// Audio API for the renderer process
const audioAPI = {
    // Device management
    createDevice: (config) => electron_1.ipcRenderer.invoke('audio:create-device', config),
    startStreaming: () => electron_1.ipcRenderer.invoke('audio:start-streaming'),
    stopStreaming: () => electron_1.ipcRenderer.invoke('audio:stop-streaming'),
    getDeviceInfo: () => electron_1.ipcRenderer.invoke('audio:get-device-info'),
    getPerformanceMetrics: () => electron_1.ipcRenderer.invoke('audio:get-performance-metrics'),
    getDetailedPerformanceMetrics: () => electron_1.ipcRenderer.invoke('audio:get-detailed-performance-metrics'),
    getPerformanceHistory: () => electron_1.ipcRenderer.invoke('audio:get-performance-history'),
    resetPerformanceCounters: () => electron_1.ipcRenderer.invoke('audio:reset-performance-counters'),
    testDevice: () => electron_1.ipcRenderer.invoke('audio:test-device'),
    shutdown: () => electron_1.ipcRenderer.invoke('audio:shutdown'),
    // Additional APIs for onboarding
    getAvailableDevices: () => electron_1.ipcRenderer.invoke('audio:get-available-devices'),
    requestMicrophonePermission: () => electron_1.ipcRenderer.invoke('audio:request-microphone-permission'),
    startAudioTest: () => electron_1.ipcRenderer.invoke('audio:start-audio-test'),
    getTestResults: () => electron_1.ipcRenderer.invoke('audio:get-test-results'),
    // Event listeners
    onDeviceCreated: (callback) => {
        electron_1.ipcRenderer.on('audio:device-created', (_, handle) => callback(handle));
    },
    onStreamingStarted: (callback) => {
        electron_1.ipcRenderer.on('audio:streaming-started', callback);
    },
    onStreamingStopped: (callback) => {
        electron_1.ipcRenderer.on('audio:streaming-stopped', callback);
    },
    onPerformanceUpdate: (callback) => {
        electron_1.ipcRenderer.on('audio:performance-update', (_, metrics) => callback(metrics));
    },
    onPerformanceAlert: (callback) => {
        electron_1.ipcRenderer.on('audio:performance-alert', (_, alert) => callback(alert));
    },
    onBufferUnderrun: (callback) => {
        electron_1.ipcRenderer.on('audio:buffer-underrun', (_, count) => callback(count));
    },
    onBufferOverrun: (callback) => {
        electron_1.ipcRenderer.on('audio:buffer-overrun', (_, count) => callback(count));
    },
    onDroppedFrame: (callback) => {
        electron_1.ipcRenderer.on('audio:dropped-frame', (_, count) => callback(count));
    },
    onError: (callback) => {
        electron_1.ipcRenderer.on('audio:error', (_, error) => callback(error));
    },
    onAudioDataUpdate: (callback) => {
        electron_1.ipcRenderer.on('audio:data-update', (_, audioData) => callback(audioData));
    },
    // Remove listeners
    removeAllListeners: (channel) => {
        electron_1.ipcRenderer.removeAllListeners(channel);
    },
    // Generic event listener methods
    on: (channel, callback) => {
        electron_1.ipcRenderer.on(channel, (_, ...args) => callback(...args));
    },
    off: (channel, callback) => {
        if (callback) {
            electron_1.ipcRenderer.off(channel, callback);
        }
        else {
            electron_1.ipcRenderer.removeAllListeners(channel);
        }
    }
};
// Permissions API for the renderer process
const permissionsAPI = {
    // Permission management
    checkMicrophone: () => electron_1.ipcRenderer.invoke('permissions:check-microphone'),
    requestMicrophone: (request) => electron_1.ipcRenderer.invoke('permissions:request-microphone', request),
    testMicrophone: (durationMs) => electron_1.ipcRenderer.invoke('permissions:test-microphone', durationMs),
    getStatus: () => electron_1.ipcRenderer.invoke('permissions:get-status'),
    clearCache: () => electron_1.ipcRenderer.invoke('permissions:clear-cache'),
    showSystemInstructions: () => electron_1.ipcRenderer.invoke('permissions:show-system-instructions'),
    showDialog: (request) => electron_1.ipcRenderer.invoke('permissions:show-dialog', request),
    // Event listeners
    onStatusChanged: (callback) => {
        electron_1.ipcRenderer.on('permissions:status-changed', (_, result) => callback(result));
    },
    onRequestCompleted: (callback) => {
        electron_1.ipcRenderer.on('permissions:request-completed', (_, result) => callback(result));
    },
    onTestStarted: (callback) => {
        electron_1.ipcRenderer.on('permissions:test-started', callback);
    },
    onTestCompleted: (callback) => {
        electron_1.ipcRenderer.on('permissions:test-completed', (_, result) => callback(result));
    },
    onTestFailed: (callback) => {
        electron_1.ipcRenderer.on('permissions:test-failed', (_, result) => callback(result));
    },
    onCheckError: (callback) => {
        electron_1.ipcRenderer.on('permissions:check-error', (_, error) => callback(error));
    },
    onRequestError: (callback) => {
        electron_1.ipcRenderer.on('permissions:request-error', (_, error) => callback(error));
    },
    // Remove listeners
    removeAllListeners: (channel) => {
        electron_1.ipcRenderer.removeAllListeners(`permissions:${channel}`);
    }
};
// App API for the renderer process
const appAPI = {
    getVersion: () => electron_1.ipcRenderer.invoke('app:get-version'),
    quit: () => electron_1.ipcRenderer.invoke('app:quit')
};
// Settings API for the renderer process
const settingsAPI = {
    get: (key) => electron_1.ipcRenderer.invoke('settings:get', key),
    set: (key, value) => electron_1.ipcRenderer.invoke('settings:set', key, value),
    getAll: () => electron_1.ipcRenderer.invoke('settings:get-all'),
    clear: () => electron_1.ipcRenderer.invoke('settings:clear'),
    has: (key) => electron_1.ipcRenderer.invoke('settings:has', key)
};
// Expose APIs to renderer process
electron_1.contextBridge.exposeInMainWorld('electronAPI', {
    audio: audioAPI,
    permissions: permissionsAPI,
    app: appAPI,
    settings: settingsAPI,
    // Generic invoke and on methods for flexibility
    invoke: (channel, ...args) => electron_1.ipcRenderer.invoke(channel, ...args),
    on: (channel, callback) => {
        electron_1.ipcRenderer.on(channel, (_, ...args) => callback(...args));
    },
    removeAllListeners: (channel) => electron_1.ipcRenderer.removeAllListeners(channel)
});
