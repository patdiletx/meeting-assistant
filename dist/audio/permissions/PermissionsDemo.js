"use strict";
/**
 * Audio Permissions Demo - SYS-002 Testing
 * Simple demo for testing audio permissions functionality
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PermissionsDemo = void 0;
exports.runPermissionsDemo = runPermissionsDemo;
const AudioPermissions_1 = require("./AudioPermissions");
class PermissionsDemo {
    constructor() {
        this.audioPermissions = AudioPermissions_1.AudioPermissions.getInstance();
        this.setupEventListeners();
    }
    /**
     * Run comprehensive permissions demo
     */
    async runDemo() {
        console.log('🎤 Audio Permissions Demo - SYS-002');
        console.log('=====================================');
        try {
            // Step 1: Check initial permission status
            console.log('\n1. Checking initial permission status...');
            const initialStatus = await this.audioPermissions.checkPermissionStatus();
            console.log('Initial status:', this.formatResult(initialStatus));
            // Step 2: Request permissions if needed
            if (initialStatus.status !== AudioPermissions_1.PermissionStatus.GRANTED) {
                console.log('\n2. Requesting microphone permissions...');
                const requestResult = await this.audioPermissions.requestPermissions({
                    description: 'OyemeBien Demo needs microphone access for testing audio permissions.',
                    purpose: 'Testing audio permissions implementation (SYS-002)',
                    fallbackOptions: [
                        'Check system audio settings',
                        'Ensure microphone is connected and working',
                        'Grant permissions in your system privacy settings'
                    ]
                });
                console.log('Request result:', this.formatResult(requestResult));
                if (requestResult.status !== AudioPermissions_1.PermissionStatus.GRANTED) {
                    console.log('❌ Permission request failed or was denied');
                    return;
                }
            }
            // Step 3: Test microphone access
            console.log('\n3. Testing microphone access...');
            const testResult = await this.audioPermissions.testMicrophoneAccess(2000);
            console.log('Test result:', this.formatResult(testResult));
            if (testResult.status === AudioPermissions_1.PermissionStatus.GRANTED) {
                console.log('✅ Microphone access test successful!');
            }
            else {
                console.log('❌ Microphone access test failed');
            }
            // Step 4: Check final status
            console.log('\n4. Checking final permission status...');
            const finalStatus = await this.audioPermissions.checkPermissionStatus();
            console.log('Final status:', this.formatResult(finalStatus));
            // Step 5: Show platform-specific information
            console.log('\n5. Platform information:');
            console.log(`Platform: ${process.platform}`);
            console.log(`Current status: ${this.audioPermissions.getCurrentStatus()}`);
            console.log('\n🎉 Demo completed successfully!');
        }
        catch (error) {
            console.error('❌ Demo failed:', error);
        }
    }
    /**
     * Test permission state changes
     */
    async testPermissionStateChanges() {
        console.log('\n🔄 Testing permission state changes...');
        try {
            // Clear cache to force fresh check
            this.audioPermissions.clearCache();
            console.log('Cleared permission cache');
            // Check status multiple times
            for (let i = 1; i <= 3; i++) {
                console.log(`\nCheck ${i}:`);
                const result = await this.audioPermissions.checkPermissionStatus();
                console.log(`Status: ${result.status}, Message: ${result.message}`);
                // Wait between checks
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        }
        catch (error) {
            console.error('❌ State change test failed:', error);
        }
    }
    /**
     * Test configuration updates
     */
    testConfigUpdates() {
        console.log('\n⚙️ Testing configuration updates...');
        const originalConfig = this.audioPermissions.getConfig();
        console.log('Original config:', originalConfig);
        // Update configuration
        this.audioPermissions.updateConfig({
            requestTimeout: 20000,
            retryAttempts: 5,
            showUserPrompt: false
        });
        const updatedConfig = this.audioPermissions.getConfig();
        console.log('Updated config:', updatedConfig);
        // Restore original configuration
        this.audioPermissions.updateConfig(originalConfig);
        console.log('Restored original configuration');
    }
    /**
     * Setup event listeners for demo
     */
    setupEventListeners() {
        this.audioPermissions.on('permission-status-checked', (result) => {
            console.log('📡 Event: Permission status checked:', this.formatResult(result));
        });
        this.audioPermissions.on('permission-requested', (result) => {
            console.log('📡 Event: Permission requested:', this.formatResult(result));
        });
        this.audioPermissions.on('microphone-test-started', () => {
            console.log('📡 Event: Microphone test started');
        });
        this.audioPermissions.on('microphone-test-completed', (result) => {
            console.log('📡 Event: Microphone test completed:', this.formatResult(result));
        });
        this.audioPermissions.on('microphone-test-failed', (result) => {
            console.log('📡 Event: Microphone test failed:', this.formatResult(result));
        });
        this.audioPermissions.on('permission-check-error', (error) => {
            console.log('📡 Event: Permission check error:', error.message);
        });
        this.audioPermissions.on('permission-request-error', (error) => {
            console.log('📡 Event: Permission request error:', error.message);
        });
        this.audioPermissions.on('cache-cleared', () => {
            console.log('📡 Event: Permission cache cleared');
        });
        this.audioPermissions.on('config-updated', (config) => {
            console.log('📡 Event: Configuration updated:', config);
        });
    }
    /**
     * Format permission result for display
     */
    formatResult(result) {
        let output = `Status: ${result.status}`;
        if (result.message) {
            output += `, Message: ${result.message}`;
        }
        if (result.error) {
            output += `, Error: ${result.error}`;
        }
        if (result.requiresUserAction) {
            output += `, Requires user action: Yes`;
        }
        return output;
    }
    /**
     * Get demo statistics
     */
    getStats() {
        return {
            currentStatus: this.audioPermissions.getCurrentStatus(),
            config: this.audioPermissions.getConfig(),
            platform: process.platform,
            demoVersion: '1.0.0'
        };
    }
}
exports.PermissionsDemo = PermissionsDemo;
// Export demo runner function
async function runPermissionsDemo() {
    const demo = new PermissionsDemo();
    console.log('Starting Audio Permissions Demo...');
    // Run main demo
    await demo.runDemo();
    // Test state changes
    await demo.testPermissionStateChanges();
    // Test configuration
    demo.testConfigUpdates();
    // Show final stats
    console.log('\n📊 Final Demo Stats:');
    console.log(JSON.stringify(demo.getStats(), null, 2));
}
// Export for direct usage
exports.default = PermissionsDemo;
