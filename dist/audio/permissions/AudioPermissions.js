"use strict";
/**
 * Native Audio Permissions Handler - SYS-002 Implementation
 * Cross-platform microphone permissions management for OyemeBien
 * Implements specifications from AUDIO_PROCESSING.md section 4.2
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.audioPermissions = exports.AudioPermissions = exports.PermissionStatus = void 0;
const events_1 = require("events");
var PermissionStatus;
(function (PermissionStatus) {
    PermissionStatus["GRANTED"] = "granted";
    PermissionStatus["DENIED"] = "denied";
    PermissionStatus["PROMPT"] = "prompt";
    PermissionStatus["UNKNOWN"] = "unknown";
})(PermissionStatus || (exports.PermissionStatus = PermissionStatus = {}));
class AudioPermissions extends events_1.EventEmitter {
    constructor(config = {}) {
        super();
        this.currentStatus = PermissionStatus.UNKNOWN;
        this.lastCheckTime = 0;
        this.CACHE_DURATION = 5000; // 5 seconds
        this.config = {
            requestTimeout: 10000, // 10 seconds
            allowFallback: true,
            showUserPrompt: true,
            retryAttempts: 3,
            ...config
        };
    }
    /**
     * Get singleton instance
     */
    static getInstance(config) {
        if (!AudioPermissions.instance) {
            AudioPermissions.instance = new AudioPermissions(config);
        }
        return AudioPermissions.instance;
    }
    /**
     * Check current microphone permission status
     */
    async checkPermissionStatus(forceRefresh = false) {
        const now = Date.now();
        // Use cached result if recent and not forcing refresh
        if (!forceRefresh && (now - this.lastCheckTime) < this.CACHE_DURATION && this.currentStatus !== PermissionStatus.UNKNOWN) {
            return {
                status: this.currentStatus,
                message: `Cached permission status: ${this.currentStatus}`
            };
        }
        try {
            let result;
            if (process.platform === 'darwin') {
                result = await this.checkMacOSPermissions();
            }
            else if (process.platform === 'win32') {
                result = await this.checkWindowsPermissions();
            }
            else if (process.platform === 'linux') {
                result = await this.checkLinuxPermissions();
            }
            else {
                result = await this.checkWebAPIPermissions();
            }
            this.currentStatus = result.status;
            this.lastCheckTime = now;
            this.emit('permission-status-checked', result);
            return result;
        }
        catch (error) {
            const result = {
                status: PermissionStatus.UNKNOWN,
                error: error instanceof Error ? error.message : 'Unknown error checking permissions',
                message: 'Failed to check microphone permissions'
            };
            this.emit('permission-check-error', error);
            return result;
        }
    }
    /**
     * Request microphone permissions
     */
    async requestPermissions(request) {
        const defaultRequest = {
            description: 'OyemeBien needs microphone access to enhance your audio quality in real-time.',
            purpose: 'Audio enhancement and noise reduction',
            fallbackOptions: [
                'You can manually grant permissions in System Preferences > Security & Privacy > Microphone',
                'Try running the application as administrator if permission issues persist'
            ]
        };
        const requestInfo = { ...defaultRequest, ...request };
        try {
            let result;
            if (process.platform === 'darwin') {
                result = await this.requestMacOSPermissions(requestInfo);
            }
            else if (process.platform === 'win32') {
                result = await this.requestWindowsPermissions(requestInfo);
            }
            else if (process.platform === 'linux') {
                result = await this.requestLinuxPermissions(requestInfo);
            }
            else {
                result = await this.requestWebAPIPermissions(requestInfo);
            }
            this.currentStatus = result.status;
            this.lastCheckTime = Date.now();
            this.emit('permission-requested', result);
            return result;
        }
        catch (error) {
            const result = {
                status: PermissionStatus.DENIED,
                error: error instanceof Error ? error.message : 'Unknown error requesting permissions',
                requiresUserAction: true,
                message: 'Failed to request microphone permissions'
            };
            this.emit('permission-request-error', error);
            return result;
        }
    }
    /**
     * Test microphone access with actual audio capture
     */
    async testMicrophoneAccess(durationMs = 1000) {
        try {
            this.emit('microphone-test-started');
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    sampleRate: 48000,
                    channelCount: 1,
                    echoCancellation: false,
                    noiseSuppression: false,
                    autoGainControl: false
                },
                video: false
            });
            // Test for specified duration
            await new Promise(resolve => setTimeout(resolve, durationMs));
            // Stop all tracks
            stream.getTracks().forEach(track => track.stop());
            const result = {
                status: PermissionStatus.GRANTED,
                message: 'Microphone access test successful'
            };
            this.currentStatus = PermissionStatus.GRANTED;
            this.lastCheckTime = Date.now();
            this.emit('microphone-test-completed', result);
            return result;
        }
        catch (error) {
            let result;
            if (error instanceof Error) {
                if (error.name === 'NotAllowedError') {
                    result = {
                        status: PermissionStatus.DENIED,
                        error: 'Microphone access denied by user',
                        requiresUserAction: true,
                        message: 'Please grant microphone permissions to use OyemeBien'
                    };
                }
                else if (error.name === 'NotFoundError') {
                    result = {
                        status: PermissionStatus.DENIED,
                        error: 'No microphone found',
                        requiresUserAction: true,
                        message: 'Please connect a microphone and try again'
                    };
                }
                else {
                    result = {
                        status: PermissionStatus.UNKNOWN,
                        error: error.message,
                        requiresUserAction: true,
                        message: 'Unable to test microphone access'
                    };
                }
            }
            else {
                result = {
                    status: PermissionStatus.UNKNOWN,
                    error: 'Unknown error during microphone test',
                    requiresUserAction: true,
                    message: 'Microphone test failed'
                };
            }
            this.emit('microphone-test-failed', result);
            return result;
        }
    }
    /**
     * Show user-friendly permission prompt dialog
     */
    async showPermissionDialog(request) {
        return new Promise((resolve) => {
            this.emit('permission-dialog-requested', {
                description: request.description,
                purpose: request.purpose,
                fallbackOptions: request.fallbackOptions,
                onAccept: () => resolve(true),
                onDecline: () => resolve(false)
            });
        });
    }
    // Platform-specific implementations
    /**
     * Check macOS microphone permissions
     */
    async checkMacOSPermissions() {
        try {
            // Try to access Web API permissions first
            const webResult = await this.checkWebAPIPermissions();
            if (webResult.status === PermissionStatus.GRANTED) {
                return webResult;
            }
            // For Electron on macOS, we need to check system-level permissions
            // This would typically involve native modules or system calls
            // Since we're in TypeScript/Electron context, we'll use getUserMedia as the primary check
            // In a real implementation, you might use:
            // - AVAuthorizationStatus for AVMediaTypeAudio
            // - NSApplication requestAccessToMediaType
            return {
                status: PermissionStatus.PROMPT,
                requiresUserAction: true,
                message: 'Microphone permissions need to be granted in System Preferences'
            };
        }
        catch (error) {
            return {
                status: PermissionStatus.UNKNOWN,
                error: error instanceof Error ? error.message : 'Failed to check macOS permissions',
                requiresUserAction: true
            };
        }
    }
    /**
     * Request macOS microphone permissions
     */
    async requestMacOSPermissions(request) {
        try {
            // First show user dialog if configured
            if (this.config.showUserPrompt) {
                const userAccepted = await this.showPermissionDialog(request);
                if (!userAccepted) {
                    return {
                        status: PermissionStatus.DENIED,
                        message: 'User declined microphone access',
                        requiresUserAction: false
                    };
                }
            }
            // Try to trigger system permission request via getUserMedia
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: true,
                video: false
            });
            // Success - stop the stream and return granted status
            stream.getTracks().forEach(track => track.stop());
            return {
                status: PermissionStatus.GRANTED,
                message: 'macOS microphone permissions granted'
            };
        }
        catch (error) {
            if (error instanceof Error && error.name === 'NotAllowedError') {
                return {
                    status: PermissionStatus.DENIED,
                    error: 'Microphone access denied',
                    requiresUserAction: true,
                    message: 'Please grant microphone access in System Preferences > Security & Privacy > Microphone'
                };
            }
            return {
                status: PermissionStatus.UNKNOWN,
                error: error instanceof Error ? error.message : 'Failed to request macOS permissions',
                requiresUserAction: true
            };
        }
    }
    /**
     * Check Windows microphone permissions
     */
    async checkWindowsPermissions() {
        try {
            // Windows 10/11 has privacy settings for microphone access
            // Check Web API permissions first
            const webResult = await this.checkWebAPIPermissions();
            if (webResult.status === PermissionStatus.GRANTED) {
                return webResult;
            }
            // For Windows-specific checks, we would need to:
            // - Check Windows Privacy settings
            // - Verify app has microphone capability in manifest
            // - Check if microphone is enabled for desktop apps
            return {
                status: PermissionStatus.PROMPT,
                requiresUserAction: true,
                message: 'Microphone permissions may need to be enabled in Windows Privacy settings'
            };
        }
        catch (error) {
            return {
                status: PermissionStatus.UNKNOWN,
                error: error instanceof Error ? error.message : 'Failed to check Windows permissions',
                requiresUserAction: true
            };
        }
    }
    /**
     * Request Windows microphone permissions
     */
    async requestWindowsPermissions(request) {
        try {
            // Show user dialog if configured
            if (this.config.showUserPrompt) {
                const userAccepted = await this.showPermissionDialog(request);
                if (!userAccepted) {
                    return {
                        status: PermissionStatus.DENIED,
                        message: 'User declined microphone access',
                        requiresUserAction: false
                    };
                }
            }
            // Try to trigger permission request via getUserMedia
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: true,
                video: false
            });
            // Success
            stream.getTracks().forEach(track => track.stop());
            return {
                status: PermissionStatus.GRANTED,
                message: 'Windows microphone permissions granted'
            };
        }
        catch (error) {
            if (error instanceof Error && error.name === 'NotAllowedError') {
                return {
                    status: PermissionStatus.DENIED,
                    error: 'Microphone access denied',
                    requiresUserAction: true,
                    message: 'Please enable microphone access in Windows Privacy Settings > Microphone'
                };
            }
            return {
                status: PermissionStatus.UNKNOWN,
                error: error instanceof Error ? error.message : 'Failed to request Windows permissions',
                requiresUserAction: true
            };
        }
    }
    /**
     * Check Linux microphone permissions
     */
    async checkLinuxPermissions() {
        try {
            // Linux permissions are typically handled by:
            // - PulseAudio/ALSA access rights
            // - User group membership (audio group)
            // - Flatpak/Snap permissions if packaged
            const webResult = await this.checkWebAPIPermissions();
            return webResult;
        }
        catch (error) {
            return {
                status: PermissionStatus.UNKNOWN,
                error: error instanceof Error ? error.message : 'Failed to check Linux permissions',
                requiresUserAction: true
            };
        }
    }
    /**
     * Request Linux microphone permissions
     */
    async requestLinuxPermissions(request) {
        try {
            // Show user dialog if configured
            if (this.config.showUserPrompt) {
                const userAccepted = await this.showPermissionDialog(request);
                if (!userAccepted) {
                    return {
                        status: PermissionStatus.DENIED,
                        message: 'User declined microphone access',
                        requiresUserAction: false
                    };
                }
            }
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: true,
                video: false
            });
            stream.getTracks().forEach(track => track.stop());
            return {
                status: PermissionStatus.GRANTED,
                message: 'Linux microphone permissions granted'
            };
        }
        catch (error) {
            return {
                status: PermissionStatus.DENIED,
                error: error instanceof Error ? error.message : 'Failed to request Linux permissions',
                requiresUserAction: true,
                message: 'Please ensure your user is in the audio group and microphone is not muted'
            };
        }
    }
    /**
     * Check Web API permissions (fallback for all platforms)
     */
    async checkWebAPIPermissions() {
        try {
            // Check if MediaDevices API is available
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                return {
                    status: PermissionStatus.UNKNOWN,
                    error: 'MediaDevices API not available',
                    requiresUserAction: true,
                    message: 'Your browser/environment does not support microphone access'
                };
            }
            // Try to check permissions using Permissions API if available
            if ('permissions' in navigator) {
                try {
                    const permission = await navigator.permissions.query({ name: 'microphone' });
                    switch (permission.state) {
                        case 'granted':
                            return { status: PermissionStatus.GRANTED, message: 'Microphone access granted' };
                        case 'denied':
                            return {
                                status: PermissionStatus.DENIED,
                                requiresUserAction: true,
                                message: 'Microphone access denied'
                            };
                        case 'prompt':
                            return {
                                status: PermissionStatus.PROMPT,
                                requiresUserAction: true,
                                message: 'Microphone permission prompt required'
                            };
                        default:
                            return {
                                status: PermissionStatus.UNKNOWN,
                                message: 'Unknown microphone permission state'
                            };
                    }
                }
                catch (permissionError) {
                    // Permissions API might not support microphone on some browsers
                    // Fall through to getUserMedia test
                }
            }
            // Fallback: Try to enumerate devices to check basic access
            const devices = await navigator.mediaDevices.enumerateDevices();
            const audioInputs = devices.filter(device => device.kind === 'audioinput');
            if (audioInputs.length === 0) {
                return {
                    status: PermissionStatus.DENIED,
                    requiresUserAction: true,
                    message: 'No microphone devices found'
                };
            }
            // Check if we have device labels (indicates permission was granted before)
            const hasLabels = audioInputs.some(device => device.label.length > 0);
            if (hasLabels) {
                return {
                    status: PermissionStatus.GRANTED,
                    message: 'Microphone access appears to be granted'
                };
            }
            else {
                return {
                    status: PermissionStatus.PROMPT,
                    requiresUserAction: true,
                    message: 'Microphone permission prompt required'
                };
            }
        }
        catch (error) {
            return {
                status: PermissionStatus.UNKNOWN,
                error: error instanceof Error ? error.message : 'Failed to check Web API permissions',
                requiresUserAction: true
            };
        }
    }
    /**
     * Request Web API permissions (fallback for all platforms)
     */
    async requestWebAPIPermissions(request) {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: true,
                video: false
            });
            stream.getTracks().forEach(track => track.stop());
            return {
                status: PermissionStatus.GRANTED,
                message: 'Microphone permissions granted via Web API'
            };
        }
        catch (error) {
            if (error instanceof Error) {
                switch (error.name) {
                    case 'NotAllowedError':
                        return {
                            status: PermissionStatus.DENIED,
                            error: 'Microphone access denied by user',
                            requiresUserAction: true,
                            message: 'Please allow microphone access when prompted'
                        };
                    case 'NotFoundError':
                        return {
                            status: PermissionStatus.DENIED,
                            error: 'No microphone device found',
                            requiresUserAction: true,
                            message: 'Please connect a microphone and try again'
                        };
                    case 'NotSupportedError':
                        return {
                            status: PermissionStatus.UNKNOWN,
                            error: 'Microphone access not supported',
                            requiresUserAction: true,
                            message: 'Your browser/environment does not support microphone access'
                        };
                    default:
                        return {
                            status: PermissionStatus.UNKNOWN,
                            error: error.message,
                            requiresUserAction: true,
                            message: 'Failed to request microphone permissions'
                        };
                }
            }
            return {
                status: PermissionStatus.UNKNOWN,
                error: 'Unknown error requesting permissions',
                requiresUserAction: true,
                message: 'Failed to request microphone permissions'
            };
        }
    }
    /**
     * Get current cached permission status
     */
    getCurrentStatus() {
        return this.currentStatus;
    }
    /**
     * Clear permission cache
     */
    clearCache() {
        this.currentStatus = PermissionStatus.UNKNOWN;
        this.lastCheckTime = 0;
        this.emit('cache-cleared');
    }
    /**
     * Update configuration
     */
    updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
        this.emit('config-updated', this.config);
    }
    /**
     * Get current configuration
     */
    getConfig() {
        return { ...this.config };
    }
}
exports.AudioPermissions = AudioPermissions;
AudioPermissions.instance = null;
// Export singleton instance for convenience
exports.audioPermissions = AudioPermissions.getInstance();
