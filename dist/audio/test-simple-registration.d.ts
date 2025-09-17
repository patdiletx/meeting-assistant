/**
 * Simple test for DeviceRegistry (SYS-003)
 * Tests core registration functionality without dependencies
 */
declare function testSimpleRegistration(): Promise<boolean>;
declare function testErrorConditions(): Promise<void>;
export { testSimpleRegistration, testErrorConditions };
