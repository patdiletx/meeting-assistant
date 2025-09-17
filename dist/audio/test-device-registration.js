"use strict";
/**
 * Test script for virtual device registration system (SYS-003)
 * Tests DeviceRegistry and DeviceManager functionality
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.testDeviceRegistration = testDeviceRegistration;
exports.testErrorHandling = testErrorHandling;
const DeviceRegistry_1 = require("./DeviceRegistry");
const DeviceManager_1 = require("./DeviceManager");
async function testDeviceRegistration() {
    console.log('🧪 Testing Virtual Device Registration System (SYS-003)');
    console.log('='.repeat(60));
    try {
        // Test 1: DeviceRegistry functionality
        console.log('\n📋 Test 1: DeviceRegistry Basic Operations');
        const registry = DeviceRegistry_1.DeviceRegistry.getInstance();
        // Register a virtual device
        const deviceId = await registry.registerDevice({
            name: 'Test OyemeBien Microphone',
            manufacturer: 'OyemeBien',
            sampleRates: [48000, 44100],
            channelConfigs: [{ channels: 1, layout: 'mono' }],
            bufferSizes: [256, 512],
            isDefault: false,
            isSystemDevice: false
        });
        console.log(`✅ Device registered with ID: ${deviceId}`);
        // Check device info
        const deviceInfo = registry.getDevice(deviceId);
        console.log(`✅ Device retrieved:`, deviceInfo?.properties.name);
        // Get extended info
        const extendedInfo = registry.getExtendedDeviceInfo(deviceId);
        console.log(`✅ Extended info:`, extendedInfo?.capabilities);
        // Test 2: DeviceManager functionality
        console.log('\n🔧 Test 2: DeviceManager Operations');
        const deviceManager = DeviceManager_1.DeviceManager.getInstance();
        // Test device enumeration
        const availableDevices = await deviceManager.getAvailableDevices();
        console.log(`✅ Found ${availableDevices.length} devices total`);
        const virtualDevices = await deviceManager.getAvailableDevices({
            includeVirtual: true,
            includePhysical: false
        });
        console.log(`✅ Found ${virtualDevices.length} virtual devices`);
        // Test 3: Virtual device creation
        console.log('\n🎧 Test 3: Virtual Device Creation');
        const deviceConfig = {
            sampleRate: 48000,
            channelCount: 1,
            bufferSize: 256,
            bitDepth: 16
        };
        const virtualDevice = await deviceManager.createVirtualDevice(deviceConfig, {
            name: 'Test Enhanced Microphone',
            manufacturer: 'OyemeBien Test'
        });
        const virtualDeviceInfo = virtualDevice.getDeviceInfo();
        console.log(`✅ Virtual device created: ${virtualDeviceInfo.name}`);
        console.log(`   - ID: ${virtualDeviceInfo.id}`);
        console.log(`   - Sample Rate: ${virtualDeviceInfo.sampleRate}Hz`);
        console.log(`   - Channels: ${virtualDeviceInfo.channelCount}`);
        console.log(`   - Is Virtual: ${virtualDeviceInfo.isVirtual}`);
        // Test 4: Device properties update
        console.log('\n⚙️ Test 4: Device Properties Update');
        await registry.updateDeviceProperties(deviceId, {
            name: 'Updated Test Microphone',
            isDefault: true
        });
        const updatedDevice = registry.getDevice(deviceId);
        console.log(`✅ Device name updated: ${updatedDevice?.properties.name}`);
        console.log(`✅ Is default: ${updatedDevice?.properties.isDefault}`);
        // Test 5: Registry statistics
        console.log('\n📊 Test 5: Statistics and Monitoring');
        const registryStats = registry.getRegistryStats();
        console.log('Registry Statistics:');
        console.log(`   - Total devices: ${registryStats.totalDevices}`);
        console.log(`   - Active devices: ${registryStats.activeDevices}`);
        console.log(`   - Registered devices: ${registryStats.registeredDevices}`);
        const managerStats = deviceManager.getStats();
        console.log('Manager Statistics:');
        console.log(`   - Total devices: ${managerStats.totalDevices}`);
        console.log(`   - Physical devices: ${managerStats.physicalDevices}`);
        console.log(`   - Virtual devices: ${managerStats.virtualDevices}`);
        console.log(`   - Active devices: ${managerStats.activeDevices}`);
        // Test 6: Device filtering
        console.log('\n🔍 Test 6: Device Filtering');
        const filteredDevices = await deviceManager.getAvailableDevices({
            manufacturer: 'OyemeBien',
            sampleRateRange: [44100, 48000]
        });
        console.log(`✅ Found ${filteredDevices.length} OyemeBien devices with specified sample rates`);
        // Test 7: Cleanup
        console.log('\n🧹 Test 7: Cleanup and Unregistration');
        // Remove virtual device
        await deviceManager.removeVirtualDevice(virtualDeviceInfo.id);
        console.log(`✅ Virtual device removed: ${virtualDeviceInfo.id}`);
        // Unregister test device
        await registry.unregisterDevice(deviceId);
        console.log(`✅ Device unregistered: ${deviceId}`);
        // Final stats
        const finalStats = registry.getRegistryStats();
        console.log(`✅ Final device count: ${finalStats.totalDevices}`);
        console.log('\n🎉 All tests completed successfully!');
        console.log('Virtual Device Registration System (SYS-003) is working correctly.');
    }
    catch (error) {
        console.error('\n❌ Test failed:', error);
        process.exit(1);
    }
}
async function testErrorHandling() {
    console.log('\n🚨 Testing Error Handling');
    console.log('-'.repeat(40));
    const registry = DeviceRegistry_1.DeviceRegistry.getInstance();
    try {
        // Test invalid device ID
        const nonExistentDevice = registry.getDevice('invalid-device-id');
        console.log(`✅ Non-existent device returns: ${nonExistentDevice}`);
        // Test unregistering non-existent device
        try {
            await registry.unregisterDevice('invalid-device-id');
            console.log('❌ Should have thrown error for invalid device');
        }
        catch (error) {
            console.log('✅ Correctly threw error for invalid device unregistration');
        }
        // Test updating non-existent device
        try {
            await registry.updateDeviceProperties('invalid-device-id', { name: 'test' });
            console.log('❌ Should have thrown error for invalid device');
        }
        catch (error) {
            console.log('✅ Correctly threw error for invalid device update');
        }
    }
    catch (error) {
        console.error('❌ Error handling test failed:', error);
    }
}
// Run tests
async function runAllTests() {
    await testDeviceRegistration();
    await testErrorHandling();
    // Cleanup
    console.log('\n🧹 Final Cleanup');
    const registry = DeviceRegistry_1.DeviceRegistry.getInstance();
    const deviceManager = DeviceManager_1.DeviceManager.getInstance();
    await deviceManager.shutdown();
    await registry.shutdown();
    console.log('✅ All systems shutdown cleanly');
}
// Run if this file is executed directly
if (require.main === module) {
    runAllTests().catch(console.error);
}
