/**
 * Audio Permissions Renderer Helper - SYS-002 Implementation
 * Renderer-side interface for audio permissions in React components
 */

import { IpcRenderer } from 'electron';

// Use the existing ElectronAPI interface from preload
import type { ElectronAPI } from '../preload';

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export enum PermissionStatus {
  GRANTED = 'granted',
  DENIED = 'denied',
  PROMPT = 'prompt',
  UNKNOWN = 'unknown'
}

export interface PermissionResult {
  status: PermissionStatus;
  error?: string;
  requiresUserAction?: boolean;
  message?: string;
}

export interface PermissionRequest {
  description: string;
  purpose: string;
  fallbackOptions?: string[];
}

export class PermissionsRenderer {
  private static instance: PermissionsRenderer | null = null;
  private eventListeners: Map<string, ((...args: any[]) => void)[]> = new Map();

  private constructor() {
    this.setupEventListeners();
  }

  /**
   * Get singleton instance
   */
  static getInstance(): PermissionsRenderer {
    if (!PermissionsRenderer.instance) {
      PermissionsRenderer.instance = new PermissionsRenderer();
    }
    return PermissionsRenderer.instance;
  }

  /**
   * Check current microphone permission status
   */
  async checkPermissionStatus(): Promise<PermissionResult> {
    try {
      return await window.electronAPI.invoke('permissions:check-microphone');
    } catch (error) {
      return {
        status: PermissionStatus.UNKNOWN,
        error: error instanceof Error ? error.message : 'Failed to check permissions',
        requiresUserAction: true
      };
    }
  }

  /**
   * Request microphone permissions
   */
  async requestPermissions(request?: PermissionRequest): Promise<PermissionResult> {
    try {
      return await window.electronAPI.invoke('permissions:request-microphone', request);
    } catch (error) {
      return {
        status: PermissionStatus.DENIED,
        error: error instanceof Error ? error.message : 'Failed to request permissions',
        requiresUserAction: true
      };
    }
  }

  /**
   * Test microphone access with actual audio capture
   */
  async testMicrophoneAccess(durationMs = 1000): Promise<PermissionResult> {
    try {
      return await window.electronAPI.invoke('permissions:test-microphone', durationMs);
    } catch (error) {
      return {
        status: PermissionStatus.UNKNOWN,
        error: error instanceof Error ? error.message : 'Failed to test microphone',
        requiresUserAction: true
      };
    }
  }

  /**
   * Get current cached permission status
   */
  async getCurrentStatus(): Promise<PermissionStatus> {
    try {
      return await window.electronAPI.invoke('permissions:get-status');
    } catch (error) {
      return PermissionStatus.UNKNOWN;
    }
  }

  /**
   * Clear permission cache
   */
  async clearCache(): Promise<void> {
    try {
      await window.electronAPI.invoke('permissions:clear-cache');
    } catch (error) {
      console.error('Failed to clear permission cache:', error);
    }
  }

  /**
   * Show system-level permission instructions
   */
  async showSystemInstructions(): Promise<void> {
    try {
      await window.electronAPI.invoke('permissions:show-system-instructions');
    } catch (error) {
      console.error('Failed to show system instructions:', error);
    }
  }

  /**
   * Show permission dialog
   */
  async showPermissionDialog(request: PermissionRequest): Promise<boolean> {
    try {
      return await window.electronAPI.invoke('permissions:show-dialog', request);
    } catch (error) {
      console.error('Failed to show permission dialog:', error);
      return false;
    }
  }

  /**
   * Add event listener for permission events
   */
  on(event: string, callback: (...args: any[]) => void): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, []);
    }
    this.eventListeners.get(event)!.push(callback);
  }

  /**
   * Remove event listener
   */
  off(event: string, callback: (...args: any[]) => void): void {
    if (this.eventListeners.has(event)) {
      const listeners = this.eventListeners.get(event)!;
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  /**
   * Remove all event listeners
   */
  removeAllListeners(event?: string): void {
    if (event) {
      this.eventListeners.delete(event);
      window.electronAPI.removeAllListeners(`permissions:${event}`);
    } else {
      this.eventListeners.clear();
      // Remove all permission-related listeners
      [
        'status-changed',
        'request-completed',
        'test-started',
        'test-completed',
        'test-failed',
        'check-error',
        'request-error'
      ].forEach(eventName => {
        window.electronAPI.removeAllListeners(`permissions:${eventName}`);
      });
    }
  }

  /**
   * Setup event listeners for IPC events
   */
  private setupEventListeners(): void {
    // Permission status changed
    window.electronAPI.on('permissions:status-changed', (result: PermissionResult) => {
      this.emit('status-changed', result);
    });

    // Permission request completed
    window.electronAPI.on('permissions:request-completed', (result: PermissionResult) => {
      this.emit('request-completed', result);
    });

    // Microphone test events
    window.electronAPI.on('permissions:test-started', () => {
      this.emit('test-started');
    });

    window.electronAPI.on('permissions:test-completed', (result: PermissionResult) => {
      this.emit('test-completed', result);
    });

    window.electronAPI.on('permissions:test-failed', (result: PermissionResult) => {
      this.emit('test-failed', result);
    });

    // Error events
    window.electronAPI.on('permissions:check-error', (error: string) => {
      this.emit('check-error', error);
    });

    window.electronAPI.on('permissions:request-error', (error: string) => {
      this.emit('request-error', error);
    });
  }

  /**
   * Emit event to registered listeners
   */
  private emit(event: string, ...args: any[]): void {
    if (this.eventListeners.has(event)) {
      this.eventListeners.get(event)!.forEach(callback => {
        try {
          callback(...args);
        } catch (error) {
          console.error(`Error in permission event listener for ${event}:`, error);
        }
      });
    }
  }

  /**
   * Destroy the instance and cleanup
   */
  destroy(): void {
    this.removeAllListeners();
    PermissionsRenderer.instance = null;
  }
}

// Export singleton instance for convenience
export const permissionsRenderer = PermissionsRenderer.getInstance();

// React hook for using permissions in components
export function usePermissions() {
  const permissions = PermissionsRenderer.getInstance();

  return {
    checkPermissionStatus: () => permissions.checkPermissionStatus(),
    requestPermissions: (request?: PermissionRequest) => permissions.requestPermissions(request),
    testMicrophoneAccess: (durationMs?: number) => permissions.testMicrophoneAccess(durationMs),
    getCurrentStatus: () => permissions.getCurrentStatus(),
    clearCache: () => permissions.clearCache(),
    showSystemInstructions: () => permissions.showSystemInstructions(),
    showPermissionDialog: (request: PermissionRequest) => permissions.showPermissionDialog(request),
    on: (event: string, callback: (...args: any[]) => void) => permissions.on(event, callback),
    off: (event: string, callback: (...args: any[]) => void) => permissions.off(event, callback)
  };
}