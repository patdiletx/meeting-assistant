/**
 * Minimal Electron Main Process for SYS-001 implementation
 * Basic app structure and build pipeline
 */

import { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, systemPreferences } from 'electron';
import * as path from 'path';
import Store from 'electron-store';

enum AudioStatus {
  INACTIVE = 'inactive',
  ACTIVE = 'active',
  MUTED = 'muted'
}

class OyemeBienApp {
  private mainWindow: BrowserWindow | null = null;
  private tray: Tray | null = null;
  private audioStatus: AudioStatus = AudioStatus.INACTIVE;
  private isQuitting: boolean = false;
  private store!: Store;

  async initialize(): Promise<void> {
    // Initialize storage
    this.store = new Store();

    // Wait for Electron to be ready
    await app.whenReady();

    // Create system tray first
    this.createSystemTray();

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

    // System tray control
    ipcMain.handle('tray:set-status', (_, status: AudioStatus) => {
      this.setAudioStatus(status);
    });

    ipcMain.handle('tray:get-status', () => {
      return this.audioStatus;
    });

    // Settings handlers
    ipcMain.handle('settings:get', (_, key: string) => {
      return this.store.get(key);
    });

    ipcMain.handle('settings:set', (_, key: string, value: any) => {
      this.store.set(key, value);
    });

    ipcMain.handle('settings:get-all', () => {
      return this.store.store;
    });

    ipcMain.handle('settings:clear', () => {
      this.store.clear();
    });

    ipcMain.handle('settings:has', (_, key: string) => {
      return this.store.has(key);
    });

    // Additional audio handlers for onboarding
    ipcMain.handle('audio:get-available-devices', async () => {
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

    ipcMain.handle('audio:request-microphone-permission', async () => {
      try {
        // Request microphone permission
        if (process.platform === 'darwin') {
          const status = systemPreferences.getMediaAccessStatus('microphone');
          if (status === 'not-determined') {
            // This will trigger the permission dialog
            return await systemPreferences.askForMediaAccess('microphone');
          }
          return status === 'granted';
        } else {
          // On Windows/Linux, permission is usually granted by default
          return true;
        }
      } catch (error) {
        console.error('Permission request failed:', error);
        return false;
      }
    });

    ipcMain.handle('audio:start-audio-test', async () => {
      // Simulate starting an audio test
      console.log('Starting audio test...');
      return { success: true };
    });

    ipcMain.handle('audio:get-test-results', async () => {
      // Simulate audio test results with a quality score
      return Math.floor(Math.random() * 20) + 80; // Random score between 80-100
    });
  }

  private setupAppLifecycle(): void {
    // Handle app activation (macOS)
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        this.createMainWindow();
      }
    });

    // Handle all windows closed - don't quit if tray exists
    app.on('window-all-closed', () => {
      // Keep app running in system tray
      if (process.platform !== 'darwin' && !this.tray) {
        app.quit();
      }
    });

    // Handle app quit
    app.on('before-quit', async () => {
      this.isQuitting = true;
      console.log('Application shutting down...');
      if (this.tray) {
        this.tray.destroy();
        this.tray = null;
      }
    });
  }

  private createSystemTray(): void {
    // Create tray icon with a simple microphone icon
    const iconPath = this.getTrayIconPath();
    this.tray = new Tray(iconPath);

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

  private getTrayIconPath(): Electron.NativeImage {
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
          canvas[index] = 0;     // R
          canvas[index + 1] = 0; // G
          canvas[index + 2] = 0; // B
          canvas[index + 3] = 255; // A
        }
      }
    }

    return nativeImage.createFromBuffer(Buffer.from(canvas), {
      width: iconSize,
      height: iconSize
    });
  }

  private updateTrayMenu(): void {
    if (!this.tray) return;

    const contextMenu = Menu.buildFromTemplate([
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
          app.quit();
        }
      }
    ]);

    this.tray.setContextMenu(contextMenu);
  }

  private setAudioStatus(status: AudioStatus): void {
    this.audioStatus = status;
    this.updateTrayIcon();
    this.updateTrayMenu();
    this.sendToRenderer('audio-status-changed', status);
  }

  private updateTrayIcon(): void {
    if (!this.tray) return;

    // Update tooltip
    const statusText = this.audioStatus === AudioStatus.ACTIVE ? 'Active' :
                      this.audioStatus === AudioStatus.MUTED ? 'Muted' : 'Inactive';
    this.tray.setToolTip(`OyemeBien - ${statusText}`);

    // In a full implementation, you would change the icon based on status
    // For now, we'll keep the same icon but update the tooltip
  }

  private toggleMainWindow(): void {
    if (!this.mainWindow) {
      this.createMainWindow();
      return;
    }

    if (this.mainWindow.isVisible()) {
      this.mainWindow.hide();
    } else {
      this.showMainWindow();
    }
  }

  private showMainWindow(): void {
    if (!this.mainWindow) {
      this.createMainWindow();
      return;
    }

    this.mainWindow.show();
    this.mainWindow.focus();

    if (process.platform === 'darwin') {
      app.dock.show();
    }
  }

  private hideMainWindow(): void {
    if (this.mainWindow) {
      this.mainWindow.hide();
    }

    if (process.platform === 'darwin') {
      app.dock.hide();
    }
  }

  private showTrayNotification(message: string): void {
    if (this.tray) {
      this.tray.displayBalloon({
        title: 'OyemeBien',
        content: message
      });
    }
  }

  private showAbout(): void {
    const { dialog } = require('electron');
    dialog.showMessageBox({
      type: 'info',
      title: 'About OyemeBien',
      message: 'OyemeBien Audio Enhancement',
      detail: `Version: ${app.getVersion()}\nReal-time audio enhancement for better communication.`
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