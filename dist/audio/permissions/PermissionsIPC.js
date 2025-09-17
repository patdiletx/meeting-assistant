"use strict";
/**
 * Audio Permissions IPC Handler - SYS-002 Implementation
 * IPC communication for audio permissions between main and renderer processes
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PermissionsIPC = void 0;
const electron_1 = require("electron");
const AudioPermissions_1 = require("./AudioPermissions");
class PermissionsIPC {
    constructor(mainWindow) {
        this.mainWindow = null;
        this.mainWindow = mainWindow || null;
        this.audioPermissions = AudioPermissions_1.AudioPermissions.getInstance({
            requestTimeout: 15000,
            allowFallback: true,
            showUserPrompt: true,
            retryAttempts: 3
        });
        this.setupIPCHandlers();
        this.setupEventForwarding();
    }
    /**
     * Set the main window reference for dialogs
     */
    setMainWindow(window) {
        this.mainWindow = window;
    }
    /**
     * Setup IPC handlers for audio permissions
     */
    setupIPCHandlers() {
        // Check permission status
        electron_1.ipcMain.handle('permissions:check-microphone', async () => {
            try {
                return await this.audioPermissions.checkPermissionStatus();
            }
            catch (error) {
                return {
                    status: AudioPermissions_1.PermissionStatus.UNKNOWN,
                    error: error instanceof Error ? error.message : 'Failed to check permissions',
                    requiresUserAction: true
                };
            }
        });
        // Request microphone permissions
        electron_1.ipcMain.handle('permissions:request-microphone', async (event, request) => {
            try {
                return await this.audioPermissions.requestPermissions(request);
            }
            catch (error) {
                return {
                    status: AudioPermissions_1.PermissionStatus.DENIED,
                    error: error instanceof Error ? error.message : 'Failed to request permissions',
                    requiresUserAction: true
                };
            }
        });
        // Test microphone access
        electron_1.ipcMain.handle('permissions:test-microphone', async (event, durationMs = 1000) => {
            try {
                return await this.audioPermissions.testMicrophoneAccess(durationMs);
            }
            catch (error) {
                return {
                    status: AudioPermissions_1.PermissionStatus.UNKNOWN,
                    error: error instanceof Error ? error.message : 'Failed to test microphone',
                    requiresUserAction: true
                };
            }
        });
        // Get current permission status (cached)
        electron_1.ipcMain.handle('permissions:get-status', () => {
            return this.audioPermissions.getCurrentStatus();
        });
        // Clear permission cache
        electron_1.ipcMain.handle('permissions:clear-cache', () => {
            this.audioPermissions.clearCache();
        });
        // Show system-level permission instructions
        electron_1.ipcMain.handle('permissions:show-system-instructions', async () => {
            await this.showSystemPermissionInstructions();
        });
        // Show permission dialog
        electron_1.ipcMain.handle('permissions:show-dialog', async (event, request) => {
            return await this.showPermissionDialog(request);
        });
    }
    /**
     * Setup event forwarding from AudioPermissions to renderer
     */
    setupEventForwarding() {
        // Forward permission events to renderer
        this.audioPermissions.on('permission-status-checked', (result) => {
            this.sendToRenderer('permissions:status-changed', result);
        });
        this.audioPermissions.on('permission-requested', (result) => {
            this.sendToRenderer('permissions:request-completed', result);
        });
        this.audioPermissions.on('microphone-test-started', () => {
            this.sendToRenderer('permissions:test-started');
        });
        this.audioPermissions.on('microphone-test-completed', (result) => {
            this.sendToRenderer('permissions:test-completed', result);
        });
        this.audioPermissions.on('microphone-test-failed', (result) => {
            this.sendToRenderer('permissions:test-failed', result);
        });
        this.audioPermissions.on('permission-check-error', (error) => {
            this.sendToRenderer('permissions:check-error', error.message);
        });
        this.audioPermissions.on('permission-request-error', (error) => {
            this.sendToRenderer('permissions:request-error', error.message);
        });
        // Handle permission dialog requests
        this.audioPermissions.on('permission-dialog-requested', async (dialogData) => {
            const userAccepted = await this.showPermissionDialog({
                description: dialogData.description,
                purpose: dialogData.purpose,
                fallbackOptions: dialogData.fallbackOptions
            });
            if (dialogData.onAccept && userAccepted) {
                dialogData.onAccept();
            }
            else if (dialogData.onDecline && !userAccepted) {
                dialogData.onDecline();
            }
        });
    }
    /**
     * Show native permission dialog
     */
    async showPermissionDialog(request) {
        if (!this.mainWindow) {
            console.warn('No main window available for permission dialog');
            return false;
        }
        try {
            const result = await electron_1.dialog.showMessageBox(this.mainWindow, {
                type: 'question',
                title: 'Microphone Access Required',
                message: request.description,
                detail: `${request.purpose}\n\nOyemeBien needs microphone access to provide real-time audio enhancement features.`,
                buttons: ['Allow', 'Deny'],
                defaultId: 0,
                cancelId: 1,
                noLink: true
            });
            return result.response === 0; // 0 = Allow, 1 = Deny
        }
        catch (error) {
            console.error('Error showing permission dialog:', error);
            return false;
        }
    }
    /**
     * Show system-level permission instructions
     */
    async showSystemPermissionInstructions() {
        if (!this.mainWindow) {
            console.warn('No main window available for system instructions dialog');
            return;
        }
        const platform = process.platform;
        let instructions;
        let title;
        switch (platform) {
            case 'darwin':
                title = 'macOS Microphone Permissions';
                instructions = `To enable microphone access for OyemeBien:

1. Open System Preferences (or System Settings on macOS 13+)
2. Go to Security & Privacy → Privacy
3. Select "Microphone" from the left sidebar
4. Find "OyemeBien" in the list and check the box next to it
5. If OyemeBien is not listed, click the "+" button to add it
6. Restart OyemeBien after granting permissions

Note: You may need to unlock the settings by clicking the lock icon and entering your password.`;
                break;
            case 'win32':
                title = 'Windows Microphone Permissions';
                instructions = `To enable microphone access for OyemeBien:

1. Open Windows Settings (Windows key + I)
2. Go to Privacy & security → Privacy → Microphone
3. Make sure "Microphone access" is turned On
4. Scroll down and make sure "Let desktop apps access your microphone" is turned On
5. Find OyemeBien in the list and ensure it's enabled
6. Restart OyemeBien after changing permissions

Alternative method:
- Right-click the speaker icon in the system tray
- Select "Open Sound settings"
- Go to "Sound Control Panel" → "Recording" tab
- Ensure your microphone is enabled and not muted`;
                break;
            case 'linux':
                title = 'Linux Microphone Permissions';
                instructions = `To enable microphone access for OyemeBien:

1. Ensure your user is in the 'audio' group:
   sudo usermod -a -G audio $USER

2. Check if your microphone is detected:
   arecord -l

3. For PulseAudio systems:
   - Run 'pavucontrol' to open PulseAudio Volume Control
   - Go to the "Input Devices" tab
   - Ensure your microphone is not muted and volume is up

4. For systems using Flatpak/Snap:
   - Grant microphone permissions to the OyemeBien package
   - Use your package manager's permission settings

5. Log out and log back in (or restart) after making changes`;
                break;
            default:
                title = 'Microphone Permissions';
                instructions = `Please check your system settings to ensure microphone access is enabled for OyemeBien.

You may need to:
- Enable microphone permissions in your privacy settings
- Ensure your microphone device is connected and working
- Check that no other applications are blocking microphone access
- Restart the application after granting permissions`;
                break;
        }
        try {
            await electron_1.dialog.showMessageBox(this.mainWindow, {
                type: 'info',
                title: title,
                message: 'Microphone Permission Instructions',
                detail: instructions,
                buttons: ['OK'],
                defaultId: 0,
                noLink: true
            });
        }
        catch (error) {
            console.error('Error showing system instructions dialog:', error);
        }
    }
    /**
     * Send message to renderer process
     */
    sendToRenderer(channel, data) {
        if (this.mainWindow && !this.mainWindow.isDestroyed()) {
            this.mainWindow.webContents.send(channel, data);
        }
    }
    /**
     * Cleanup IPC handlers
     */
    destroy() {
        // Remove IPC handlers
        electron_1.ipcMain.removeHandler('permissions:check-microphone');
        electron_1.ipcMain.removeHandler('permissions:request-microphone');
        electron_1.ipcMain.removeHandler('permissions:test-microphone');
        electron_1.ipcMain.removeHandler('permissions:get-status');
        electron_1.ipcMain.removeHandler('permissions:clear-cache');
        electron_1.ipcMain.removeHandler('permissions:show-system-instructions');
        electron_1.ipcMain.removeHandler('permissions:show-dialog');
        // Remove all listeners from audio permissions
        this.audioPermissions.removeAllListeners();
    }
}
exports.PermissionsIPC = PermissionsIPC;
exports.default = PermissionsIPC;
