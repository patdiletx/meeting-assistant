/**
 * Minimal Electron Main Process for SYS-001 implementation
 * Basic app structure and build pipeline
 */

import { app, BrowserWindow, ipcMain } from 'electron';
import * as path from 'path';

class OyemeBienApp {
  private mainWindow: BrowserWindow | null = null;

  async initialize(): Promise<void> {
    // Wait for Electron to be ready
    await app.whenReady();

    // Create main window
    this.createMainWindow();

    // Set up basic IPC handlers
    this.setupIPC();

    // Handle app lifecycle
    this.setupAppLifecycle();
  }

  private createMainWindow(): void {
    this.mainWindow = new BrowserWindow({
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
    } else {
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

  private setupIPC(): void {
    // Basic app control
    ipcMain.handle('app:get-version', () => {
      return app.getVersion();
    });

    ipcMain.handle('app:quit', () => {
      app.quit();
    });

    // Placeholder audio handlers for UI compatibility
    ipcMain.handle('audio:create-device', async () => {
      return { success: true, message: 'Audio system will be integrated in future tasks' };
    });

    ipcMain.handle('audio:start-streaming', async () => {
      return { success: true, message: 'Audio streaming will be integrated in future tasks' };
    });

    ipcMain.handle('audio:stop-streaming', async () => {
      return { success: true, message: 'Audio streaming will be integrated in future tasks' };
    });

    ipcMain.handle('audio:get-device-info', () => {
      return {
        virtualDevice: false,
        sampleRate: 48000,
        channels: 1,
        bufferSize: 256
      };
    });

    ipcMain.handle('audio:get-performance-metrics', () => {
      return {
        cpuUsage: 0,
        memoryUsage: 0,
        latency: 0,
        isStreaming: false
      };
    });

    ipcMain.handle('audio:test-device', async () => {
      return true;
    });

    ipcMain.handle('audio:shutdown', async () => {
      return { success: true };
    });
  }

  private setupAppLifecycle(): void {
    // Handle app activation (macOS)
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        this.createMainWindow();
      }
    });

    // Handle all windows closed
    app.on('window-all-closed', () => {
      if (process.platform !== 'darwin') {
        app.quit();
      }
    });

    // Handle app quit
    app.on('before-quit', async () => {
      console.log('Application shutting down...');
    });
  }

  private sendToRenderer(channel: string, data?: any): void {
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
  app.quit();
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  app.quit();
});