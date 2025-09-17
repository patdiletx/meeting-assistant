/**
 * Electron Main Process
 * Application entry point and system integration
 */

import { app, BrowserWindow, ipcMain } from 'electron';
import * as path from 'path';
import { AudioDeviceManager } from '../audio/AudioDeviceManager';
import { AudioCallback } from '../audio/types';
import { PermissionsIPC } from '../audio/permissions/PermissionsIPC';

class OyemeBienApp {
  private mainWindow: BrowserWindow | null = null;
  private audioManager: AudioDeviceManager | null = null;
  private permissionsIPC: PermissionsIPC | null = null;
  private lastAudioDataSent = 0;

  async initialize(): Promise<void> {
    // Wait for Electron to be ready
    await app.whenReady();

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

  private initializePermissionsIPC(): void {
    try {
      this.permissionsIPC = new PermissionsIPC(this.mainWindow!);
      console.log('Permissions IPC initialized');
    } catch (error) {
      console.error('Failed to initialize permissions IPC:', error);
    }
  }

  private async initializeAudio(): Promise<void> {
    try {
      this.audioManager = AudioDeviceManager.create({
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

    } catch (error) {
      console.error('Failed to initialize audio system:', error);
    }
  }

  private setupIPC(): void {
    // Audio device management
    ipcMain.handle('audio:create-device', async (event, config) => {
      if (!this.audioManager) {
        throw new Error('Audio manager not initialized');
      }
      return await this.audioManager.createVirtualDevice(config);
    });

    ipcMain.handle('audio:start-streaming', async () => {
      if (!this.audioManager) {
        throw new Error('Audio manager not initialized');
      }

      // Create a basic pass-through audio callback with visualizer data streaming
      const callback: AudioCallback = (input, output) => {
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

    ipcMain.handle('audio:stop-streaming', async () => {
      if (!this.audioManager) {
        throw new Error('Audio manager not initialized');
      }
      return await this.audioManager.stopStreaming();
    });

    ipcMain.handle('audio:get-device-info', () => {
      if (!this.audioManager) {
        throw new Error('Audio manager not initialized');
      }
      return this.audioManager.getDeviceInfo();
    });

    ipcMain.handle('audio:get-performance-metrics', () => {
      if (!this.audioManager) {
        throw new Error('Audio manager not initialized');
      }
      return this.audioManager.getPerformanceMetrics();
    });

    ipcMain.handle('audio:get-detailed-performance-metrics', () => {
      if (!this.audioManager) {
        throw new Error('Audio manager not initialized');
      }
      return this.audioManager.getDetailedPerformanceMetrics();
    });

    ipcMain.handle('audio:get-performance-history', () => {
      if (!this.audioManager) {
        throw new Error('Audio manager not initialized');
      }
      return this.audioManager.getPerformanceHistory();
    });

    ipcMain.handle('audio:reset-performance-counters', () => {
      if (!this.audioManager) {
        throw new Error('Audio manager not initialized');
      }
      this.audioManager.resetPerformanceCounters();
    });

    ipcMain.handle('audio:test-device', async () => {
      if (!this.audioManager) {
        throw new Error('Audio manager not initialized');
      }
      return await this.audioManager.testDevice();
    });

    ipcMain.handle('audio:shutdown', async () => {
      if (!this.audioManager) {
        return;
      }
      await this.audioManager.shutdown();
      this.audioManager = null;
    });

    // App control
    ipcMain.handle('app:get-version', () => {
      return app.getVersion();
    });

    ipcMain.handle('app:quit', () => {
      app.quit();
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
      if (this.audioManager) {
        await this.audioManager.shutdown();
      }
      if (this.permissionsIPC) {
        this.permissionsIPC.destroy();
      }
    });

    // Handle system sleep/wake
    app.on('will-quit', async (event) => {
      if (this.audioManager) {
        event.preventDefault();
        await this.audioManager.shutdown();
        app.quit();
      }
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