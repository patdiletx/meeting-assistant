"use strict";
/**
 * Minimal Electron Main Process for SYS-001 implementation
 * Basic app structure and build pipeline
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
class OyemeBienApp {
    constructor() {
        this.mainWindow = null;
    }
    async initialize() {
        // Wait for Electron to be ready
        await electron_1.app.whenReady();
        // Create main window
        this.createMainWindow();
        // Set up basic IPC handlers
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
    setupIPC() {
        // Basic app control
        electron_1.ipcMain.handle('app:get-version', () => {
            return electron_1.app.getVersion();
        });
        electron_1.ipcMain.handle('app:quit', () => {
            electron_1.app.quit();
        });
        // Placeholder audio handlers for UI compatibility
        electron_1.ipcMain.handle('audio:create-device', async () => {
            return { success: true, message: 'Audio system will be integrated in future tasks' };
        });
        electron_1.ipcMain.handle('audio:start-streaming', async () => {
            return { success: true, message: 'Audio streaming will be integrated in future tasks' };
        });
        electron_1.ipcMain.handle('audio:stop-streaming', async () => {
            return { success: true, message: 'Audio streaming will be integrated in future tasks' };
        });
        electron_1.ipcMain.handle('audio:get-device-info', () => {
            return {
                virtualDevice: false,
                sampleRate: 48000,
                channels: 1,
                bufferSize: 256
            };
        });
        electron_1.ipcMain.handle('audio:get-performance-metrics', () => {
            return {
                cpuUsage: 0,
                memoryUsage: 0,
                latency: 0,
                isStreaming: false
            };
        });
        electron_1.ipcMain.handle('audio:test-device', async () => {
            return true;
        });
        electron_1.ipcMain.handle('audio:shutdown', async () => {
            return { success: true };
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
            console.log('Application shutting down...');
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
