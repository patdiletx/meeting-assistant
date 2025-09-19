/**
 * Performance Monitoring System
 * Implements MON-004 specifications from BACKLOG.md
 *
 * Features:
 * - Real-time CPU usage measurement
 * - Memory usage tracking with detailed breakdown
 * - Audio latency measurement and statistics
 * - Performance trend analysis and alerting
 * - System resource utilization monitoring
 */

import { EventEmitter } from 'events';
import * as os from 'os';
import * as process from 'process';

export interface PerformanceMetrics {
  cpuUsage: number; // % CPU utilization
  memoryUsage: number; // MB memory consumption
  audioLatency: number; // ms end-to-end latency
  qualityImprovement: number; // dB SNR improvement
  processingStability: number; // % uptime without glitches
  powerConsumption: number; // mW additional consumption
}

export interface DetailedPerformanceMetrics extends PerformanceMetrics {
  // CPU metrics
  cpuCores: number;
  cpuModel: string;
  cpuFrequency: number; // MHz
  cpuLoadAverage: number[]; // 1min, 5min, 15min
  cpuTemperature?: number; // °C if available

  // Memory metrics
  totalMemory: number; // MB
  freeMemory: number; // MB
  usedMemory: number; // MB
  appMemoryUsage: {
    rss: number; // MB - Resident Set Size
    heapTotal: number; // MB - Total heap size
    heapUsed: number; // MB - Used heap size
    external: number; // MB - External memory
    arrayBuffers: number; // MB - ArrayBuffer memory
  };

  // Audio-specific metrics
  audioProcessingLoad: number; // % of CPU time spent in audio processing
  bufferUnderruns: number; // Count of buffer underruns
  bufferOverruns: number; // Count of buffer overruns
  droppedFrames: number; // Count of dropped audio frames

  // System metrics
  systemLoad: number; // Overall system load percentage
  diskUsage: number; // % disk usage
  networkLatency?: number; // ms network latency if applicable

  // Performance trends
  cpuTrend: 'rising' | 'stable' | 'falling';
  memoryTrend: 'rising' | 'stable' | 'falling';
  latencyTrend: 'rising' | 'stable' | 'falling';

  // Timestamps
  timestamp: number;
  uptime: number; // seconds since monitoring started
}

export interface PerformanceAlert {
  type: 'cpu' | 'memory' | 'latency' | 'stability';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  currentValue: number;
  threshold: number;
  suggestion: string;
  timestamp: number;
}

export interface PerformanceThresholds {
  cpu: {
    warning: number; // % CPU usage warning threshold
    critical: number; // % CPU usage critical threshold
  };
  memory: {
    warning: number; // MB memory usage warning threshold
    critical: number; // MB memory usage critical threshold
  };
  latency: {
    warning: number; // ms latency warning threshold
    critical: number; // ms latency critical threshold
  };
  stability: {
    minimum: number; // % minimum acceptable stability
  };
}

export interface PerformanceHistory {
  timestamps: number[];
  cpuValues: number[];
  memoryValues: number[];
  latencyValues: number[];
  stabilityValues: number[];
}

interface LatencyMeasurement {
  inputTimestamp: number;
  outputTimestamp: number;
  processedFrames: number;
}

export class PerformanceMonitor extends EventEmitter {
  private isMonitoring = false;
  private monitoringInterval: NodeJS.Timeout | null = null;
  private startTime: number = 0;

  // Performance tracking
  private history: PerformanceHistory = {
    timestamps: [],
    cpuValues: [],
    memoryValues: [],
    latencyValues: [],
    stabilityValues: []
  };

  // Audio-specific tracking
  private audioProcessingTimes: number[] = [];
  private bufferUnderrunCount = 0;
  private bufferOverrunCount = 0;
  private droppedFrameCount = 0;
  private latencyMeasurements: LatencyMeasurement[] = [];

  // System baseline measurements
  private baselineCpuUsage: number = 0;
  private baselineMemoryUsage: number = 0;

  // Configuration
  private updateInterval: number; // ms
  private historySize: number; // max number of data points to keep
  private thresholds: PerformanceThresholds;

  constructor(
    updateInterval: number = 1000,
    historySize: number = 300,
    thresholds?: Partial<PerformanceThresholds>
  ) {
    super();

    this.updateInterval = updateInterval;
    this.historySize = historySize;

    this.thresholds = {
      cpu: { warning: 50, critical: 80 },
      memory: { warning: 500, critical: 1000 },
      latency: { warning: 30, critical: 100 },
      stability: { minimum: 95 },
      ...thresholds
    };
  }

