"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const jsx_runtime_1 = require("react/jsx-runtime");
/**
 * Speaker Identification Display Component (AI-003)
 * Shows speaker labels, profiles, and speaker segments for multi-speaker detection
 */
const react_1 = require("react");
const SpeakerIdentificationDisplay = ({ speakerProfiles, speakerSegments, stats, isEnabled, onToggleSpeakerIdentification, onClearSpeakers, onUpdateSpeakerName }) => {
    const [isExpanded, setIsExpanded] = (0, react_1.useState)(false);
    const [selectedSpeaker, setSelectedSpeaker] = (0, react_1.useState)(null);
    const [editingName, setEditingName] = (0, react_1.useState)(null);
    const [showSegments, setShowSegments] = (0, react_1.useState)(true);
    const [autoScroll, setAutoScroll] = (0, react_1.useState)(true);
    const segmentsRef = (0, react_1.useRef)(null);
    // Auto-scroll to bottom when new segments arrive
    (0, react_1.useEffect)(() => {
        if (autoScroll && segmentsRef.current && showSegments) {
            segmentsRef.current.scrollTop = segmentsRef.current.scrollHeight;
        }
    }, [speakerSegments, autoScroll, showSegments]);
    // Get speaker color for consistent visual identification
    const getSpeakerColor = (speakerId) => {
        const colors = [
            '#3B82F6', // blue
            '#10B981', // emerald
            '#F59E0B', // amber
            '#EF4444', // red
            '#8B5CF6', // violet
            '#06B6D4', // cyan
            '#84CC16', // lime
            '#F97316', // orange
            '#EC4899', // pink
            '#6366F1' // indigo
        ];
        const hash = speakerId.split('').reduce((a, b) => {
            a = ((a << 5) - a) + b.charCodeAt(0);
            return a & a;
        }, 0);
        return colors[Math.abs(hash) % colors.length];
    };
    // Format time for display
    const formatTime = (seconds) => {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = Math.floor(seconds % 60);
        return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    };
    // Format duration since last seen
    const formatTimeSince = (timestamp) => {
        const secondsAgo = Math.floor((Date.now() - timestamp) / 1000);
        if (secondsAgo < 60)
            return `${secondsAgo}s ago`;
        const minutesAgo = Math.floor(secondsAgo / 60);
        if (minutesAgo < 60)
            return `${minutesAgo}m ago`;
        const hoursAgo = Math.floor(minutesAgo / 60);
        return `${hoursAgo}h ago`;
    };
    // Handle speaker name editing
    const handleNameEdit = (speakerId, currentName) => {
        setEditingName({ speakerId, name: currentName || `Speaker ${speakerId.split('_')[1] || ''}` });
    };
    const handleNameSave = () => {
        if (editingName && onUpdateSpeakerName) {
            onUpdateSpeakerName(editingName.speakerId, editingName.name);
        }
        setEditingName(null);
    };
    const handleNameCancel = () => {
        setEditingName(null);
    };
    // Filter segments for selected speaker
    const filteredSegments = selectedSpeaker
        ? speakerSegments.filter(segment => segment.speakerId === selectedSpeaker)
        : speakerSegments;
    // Get recent segments (last 10)
    const recentSegments = filteredSegments
        .sort((a, b) => a.startTime - b.startTime)
        .slice(-10);
    return ((0, jsx_runtime_1.jsxs)("div", { className: "bg-white rounded-lg shadow-sm border border-gray-200", children: [(0, jsx_runtime_1.jsx)("div", { className: "p-4 border-b border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors", onClick: () => setIsExpanded(!isExpanded), children: (0, jsx_runtime_1.jsxs)("div", { className: "flex items-center justify-between", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-center space-x-3", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-center", children: [(0, jsx_runtime_1.jsx)("div", { className: `w-3 h-3 rounded-full mr-2 ${isEnabled ? 'bg-green-500' : 'bg-gray-400'}` }), (0, jsx_runtime_1.jsx)("h3", { className: "text-lg font-semibold text-gray-900", children: "Speaker Identification" })] }), stats && ((0, jsx_runtime_1.jsxs)("div", { className: "flex items-center space-x-4 text-sm text-gray-600", children: [(0, jsx_runtime_1.jsxs)("span", { children: [stats.totalSpeakers, " speakers"] }), (0, jsx_runtime_1.jsxs)("span", { children: [stats.activeSpeakers, " active"] }), stats.averageConfidence > 0 && ((0, jsx_runtime_1.jsxs)("span", { children: [Math.round(stats.averageConfidence * 100), "% confidence"] }))] }))] }), (0, jsx_runtime_1.jsxs)("div", { className: "flex items-center space-x-2", children: [isEnabled && onToggleSpeakerIdentification && ((0, jsx_runtime_1.jsx)("button", { onClick: (e) => {
                                        e.stopPropagation();
                                        onToggleSpeakerIdentification(false);
                                    }, className: "px-3 py-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors", children: "Disable" })), !isEnabled && onToggleSpeakerIdentification && ((0, jsx_runtime_1.jsx)("button", { onClick: (e) => {
                                        e.stopPropagation();
                                        onToggleSpeakerIdentification(true);
                                    }, className: "px-3 py-1 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors", children: "Enable" })), (0, jsx_runtime_1.jsx)("span", { className: `transform transition-transform ${isExpanded ? 'rotate-180' : ''}`, children: "\u25BC" })] })] }) }), isExpanded && ((0, jsx_runtime_1.jsxs)("div", { className: "p-4 space-y-4", children: [stats && ((0, jsx_runtime_1.jsxs)("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-4 text-sm", children: [(0, jsx_runtime_1.jsxs)("div", { className: "bg-blue-50 p-3 rounded", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-blue-600 font-medium", children: "Total Speakers" }), (0, jsx_runtime_1.jsx)("div", { className: "text-2xl font-bold text-blue-900", children: stats.totalSpeakers })] }), (0, jsx_runtime_1.jsxs)("div", { className: "bg-green-50 p-3 rounded", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-green-600 font-medium", children: "Active Speakers" }), (0, jsx_runtime_1.jsx)("div", { className: "text-2xl font-bold text-green-900", children: stats.activeSpeakers })] }), (0, jsx_runtime_1.jsxs)("div", { className: "bg-purple-50 p-3 rounded", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-purple-600 font-medium", children: "Segments" }), (0, jsx_runtime_1.jsx)("div", { className: "text-2xl font-bold text-purple-900", children: stats.segmentsProcessed })] }), (0, jsx_runtime_1.jsxs)("div", { className: "bg-orange-50 p-3 rounded", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-orange-600 font-medium", children: "Accuracy" }), (0, jsx_runtime_1.jsxs)("div", { className: "text-2xl font-bold text-orange-900", children: [Math.round(stats.identificationAccuracy), "%"] })] })] })), speakerProfiles.length > 0 && ((0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-center justify-between mb-3", children: [(0, jsx_runtime_1.jsx)("h4", { className: "font-medium text-gray-900", children: "Speaker Profiles" }), onClearSpeakers && ((0, jsx_runtime_1.jsx)("button", { onClick: onClearSpeakers, className: "px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded hover:bg-gray-200 transition-colors", children: "Clear All" }))] }), (0, jsx_runtime_1.jsx)("div", { className: "grid gap-3", children: speakerProfiles.map((profile) => ((0, jsx_runtime_1.jsx)("div", { className: `p-3 border rounded-lg cursor-pointer transition-colors ${selectedSpeaker === profile.id
                                        ? 'border-blue-500 bg-blue-50'
                                        : 'border-gray-200 hover:border-gray-300'}`, onClick: () => setSelectedSpeaker(selectedSpeaker === profile.id ? null : profile.id), children: (0, jsx_runtime_1.jsxs)("div", { className: "flex items-center justify-between", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-center space-x-3", children: [(0, jsx_runtime_1.jsx)("div", { className: "w-4 h-4 rounded-full", style: { backgroundColor: getSpeakerColor(profile.id) } }), (0, jsx_runtime_1.jsxs)("div", { children: [editingName?.speakerId === profile.id ? ((0, jsx_runtime_1.jsxs)("div", { className: "flex items-center space-x-2", children: [(0, jsx_runtime_1.jsx)("input", { type: "text", value: editingName.name, onChange: (e) => setEditingName({ ...editingName, name: e.target.value }), className: "text-sm border border-gray-300 rounded px-2 py-1", onKeyDown: (e) => {
                                                                            if (e.key === 'Enter')
                                                                                handleNameSave();
                                                                            if (e.key === 'Escape')
                                                                                handleNameCancel();
                                                                        }, autoFocus: true }), (0, jsx_runtime_1.jsx)("button", { onClick: handleNameSave, className: "text-green-600 hover:text-green-700", children: "\u2713" }), (0, jsx_runtime_1.jsx)("button", { onClick: handleNameCancel, className: "text-gray-400 hover:text-gray-600", children: "\u2715" })] })) : ((0, jsx_runtime_1.jsx)("div", { className: "font-medium text-gray-900 cursor-pointer hover:text-blue-600", onClick: (e) => {
                                                                    e.stopPropagation();
                                                                    handleNameEdit(profile.id, profile.name);
                                                                }, children: profile.name || `Speaker ${profile.id.split('_')[1] || ''}` })), (0, jsx_runtime_1.jsxs)("div", { className: "text-xs text-gray-500", children: [profile.segmentCount, " segments \u2022 ", Math.round(profile.averageConfidence * 100), "% confidence"] })] })] }), (0, jsx_runtime_1.jsx)("div", { className: "text-xs text-gray-400", children: formatTimeSince(profile.lastSeen) })] }) }, profile.id))) })] })), speakerSegments.length > 0 && ((0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-center justify-between mb-3", children: [(0, jsx_runtime_1.jsxs)("h4", { className: "font-medium text-gray-900", children: ["Recent Segments ", selectedSpeaker && `(${speakerProfiles.find(p => p.id === selectedSpeaker)?.name || selectedSpeaker})`] }), (0, jsx_runtime_1.jsxs)("div", { className: "flex items-center space-x-2", children: [(0, jsx_runtime_1.jsxs)("label", { className: "flex items-center text-xs text-gray-600", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: autoScroll, onChange: (e) => setAutoScroll(e.target.checked), className: "mr-1" }), "Auto-scroll"] }), (0, jsx_runtime_1.jsx)("button", { onClick: () => setShowSegments(!showSegments), className: "px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded hover:bg-gray-200 transition-colors", children: showSegments ? 'Hide' : 'Show' })] })] }), showSegments && ((0, jsx_runtime_1.jsxs)("div", { ref: segmentsRef, className: "max-h-64 overflow-y-auto space-y-2 border border-gray-200 rounded p-3 bg-gray-50", children: [recentSegments.map((segment) => {
                                        const profile = speakerProfiles.find(p => p.id === segment.speakerId);
                                        const speakerColor = getSpeakerColor(segment.speakerId);
                                        return ((0, jsx_runtime_1.jsxs)("div", { className: "bg-white p-3 rounded border border-gray-200", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-center justify-between mb-2", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-center space-x-2", children: [(0, jsx_runtime_1.jsx)("div", { className: "w-3 h-3 rounded-full", style: { backgroundColor: speakerColor } }), (0, jsx_runtime_1.jsx)("span", { className: "font-medium text-gray-900 text-sm", children: profile?.name || `Speaker ${segment.speakerId.split('_')[1] || ''}` })] }), (0, jsx_runtime_1.jsxs)("div", { className: "flex items-center space-x-2 text-xs text-gray-500", children: [(0, jsx_runtime_1.jsxs)("span", { children: [formatTime(segment.startTime), " - ", formatTime(segment.endTime)] }), (0, jsx_runtime_1.jsxs)("span", { children: [Math.round(segment.confidence * 100), "%"] })] })] }), segment.text && ((0, jsx_runtime_1.jsxs)("div", { className: "text-sm text-gray-700 italic", children: ["\"", segment.text, "\""] }))] }, segment.segmentId));
                                    }), recentSegments.length === 0 && ((0, jsx_runtime_1.jsx)("div", { className: "text-center text-gray-500 text-sm py-4", children: "No speaker segments yet" }))] }))] })), !isEnabled && ((0, jsx_runtime_1.jsxs)("div", { className: "text-center text-gray-500 py-8", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-lg font-medium mb-2", children: "Speaker Identification Disabled" }), (0, jsx_runtime_1.jsx)("div", { className: "text-sm mb-4", children: "Enable speaker identification to detect and label different speakers" }), onToggleSpeakerIdentification && ((0, jsx_runtime_1.jsx)("button", { onClick: () => onToggleSpeakerIdentification(true), className: "px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors", children: "Enable Speaker Identification" }))] })), isEnabled && speakerProfiles.length === 0 && ((0, jsx_runtime_1.jsxs)("div", { className: "text-center text-gray-500 py-8", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-lg font-medium mb-2", children: "No Speakers Detected" }), (0, jsx_runtime_1.jsx)("div", { className: "text-sm", children: "Start speaking to detect and identify speakers automatically" })] }))] }))] }));
};
exports.default = SpeakerIdentificationDisplay;
