"use strict";
/**
 * Electron Main Process
 * Application entry point and system integration
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const path = __importStar(require("path"));
const AudioDeviceManager_1 = require("../audio/AudioDeviceManager");
const PermissionsIPC_1 = require("../audio/permissions/PermissionsIPC");
class OyemeBienApp {
    constructor() {
        this.mainWindow = null;
        this.audioManager = null;
        this.permissionsIPC = null;
        this.lastAudioDataSent = 0;
    }
    async initialize() {
        // Wait for Electron to be ready
        await electron_1.app.whenReady();
        // Create main window
        this.createMainWindow();
        // Initialize permissions IPC first
        this.initializePermissionsIPC();
        // Initialize audio system
        await this.initializeAudio();
        // Set up IPC handlers
        this.setupIPC();
        // Handle app lifecycle
        this.setupAppLifecycle();
    }
    createMainWindow() {
        this.mainWindow = new electron_1.BrowserWindow({
            width: 1200,
            height: 800,
            webPreferences: {
                nodeIntegration: false,
                contextIsolation: true,
                preload: path.join(__dirname, '../renderer/preload.js')
            },
            title: 'OyemeBien - Audio Enhancement',
            show: false
        });
        // Load the app
        if (process.env.NODE_ENV === 'development') {
            this.mainWindow.loadURL('http://localhost:8080');
            this.mainWindow.webContents.openDevTools();
        }
        else {
            this.mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
        }
        // Show window when ready
        this.mainWindow.once('ready-to-show', () => {
            this.mainWindow?.show();
        });
        // Handle window closed
        this.mainWindow.on('closed', () => {
            this.mainWindow = null;
        });
    }
    initializePermissionsIPC() {
        try {
            this.permissionsIPC = new PermissionsIPC_1.PermissionsIPC(this.mainWindow);
            console.log('Permissions IPC initialized');
        }
        catch (error) {
            console.error('Failed to initialize permissions IPC:', error);
        }
    }
    async initializeAudio() {
        try {
            this.audioManager = AudioDeviceManager_1.AudioDeviceManager.create({
                enablePerformanceMonitoring: true
            });
            // Set up audio event handlers
            this.audioManager.on('device-created', (handle) => {
                this.sendToRenderer('audio:device-created', handle);
            });
            this.audioManager.on('streaming-started', () => {
                this.sendToRenderer('audio:streaming-started');
            });
            this.audioManager.on('streaming-stopped', () => {
                this.sendToRenderer('audio:streaming-stopped');
            });
            this.audioManager.on('performance-update', (metrics) => {
                this.sendToRenderer('audio:performance-update', metrics);
            });
            this.audioManager.on('performance-alert', (alert) => {
                this.sendToRenderer('audio:performance-alert', alert);
            });
            this.audioManager.on('buffer-underrun', (count) => {
                this.sendToRenderer('audio:buffer-underrun', count);
            });
            this.audioManager.on('buffer-overrun', (count) => {
                this.sendToRenderer('audio:buffer-overrun', count);
            });
            this.audioManager.on('dropped-frame', (count) => {
                this.sendToRenderer('audio:dropped-frame', count);
            });
            this.audioManager.on('device-error', (error) => {
                this.sendToRenderer('audio:error', error.message);
            });
            console.log('Audio system initialized');
        }
        catch (error) {
            console.error('Failed to initialize audio system:', error);
        }
    }
    setupIPC() {
        // Audio device management
        electron_1.ipcMain.handle('audio:create-device', async (event, config) => {
            if (!this.audioManager) {
                throw new Error('Audio manager not initialized');
            }
            return await this.audioManager.createVirtualDevice(config);
        });
        electron_1.ipcMain.handle('audio:start-streaming', async () => {
            if (!this.audioManager) {
                throw new Error('Audio manager not initialized');
            }
            // Create a basic pass-through audio callback with visualizer data streaming
            const callback = (input, output) => {
                // For now, just pass audio through
                // Real implementation would add enhancement processing here
                output.data.set(input.data);
                // Send audio data to renderer for visualization (throttled to ~60fps)
                if (this.mainWindow && !this.mainWindow.isDestroyed()) {
                    // Throttle audio data updates to avoid overwhelming the renderer
                    if (Date.now() - this.lastAudioDataSent > 16) { // ~60fps
                        this.sendToRenderer('audio:data-update', {
                            data: Array.from(input.data), // Convert Float32Array to regular array for IPC
                            sampleRate: input.sampleRate,
                            channels: input.channels,
                            frameCount: input.frameCount,
                            timestamp: Date.now()
                        });
                        this.lastAudioDataSent = Date.now();
                    }
                }
            };
            return await this.audioManager.startStreaming(callback);
        });
        electron_1.ipcMain.handle('audio:stop-streaming', async () => {
            if (!this.audioManager) {
                throw new Error('Audio manager not initialized');
            }
            return await this.audioManager.stopStreaming();
        });
        electron_1.ipcMain.handle('audio:get-device-info', () => {
            if (!this.audioManager) {
                throw new Error('Audio manager not initialized');
            }
            return this.audioManager.getDeviceInfo();
        });
        electron_1.ipcMain.handle('audio:get-performance-metrics', () => {
            if (!this.audioManager) {
                throw new Error('Audio manager not initialized');
            }
            return this.audioManager.getPerformanceMetrics();
        });
        electron_1.ipcMain.handle('audio:get-detailed-performance-metrics', () => {
            if (!this.audioManager) {
                throw new Error('Audio manager not initialized');
            }
            return this.audioManager.getDetailedPerformanceMetrics();
        });
        electron_1.ipcMain.handle('audio:get-performance-history', () => {
            if (!this.audioManager) {
                throw new Error('Audio manager not initialized');
            }
            return this.audioManager.getPerformanceHistory();
        });
        electron_1.ipcMain.handle('audio:reset-performance-counters', () => {
            if (!this.audioManager) {
                throw new Error('Audio manager not initialized');
            }
            this.audioManager.resetPerformanceCounters();
        });
        electron_1.ipcMain.handle('audio:test-device', async () => {
            if (!this.audioManager) {
                throw new Error('Audio manager not initialized');
            }
            return await this.audioManager.testDevice();
        });
        electron_1.ipcMain.handle('audio:shutdown', async () => {
            if (!this.audioManager) {
                return;
            }
            await this.audioManager.shutdown();
            this.audioManager = null;
        });
        // App control
        electron_1.ipcMain.handle('app:get-version', () => {
            return electron_1.app.getVersion();
        });
        electron_1.ipcMain.handle('app:quit', () => {
            electron_1.app.quit();
        });
    }
    setupAppLifecycle() {
        // Handle app activation (macOS)
        electron_1.app.on('activate', () => {
            if (electron_1.BrowserWindow.getAllWindows().length === 0) {
                this.createMainWindow();
            }
        });
        // Handle all windows closed
        electron_1.app.on('window-all-closed', () => {
            if (process.platform !== 'darwin') {
                electron_1.app.quit();
            }
        });
        // Handle app quit
        electron_1.app.on('before-quit', async () => {
            if (this.audioManager) {
                await this.audioManager.shutdown();
            }
            if (this.permissionsIPC) {
                this.permissionsIPC.destroy();
            }
        });
        // Handle system sleep/wake
        electron_1.app.on('will-quit', async (event) => {
            if (this.audioManager) {
                event.preventDefault();
                await this.audioManager.shutdown();
                electron_1.app.quit();
            }
        });
    }
    sendToRenderer(channel, data) {
        if (this.mainWindow && !this.mainWindow.isDestroyed()) {
            this.mainWindow.webContents.send(channel, data);
        }
    }
}
// Create and initialize app
const oyemeBienApp = new OyemeBienApp();
// Start the application
oyemeBienApp.initialize().catch((error) => {
    console.error('Failed to initialize OyemeBien:', error);
    electron_1.app.quit();
});
// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});
// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
    electron_1.app.quit();
});
