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

const DeviceInfo: React.FC<DeviceInfoProps> = ({ deviceInfo }) => {
  if (!deviceInfo) {
    return (
      <section className="device-section">
        <h2>Device Information</h2>
        <div className="device-info">
          <div className="info-item loading">
            <label>Status:</label>
            <span>Loading device information...</span>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="device-section">
      <h2>Device Information</h2>
      <div className="device-info">
        <div className="info-item">
          <label>Virtual Device:</label>
          <span className={deviceInfo.virtualDevice ? 'status-active' : 'status-inactive'}>
            {deviceInfo.virtualDevice ? 'Created' : 'Not Created'}
          </span>
        </div>
        <div className="info-item">
          <label>Sample Rate:</label>
          <span>{deviceInfo.sampleRate ? `${deviceInfo.sampleRate} Hz` : 'N/A'}</span>
        </div>
        <div className="info-item">
          <label>Channels:</label>
          <span>{deviceInfo.channels || 'N/A'}</span>
        </div>
        <div className="info-item">
          <label>Buffer Size:</label>
          <span>{deviceInfo.bufferSize ? `${deviceInfo.bufferSize} samples` : 'N/A'}</span>
        </div>
        {deviceInfo.name && (
          <div className="info-item">
            <label>Device Name:</label>
            <span>{deviceInfo.name}</span>
          </div>
        )}
        {deviceInfo.deviceId && (
          <div className="info-item">
            <label>Device ID:</label>
            <span className="device-id">{deviceInfo.deviceId}</span>
          </div>
        )}
      </div>
    </section>
  );
};

export default DeviceInfo;