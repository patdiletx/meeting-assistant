"use strict";
/**
 * Test version of main.ts for communication testing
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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const path = __importStar(require("path"));
const electron_store_1 = __importDefault(require("electron-store"));
class TestApp {
    constructor() {
        this.mainWindow = null;
    }
    async initialize() {
        this.store = new electron_store_1.default();
        await electron_1.app.whenReady();
        this.createMainWindow();
        this.setupIPC();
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
            title: 'OyemeBien - Test Mode',
            show: false
        });
        if (process.env.NODE_ENV === 'development') {
            this.mainWindow.loadURL('http://localhost:8080');
            this.mainWindow.webContents.openDevTools();
        }
        else {
            this.mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
        }
        this.mainWindow.once('ready-to-show', () => {
            this.mainWindow?.show();
        });
        this.mainWindow.on('closed', () => {
            this.mainWindow = null;
        });
    }
    setupIPC() {
        // Basic test handlers
        electron_1.ipcMain.handle('app:get-version', () => {
            return electron_1.app.getVersion();
        });
        electron_1.ipcMain.handle('test:ping', () => {
            console.log('Received ping from renderer');
            return 'pong';
        });
        // Simple audio handlers for testing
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
                cpuUsage: Math.random() * 10,
                memoryUsage: Math.random() * 100,
                latency: Math.random() * 20,
                isStreaming: false
            };
        });
        // Settings handlers
        electron_1.ipcMain.handle('settings:get', (_, key) => {
            return this.store.get(key);
        });
        electron_1.ipcMain.handle('settings:set', (_, key, value) => {
            this.store.set(key, value);
        });
        electron_1.ipcMain.handle('settings:has', (_, key) => {
            return this.store.has(key);
        });
    }
    setupAppLifecycle() {
        electron_1.app.on('window-all-closed', () => {
            if (process.platform !== 'darwin') {
                electron_1.app.quit();
            }
        });
        electron_1.app.on('activate', () => {
            if (electron_1.BrowserWindow.getAllWindows().length === 0) {
                this.createMainWindow();
            }
        });
    }
}
const testApp = new TestApp();
testApp.initialize().catch((error) => {
    console.error('Failed to initialize test app:', error);
    electron_1.app.quit();
});
