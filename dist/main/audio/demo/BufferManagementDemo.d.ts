/**
 * Buffer Management System Demo
 * Tests and demonstrates AUD-003 implementation
 */
export declare class BufferManagementDemo {
    private bufferManager;
    private captureManager;
    constructor();
    private setupEventHandlers;
    /**
     * Test basic buffer operations
     */
    testBasicOperations(): Promise<boolean>;
    /**
     * Test automatic buffer resizing
     */
    testAutoResize(): Promise<boolean>;
    /**
     * Test performance under load
     */
    testPerformance(): Promise<boolean>;
    /**
     * Test integration with audio capture
     */
    testCaptureIntegration(): Promise<boolean>;
    /**
     * Run all tests
     */
    runAllTests(): Promise<void>;
    private sleep;
}
export declare function runBufferManagementDemo(): Promise<void>;
