/**
 * Audio Permissions IPC Handler - SYS-002 Implementation
 * IPC communication for audio permissions between main and renderer processes
 */
import { BrowserWindow } from 'electron';
export declare class PermissionsIPC {
    private audioPermissions;
    private mainWindow;
    constructor(mainWindow?: BrowserWindow);
    /**
     * Set the main window reference for dialogs
     */
    setMainWindow(window: BrowserWindow): void;
    /**
     * Setup IPC handlers for audio permissions
     */
    private setupIPCHandlers;
    /**
     * Setup event forwarding from AudioPermissions to renderer
     */
    private setupEventForwarding;
    /**
     * Show native permission dialog
     */
    private showPermissionDialog;
    /**
     * Show system-level permission instructions
     */
    private showSystemPermissionInstructions;
    /**
     * Send message to renderer process
     */
    private sendToRenderer;
    /**
     * Cleanup IPC handlers
     */
    destroy(): void;
}
export default PermissionsIPC;
