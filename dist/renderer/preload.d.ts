/**
 * Preload script for Electron renderer process
 * Exposes safe APIs to the renderer process
 */
declare const audioAPI: {
    createDevice: (config: any) => Promise<any>;
    startStreaming: () => Promise<any>;
    stopStreaming: () => Promise<any>;
    getDeviceInfo: () => Promise<any>;
    getPerformanceMetrics: () => Promise<any>;
    getDetailedPerformanceMetrics: () => Promise<any>;
    getPerformanceHistory: () => Promise<any>;
    resetPerformanceCounters: () => Promise<any>;
    testDevice: () => Promise<any>;
    shutdown: () => Promise<any>;
    getAvailableDevices: () => Promise<any>;
    requestMicrophonePermission: () => Promise<any>;
    startAudioTest: () => Promise<any>;
    getTestResults: () => Promise<any>;
    onDeviceCreated: (callback: (handle: any) => void) => void;
    onStreamingStarted: (callback: () => void) => void;
    onStreamingStopped: (callback: () => void) => void;
    onPerformanceUpdate: (callback: (metrics: any) => void) => void;
    onPerformanceAlert: (callback: (alert: any) => void) => void;
    onBufferUnderrun: (callback: (count: number) => void) => void;
    onBufferOverrun: (callback: (count: number) => void) => void;
    onDroppedFrame: (callback: (count: number) => void) => void;
    onError: (callback: (error: string) => void) => void;
    onAudioDataUpdate: (callback: (audioData: any) => void) => void;
    removeAllListeners: (channel: string) => void;
    on: (channel: string, callback: (...args: any[]) => void) => void;
    off: (channel: string, callback?: (...args: any[]) => void) => void;
};
declare const permissionsAPI: {
    checkMicrophone: () => Promise<any>;
    requestMicrophone: (request?: any) => Promise<any>;
    testMicrophone: (durationMs?: number) => Promise<any>;
    getStatus: () => Promise<any>;
    clearCache: () => Promise<any>;
    showSystemInstructions: () => Promise<any>;
    showDialog: (request: any) => Promise<any>;
    onStatusChanged: (callback: (result: any) => void) => void;
    onRequestCompleted: (callback: (result: any) => void) => void;
    onTestStarted: (callback: () => void) => void;
    onTestCompleted: (callback: (result: any) => void) => void;
    onTestFailed: (callback: (result: any) => void) => void;
    onCheckError: (callback: (error: string) => void) => void;
    onRequestError: (callback: (error: string) => void) => void;
    removeAllListeners: (channel: string) => void;
};
declare const appAPI: {
    getVersion: () => Promise<any>;
    quit: () => Promise<any>;
};
declare const settingsAPI: {
    get: (key: string) => Promise<any>;
    set: (key: string, value: any) => Promise<any>;
    getAll: () => Promise<any>;
    clear: () => Promise<any>;
    has: (key: string) => Promise<any>;
};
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
export {};
