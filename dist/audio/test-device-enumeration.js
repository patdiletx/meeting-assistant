"use strict";
/**
 * Test script for SYS-004 Audio Device Enumeration functionality
 * Tests both physical and virtual device enumeration and selection
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.testDeviceEnumeration = testDeviceEnumeration;
const DeviceManager_1 = require("./DeviceManager");
const DeviceRegistry_1 = require("./DeviceRegistry");
async function testDeviceEnumeration() {
    console.log('=== Testing SYS-004 Audio Device Enumeration ===\n');
    const deviceManager = DeviceManager_1.DeviceManager.getInstance();
    const deviceRegistry = DeviceRegistry_1.DeviceRegistry.getInstance();
    try {
        // Test 1: Get all available devices
        console.log('Test 1: Getting all available devices...');
        const allDevices = await deviceManager.getAvailableDevices();
        console.log(`Found ${allDevices.length} devices:`);
        allDevices.forEach(device => {
            console.log(`  - ${device.name} (${device.manufacturer}) [${device.isVirtual ? 'Virtual' : 'Physical'}]`);
            console.log(`    ID: ${device.id}`);
            console.log(`    Sample Rate: ${device.sampleRate}Hz, Channels: ${device.channelCount}`);
            console.log(`    Active: ${device.isActive ? 'Yes' : 'No'}`);
            console.log();
        });
        // Test 2: Get only physical microphones
        console.log('Test 2: Getting physical microphones only...');
        const microphones = await deviceManager.getAvailableMicrophones();
        console.log(`Found ${microphones.length} physical microphones:`);
        microphones.forEach(mic => {
            console.log(`  - ${mic.name} (${mic.manufacturer})`);
            console.log(`    Sample Rate: ${mic.sampleRate}Hz, Channels: ${mic.channelCount}`);
        });
        console.log();
        // Test 3: Get devices grouped by type
        console.log('Test 3: Getting devices grouped by type...');
        const devicesByType = await deviceManager.getDevicesByType();
        console.log(`Physical devices: ${devicesByType.physical.length}`);
        console.log(`Virtual devices: ${devicesByType.virtual.length}`);
        console.log();
        // Test 4: Test device filtering
        console.log('Test 4: Testing device filtering...');
        const filteredDevices = await deviceManager.getAvailableDevices({
            includePhysical: true,
            includeVirtual: true,
            manufacturer: 'OyemeBien'
        });
        console.log(`Found ${filteredDevices.length} OyemeBien devices`);
        console.log();
        // Test 5: Create a virtual device and test enumeration
        console.log('Test 5: Creating virtual device and testing enumeration...');
        const virtualDevice = await deviceManager.createVirtualDevice({
            sampleRate: 48000,
            channelCount: 1,
            bufferSize: 256,
            bitDepth: 16
        }, {
            name: 'Test Virtual Microphone',
            manufacturer: 'OyemeBien'
        });
        // Re-enumerate to see the new virtual device
        const devicesAfterCreation = await deviceManager.getAvailableDevices();
        console.log(`Devices after creating virtual device: ${devicesAfterCreation.length}`);
        const testVirtualDevice = devicesAfterCreation.find(d => d.name === 'Test Virtual Microphone');
        if (testVirtualDevice) {
            console.log(`✓ Virtual device found: ${testVirtualDevice.name}`);
            console.log(`  ID: ${testVirtualDevice.id}`);
            console.log(`  Virtual: ${testVirtualDevice.isVirtual}`);
            console.log(`  Active: ${testVirtualDevice.isActive}`);
            // Test device selection
            console.log('\nTesting device selection...');
            const selectedDevice = await deviceRegistry.selectDevice(testVirtualDevice.id);
            console.log(`✓ Device selected: ${selectedDevice.properties.name}`);
            // Test extended device info
            console.log('\nTesting extended device info...');
            const extendedInfo = await deviceManager.getExtendedDeviceInfo(testVirtualDevice.id);
            if (extendedInfo) {
                console.log(`✓ Extended info retrieved:`);
                console.log(`  Capabilities: ${JSON.stringify(extendedInfo.capabilities, null, 2)}`);
                console.log(`  Group ID: ${extendedInfo.groupId}`);
                console.log(`  Is Default: ${extendedInfo.isDefault}`);
            }
        }
        else {
            console.log('✗ Virtual device not found in enumeration');
        }
        // Test 6: Test device capabilities and connectivity
        console.log('\nTest 6: Testing device connectivity...');
        if (testVirtualDevice) {
            const testResult = await deviceManager.testDevice(testVirtualDevice.id);
            console.log(`Device test results:`);
            console.log(`  Connected: ${testResult.isConnected}`);
            console.log(`  Can Capture: ${testResult.canCapture}`);
            console.log(`  Latency: ${testResult.latency}ms`);
            console.log(`  Quality: ${testResult.quality}`);
        }
        // Test 7: Registry filtering
        console.log('\nTest 7: Testing registry device filtering...');
        const activeDevices = deviceRegistry.filterDevices({ isActive: true });
        console.log(`Active devices in registry: ${activeDevices.length}`);
        const oyemebienDevices = deviceRegistry.filterDevices({ manufacturer: 'OyemeBien' });
        console.log(`OyemeBien devices in registry: ${oyemebienDevices.length}`);
        // Test 8: Get device statistics
        console.log('\nTest 8: Device manager statistics...');
        const stats = deviceManager.getStats();
        console.log(`Statistics:`);
        console.log(`  Total devices: ${stats.totalDevices}`);
        console.log(`  Physical devices: ${stats.physicalDevices}`);
        console.log(`  Virtual devices: ${stats.virtualDevices}`);
        console.log(`  Active devices: ${stats.activeDevices}`);
        // Test 9: Get current input device
        console.log('\nTest 9: Getting current input device...');
        const currentDevice = await deviceManager.getCurrentInputDevice();
        if (currentDevice) {
            console.log(`Current input device: ${currentDevice.name}`);
        }
        else {
            console.log('No current input device detected');
        }
        // Cleanup
        console.log('\nCleaning up test virtual device...');
        if (testVirtualDevice) {
            await deviceManager.removeVirtualDevice(testVirtualDevice.id);
            console.log('✓ Virtual device removed');
        }
        console.log('\n=== SYS-004 Device Enumeration Tests Completed Successfully ===');
    }
    catch (error) {
        console.error('Test failed:', error);
        throw error;
    }
    finally {
        // Shutdown device manager
        await deviceManager.shutdown();
    }
}
// Helper function to display device info in a formatted way
function displayDeviceInfo(device, prefix = '') {
    console.log(`${prefix}${device.name}`);
    console.log(`${prefix}  ID: ${device.id}`);
    console.log(`${prefix}  Manufacturer: ${device.manufacturer}`);
    console.log(`${prefix}  Type: ${device.isVirtual ? 'Virtual' : 'Physical'}`);
    console.log(`${prefix}  Sample Rate: ${device.sampleRate}Hz`);
    console.log(`${prefix}  Channels: ${device.channelCount}`);
    console.log(`${prefix}  Active: ${device.isActive ? 'Yes' : 'No'}`);
}
// Run tests if script is executed directly
if (require.main === module) {
    testDeviceEnumeration()
        .then(() => {
        console.log('All tests passed!');
        process.exit(0);
    })
        .catch((error) => {
        console.error('Tests failed:', error);
        process.exit(1);
    });
}