  /**
   * Start performance monitoring
   */
  start(): void {
    if (this.isMonitoring) {
      return;
    }

    this.isMonitoring = true;
    this.startTime = Date.now();

    // Measure baseline system performance
    this.measureBaseline();

    // Start monitoring loop
    this.monitoringInterval = setInterval(() => {
      this.updateMetrics();
    }, this.updateInterval);

    this.emit('monitoring-started');
  }

  /**
   * Stop performance monitoring
   */
  stop(): void {
    if (!this.isMonitoring) {
      return;
    }

    this.isMonitoring = false;

    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }

    this.emit('monitoring-stopped');
  }

  /**
   * Get current performance metrics
   */
  getCurrentMetrics(): PerformanceMetrics {
    const cpuUsage = this.measureCpuUsage();
    const memoryUsage = this.measureMemoryUsage();
    const audioLatency = this.calculateAverageLatency();
    const qualityImprovement = this.calculateQualityImprovement();
    const processingStability = this.calculateStability();
    const powerConsumption = this.estimatePowerConsumption(cpuUsage, memoryUsage);

    return {
      cpuUsage,
      memoryUsage,
      audioLatency,
      qualityImprovement,
      processingStability,
      powerConsumption
    };
  }

  /**
   * Get detailed performance metrics
   */
  getDetailedMetrics(): DetailedPerformanceMetrics {
    const basicMetrics = this.getCurrentMetrics();
    const memInfo = process.memoryUsage();
    const systemInfo = this.getSystemInfo();
    const trends = this.calculateTrends();

    return {
      ...basicMetrics,

      // CPU metrics
      cpuCores: os.cpus().length,
      cpuModel: os.cpus()[0]?.model || 'Unknown',
      cpuFrequency: os.cpus()[0]?.speed || 0,
      cpuLoadAverage: os.loadavg(),

      // Memory metrics
      totalMemory: Math.round(os.totalmem() / 1024 / 1024),
      freeMemory: Math.round(os.freemem() / 1024 / 1024),
      usedMemory: Math.round((os.totalmem() - os.freemem()) / 1024 / 1024),
      appMemoryUsage: {
        rss: Math.round(memInfo.rss / 1024 / 1024),
        heapTotal: Math.round(memInfo.heapTotal / 1024 / 1024),
        heapUsed: Math.round(memInfo.heapUsed / 1024 / 1024),
        external: Math.round(memInfo.external / 1024 / 1024),
        arrayBuffers: Math.round(memInfo.arrayBuffers / 1024 / 1024)
      },

      // Audio-specific metrics
      audioProcessingLoad: this.calculateAudioProcessingLoad(),
      bufferUnderruns: this.bufferUnderrunCount,
      bufferOverruns: this.bufferOverrunCount,
      droppedFrames: this.droppedFrameCount,

      // System metrics
      systemLoad: systemInfo.load,
      diskUsage: systemInfo.diskUsage,

      // Performance trends
      cpuTrend: trends.cpu,
      memoryTrend: trends.memory,
      latencyTrend: trends.latency,

      // Timestamps
      timestamp: Date.now(),
      uptime: Math.round((Date.now() - this.startTime) / 1000)
    };
  }

  /**
   * Record audio processing time for latency calculation
   */
  recordAudioProcessingTime(processingTimeMs: number): void {
    this.audioProcessingTimes.push(processingTimeMs);

    // Keep only recent measurements
    if (this.audioProcessingTimes.length > 100) {
      this.audioProcessingTimes.shift();
    }
  }

  /**
   * Record latency measurement
   */
  recordLatencyMeasurement(inputTimestamp: number, outputTimestamp: number, frameCount: number = 1): void {
    this.latencyMeasurements.push({
      inputTimestamp,
      outputTimestamp,
      processedFrames: frameCount
    });

    // Keep only recent measurements
    if (this.latencyMeasurements.length > 50) {
      this.latencyMeasurements.shift();
    }
  }

  /**
   * Report buffer underrun
   */
  reportBufferUnderrun(): void {
    this.bufferUnderrunCount++;
    this.emit('buffer-underrun', this.bufferUnderrunCount);
  }

  /**
   * Report buffer overrun
   */
  reportBufferOverrun(): void {
    this.bufferOverrunCount++;
    this.emit('buffer-overrun', this.bufferOverrunCount);
  }

  /**
   * Report dropped frame
   */
  reportDroppedFrame(): void {
    this.droppedFrameCount++;
    this.emit('dropped-frame', this.droppedFrameCount);
  }

  /**
   * Get performance history
   */
  getHistory(): PerformanceHistory {
    return {
      timestamps: [...this.history.timestamps],
      cpuValues: [...this.history.cpuValues],
      memoryValues: [...this.history.memoryValues],
      latencyValues: [...this.history.latencyValues],
      stabilityValues: [...this.history.stabilityValues]
    };
  }

  /**
   * Reset performance counters
   */
  resetCounters(): void {
    this.bufferUnderrunCount = 0;
    this.bufferOverrunCount = 0;
    this.droppedFrameCount = 0;
    this.audioProcessingTimes = [];
    this.latencyMeasurements = [];
    this.history = {
      timestamps: [],
      cpuValues: [],
      memoryValues: [],
      latencyValues: [],
      stabilityValues: []
    };

    this.emit('counters-reset');
  }

  // Private methods

  private measureBaseline(): void {
    // Take multiple measurements to establish baseline
    const measurements: { cpu: number; memory: number }[] = [];

    for (let i = 0; i < 5; i++) {
      setTimeout(() => {
        measurements.push({
          cpu: this.measureCpuUsage(),
          memory: this.measureMemoryUsage()
        });

        if (measurements.length === 5) {
          this.baselineCpuUsage = measurements.reduce((sum, m) => sum + m.cpu, 0) / measurements.length;
          this.baselineMemoryUsage = measurements.reduce((sum, m) => sum + m.memory, 0) / measurements.length;
        }
      }, i * 200);
    }
  }

  private measureCpuUsage(): number {
    const usage = process.cpuUsage();
    const totalUsage = (usage.user + usage.system) / 1000; // Convert to milliseconds

    // Calculate percentage based on elapsed time
    const elapsedTime = Date.now() - this.startTime;
    if (elapsedTime === 0) return 0;

    const cpuPercent = (totalUsage / elapsedTime) * 100;
    return Math.min(100, Math.max(0, cpuPercent));
  }

  private measureMemoryUsage(): number {
    const memInfo = process.memoryUsage();
    return Math.round(memInfo.rss / 1024 / 1024); // Convert to MB
  }

  private calculateAverageLatency(): number {
    if (this.latencyMeasurements.length === 0) {
      return 0;
    }

    const latencies = this.latencyMeasurements.map(m => m.outputTimestamp - m.inputTimestamp);
    return latencies.reduce((sum, latency) => sum + latency, 0) / latencies.length;
  }

  private calculateQualityImprovement(): number {
    // This would be calculated based on actual audio processing metrics
    // For now, return a baseline improvement estimate
    return 10; // dB
  }

  private calculateStability(): number {
    const totalEvents = this.bufferUnderrunCount + this.bufferOverrunCount + this.droppedFrameCount;
    const uptime = (Date.now() - this.startTime) / 1000; // seconds

    if (uptime === 0) return 100;

    // Calculate events per minute
    const eventsPerMinute = (totalEvents / uptime) * 60;

    // Convert to stability percentage (fewer events = higher stability)
    const stability = Math.max(0, 100 - (eventsPerMinute * 10));
    return stability;
  }

  private estimatePowerConsumption(cpuUsage: number, memoryUsage: number): number {
    // Rough estimate based on CPU and memory usage
    const basePower = 100; // mW base consumption
    const cpuPower = cpuUsage * 3; // ~3mW per % CPU usage
    const memoryPower = memoryUsage * 0.1; // ~0.1mW per MB memory

    return basePower + cpuPower + memoryPower;
  }

  private calculateAudioProcessingLoad(): number {
    if (this.audioProcessingTimes.length === 0) {
      return 0;
    }

    const avgProcessingTime = this.audioProcessingTimes.reduce((sum, time) => sum + time, 0) / this.audioProcessingTimes.length;
    const bufferPeriod = this.updateInterval; // Assuming buffer period matches update interval

    return Math.min(100, (avgProcessingTime / bufferPeriod) * 100);
  }

  private getSystemInfo(): { load: number; diskUsage: number } {
    // Calculate system load based on load average
    const loadAvg = os.loadavg()[0]; // 1-minute load average
    const cpuCount = os.cpus().length;
    const load = Math.min(100, (loadAvg / cpuCount) * 100);

    // Disk usage would require additional system calls
    // For now, return a placeholder
    const diskUsage = 0;

    return { load, diskUsage };
  }

  private calculateTrends(): { cpu: 'rising' | 'stable' | 'falling'; memory: 'rising' | 'stable' | 'falling'; latency: 'rising' | 'stable' | 'falling' } {
    const recentSamples = 10;

    const cpuTrend = this.calculateTrendDirection(this.history.cpuValues, recentSamples);
    const memoryTrend = this.calculateTrendDirection(this.history.memoryValues, recentSamples);
    const latencyTrend = this.calculateTrendDirection(this.history.latencyValues, recentSamples);

    return { cpu: cpuTrend, memory: memoryTrend, latency: latencyTrend };
  }

  private calculateTrendDirection(values: number[], sampleCount: number): 'rising' | 'stable' | 'falling' {
    if (values.length < sampleCount) {
      return 'stable';
    }

    const recentValues = values.slice(-sampleCount);
    const firstHalf = recentValues.slice(0, Math.floor(sampleCount / 2));
    const secondHalf = recentValues.slice(Math.floor(sampleCount / 2));

    const firstAvg = firstHalf.reduce((sum, val) => sum + val, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((sum, val) => sum + val, 0) / secondHalf.length;

    const threshold = firstAvg * 0.05; // 5% threshold

    if (secondAvg > firstAvg + threshold) {
      return 'rising';
    } else if (secondAvg < firstAvg - threshold) {
      return 'falling';
    } else {
      return 'stable';
    }
  }

  private updateMetrics(): void {
    const metrics = this.getCurrentMetrics();

    // Update history
    this.history.timestamps.push(Date.now());
    this.history.cpuValues.push(metrics.cpuUsage);
    this.history.memoryValues.push(metrics.memoryUsage);
    this.history.latencyValues.push(metrics.audioLatency);
    this.history.stabilityValues.push(metrics.processingStability);

    // Trim history to maximum size
    if (this.history.timestamps.length > this.historySize) {
      this.history.timestamps.shift();
      this.history.cpuValues.shift();
      this.history.memoryValues.shift();
      this.history.latencyValues.shift();
      this.history.stabilityValues.shift();
    }

    // Check for alerts
    this.checkForAlerts(metrics);

    // Emit update event
    this.emit('metrics-updated', metrics);
  }

  private checkForAlerts(metrics: PerformanceMetrics): void {
    const alerts: PerformanceAlert[] = [];

    // CPU usage alerts
    if (metrics.cpuUsage >= this.thresholds.cpu.critical) {
      alerts.push({
        type: 'cpu',
        severity: 'critical',
        message: `Critical CPU usage: ${metrics.cpuUsage.toFixed(1)}%`,
        currentValue: metrics.cpuUsage,
        threshold: this.thresholds.cpu.critical,
        suggestion: 'Consider reducing audio processing complexity or buffer size',
        timestamp: Date.now()
      });
    } else if (metrics.cpuUsage >= this.thresholds.cpu.warning) {
      alerts.push({
        type: 'cpu',
        severity: 'medium',
        message: `High CPU usage: ${metrics.cpuUsage.toFixed(1)}%`,
        currentValue: metrics.cpuUsage,
        threshold: this.thresholds.cpu.warning,
        suggestion: 'Monitor CPU usage and consider optimizing audio processing',
        timestamp: Date.now()
      });
    }

    // Memory usage alerts
    if (metrics.memoryUsage >= this.thresholds.memory.critical) {
      alerts.push({
        type: 'memory',
        severity: 'critical',
        message: `Critical memory usage: ${metrics.memoryUsage.toFixed(1)} MB`,
        currentValue: metrics.memoryUsage,
        threshold: this.thresholds.memory.critical,
        suggestion: 'Check for memory leaks and reduce buffer sizes',
        timestamp: Date.now()
      });
    } else if (metrics.memoryUsage >= this.thresholds.memory.warning) {
      alerts.push({
        type: 'memory',
        severity: 'medium',
        message: `High memory usage: ${metrics.memoryUsage.toFixed(1)} MB`,
        currentValue: metrics.memoryUsage,
        threshold: this.thresholds.memory.warning,
        suggestion: 'Monitor memory usage and consider optimization',
        timestamp: Date.now()
      });
    }

    // Latency alerts
    if (metrics.audioLatency >= this.thresholds.latency.critical) {
      alerts.push({
        type: 'latency',
        severity: 'critical',
        message: `Critical audio latency: ${metrics.audioLatency.toFixed(1)} ms`,
        currentValue: metrics.audioLatency,
        threshold: this.thresholds.latency.critical,
        suggestion: 'Reduce buffer size or audio processing complexity',
        timestamp: Date.now()
      });
    } else if (metrics.audioLatency >= this.thresholds.latency.warning) {
      alerts.push({
        type: 'latency',
        severity: 'medium',
        message: `High audio latency: ${metrics.audioLatency.toFixed(1)} ms`,
        currentValue: metrics.audioLatency,
        threshold: this.thresholds.latency.warning,
        suggestion: 'Consider optimizing audio buffer configuration',
        timestamp: Date.now()
      });
    }

    // Stability alerts
    if (metrics.processingStability < this.thresholds.stability.minimum) {
      alerts.push({
        type: 'stability',
        severity: 'high',
        message: `Low processing stability: ${metrics.processingStability.toFixed(1)}%`,
        currentValue: metrics.processingStability,
        threshold: this.thresholds.stability.minimum,
        suggestion: 'Check system resources and audio device connectivity',
        timestamp: Date.now()
      });
    }

    // Emit alerts
    alerts.forEach(alert => {
      this.emit('performance-alert', alert);
    });
  }
}