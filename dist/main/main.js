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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const path = __importStar(require("path"));
const electron_store_1 = __importDefault(require("electron-store"));
var AudioStatus;
(function (AudioStatus) {
    AudioStatus["INACTIVE"] = "inactive";
    AudioStatus["ACTIVE"] = "active";
    AudioStatus["MUTED"] = "muted";
})(AudioStatus || (AudioStatus = {}));
class OyemeBienApp {
    constructor() {
        this.mainWindow = null;
        this.tray = null;
        this.audioStatus = AudioStatus.INACTIVE;
        this.isQuitting = false;
    }
    async initialize() {
        // Initialize storage
        this.store = new electron_store_1.default();
        // Wait for Electron to be ready
        await electron_1.app.whenReady();
        // Create system tray first
        this.createSystemTray();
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
        // Handle window closed - minimize to tray instead of closing
        this.mainWindow.on('close', (event) => {
            if (!this.isQuitting) {
                event.preventDefault();
                this.mainWindow?.hide();
                this.showTrayNotification('OyemeBien minimized to system tray');
            }
        });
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
        // System tray control
        electron_1.ipcMain.handle('tray:set-status', (_, status) => {
            this.setAudioStatus(status);
        });
        electron_1.ipcMain.handle('tray:get-status', () => {
            return this.audioStatus;
        });
        // Settings handlers
        electron_1.ipcMain.handle('settings:get', (_, key) => {
            return this.store.get(key);
        });
        electron_1.ipcMain.handle('settings:set', (_, key, value) => {
            this.store.set(key, value);
        });
        electron_1.ipcMain.handle('settings:get-all', () => {
            return this.store.store;
        });
        electron_1.ipcMain.handle('settings:clear', () => {
            this.store.clear();
        });
        electron_1.ipcMain.handle('settings:has', (_, key) => {
            return this.store.has(key);
        });
        // Additional audio handlers for onboarding
        electron_1.ipcMain.handle('audio:get-available-devices', async () => {
            // Simulate device enumeration - in real implementation this would query actual audio devices
            return {
                input: [
                    { id: 'default-input', name: 'Default Microphone', isDefault: true, isVirtual: false },
                    { id: 'built-in-mic', name: 'Built-in Microphone', isDefault: false, isVirtual: false },
                    { id: 'usb-headset', name: 'USB Headset Microphone', isDefault: false, isVirtual: false }
                ],
                output: [
                    { id: 'default-output', name: 'Default Speakers', isDefault: true, isVirtual: false },
                    { id: 'built-in-speakers', name: 'Built-in Speakers', isDefault: false, isVirtual: false },
                    { id: 'usb-headset-speakers', name: 'USB Headset Speakers', isDefault: false, isVirtual: false }
                ]
            };
        });
        electron_1.ipcMain.handle('audio:request-microphone-permission', async () => {
            try {
                // Request microphone permission
                if (process.platform === 'darwin') {
                    const status = electron_1.systemPreferences.getMediaAccessStatus('microphone');
                    if (status === 'not-determined') {
                        // This will trigger the permission dialog
                        return await electron_1.systemPreferences.askForMediaAccess('microphone');
                    }
                    return status === 'granted';
                }
                else {
                    // On Windows/Linux, permission is usually granted by default
                    return true;
                }
            }
            catch (error) {
                console.error('Permission request failed:', error);
                return false;
            }
        });
        electron_1.ipcMain.handle('audio:start-audio-test', async () => {
            // Simulate starting an audio test
            console.log('Starting audio test...');
            return { success: true };
        });
        electron_1.ipcMain.handle('audio:get-test-results', async () => {
            // Simulate audio test results with a quality score
            return Math.floor(Math.random() * 20) + 80; // Random score between 80-100
        });
    }
    setupAppLifecycle() {
        // Handle app activation (macOS)
        electron_1.app.on('activate', () => {
            if (electron_1.BrowserWindow.getAllWindows().length === 0) {
                this.createMainWindow();
            }
        });
        // Handle all windows closed - don't quit if tray exists
        electron_1.app.on('window-all-closed', () => {
            // Keep app running in system tray
            if (process.platform !== 'darwin' && !this.tray) {
                electron_1.app.quit();
            }
        });
        // Handle app quit
        electron_1.app.on('before-quit', async () => {
            this.isQuitting = true;
            console.log('Application shutting down...');
            if (this.tray) {
                this.tray.destroy();
                this.tray = null;
            }
        });
    }
    createSystemTray() {
        // Create tray icon with a simple microphone icon
        const iconPath = this.getTrayIconPath();
        this.tray = new electron_1.Tray(iconPath);
        this.tray.setToolTip('OyemeBien - Audio Enhancement');
        // Create context menu
        this.updateTrayMenu();
        // Handle tray click
        this.tray.on('click', () => {
            this.toggleMainWindow();
        });
        // Handle double click
        this.tray.on('double-click', () => {
            this.showMainWindow();
        });
    }
    getTrayIconPath() {
        // Create a simple icon programmatically since we might not have PNG files
        const iconSize = process.platform === 'darwin' ? 16 : 32;
        // For now, use a simple dot as icon - in production this would be a proper icon file
        const canvas = new Array(iconSize * iconSize * 4).fill(0);
        // Create a simple microphone shape programmatically
        const centerX = iconSize / 2;
        const centerY = iconSize / 2;
        for (let y = 0; y < iconSize; y++) {
            for (let x = 0; x < iconSize; x++) {
                const index = (y * iconSize + x) * 4;
                // Create a simple microphone shape
                if ((x >= centerX - 2 && x <= centerX + 2 && y >= 4 && y <= 10) ||
                    (x >= centerX - 4 && x <= centerX + 4 && y >= 10 && y <= 12) ||
                    (x >= centerX - 1 && x <= centerX + 1 && y >= 12 && y <= 14)) {
                    // Set pixel to black with full opacity
                    canvas[index] = 0; // R
                    canvas[index + 1] = 0; // G
                    canvas[index + 2] = 0; // B
                    canvas[index + 3] = 255; // A
                }
            }
        }
        return electron_1.nativeImage.createFromBuffer(Buffer.from(canvas), {
            width: iconSize,
            height: iconSize
        });
    }
    updateTrayMenu() {
        if (!this.tray)
            return;
        const contextMenu = electron_1.Menu.buildFromTemplate([
            {
                label: `Status: ${this.audioStatus.toUpperCase()}`,
                enabled: false
            },
            { type: 'separator' },
            {
                label: 'Show OyemeBien',
                click: () => this.showMainWindow()
            },
            {
                label: 'Hide OyemeBien',
                click: () => this.hideMainWindow(),
                enabled: this.mainWindow?.isVisible() || false
            },
            { type: 'separator' },
            {
                label: 'Audio Status',
                submenu: [
                    {
                        label: 'Inactive',
                        type: 'radio',
                        checked: this.audioStatus === AudioStatus.INACTIVE,
                        click: () => this.setAudioStatus(AudioStatus.INACTIVE)
                    },
                    {
                        label: 'Active',
                        type: 'radio',
                        checked: this.audioStatus === AudioStatus.ACTIVE,
                        click: () => this.setAudioStatus(AudioStatus.ACTIVE)
                    },
                    {
                        label: 'Muted',
                        type: 'radio',
                        checked: this.audioStatus === AudioStatus.MUTED,
                        click: () => this.setAudioStatus(AudioStatus.MUTED)
                    }
                ]
            },
            { type: 'separator' },
            {
                label: 'About OyemeBien',
                click: () => this.showAbout()
            },
            {
                label: 'Quit',
                click: () => {
                    this.isQuitting = true;
                    electron_1.app.quit();
                }
            }
        ]);
        this.tray.setContextMenu(contextMenu);
    }
    setAudioStatus(status) {
        this.audioStatus = status;
        this.updateTrayIcon();
        this.updateTrayMenu();
        this.sendToRenderer('audio-status-changed', status);
    }
    updateTrayIcon() {
        if (!this.tray)
            return;
        // Update tooltip
        const statusText = this.audioStatus === AudioStatus.ACTIVE ? 'Active' :
            this.audioStatus === AudioStatus.MUTED ? 'Muted' : 'Inactive';
        this.tray.setToolTip(`OyemeBien - ${statusText}`);
        // In a full implementation, you would change the icon based on status
        // For now, we'll keep the same icon but update the tooltip
    }
    toggleMainWindow() {
        if (!this.mainWindow) {
            this.createMainWindow();
            return;
        }
        if (this.mainWindow.isVisible()) {
            this.mainWindow.hide();
        }
        else {
            this.showMainWindow();
        }
    }
    showMainWindow() {
        if (!this.mainWindow) {
            this.createMainWindow();
            return;
        }
        this.mainWindow.show();
        this.mainWindow.focus();
        if (process.platform === 'darwin') {
            electron_1.app.dock.show();
        }
    }
    hideMainWindow() {
        if (this.mainWindow) {
            this.mainWindow.hide();
        }
        if (process.platform === 'darwin') {
            electron_1.app.dock.hide();
        }
    }
    showTrayNotification(message) {
        if (this.tray) {
            this.tray.displayBalloon({
                title: 'OyemeBien',
                content: message
            });
        }
    }
    showAbout() {
        const { dialog } = require('electron');
        dialog.showMessageBox({
            type: 'info',
            title: 'About OyemeBien',
            message: 'OyemeBien Audio Enhancement',
            detail: `Version: ${electron_1.app.getVersion()}\nReal-time audio enhancement for better communication.`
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
