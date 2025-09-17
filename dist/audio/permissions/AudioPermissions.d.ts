/**
 * Native Audio Permissions Handler - SYS-002 Implementation
 * Cross-platform microphone permissions management for OyemeBien
 * Implements specifications from AUDIO_PROCESSING.md section 4.2
 */
import { EventEmitter } from 'events';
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
export interface PermissionConfig {
    requestTimeout?: number;
    allowFallback?: boolean;
    showUserPrompt?: boolean;
    retryAttempts?: number;
}
export declare class AudioPermissions extends EventEmitter {
    private static instance;
    private config;
    private currentStatus;
    private lastCheckTime;
    private readonly CACHE_DURATION;
    constructor(config?: PermissionConfig);
    /**
     * Get singleton instance
     */
    static getInstance(config?: PermissionConfig): AudioPermissions;
    /**
     * Check current microphone permission status
     */
    checkPermissionStatus(forceRefresh?: boolean): Promise<PermissionResult>;
    /**
     * Request microphone permissions
     */
    requestPermissions(request?: PermissionRequest): Promise<PermissionResult>;
    /**
     * Test microphone access with actual audio capture
     */
    testMicrophoneAccess(durationMs?: number): Promise<PermissionResult>;
    /**
     * Show user-friendly permission prompt dialog
     */
    showPermissionDialog(request: PermissionRequest): Promise<boolean>;
    /**
     * Check macOS microphone permissions
     */
    private checkMacOSPermissions;
    /**
     * Request macOS microphone permissions
     */
    private requestMacOSPermissions;
    /**
     * Check Windows microphone permissions
     */
    private checkWindowsPermissions;
    /**
     * Request Windows microphone permissions
     */
    private requestWindowsPermissions;
    /**
     * Check Linux microphone permissions
     */
    private checkLinuxPermissions;
    /**
     * Request Linux microphone permissions
     */
    private requestLinuxPermissions;
    /**
     * Check Web API permissions (fallback for all platforms)
     */
    private checkWebAPIPermissions;
    /**
     * Request Web API permissions (fallback for all platforms)
     */
    private requestWebAPIPermissions;
    /**
     * Get current cached permission status
     */
    getCurrentStatus(): PermissionStatus;
    /**
     * Clear permission cache
     */
    clearCache(): void;
    /**
     * Update configuration
     */
    updateConfig(newConfig: Partial<PermissionConfig>): void;
    /**
     * Get current configuration
     */
    getConfig(): PermissionConfig;
}
export declare const audioPermissions: AudioPermissions;
