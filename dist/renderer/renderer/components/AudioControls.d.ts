import React from 'react';
interface AudioControlsProps {
    isConnected: boolean;
    isStreaming: boolean;
    hasVirtualDevice: boolean;
    onCreateDevice: () => Promise<void>;
    onStartStreaming: () => Promise<void>;
    onStopStreaming: () => Promise<void>;
    onTestDevice: () => Promise<void>;
    disabled?: boolean;
}
declare const AudioControls: React.FC<AudioControlsProps>;
export default AudioControls;
