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
export interface PerformanceMetrics {
    cpuUsage: number;
    memoryUsage: number;
    audioLatency: number;
    qualityImprovement: number;
    processingStability: number;
    powerConsumption: number;
}
export interface DetailedPerformanceMetrics extends PerformanceMetrics {
    cpuCores: number;
    cpuModel: string;
    cpuFrequency: number;
    cpuLoadAverage: number[];
    cpuTemperature?: number;
    totalMemory: number;
    freeMemory: number;
    usedMemory: number;
    appMemoryUsage: {
        rss: number;
        heapTotal: number;
        heapUsed: number;
        external: number;
        arrayBuffers: number;
    };
    audioProcessingLoad: number;
    bufferUnderruns: number;
    bufferOverruns: number;
    droppedFrames: number;
    systemLoad: number;
    diskUsage: number;
    networkLatency?: number;
    cpuTrend: 'rising' | 'stable' | 'falling';
    memoryTrend: 'rising' | 'stable' | 'falling';
    latencyTrend: 'rising' | 'stable' | 'falling';
    timestamp: number;
    uptime: number;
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
        warning: number;
        critical: number;
    };
    memory: {
        warning: number;
        critical: number;
    };
    latency: {
        warning: number;
        critical: number;
    };
    stability: {
        minimum: number;
    };
}
interface PerformanceHistory {
    timestamps: number[];
    cpuValues: number[];
    memoryValues: number[];
    latencyValues: number[];
    stabilityValues: number[];
}
export declare class PerformanceMonitor extends EventEmitter {
    private isMonitoring;
    private monitoringInterval;
    private startTime;
    private history;
    private audioProcessingTimes;
    private bufferUnderrunCount;
    private bufferOverrunCount;
    private droppedFrameCount;
    private latencyMeasurements;
    private baselineCpuUsage;
    private baselineMemoryUsage;
    private updateInterval;
    private historySize;
    private thresholds;
    constructor(updateInterval?: number, historySize?: number, thresholds?: Partial<PerformanceThresholds>);
    /**
     * Start performance monitoring
     */
    start(): void;
    /**
     * Stop performance monitoring
     */
    stop(): void;
    /**
     * Get current performance metrics
     */
    getCurrentMetrics(): PerformanceMetrics;
    /**
     * Get detailed performance metrics
     */
    getDetailedMetrics(): DetailedPerformanceMetrics;
    /**
     * Record audio processing time for latency calculation
     */
    recordAudioProcessingTime(processingTimeMs: number): void;
    /**
     * Record latency measurement
     */
    recordLatencyMeasurement(inputTimestamp: number, outputTimestamp: number, frameCount?: number): void;
    /**
     * Report buffer underrun
     */
    reportBufferUnderrun(): void;
    /**
     * Report buffer overrun
     */
    reportBufferOverrun(): void;
    /**
     * Report dropped frame
     */
    reportDroppedFrame(): void;
    /**
     * Get performance history
     */
    getHistory(): PerformanceHistory;
    /**
     * Reset performance counters
     */
    resetCounters(): void;
    private measureBaseline;
    private measureCpuUsage;
    private measureMemoryUsage;
    private calculateAverageLatency;
    private calculateQualityImprovement;
    private calculateStability;
    private estimatePowerConsumption;
    private calculateAudioProcessingLoad;
    private getSystemInfo;
    private calculateTrends;
    private calculateTrendDirection;
    private updateMetrics;
    private checkForAlerts;
}
export {};
