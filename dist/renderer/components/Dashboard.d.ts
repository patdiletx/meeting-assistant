import React from 'react';
import { AudioStatus } from './StatusIndicator';
interface DashboardProps {
    status: AudioStatus;
    statusMessage: string;
    error: string | null;
    isConnected: boolean;
    isStreaming: boolean;
    deviceInfo: any;
    metrics: any;
    audioData: Float32Array | null;
    sampleRate: number;
    onCreateDevice: () => Promise<void>;
    onStartStreaming: () => Promise<void>;
    onStopStreaming: () => Promise<void>;
    onTestDevice: () => Promise<void>;
    onClearError: () => void;
    onResetPerformanceCounters?: () => Promise<void>;
}
declare const Dashboard: React.FC<DashboardProps>;
export default Dashboard;
