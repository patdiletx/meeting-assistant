/**
 * Audio Device Manager Tests
 * Tests for virtual audio device functionality
 */

import { AudioDeviceManager } from '../../src/audio/AudioDeviceManager';
import { AudioDeviceConfig, AudioCallback } from '../../src/audio/types';

describe('AudioDeviceManager', () => {
  let manager: AudioDeviceManager;

  beforeEach(() => {
    manager = AudioDeviceManager.create({
      enablePerformanceMonitoring: false // Disable for tests
    });
  });

  afterEach(async () => {
    await manager.shutdown();
  });

  describe('Device Creation', () => {
    test('should create virtual device with default config', async () => {
      const handle = await manager.createVirtualDevice();

      expect(handle).toBeDefined();
      expect(handle.platform).toBe(process.platform === 'win32' ? 'windows' :
                                   process.platform === 'darwin' ? 'macos' : 'linux');
      expect(handle.id).toBeDefined();
    });

    test('should create virtual device with custom config', async () => {
      const customConfig: Partial<AudioDeviceConfig> = {
        sampleRate: 44100,
        bufferSize: 256
      };

      const handle = await manager.createVirtualDevice(customConfig);
      const deviceInfo = manager.getDeviceInfo();

      expect(deviceInfo).toBeDefined();
      expect(deviceInfo!.sampleRate).toBe(44100);
    });

    test('should fail with invalid config', async () => {
      const invalidConfig: Partial<AudioDeviceConfig> = {
        sampleRate: 12345, // Invalid sample rate
        bufferSize: 100    // Invalid buffer size
      };

      await expect(manager.createVirtualDevice(invalidConfig))
        .rejects.toThrow();
    });
  });

  describe('Audio Streaming', () => {
    beforeEach(async () => {
      await manager.createVirtualDevice();
    });

    test('should start and stop streaming', async () => {
      let callbackCalled = false;

      const testCallback: AudioCallback = (input, output) => {
        output.data.set(input.data); // Pass-through
        callbackCalled = true;
      };

      await manager.startStreaming(testCallback);
      expect(manager.isStreaming()).toBe(true);

      // Wait for at least one callback
      await new Promise(resolve => setTimeout(resolve, 100));

      await manager.stopStreaming();
      expect(manager.isStreaming()).toBe(false);
    });

    test('should handle streaming errors gracefully', async () => {
      const errorCallback: AudioCallback = () => {
        throw new Error('Processing error');
      };

      let errorEmitted = false;
      manager.on('processing-error', () => {
        errorEmitted = true;
      });

      await manager.startStreaming(errorCallback);

      // Wait for error to be caught
      await new Promise(resolve => setTimeout(resolve, 100));

      await manager.stopStreaming();

      // Error should be caught and emitted, not crash the system
      expect(errorEmitted).toBe(true);
    });
  });

  describe('Device Configuration', () => {
    beforeEach(async () => {
      await manager.createVirtualDevice();
    });

    test('should update device configuration', async () => {
      const newConfig: Partial<AudioDeviceConfig> = {
        sampleRate: 44100,
        bufferSize: 256
      };

      await manager.updateDeviceConfig(newConfig);

      const deviceInfo = manager.getDeviceInfo();
      expect(deviceInfo!.sampleRate).toBe(44100);
    });

    test('should get supported sample rates', () => {
      const rates = manager.getSupportedSampleRates();

      expect(rates).toContain(48000);
      expect(rates).toContain(44100);
      expect(rates.length).toBeGreaterThan(0);
    });

    test('should get supported buffer sizes', () => {
      const sizes = manager.getSupportedBufferSizes();

      expect(sizes).toContain(512);
      expect(sizes).toContain(256);
      expect(sizes.length).toBeGreaterThan(0);
    });
  });

  describe('Performance Monitoring', () => {
    test('should provide performance metrics', () => {
      const metrics = manager.getPerformanceMetrics();

      expect(metrics).toHaveProperty('cpuUsage');
      expect(metrics).toHaveProperty('memoryUsage');
      expect(metrics).toHaveProperty('audioLatency');
      expect(metrics).toHaveProperty('qualityImprovement');
      expect(metrics).toHaveProperty('processingStability');
      expect(metrics).toHaveProperty('powerConsumption');
    });
  });

  describe('Device Testing', () => {
    beforeEach(async () => {
      await manager.createVirtualDevice();
    });

    test('should test device functionality', async () => {
      const testResult = await manager.testDevice();
      expect(testResult).toBe(true);
    });
  });

  describe('Platform Detection', () => {
    test('should detect correct platform', () => {
      const platform = manager.getPlatform();

      const expectedPlatform = process.platform === 'win32' ? 'windows' :
                              process.platform === 'darwin' ? 'macos' : 'linux';

      expect(platform).toBe(expectedPlatform);
    });
  });

  describe('Error Handling', () => {
    test('should handle device creation errors', async () => {
      let errorEmitted = false;
      manager.on('device-error', () => {
        errorEmitted = true;
      });

      // Force an error by trying to create with extreme config
      const extremeConfig: Partial<AudioDeviceConfig> = {
        sampleRate: 999999,
        bufferSize: 1
      };

      await expect(manager.createVirtualDevice(extremeConfig))
        .rejects.toThrow();
    });

    test('should handle streaming without device', async () => {
      const testCallback: AudioCallback = (input, output) => {
        output.data.set(input.data);
      };

      await expect(manager.startStreaming(testCallback))
        .rejects.toThrow('No virtual device created');
    });
  });

  describe('Event Emission', () => {
    test('should emit device events', async () => {
      const events: string[] = [];

      manager.on('device-created', () => events.push('created'));
      manager.on('streaming-started', () => events.push('started'));
      manager.on('streaming-stopped', () => events.push('stopped'));
      manager.on('device-shutdown', () => events.push('shutdown'));

      await manager.createVirtualDevice();

      const testCallback: AudioCallback = (input, output) => {
        output.data.set(input.data);
      };

      await manager.startStreaming(testCallback);
      await manager.stopStreaming();
      await manager.shutdown();

      expect(events).toContain('created');
      expect(events).toContain('started');
      expect(events).toContain('stopped');
      expect(events).toContain('shutdown');
    });
  });
});