"use strict";
/**
 * Simple test for SYS-004 Audio Device Enumeration functionality
 * Quick validation of core enumeration features
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.simpleEnumerationTest = simpleEnumerationTest;
const DeviceManager_1 = require("./DeviceManager");
const DeviceRegistry_1 = require("./DeviceRegistry");
async function simpleEnumerationTest() {
    console.log('=== Simple SYS-004 Device Enumeration Test ===\n');
    const deviceManager = DeviceManager_1.DeviceManager.getInstance();
    const deviceRegistry = DeviceRegistry_1.DeviceRegistry.getInstance();
    try {
        // Test basic device enumeration
        console.log('1. Testing basic device enumeration...');
        const devices = await deviceManager.getAvailableDevices();
        console.log(`✓ Found ${devices.length} total devices`);
        // Test physical device enumeration
        console.log('2. Testing physical device enumeration...');
        const microphones = await deviceManager.getAvailableMicrophones();
        console.log(`✓ Found ${microphones.length} physical microphones`);
        // Test device grouping
        console.log('3. Testing device grouping...');
        const devicesByType = await deviceManager.getDevicesByType();
        console.log(`✓ Physical: ${devicesByType.physical.length}, Virtual: ${devicesByType.virtual.length}`);
        // Test device manager stats
        console.log('4. Testing device statistics...');
        const stats = deviceManager.getStats();
        console.log(`✓ Total devices: ${stats.totalDevices}`);
        console.log(`✓ Active devices: ${stats.activeDevices}`);
        // Test registry functionality
        console.log('5. Testing device registry...');
        const registeredDevices = deviceRegistry.getRegisteredDevices();
        console.log(`✓ Registry has ${registeredDevices.length} devices`);
        const registryStats = deviceRegistry.getRegistryStats();
        console.log(`✓ Registry stats: ${registryStats.totalDevices} total, ${registryStats.activeDevices} active`);
        // Test device filtering
        console.log('6. Testing device filtering...');
        const filteredDevices = deviceRegistry.filterDevices({ isActive: true });
        console.log(`✓ Found ${filteredDevices.length} active devices`);
        const oyemebienDevices = deviceRegistry.filterDevices({ manufacturer: 'OyemeBien' });
        console.log(`✓ Found ${oyemebienDevices.length} OyemeBien devices`);
        console.log('\n=== SYS-004 Device Enumeration Test Passed ===');
        return true;
    }
    catch (error) {
        console.error('Test failed:', error);
        return false;
    }
    finally {
        // Quick shutdown
        try {
            await deviceManager.shutdown();
        }
        catch (error) {
            // Ignore shutdown errors for this test
        }
    }
}
// Run test if script is executed directly
if (require.main === module) {
    simpleEnumerationTest()
        .then((success) => {
        if (success) {
            console.log('All tests passed!');
            process.exit(0);
        }
        else {
            console.error('Tests failed!');
            process.exit(1);
        }
    })
        .catch((error) => {
        console.error('Test execution failed:', error);
        process.exit(1);
    });
}
