"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const EnhancementActivityLog = ({ isStreaming, enhancements, problems = [] }) => {
    const [logEntries, setLogEntries] = (0, react_1.useState)([]);
    const [maxEntries, setMaxEntries] = (0, react_1.useState)(100);
    const [isExpanded, setIsExpanded] = (0, react_1.useState)(false);
    // Generate log entries based on enhancement activity
    (0, react_1.useEffect)(() => {
        if (!isStreaming)
            return;
        const newEntries = [];
        const now = new Date();
        // Monitor noise reduction activity
        if (enhancements.noiseReduction?.enabled && enhancements.noiseReduction.stats) {
            const stats = enhancements.noiseReduction.stats;
            if (stats.isAdapting) {
                newEntries.push({
                    id: `nr-adapt-${Date.now()}`,
                    timestamp: now,
                    enhancement: 'Noise Reduction',
                    action: 'Adapting',
                    details: `Learning environment noise profile (${stats.adaptationProgress}% complete)`,
                    improvement: stats.snrImprovement,
                    severity: 'info'
                });
            }
            if (stats.noiseReduction > 0) {
                newEntries.push({
                    id: `nr-active-${Date.now()}`,
                    timestamp: now,
                    enhancement: 'Noise Reduction',
                    action: 'Active',
                    details: `Reducing noise by ${stats.noiseReduction.toFixed(1)} dB, SNR improved by ${stats.snrImprovement.toFixed(1)} dB`,
                    improvement: stats.noiseReduction,
                    severity: 'success'
                });
            }
        }
        // Monitor echo cancellation activity
        if (enhancements.echoCancellation?.enabled && enhancements.echoCancellation.stats) {
            const stats = enhancements.echoCancellation.stats;
            if (stats.doubletalkDetected) {
                newEntries.push({
                    id: `ec-doubletalk-${Date.now()}`,
                    timestamp: now,
                    enhancement: 'Echo Cancellation',
                    action: 'Doubletalk Detected',
                    details: 'Pausing adaptation to prevent divergence during simultaneous speech',
                    severity: 'warning'
                });
            }
            if (stats.erleLevel > 10) {
                newEntries.push({
                    id: `ec-active-${Date.now()}`,
                    timestamp: now,
                    enhancement: 'Echo Cancellation',
                    action: 'Active',
                    details: `Echo return loss: ${stats.erleLevel.toFixed(1)} dB`,
                    improvement: stats.erleLevel,
                    severity: 'success'
                });
            }
            if (!stats.filterConverged) {
                newEntries.push({
                    id: `ec-converging-${Date.now()}`,
                    timestamp: now,
                    enhancement: 'Echo Cancellation',
                    action: 'Converging',
                    details: 'Adaptive filter learning room acoustics',
                    severity: 'info'
                });
            }
        }
        // Monitor volume normalization activity
        if (enhancements.volumeNormalization?.enabled && enhancements.volumeNormalization.stats) {
            const stats = enhancements.volumeNormalization.stats;
            if (stats.gainReduction > 0) {
                newEntries.push({
                    id: `vn-reducing-${Date.now()}`,
                    timestamp: now,
                    enhancement: 'Volume Normalization',
                    action: 'Gain Reduction',
                    details: `Reducing gain by ${stats.gainReduction.toFixed(1)} dB to prevent clipping`,
                    inputLevel: stats.inputLevel,
                    outputLevel: stats.outputLevel,
                    severity: 'warning'
                });
            }
            if (stats.makeupGain > 0) {
                newEntries.push({
                    id: `vn-boosting-${Date.now()}`,
                    timestamp: now,
                    enhancement: 'Volume Normalization',
                    action: 'Makeup Gain',
                    details: `Applying ${stats.makeupGain.toFixed(1)} dB makeup gain for optimal level`,
                    inputLevel: stats.inputLevel,
                    outputLevel: stats.outputLevel,
                    severity: 'success'
                });
            }
        }
        // Monitor dynamic range compression activity
        if (enhancements.dynamicRangeCompression?.enabled && enhancements.dynamicRangeCompression.stats) {
            const stats = enhancements.dynamicRangeCompression.stats;
            if (stats.gainReduction > 1) {
                newEntries.push({
                    id: `drc-compressing-${Date.now()}`,
                    timestamp: now,
                    enhancement: 'Dynamic Range Compression',
                    action: 'Compressing',
                    details: `${stats.compressionMode} compression: ${stats.compressionRatio.toFixed(1)}:1 ratio, ${stats.gainReduction.toFixed(1)} dB reduction`,
                    inputLevel: stats.inputLevel,
                    outputLevel: stats.outputLevel,
                    improvement: stats.gainReduction,
                    severity: 'info'
                });
            }
        }
        // Monitor packet loss recovery activity
        if (enhancements.packetLossRecovery?.enabled && enhancements.packetLossRecovery.recoveredPackets) {
            const recovery = enhancements.packetLossRecovery;
            const lossRate = ((recovery.totalPackets - recovery.recoveredPackets) / recovery.totalPackets) * 100;
            if (recovery.recoveredPackets > 0) {
                newEntries.push({
                    id: `plr-recovery-${Date.now()}`,
                    timestamp: now,
                    enhancement: 'Packet Loss Recovery',
                    action: 'Recovering',
                    details: `Recovered ${recovery.recoveredPackets} packets using AI prediction (${lossRate.toFixed(1)}% loss rate)`,
                    improvement: recovery.recoveredPackets,
                    severity: lossRate > 5 ? 'warning' : 'success'
                });
            }
        }
        // Log problem detection and corrections
        problems.forEach(problem => {
            newEntries.push({
                id: `problem-${problem.problem}-${Date.now()}`,
                timestamp: now,
                enhancement: 'Problem Detection',
                action: 'Issue Detected',
                details: `${problem.problem.replace(/_/g, ' ')}: ${problem.suggestedAction} (${problem.confidence}% confidence)`,
                severity: problem.severity === 'high' || problem.severity === 'critical' ? 'error' : 'warning'
            });
        });
        // Add new entries and limit total entries
        if (newEntries.length > 0) {
            setLogEntries(prev => {
                const updated = [...newEntries, ...prev];
                return updated.slice(0, maxEntries);
            });
        }
    }, [isStreaming, enhancements, problems, maxEntries]);
    // Clear log when streaming stops
    (0, react_1.useEffect)(() => {
        if (!isStreaming) {
            setLogEntries([]);
        }
    }, [isStreaming]);
    const getSeverityIcon = (severity) => {
        switch (severity) {
            case 'success': return '✅';
            case 'warning': return '⚠️';
            case 'error': return '❌';
            case 'info':
            default: return 'ℹ️';
        }
    };
    const getSeverityClass = (severity) => {
        return `log-entry-${severity}`;
    };
    const formatTime = (date) => {
        return date.toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        });
    };
    const displayedEntries = isExpanded ? logEntries : logEntries.slice(0, 10);
    return ((0, jsx_runtime_1.jsxs)("div", { className: "enhancement-activity-log", children: [(0, jsx_runtime_1.jsxs)("div", { className: "log-header", children: [(0, jsx_runtime_1.jsx)("h3", { children: "Enhancement Activity Log" }), (0, jsx_runtime_1.jsxs)("div", { className: "log-controls", children: [(0, jsx_runtime_1.jsxs)("div", { className: "log-status", children: [(0, jsx_runtime_1.jsx)("span", { className: `status-indicator ${isStreaming ? 'active' : 'inactive'}` }), (0, jsx_runtime_1.jsxs)("span", { className: "entry-count", children: [logEntries.length, " entries"] })] }), logEntries.length > 10 && ((0, jsx_runtime_1.jsx)("button", { className: "expand-button", onClick: () => setIsExpanded(!isExpanded), children: isExpanded ? 'Show Less' : `Show All (${logEntries.length})` })), (0, jsx_runtime_1.jsx)("button", { className: "clear-button", onClick: () => setLogEntries([]), disabled: logEntries.length === 0, children: "Clear" })] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "log-content", children: [!isStreaming && logEntries.length === 0 && ((0, jsx_runtime_1.jsx)("div", { className: "log-empty", children: (0, jsx_runtime_1.jsx)("span", { children: "Start streaming to see enhancement activity" }) })), logEntries.length === 0 && isStreaming && ((0, jsx_runtime_1.jsx)("div", { className: "log-empty", children: (0, jsx_runtime_1.jsx)("span", { children: "Monitoring enhancement activity..." }) })), displayedEntries.length > 0 && ((0, jsx_runtime_1.jsx)("div", { className: "log-entries", children: displayedEntries.map((entry) => ((0, jsx_runtime_1.jsxs)("div", { className: `log-entry ${getSeverityClass(entry.severity)}`, children: [(0, jsx_runtime_1.jsxs)("div", { className: "log-entry-header", children: [(0, jsx_runtime_1.jsx)("span", { className: "log-time", children: formatTime(entry.timestamp) }), (0, jsx_runtime_1.jsx)("span", { className: "log-severity-icon", children: getSeverityIcon(entry.severity) }), (0, jsx_runtime_1.jsx)("span", { className: "log-enhancement", children: entry.enhancement }), (0, jsx_runtime_1.jsx)("span", { className: "log-action", children: entry.action })] }), (0, jsx_runtime_1.jsxs)("div", { className: "log-entry-details", children: [(0, jsx_runtime_1.jsx)("span", { className: "log-details", children: entry.details }), entry.inputLevel !== undefined && entry.outputLevel !== undefined && ((0, jsx_runtime_1.jsxs)("span", { className: "log-levels", children: [entry.inputLevel.toFixed(1), "dB \u2192 ", entry.outputLevel.toFixed(1), "dB"] })), entry.improvement !== undefined && ((0, jsx_runtime_1.jsxs)("span", { className: "log-improvement", children: ["+", entry.improvement.toFixed(1), "dB"] }))] })] }, entry.id))) }))] }), (0, jsx_runtime_1.jsx)("style", { jsx: true, children: `
        .enhancement-activity-log {
          background: var(--card-background, #f5f5f5);
          border-radius: 8px;
          padding: 1rem;
          border: 1px solid var(--border-color, #e0e0e0);
        }

        .log-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1rem;
          padding-bottom: 0.5rem;
          border-bottom: 1px solid var(--border-color, #e0e0e0);
        }

        .log-header h3 {
          margin: 0;
          color: var(--text-primary, #333);
          font-size: 1.1rem;
        }

        .log-controls {
          display: flex;
          align-items: center;
          gap: 1rem;
        }

        .log-status {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.9rem;
          color: var(--text-secondary, #666);
        }

        .status-indicator {
          width: 8px;
          height: 8px;
          border-radius: 50%;
        }

        .status-indicator.active {
          background: #4CAF50;
          box-shadow: 0 0 4px rgba(76, 175, 80, 0.5);
        }

        .status-indicator.inactive {
          background: #9E9E9E;
        }

        .expand-button, .clear-button {
          padding: 0.25rem 0.5rem;
          border: 1px solid var(--border-color, #e0e0e0);
          border-radius: 4px;
          background: var(--button-background, white);
          color: var(--text-primary, #333);
          font-size: 0.8rem;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .expand-button:hover, .clear-button:hover {
          background: var(--button-hover, #f0f0f0);
        }

        .clear-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .log-content {
          max-height: 400px;
          overflow-y: auto;
        }

        .log-empty {
          text-align: center;
          color: var(--text-secondary, #666);
          font-style: italic;
          padding: 2rem;
        }

        .log-entries {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .log-entry {
          padding: 0.75rem;
          border-radius: 6px;
          border-left: 4px solid;
          background: var(--log-entry-background, white);
          transition: all 0.2s ease;
        }

        .log-entry:hover {
          background: var(--log-entry-hover, #f8f9fa);
        }

        .log-entry-success {
          border-left-color: #4CAF50;
          background: rgba(76, 175, 80, 0.05);
        }

        .log-entry-warning {
          border-left-color: #FF9800;
          background: rgba(255, 152, 0, 0.05);
        }

        .log-entry-error {
          border-left-color: #F44336;
          background: rgba(244, 67, 54, 0.05);
        }

        .log-entry-info {
          border-left-color: #2196F3;
          background: rgba(33, 150, 243, 0.05);
        }

        .log-entry-header {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          margin-bottom: 0.25rem;
          font-size: 0.9rem;
        }

        .log-time {
          font-family: monospace;
          color: var(--text-secondary, #666);
          font-size: 0.8rem;
        }

        .log-severity-icon {
          font-size: 0.8rem;
        }

        .log-enhancement {
          font-weight: 600;
          color: var(--text-primary, #333);
        }

        .log-action {
          color: var(--text-secondary, #666);
          font-style: italic;
        }

        .log-entry-details {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 1rem;
          font-size: 0.9rem;
        }

        .log-details {
          flex: 1;
          color: var(--text-primary, #333);
          line-height: 1.4;
        }

        .log-levels {
          font-family: monospace;
          color: var(--text-secondary, #666);
          font-size: 0.8rem;
          white-space: nowrap;
        }

        .log-improvement {
          font-family: monospace;
          color: #4CAF50;
          font-weight: 600;
          font-size: 0.8rem;
          white-space: nowrap;
        }

        @media (max-width: 768px) {
          .log-header {
            flex-direction: column;
            align-items: flex-start;
            gap: 0.5rem;
          }

          .log-controls {
            align-self: stretch;
            justify-content: space-between;
          }

          .log-entry-header {
            flex-wrap: wrap;
          }

          .log-entry-details {
            flex-direction: column;
            align-items: flex-start;
            gap: 0.25rem;
          }
        }
      ` })] }));
};
exports.default = EnhancementActivityLog;
