"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const jsx_runtime_1 = require("react/jsx-runtime");
/**
 * Enhanced Transcription Display Component (AI-003)
 * Combines transcription display with speaker identification
 * Shows transcription segments with speaker labels and colors
 */
const react_1 = require("react");
const EnhancedTranscriptionDisplay = ({ transcriptionSegments, speakerSegments, speakerProfiles, transcriptionStats, speakerStats, isTranscriptionActive, isSpeakerIdentificationActive, onToggleTranscription, onToggleSpeakerIdentification, onClearTranscripts, onUpdateSpeakerName }) => {
    const [isExpanded, setIsExpanded] = (0, react_1.useState)(true);
    const [autoScroll, setAutoScroll] = (0, react_1.useState)(true);
    const [showSpeakerLabels, setShowSpeakerLabels] = (0, react_1.useState)(true);
    const [showConfidence, setShowConfidence] = (0, react_1.useState)(false);
    const [showTimestamps, setShowTimestamps] = (0, react_1.useState)(false);
    const [filterBySpeaker, setFilterBySpeaker] = (0, react_1.useState)(null);
    const transcriptRef = (0, react_1.useRef)(null);
    // Get speaker color for consistent visual identification
    const getSpeakerColor = (speakerId) => {
        const colors = [
            '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
            '#06B6D4', '#84CC16', '#F97316', '#EC4899', '#6366F1'
        ];
        const hash = speakerId.split('').reduce((a, b) => {
            a = ((a << 5) - a) + b.charCodeAt(0);
            return a & a;
        }, 0);
        return colors[Math.abs(hash) % colors.length];
    };
    // Match transcription segments with speaker segments
    const enhancedSegments = transcriptionSegments.map(transcription => {
        // Find overlapping speaker segment
        const matchingSpeaker = speakerSegments.find(speaker => {
            const transcriptionStart = transcription.start;
            const transcriptionEnd = transcription.end;
            const speakerStart = speaker.startTime;
            const speakerEnd = speaker.endTime;
            // Check for temporal overlap
            return (speakerStart <= transcriptionEnd && speakerEnd >= transcriptionStart);
        });
        if (matchingSpeaker) {
            const profile = speakerProfiles.find(p => p.id === matchingSpeaker.speakerId);
            return {
                ...transcription,
                speakerId: matchingSpeaker.speakerId,
                speakerName: profile?.name || `Speaker ${matchingSpeaker.speakerId.split('_')[1] || ''}`,
                speakerConfidence: matchingSpeaker.confidence
            };
        }
        return transcription;
    });
    // Filter segments by speaker if selected
    const filteredSegments = filterBySpeaker
        ? enhancedSegments.filter(segment => segment.speakerId === filterBySpeaker)
        : enhancedSegments;
    // Auto-scroll to bottom when new segments arrive
    (0, react_1.useEffect)(() => {
        if (autoScroll && transcriptRef.current) {
            transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
        }
    }, [filteredSegments, autoScroll]);
    // Format time for display
    const formatTime = (seconds) => {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = Math.floor(seconds % 60);
        return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    };
    // Group consecutive segments by speaker
    const groupedSegments = filteredSegments.reduce((groups, segment, index) => {
        const prevSegment = filteredSegments[index - 1];
        const shouldGroup = prevSegment &&
            segment.speakerId &&
            prevSegment.speakerId === segment.speakerId &&
            (segment.start - prevSegment.end) < 2; // Group if less than 2 seconds apart
        if (shouldGroup && groups.length > 0) {
            // Add to previous group
            const lastGroup = groups[groups.length - 1];
            lastGroup.segments.push(segment);
            lastGroup.endTime = segment.end;
        }
        else {
            // Create new group
            groups.push({
                speakerId: segment.speakerId,
                speakerName: segment.speakerName,
                speakerConfidence: segment.speakerConfidence,
                startTime: segment.start,
                endTime: segment.end,
                segments: [segment]
            });
        }
        return groups;
    }, []);
    return ((0, jsx_runtime_1.jsxs)("div", { className: "bg-white rounded-lg shadow-sm border border-gray-200", children: [(0, jsx_runtime_1.jsx)("div", { className: "p-4 border-b border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors", onClick: () => setIsExpanded(!isExpanded), children: (0, jsx_runtime_1.jsxs)("div", { className: "flex items-center justify-between", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-center space-x-3", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-center", children: [(0, jsx_runtime_1.jsx)("div", { className: `w-3 h-3 rounded-full mr-2 ${isTranscriptionActive ? 'bg-green-500' : 'bg-gray-400'}` }), (0, jsx_runtime_1.jsx)("h3", { className: "text-lg font-semibold text-gray-900", children: "Live Transcription" }), isSpeakerIdentificationActive && ((0, jsx_runtime_1.jsx)("span", { className: "ml-2 px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded", children: "With Speaker ID" }))] }), transcriptionStats && ((0, jsx_runtime_1.jsxs)("div", { className: "flex items-center space-x-4 text-sm text-gray-600", children: [(0, jsx_runtime_1.jsxs)("span", { children: [transcriptionStats.totalSegments, " segments"] }), transcriptionStats.averageConfidence > 0 && ((0, jsx_runtime_1.jsxs)("span", { children: [Math.round(transcriptionStats.averageConfidence * 100), "% confidence"] })), transcriptionStats.streamingLatency && ((0, jsx_runtime_1.jsxs)("span", { children: [transcriptionStats.streamingLatency, "ms latency"] }))] }))] }), (0, jsx_runtime_1.jsx)("div", { className: "flex items-center space-x-2", children: (0, jsx_runtime_1.jsx)("span", { className: `transform transition-transform ${isExpanded ? 'rotate-180' : ''}`, children: "\u25BC" }) })] }) }), isExpanded && ((0, jsx_runtime_1.jsxs)("div", { className: "p-4 space-y-4", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-3 text-sm", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-center space-x-2", children: [onToggleTranscription && ((0, jsx_runtime_1.jsxs)("button", { onClick: () => onToggleTranscription(!isTranscriptionActive), className: `px-3 py-1 text-xs rounded transition-colors ${isTranscriptionActive
                                            ? 'bg-red-100 text-red-700 hover:bg-red-200'
                                            : 'bg-green-100 text-green-700 hover:bg-green-200'}`, children: [isTranscriptionActive ? 'Stop' : 'Start', " Transcription"] })), onToggleSpeakerIdentification && ((0, jsx_runtime_1.jsxs)("button", { onClick: () => onToggleSpeakerIdentification(!isSpeakerIdentificationActive), className: `px-3 py-1 text-xs rounded transition-colors ${isSpeakerIdentificationActive
                                            ? 'bg-red-100 text-red-700 hover:bg-red-200'
                                            : 'bg-blue-100 text-blue-700 hover:bg-blue-200'}`, children: [isSpeakerIdentificationActive ? 'Disable' : 'Enable', " Speaker ID"] }))] }), (0, jsx_runtime_1.jsxs)("div", { className: "flex items-center space-x-2 border-l border-gray-300 pl-3", children: [(0, jsx_runtime_1.jsxs)("label", { className: "flex items-center", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: showSpeakerLabels, onChange: (e) => setShowSpeakerLabels(e.target.checked), className: "mr-1" }), "Speaker Labels"] }), (0, jsx_runtime_1.jsxs)("label", { className: "flex items-center", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: showConfidence, onChange: (e) => setShowConfidence(e.target.checked), className: "mr-1" }), "Confidence"] }), (0, jsx_runtime_1.jsxs)("label", { className: "flex items-center", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: showTimestamps, onChange: (e) => setShowTimestamps(e.target.checked), className: "mr-1" }), "Timestamps"] }), (0, jsx_runtime_1.jsxs)("label", { className: "flex items-center", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: autoScroll, onChange: (e) => setAutoScroll(e.target.checked), className: "mr-1" }), "Auto-scroll"] })] }), isSpeakerIdentificationActive && speakerProfiles.length > 0 && ((0, jsx_runtime_1.jsxs)("div", { className: "flex items-center space-x-2 border-l border-gray-300 pl-3", children: [(0, jsx_runtime_1.jsx)("label", { className: "text-xs text-gray-600", children: "Filter by speaker:" }), (0, jsx_runtime_1.jsxs)("select", { value: filterBySpeaker || '', onChange: (e) => setFilterBySpeaker(e.target.value || null), className: "text-xs border border-gray-300 rounded px-2 py-1", children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "All speakers" }), speakerProfiles.map(profile => ((0, jsx_runtime_1.jsx)("option", { value: profile.id, children: profile.name || `Speaker ${profile.id.split('_')[1] || ''}` }, profile.id)))] })] })), onClearTranscripts && ((0, jsx_runtime_1.jsx)("button", { onClick: onClearTranscripts, className: "px-3 py-1 text-xs bg-gray-100 text-gray-600 rounded hover:bg-gray-200 transition-colors border-l border-gray-300 pl-3", children: "Clear" }))] }), (0, jsx_runtime_1.jsxs)("div", { ref: transcriptRef, className: "max-h-96 overflow-y-auto space-y-3 border border-gray-200 rounded p-4 bg-gray-50", children: [groupedSegments.map((group, groupIndex) => ((0, jsx_runtime_1.jsxs)("div", { className: "bg-white rounded-lg p-4 border border-gray-200", children: [showSpeakerLabels && group.speakerId && ((0, jsx_runtime_1.jsxs)("div", { className: "flex items-center justify-between mb-3 pb-2 border-b border-gray-100", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-center space-x-2", children: [(0, jsx_runtime_1.jsx)("div", { className: "w-4 h-4 rounded-full", style: { backgroundColor: getSpeakerColor(group.speakerId) } }), (0, jsx_runtime_1.jsx)("span", { className: "font-medium text-gray-900", children: group.speakerName }), showConfidence && group.speakerConfidence && ((0, jsx_runtime_1.jsxs)("span", { className: "text-xs text-gray-500", children: ["(", Math.round(group.speakerConfidence * 100), "% confidence)"] }))] }), showTimestamps && ((0, jsx_runtime_1.jsxs)("span", { className: "text-xs text-gray-500", children: [formatTime(group.startTime), " - ", formatTime(group.endTime)] }))] })), (0, jsx_runtime_1.jsx)("div", { className: "space-y-2", children: group.segments.map((segment, segmentIndex) => ((0, jsx_runtime_1.jsxs)("div", { className: "flex items-start space-x-2", children: [showTimestamps && ((0, jsx_runtime_1.jsx)("span", { className: "text-xs text-gray-400 mt-0.5 min-w-0 flex-shrink-0", children: formatTime(segment.start) })), (0, jsx_runtime_1.jsxs)("div", { className: "flex-1", children: [(0, jsx_runtime_1.jsx)("span", { className: "text-gray-900", children: segment.text }), showConfidence && ((0, jsx_runtime_1.jsxs)("span", { className: "text-xs text-gray-500 ml-2", children: ["(", Math.round(segment.confidence * 100), "%)"] }))] })] }, segment.id))) })] }, groupIndex))), filteredSegments.length === 0 && ((0, jsx_runtime_1.jsxs)("div", { className: "text-center text-gray-500 py-8", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-lg font-medium mb-2", children: isTranscriptionActive ? 'Listening...' : 'Transcription Stopped' }), (0, jsx_runtime_1.jsx)("div", { className: "text-sm", children: isTranscriptionActive
                                            ? 'Start speaking to see live transcription'
                                            : 'Start transcription to see live results' })] }))] }), (transcriptionStats || speakerStats) && ((0, jsx_runtime_1.jsxs)("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-4 text-sm border-t border-gray-200 pt-4", children: [transcriptionStats && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("div", { className: "bg-blue-50 p-3 rounded", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-blue-600 font-medium", children: "Segments" }), (0, jsx_runtime_1.jsx)("div", { className: "text-2xl font-bold text-blue-900", children: transcriptionStats.totalSegments })] }), (0, jsx_runtime_1.jsxs)("div", { className: "bg-green-50 p-3 rounded", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-green-600 font-medium", children: "WPM" }), (0, jsx_runtime_1.jsx)("div", { className: "text-2xl font-bold text-green-900", children: transcriptionStats.wordsPerMinute })] })] })), speakerStats && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("div", { className: "bg-purple-50 p-3 rounded", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-purple-600 font-medium", children: "Speakers" }), (0, jsx_runtime_1.jsx)("div", { className: "text-2xl font-bold text-purple-900", children: speakerStats.activeSpeakers })] }), (0, jsx_runtime_1.jsxs)("div", { className: "bg-orange-50 p-3 rounded", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-orange-600 font-medium", children: "ID Accuracy" }), (0, jsx_runtime_1.jsxs)("div", { className: "text-2xl font-bold text-orange-900", children: [Math.round(speakerStats.identificationAccuracy), "%"] })] })] }))] }))] }))] }));
};
exports.default = EnhancedTranscriptionDisplay;
