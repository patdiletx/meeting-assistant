/**
 * Audio Permissions Renderer Helper - SYS-002 Implementation
 * Renderer-side interface for audio permissions in React components
 */
import type { ElectronAPI } from '../preload';
declare global {
    interface Window {
        electronAPI: ElectronAPI;
    }
}
export declare enum PermissionStatus {
    GRANTED = "granted",
    DENIED = "denied",
    PROMPT = "prompt",
    UNKNOWN = "unknown"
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
export declare class PermissionsRenderer {
    private static instance;
    private eventListeners;
    private constructor();
    /**
     * Get singleton instance
     */
    static getInstance(): PermissionsRenderer;
    /**
     * Check current microphone permission status
     */
    checkPermissionStatus(): Promise<PermissionResult>;
    /**
     * Request microphone permissions
     */
    requestPermissions(request?: PermissionRequest): Promise<PermissionResult>;
    /**
     * Test microphone access with actual audio capture
     */
    testMicrophoneAccess(durationMs?: number): Promise<PermissionResult>;
    /**
     * Get current cached permission status
     */
    getCurrentStatus(): Promise<PermissionStatus>;
    /**
     * Clear permission cache
     */
    clearCache(): Promise<void>;
    /**
     * Show system-level permission instructions
     */
    showSystemInstructions(): Promise<void>;
    /**
     * Show permission dialog
     */
    showPermissionDialog(request: PermissionRequest): Promise<boolean>;
    /**
     * Add event listener for permission events
     */
    on(event: string, callback: (...args: any[]) => void): void;
    /**
     * Remove event listener
     */
    off(event: string, callback: (...args: any[]) => void): void;
    /**
     * Remove all event listeners
     */
    removeAllListeners(event?: string): void;
    /**
     * Setup event listeners for IPC events
     */
    private setupEventListeners;
    /**
     * Emit event to registered listeners
     */
    private emit;
    /**
     * Destroy the instance and cleanup
     */
    destroy(): void;
}
export declare const permissionsRenderer: PermissionsRenderer;
export declare function usePermissions(): {
    checkPermissionStatus: () => Promise<PermissionResult>;
    requestPermissions: (request?: PermissionRequest) => Promise<PermissionResult>;
    testMicrophoneAccess: (durationMs?: number) => Promise<PermissionResult>;
    getCurrentStatus: () => Promise<PermissionStatus>;
    clearCache: () => Promise<void>;
    showSystemInstructions: () => Promise<void>;
    showPermissionDialog: (request: PermissionRequest) => Promise<boolean>;
    on: (event: string, callback: (...args: any[]) => void) => void;
    off: (event: string, callback: (...args: any[]) => void) => void;
};
