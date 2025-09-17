/**
 * Audio Permissions Demo - SYS-002 Testing
 * Simple demo for testing audio permissions functionality
 */
export declare class PermissionsDemo {
    private audioPermissions;
    constructor();
    /**
     * Run comprehensive permissions demo
     */
    runDemo(): Promise<void>;
    /**
     * Test permission state changes
     */
    testPermissionStateChanges(): Promise<void>;
    /**
     * Test configuration updates
     */
    testConfigUpdates(): void;
    /**
     * Setup event listeners for demo
     */
    private setupEventListeners;
    /**
     * Format permission result for display
     */
    private formatResult;
    /**
     * Get demo statistics
     */
    getStats(): any;
}
export declare function runPermissionsDemo(): Promise<void>;
export default PermissionsDemo;
