/**
 * Test version of main.ts for communication testing
 */

import { app, BrowserWindow, ipcMain } from 'electron';
import * as path from 'path';
import Store from 'electron-store';

class TestApp {
  private mainWindow: BrowserWindow | null = null;
  private store!: Store;

  async initialize(): Promise<void> {
    this.store = new Store();
    await app.whenReady();
    this.createMainWindow();
    this.setupIPC();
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
      title: 'OyemeBien - Test Mode',
      show: false
    });

    if (process.env.NODE_ENV === 'development') {
      this.mainWindow.loadURL('http://localhost:8080');
      this.mainWindow.webContents.openDevTools();
    } else {
      this.mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
    }

    this.mainWindow.once('ready-to-show', () => {
      this.mainWindow?.show();
    });

    this.mainWindow.on('closed', () => {
      this.mainWindow = null;
    });
  }

  private setupIPC(): void {
    // Basic test handlers
    ipcMain.handle('app:get-version', () => {
      return app.getVersion();
    });

    ipcMain.handle('test:ping', () => {
      console.log('Received ping from renderer');
      return 'pong';
    });

    // Simple audio handlers for testing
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
        cpuUsage: Math.random() * 10,
        memoryUsage: Math.random() * 100,
        latency: Math.random() * 20,
        isStreaming: false
      };
    });

    // Settings handlers
    ipcMain.handle('settings:get', (_, key: string) => {
      return this.store.get(key);
    });

    ipcMain.handle('settings:set', (_, key: string, value: any) => {
      this.store.set(key, value);
    });

    ipcMain.handle('settings:has', (_, key: string) => {
      return this.store.has(key);
    });
  }

  private setupAppLifecycle(): void {
    app.on('window-all-closed', () => {
      if (process.platform !== 'darwin') {
        app.quit();
      }
    });

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        this.createMainWindow();
      }
    });
  }
}

const testApp = new TestApp();
testApp.initialize().catch((error) => {
  console.error('Failed to initialize test app:', error);
  app.quit();
});