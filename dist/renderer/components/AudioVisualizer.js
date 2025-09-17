"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const AudioVisualizer = ({ audioData, sampleRate = 48000, isActive = false, width = 400, height = 200, showWaveform = true, showSpectrum = true, backgroundColor = '#1a1a1a', waveformColor = '#00ff88', spectrumColor = '#0088ff' }) => {
    const canvasRef = (0, react_1.useRef)(null);
    const animationFrameRef = (0, react_1.useRef)();
    // Visualization state
    const [config, setConfig] = (0, react_1.useState)({
        mode: showWaveform && showSpectrum ? 'both' : showWaveform ? 'waveform' : 'spectrum',
        sensitivity: 1.0,
        smoothing: 0.8,
        fftSize: 2048,
        frequencyRange: [80, 8000], // Speech frequency range per AUDIO_PROCESSING.md
        timeWindow: 50 // 50ms window for real-time display
    });
    // Audio analysis state
    const waveformData = (0, react_1.useRef)(new Float32Array(width));
    const spectrumData = (0, react_1.useRef)(new Float32Array(config.fftSize / 2));
    const smoothedSpectrum = (0, react_1.useRef)(new Float32Array(config.fftSize / 2));
    // FFT implementation for spectrum analysis
    const analyzeSpectrum = (0, react_1.useCallback)((audioBuffer) => {
        if (!audioBuffer || audioBuffer.length === 0) {
            return new Float32Array(config.fftSize / 2);
        }
        // Simple magnitude spectrum calculation
        // In a real implementation, you would use a proper FFT library
        const spectrum = new Float32Array(config.fftSize / 2);
        const windowSize = Math.min(audioBuffer.length, config.fftSize);
        // Apply window function (Hann window)
        const windowed = new Float32Array(windowSize);
        for (let i = 0; i < windowSize; i++) {
            const windowCoeff = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (windowSize - 1));
            windowed[i] = audioBuffer[i] * windowCoeff;
        }
        // Simple magnitude calculation (placeholder for proper FFT)
        for (let i = 0; i < spectrum.length; i++) {
            let real = 0, imag = 0;
            const freq = i / spectrum.length;
            for (let j = 0; j < windowSize; j++) {
                const angle = -2 * Math.PI * freq * j;
                real += windowed[j] * Math.cos(angle);
                imag += windowed[j] * Math.sin(angle);
            }
            spectrum[i] = Math.sqrt(real * real + imag * imag) / windowSize;
        }
        return spectrum;
    }, [config.fftSize]);
    // Apply smoothing to spectrum data
    const applySmoothing = (0, react_1.useCallback)((newSpectrum) => {
        const smoothed = smoothedSpectrum.current;
        const alpha = 1 - config.smoothing;
        for (let i = 0; i < newSpectrum.length; i++) {
            smoothed[i] = alpha * newSpectrum[i] + config.smoothing * smoothed[i];
        }
        return smoothed;
    }, [config.smoothing]);
    // Update waveform data for display
    const updateWaveform = (0, react_1.useCallback)((audioBuffer) => {
        if (!audioBuffer)
            return;
        const waveform = waveformData.current;
        const step = audioBuffer.length / waveform.length;
        for (let i = 0; i < waveform.length; i++) {
            const index = Math.floor(i * step);
            waveform[i] = audioBuffer[index] || 0;
        }
    }, []);
    // Render the visualization
    const render = (0, react_1.useCallback)(() => {
        const canvas = canvasRef.current;
        if (!canvas)
            return;
        const ctx = canvas.getContext('2d');
        if (!ctx)
            return;
        // Clear canvas
        ctx.fillStyle = backgroundColor;
        ctx.fillRect(0, 0, width, height);
        if (!isActive || !audioData) {
            // Show inactive state
            ctx.fillStyle = '#333';
            ctx.font = '14px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('Audio Visualizer (Inactive)', width / 2, height / 2);
            return;
        }
        // Update data
        updateWaveform(audioData);
        const spectrum = analyzeSpectrum(audioData);
        const smoothedSpec = applySmoothing(spectrum);
        // Determine layout based on mode
        const showBoth = config.mode === 'both';
        const waveformHeight = showBoth ? height * 0.4 : height;
        const spectrumHeight = showBoth ? height * 0.4 : height;
        const waveformY = 0;
        const spectrumY = showBoth ? height * 0.6 : 0;
        // Render waveform
        if (config.mode === 'waveform' || config.mode === 'both') {
            ctx.strokeStyle = waveformColor;
            ctx.lineWidth = 2;
            ctx.beginPath();
            const waveform = waveformData.current;
            const centerY = waveformY + waveformHeight / 2;
            const amplitude = waveformHeight * 0.4 * config.sensitivity;
            for (let i = 0; i < waveform.length; i++) {
                const x = (i / waveform.length) * width;
                const y = centerY + waveform[i] * amplitude;
                if (i === 0) {
                    ctx.moveTo(x, y);
                }
                else {
                    ctx.lineTo(x, y);
                }
            }
            ctx.stroke();
            // Add zero line
            ctx.strokeStyle = '#444';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(0, centerY);
            ctx.lineTo(width, centerY);
            ctx.stroke();
        }
        // Render spectrum
        if (config.mode === 'spectrum' || config.mode === 'both') {
            const [minFreq, maxFreq] = config.frequencyRange;
            const nyquist = sampleRate / 2;
            const startBin = Math.floor((minFreq / nyquist) * smoothedSpec.length);
            const endBin = Math.ceil((maxFreq / nyquist) * smoothedSpec.length);
            const binCount = endBin - startBin;
            // Draw spectrum bars
            ctx.fillStyle = spectrumColor;
            const barWidth = width / binCount;
            for (let i = 0; i < binCount; i++) {
                const binIndex = startBin + i;
                const magnitude = smoothedSpec[binIndex] || 0;
                const barHeight = magnitude * spectrumHeight * config.sensitivity * 10; // Scale for visibility
                const x = i * barWidth;
                const y = spectrumY + spectrumHeight - barHeight;
                ctx.fillRect(x, y, barWidth - 1, barHeight);
            }
            // Add frequency labels
            if (config.mode === 'spectrum') {
                ctx.fillStyle = '#888';
                ctx.font = '10px Arial';
                ctx.textAlign = 'left';
                ctx.fillText(`${minFreq}Hz`, 5, spectrumY + spectrumHeight - 5);
                ctx.textAlign = 'right';
                ctx.fillText(`${maxFreq}Hz`, width - 5, spectrumY + spectrumHeight - 5);
            }
        }
        // Add mode indicator
        ctx.fillStyle = '#888';
        ctx.font = '12px Arial';
        ctx.textAlign = 'right';
        ctx.fillText(config.mode.toUpperCase(), width - 10, 20);
    }, [audioData, isActive, config, width, height, sampleRate, backgroundColor, waveformColor, spectrumColor, updateWaveform, analyzeSpectrum, applySmoothing]);
    // Animation loop
    (0, react_1.useEffect)(() => {
        const animate = () => {
            render();
            if (isActive) {
                animationFrameRef.current = requestAnimationFrame(animate);
            }
        };
        if (isActive) {
            animate();
        }
        else {
            render(); // Render inactive state
        }
        return () => {
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
            }
        };
    }, [isActive, render]);
    // Configuration update handlers
    const updateConfig = (0, react_1.useCallback)((updates) => {
        setConfig(prev => ({ ...prev, ...updates }));
    }, []);
    return ((0, jsx_runtime_1.jsxs)("div", { className: "audio-visualizer", children: [(0, jsx_runtime_1.jsxs)("div", { className: "visualizer-header", children: [(0, jsx_runtime_1.jsx)("h3", { children: "Audio Visualizer" }), (0, jsx_runtime_1.jsxs)("div", { className: "visualizer-controls", children: [(0, jsx_runtime_1.jsx)("button", { className: config.mode === 'waveform' ? 'active' : '', onClick: () => updateConfig({ mode: 'waveform' }), title: "Waveform View", children: "\uD83D\uDCC8" }), (0, jsx_runtime_1.jsx)("button", { className: config.mode === 'spectrum' ? 'active' : '', onClick: () => updateConfig({ mode: 'spectrum' }), title: "Spectrum View", children: "\uD83D\uDCCA" }), (0, jsx_runtime_1.jsx)("button", { className: config.mode === 'both' ? 'active' : '', onClick: () => updateConfig({ mode: 'both' }), title: "Combined View", children: "\uD83D\uDCCB" })] })] }), (0, jsx_runtime_1.jsx)("canvas", { ref: canvasRef, width: width, height: height, className: "visualizer-canvas", style: {
                    border: '1px solid #333',
                    borderRadius: '4px',
                    backgroundColor: backgroundColor
                } }), (0, jsx_runtime_1.jsxs)("div", { className: "visualizer-settings", children: [(0, jsx_runtime_1.jsxs)("div", { className: "setting-group", children: [(0, jsx_runtime_1.jsx)("label", { children: "Sensitivity" }), (0, jsx_runtime_1.jsx)("input", { type: "range", min: "0.1", max: "3.0", step: "0.1", value: config.sensitivity, onChange: (e) => updateConfig({ sensitivity: parseFloat(e.target.value) }) }), (0, jsx_runtime_1.jsx)("span", { children: config.sensitivity.toFixed(1) })] }), (0, jsx_runtime_1.jsxs)("div", { className: "setting-group", children: [(0, jsx_runtime_1.jsx)("label", { children: "Smoothing" }), (0, jsx_runtime_1.jsx)("input", { type: "range", min: "0.0", max: "0.95", step: "0.05", value: config.smoothing, onChange: (e) => updateConfig({ smoothing: parseFloat(e.target.value) }) }), (0, jsx_runtime_1.jsxs)("span", { children: [(config.smoothing * 100).toFixed(0), "%"] })] })] })] }));
};
exports.default = AudioVisualizer;
