import React from 'react';
interface DeviceInfoData {
    virtualDevice: boolean;
    sampleRate?: number;
    channels?: number;
    bufferSize?: number;
    deviceId?: string;
    name?: string;
}
interface DeviceInfoProps {
    deviceInfo: DeviceInfoData | null;
}
declare const DeviceInfo: React.FC<DeviceInfoProps>;
export default DeviceInfo;
