"use strict";
/**
 * Simple permissions test script - SYS-002 Testing
 * Tests permissions functionality in isolation
 */
Object.defineProperty(exports, "__esModule", { value: true });
const AudioPermissions_1 = require("./AudioPermissions");
async function testPermissions() {
    console.log('🎤 Testing Audio Permissions (SYS-002)');
    console.log('====================================');
    try {
        const permissions = AudioPermissions_1.AudioPermissions.getInstance();
        // Test 1: Check initial status
        console.log('\n1. Checking permission status...');
        const status = await permissions.checkPermissionStatus();
        console.log('Status:', status.status);
        console.log('Message:', status.message);
        // Test 2: Show platform info
        console.log('\n2. Platform information:');
        console.log('Platform:', process.platform);
        console.log('Config:', permissions.getConfig());
        // Test 3: Request permissions if needed
        if (status.status !== AudioPermissions_1.PermissionStatus.GRANTED) {
            console.log('\n3. Requesting permissions...');
            const result = await permissions.requestPermissions({
                description: 'Test microphone access for SYS-002',
                purpose: 'Testing permissions implementation'
            });
            console.log('Request result:', result.status);
        }
        // Test 4: Clear cache
        console.log('\n4. Clearing cache...');
        permissions.clearCache();
        console.log('Cache cleared');
        console.log('\n✅ Permissions test completed');
    }
    catch (error) {
        console.error('❌ Test failed:', error);
    }
}
// Run the test
testPermissions().catch(console.error);
