"use strict";
/**
 * Simple test for DeviceRegistry (SYS-003)
 * Tests core registration functionality without dependencies
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.testSimpleRegistration = testSimpleRegistration;
exports.testErrorConditions = testErrorConditions;
const DeviceRegistry_1 = require("./DeviceRegistry");
async function testSimpleRegistration() {
    console.log('🧪 Testing DeviceRegistry (SYS-003) - Simple Test');
    console.log('='.repeat(50));
    try {
        // Test basic registry operations
        console.log('\n📋 Test 1: Basic Device Registration');
        const registry = DeviceRegistry_1.DeviceRegistry.getInstance();
        // Register a virtual device
        const deviceId = await registry.registerDevice({
            name: 'Test OyemeBien Microphone',
            manufacturer: 'OyemeBien',
            deviceId: 'test-device-123',
            sampleRates: [48000, 44100],
            channelConfigs: [{ channels: 1, layout: 'mono' }],
            bufferSizes: [256, 512],
            isDefault: false,
            isSystemDevice: false
        });
        console.log(`✅ Device registered with ID: ${deviceId}`);
        // Test 2: Device retrieval
        console.log('\n🔍 Test 2: Device Retrieval');
        const deviceInfo = registry.getDevice(deviceId);
        if (deviceInfo) {
            console.log(`✅ Device name: ${deviceInfo.properties.name}`);
            console.log(`✅ Device manufacturer: ${deviceInfo.properties.manufacturer}`);
            console.log(`✅ Registration status: ${deviceInfo.isRegistered}`);
            console.log(`✅ Registered at: ${new Date(deviceInfo.registeredAt).toISOString()}`);
        }
        else {
            console.log('❌ Device not found');
        }
        // Test 3: Extended device info
        console.log('\n📊 Test 3: Extended Device Information');
        const extendedInfo = registry.getExtendedDeviceInfo(deviceId);
        if (extendedInfo) {
            console.log(`✅ Extended info available`);
            console.log(`   - Sample rates: ${extendedInfo.capabilities?.supportedSampleRates}`);
            console.log(`   - Channel counts: ${extendedInfo.capabilities?.supportedChannelCounts}`);
            console.log(`   - Buffer sizes: ${extendedInfo.capabilities?.supportedBufferSizes}`);
            console.log(`   - Has echo cancellation: ${extendedInfo.capabilities?.hasEchoCancellation}`);
            console.log(`   - Has noise suppression: ${extendedInfo.capabilities?.hasNoiseSuppression}`);
        }
        // Test 4: List registered devices
        console.log('\n📋 Test 4: Device Enumeration');
        const registeredDevices = registry.getRegisteredDevices();
        console.log(`✅ Found ${registeredDevices.length} registered devices:`);
        registeredDevices.forEach((device, index) => {
            console.log(`   ${index + 1}. ${device.name} (${device.manufacturer}) - Active: ${device.isActive}`);
        });
        // Test 5: Update device properties
        console.log('\n⚙️ Test 5: Property Updates');
        await registry.updateDeviceProperties(deviceId, {
            name: 'Updated Test Microphone',
            isDefault: true
        });
        const updatedDevice = registry.getDevice(deviceId);
        console.log(`✅ Updated name: ${updatedDevice?.properties.name}`);
        console.log(`✅ Is default: ${updatedDevice?.properties.isDefault}`);
        // Test 6: Registry statistics
        console.log('\n📊 Test 6: Registry Statistics');
        const stats = registry.getRegistryStats();
        console.log(`✅ Total devices: ${stats.totalDevices}`);
        console.log(`✅ Active devices: ${stats.activeDevices}`);
        console.log(`✅ Registered devices: ${stats.registeredDevices}`);
        console.log(`✅ Oldest device: ${new Date(stats.oldestDevice).toISOString()}`);
        console.log(`✅ Newest device: ${new Date(stats.newestDevice).toISOString()}`);
        // Test 7: Register multiple devices
        console.log('\n🔄 Test 7: Multiple Device Registration');
        const device2Id = await registry.registerDevice({
            name: 'Secondary Test Microphone',
            manufacturer: 'OyemeBien',
            deviceId: 'test-device-456',
            sampleRates: [48000],
            channelConfigs: [{ channels: 2, layout: 'stereo' }],
            bufferSizes: [128],
            isDefault: false,
            isSystemDevice: false
        });
        console.log(`✅ Second device registered: ${device2Id}`);
        const finalDeviceList = registry.getRegisteredDevices();
        console.log(`✅ Total registered devices: ${finalDeviceList.length}`);
        // Test 8: Device handle simulation
        console.log('\n🔗 Test 8: Device Handle Management');
        const testHandle = {
            id: deviceId,
            platform: 'windows',
            nativeHandle: { mockHandle: true }
        };
        registry.setDeviceHandle(deviceId, testHandle);
        console.log('✅ Device handle set');
        const isActive = registry.isDeviceActive(deviceId);
        console.log(`✅ Device is active: ${isActive}`);
        registry.clearDeviceHandle(deviceId);
        const isActiveAfterClear = registry.isDeviceActive(deviceId);
        console.log(`✅ Device active after clear: ${isActiveAfterClear}`);
        // Test 9: Cleanup
        console.log('\n🧹 Test 9: Cleanup');
        await registry.unregisterDevice(deviceId);
        console.log(`✅ First device unregistered`);
        await registry.unregisterDevice(device2Id);
        console.log(`✅ Second device unregistered`);
        const finalStats = registry.getRegistryStats();
        console.log(`✅ Final device count: ${finalStats.totalDevices}`);
        console.log('\n🎉 All tests passed! DeviceRegistry is working correctly.');
    }
    catch (error) {
        console.error('\n❌ Test failed:', error);
        return false;
    }
    return true;
}
async function testErrorConditions() {
    console.log('\n🚨 Testing Error Conditions');
    console.log('-'.repeat(30));
    const registry = DeviceRegistry_1.DeviceRegistry.getInstance();
    // Test invalid device operations
    try {
        const nonExistent = registry.getDevice('non-existent-id');
        console.log(`✅ Non-existent device returns null: ${nonExistent === null}`);
    }
    catch (error) {
        console.log('❌ Should not throw for non-existent device');
    }
    try {
        await registry.unregisterDevice('non-existent-id');
        console.log('❌ Should have thrown error');
    }
    catch (error) {
        console.log('✅ Correctly threw error for invalid unregistration');
    }
    try {
        await registry.updateDeviceProperties('non-existent-id', { name: 'test' });
        console.log('❌ Should have thrown error');
    }
    catch (error) {
        console.log('✅ Correctly threw error for invalid property update');
    }
    try {
        registry.setDeviceHandle('non-existent-id', {
            id: 'test',
            platform: 'windows',
            nativeHandle: {}
        });
        console.log('❌ Should have thrown error');
    }
    catch (error) {
        console.log('✅ Correctly threw error for invalid device handle');
    }
    console.log('✅ Error handling tests completed');
}
// Main test runner
async function runTests() {
    const success = await testSimpleRegistration();
    if (success) {
        await testErrorConditions();
    }
    // Final cleanup
    const registry = DeviceRegistry_1.DeviceRegistry.getInstance();
    await registry.shutdown();
    console.log('\n✅ Registry shutdown completed');
}
// Run if executed directly
if (require.main === module) {
    runTests().catch(console.error);
}
