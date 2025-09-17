"use strict";
/**
 * Audio Permissions Renderer Helper - SYS-002 Implementation
 * Renderer-side interface for audio permissions in React components
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.permissionsRenderer = exports.PermissionsRenderer = exports.PermissionStatus = void 0;
exports.usePermissions = usePermissions;
var PermissionStatus;
(function (PermissionStatus) {
    PermissionStatus["GRANTED"] = "granted";
    PermissionStatus["DENIED"] = "denied";
    PermissionStatus["PROMPT"] = "prompt";
    PermissionStatus["UNKNOWN"] = "unknown";
})(PermissionStatus || (exports.PermissionStatus = PermissionStatus = {}));
class PermissionsRenderer {
    constructor() {
        this.eventListeners = new Map();
        this.setupEventListeners();
    }
    /**
     * Get singleton instance
     */
    static getInstance() {
        if (!PermissionsRenderer.instance) {
            PermissionsRenderer.instance = new PermissionsRenderer();
        }
        return PermissionsRenderer.instance;
    }
    /**
     * Check current microphone permission status
     */
    async checkPermissionStatus() {
        try {
            return await window.electronAPI.invoke('permissions:check-microphone');
        }
        catch (error) {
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
    async requestPermissions(request) {
        try {
            return await window.electronAPI.invoke('permissions:request-microphone', request);
        }
        catch (error) {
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
    async testMicrophoneAccess(durationMs = 1000) {
        try {
            return await window.electronAPI.invoke('permissions:test-microphone', durationMs);
        }
        catch (error) {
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
    async getCurrentStatus() {
        try {
            return await window.electronAPI.invoke('permissions:get-status');
        }
        catch (error) {
            return PermissionStatus.UNKNOWN;
        }
    }
    /**
     * Clear permission cache
     */
    async clearCache() {
        try {
            await window.electronAPI.invoke('permissions:clear-cache');
        }
        catch (error) {
            console.error('Failed to clear permission cache:', error);
        }
    }
    /**
     * Show system-level permission instructions
     */
    async showSystemInstructions() {
        try {
            await window.electronAPI.invoke('permissions:show-system-instructions');
        }
        catch (error) {
            console.error('Failed to show system instructions:', error);
        }
    }
    /**
     * Show permission dialog
     */
    async showPermissionDialog(request) {
        try {
            return await window.electronAPI.invoke('permissions:show-dialog', request);
        }
        catch (error) {
            console.error('Failed to show permission dialog:', error);
            return false;
        }
    }
    /**
     * Add event listener for permission events
     */
    on(event, callback) {
        if (!this.eventListeners.has(event)) {
            this.eventListeners.set(event, []);
        }
        this.eventListeners.get(event).push(callback);
    }
    /**
     * Remove event listener
     */
    off(event, callback) {
        if (this.eventListeners.has(event)) {
            const listeners = this.eventListeners.get(event);
            const index = listeners.indexOf(callback);
            if (index > -1) {
                listeners.splice(index, 1);
            }
        }
    }
    /**
     * Remove all event listeners
     */
    removeAllListeners(event) {
        if (event) {
            this.eventListeners.delete(event);
            window.electronAPI.removeAllListeners(`permissions:${event}`);
        }
        else {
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
    setupEventListeners() {
        // Permission status changed
        window.electronAPI.on('permissions:status-changed', (result) => {
            this.emit('status-changed', result);
        });
        // Permission request completed
        window.electronAPI.on('permissions:request-completed', (result) => {
            this.emit('request-completed', result);
        });
        // Microphone test events
        window.electronAPI.on('permissions:test-started', () => {
            this.emit('test-started');
        });
        window.electronAPI.on('permissions:test-completed', (result) => {
            this.emit('test-completed', result);
        });
        window.electronAPI.on('permissions:test-failed', (result) => {
            this.emit('test-failed', result);
        });
        // Error events
        window.electronAPI.on('permissions:check-error', (error) => {
            this.emit('check-error', error);
        });
        window.electronAPI.on('permissions:request-error', (error) => {
            this.emit('request-error', error);
        });
    }
    /**
     * Emit event to registered listeners
     */
    emit(event, ...args) {
        if (this.eventListeners.has(event)) {
            this.eventListeners.get(event).forEach(callback => {
                try {
                    callback(...args);
                }
                catch (error) {
                    console.error(`Error in permission event listener for ${event}:`, error);
                }
            });
        }
    }
    /**
     * Destroy the instance and cleanup
     */
    destroy() {
        this.removeAllListeners();
        PermissionsRenderer.instance = null;
    }
}
exports.PermissionsRenderer = PermissionsRenderer;
PermissionsRenderer.instance = null;
// Export singleton instance for convenience
exports.permissionsRenderer = PermissionsRenderer.getInstance();
// React hook for using permissions in components
function usePermissions() {
    const permissions = PermissionsRenderer.getInstance();
    return {
        checkPermissionStatus: () => permissions.checkPermissionStatus(),
        requestPermissions: (request) => permissions.requestPermissions(request),
        testMicrophoneAccess: (durationMs) => permissions.testMicrophoneAccess(durationMs),
        getCurrentStatus: () => permissions.getCurrentStatus(),
        clearCache: () => permissions.clearCache(),
        showSystemInstructions: () => permissions.showSystemInstructions(),
        showPermissionDialog: (request) => permissions.showPermissionDialog(request),
        on: (event, callback) => permissions.on(event, callback),
        off: (event, callback) => permissions.off(event, callback)
    };
}
