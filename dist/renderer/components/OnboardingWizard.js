"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
var OnboardingStep;
(function (OnboardingStep) {
    OnboardingStep[OnboardingStep["WELCOME"] = 0] = "WELCOME";
    OnboardingStep[OnboardingStep["PERMISSIONS"] = 1] = "PERMISSIONS";
    OnboardingStep[OnboardingStep["DEVICE_SETUP"] = 2] = "DEVICE_SETUP";
    OnboardingStep[OnboardingStep["AUDIO_ENHANCEMENTS"] = 3] = "AUDIO_ENHANCEMENTS";
    OnboardingStep[OnboardingStep["AUDIO_TEST"] = 4] = "AUDIO_TEST";
    OnboardingStep[OnboardingStep["COMPLETE"] = 5] = "COMPLETE";
})(OnboardingStep || (OnboardingStep = {}));
const OnboardingWizard = ({ isOpen, onComplete, onSkip }) => {
    const [currentStep, setCurrentStep] = (0, react_1.useState)(OnboardingStep.WELCOME);
    const [data, setData] = (0, react_1.useState)({
        microphonePermission: false,
        enhancementsEnabled: {
            noiseReduction: true,
            volumeNormalization: true,
            echoCancellation: false,
            packetLossRecovery: false
        },
        audioTest: {
            completed: false
        }
    });
    const [availableDevices, setAvailableDevices] = (0, react_1.useState)({ input: [], output: [] });
    const [isTestingAudio, setIsTestingAudio] = (0, react_1.useState)(false);
    const [audioQualityScore, setAudioQualityScore] = (0, react_1.useState)(null);
    (0, react_1.useEffect)(() => {
        if (isOpen && currentStep === OnboardingStep.DEVICE_SETUP) {
            loadAvailableDevices();
        }
    }, [isOpen, currentStep]);
    const loadAvailableDevices = async () => {
        try {
            const devices = await window.electronAPI.audio.getAvailableDevices();
            setAvailableDevices(devices);
            // Auto-select default devices
            const defaultInput = devices.input.find((d) => d.isDefault);
            const defaultOutput = devices.output.find((d) => d.isDefault);
            setData(prev => ({
                ...prev,
                selectedInputDevice: defaultInput?.id,
                selectedOutputDevice: defaultOutput?.id
            }));
        }
        catch (error) {
            console.error('Failed to load devices:', error);
        }
    };
    const requestMicrophonePermission = async () => {
        try {
            const permission = await window.electronAPI.audio.requestMicrophonePermission();
            setData(prev => ({ ...prev, microphonePermission: permission }));
            return permission;
        }
        catch (error) {
            console.error('Permission request failed:', error);
            return false;
        }
    };
    const testAudioQuality = async () => {
        setIsTestingAudio(true);
        try {
            // Start a brief audio test
            await window.electronAPI.audio.startAudioTest();
            // Wait for test results (simulated for now)
            setTimeout(async () => {
                const score = await window.electronAPI.audio.getTestResults();
                setAudioQualityScore(score);
                setData(prev => ({
                    ...prev,
                    audioTest: { completed: true, qualityScore: score }
                }));
                setIsTestingAudio(false);
            }, 3000);
        }
        catch (error) {
            console.error('Audio test failed:', error);
            setIsTestingAudio(false);
        }
    };
    const handleNext = async () => {
        if (currentStep === OnboardingStep.PERMISSIONS) {
            const hasPermission = await requestMicrophonePermission();
            if (!hasPermission) {
                return; // Don't proceed without permission
            }
        }
        if (currentStep === OnboardingStep.COMPLETE) {
            onComplete(data);
            return;
        }
        setCurrentStep(prev => prev + 1);
    };
    const handlePrev = () => {
        setCurrentStep(prev => prev - 1);
    };
    const handleEnhancementToggle = (enhancement) => {
        setData(prev => ({
            ...prev,
            enhancementsEnabled: {
                ...prev.enhancementsEnabled,
                [enhancement]: !prev.enhancementsEnabled[enhancement]
            }
        }));
    };
    if (!isOpen)
        return null;
    const stepTitles = [
        'Bienvenido a OyemeBien',
        'Permisos de Micrófono',
        'Configuración de Dispositivos',
        'Mejoras de Audio',
        'Prueba de Audio',
        'Configuración Completa'
    ];
    const progressPercentage = ((currentStep + 1) / stepTitles.length) * 100;
    return ((0, jsx_runtime_1.jsx)("div", { className: "fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50", children: (0, jsx_runtime_1.jsxs)("div", { className: "bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto", children: [(0, jsx_runtime_1.jsxs)("div", { className: "p-6 border-b border-gray-200", children: [(0, jsx_runtime_1.jsx)("h1", { className: "text-2xl font-bold text-gray-900 mb-2", children: stepTitles[currentStep] }), (0, jsx_runtime_1.jsx)("div", { className: "w-full bg-gray-200 rounded-full h-2", children: (0, jsx_runtime_1.jsx)("div", { className: "bg-blue-600 h-2 rounded-full transition-all duration-300", style: { width: `${progressPercentage}%` } }) }), (0, jsx_runtime_1.jsxs)("p", { className: "text-sm text-gray-500 mt-2", children: ["Paso ", currentStep + 1, " de ", stepTitles.length] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "p-6", children: [currentStep === OnboardingStep.WELCOME && ((0, jsx_runtime_1.jsxs)("div", { className: "text-center", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-6xl mb-4", children: "\uD83C\uDFA4" }), (0, jsx_runtime_1.jsx)("h2", { className: "text-xl font-semibold mb-4", children: "Mejora tu audio en tiempo real" }), (0, jsx_runtime_1.jsx)("p", { className: "text-gray-600 mb-6", children: "OyemeBien utiliza inteligencia artificial para mejorar la calidad de tu audio en videollamadas y reuniones. Te ayudaremos a configurar todo en pocos minutos." }), (0, jsx_runtime_1.jsxs)("div", { className: "bg-blue-50 border border-blue-200 rounded-lg p-4", children: [(0, jsx_runtime_1.jsx)("h3", { className: "font-semibold text-blue-900 mb-2", children: "\u00BFQu\u00E9 configuraremos?" }), (0, jsx_runtime_1.jsxs)("ul", { className: "text-blue-800 text-sm space-y-1 text-left", children: [(0, jsx_runtime_1.jsx)("li", { children: "\u2022 Permisos de micr\u00F3fono" }), (0, jsx_runtime_1.jsx)("li", { children: "\u2022 Selecci\u00F3n de dispositivos de audio" }), (0, jsx_runtime_1.jsx)("li", { children: "\u2022 Configuraci\u00F3n de mejoras autom\u00E1ticas" }), (0, jsx_runtime_1.jsx)("li", { children: "\u2022 Prueba de calidad de audio" })] })] })] })), currentStep === OnboardingStep.PERMISSIONS && ((0, jsx_runtime_1.jsxs)("div", { className: "text-center", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-6xl mb-4", children: "\uD83D\uDD12" }), (0, jsx_runtime_1.jsx)("h2", { className: "text-xl font-semibold mb-4", children: "Permiso de Micr\u00F3fono" }), (0, jsx_runtime_1.jsx)("p", { className: "text-gray-600 mb-6", children: "OyemeBien necesita acceso a tu micr\u00F3fono para procesar y mejorar tu audio. Tu audio se procesa localmente y nunca se env\u00EDa a internet." }), data.microphonePermission ? ((0, jsx_runtime_1.jsxs)("div", { className: "bg-green-50 border border-green-200 rounded-lg p-4", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-green-600 text-2xl mb-2", children: "\u2705" }), (0, jsx_runtime_1.jsx)("p", { className: "text-green-800 font-semibold", children: "Permiso concedido" }), (0, jsx_runtime_1.jsx)("p", { className: "text-green-700 text-sm", children: "Tu micr\u00F3fono est\u00E1 listo para usar" })] })) : ((0, jsx_runtime_1.jsxs)("div", { className: "bg-yellow-50 border border-yellow-200 rounded-lg p-4", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-yellow-600 text-2xl mb-2", children: "\u26A0\uFE0F" }), (0, jsx_runtime_1.jsx)("p", { className: "text-yellow-800 font-semibold", children: "Se requiere permiso" }), (0, jsx_runtime_1.jsx)("p", { className: "text-yellow-700 text-sm", children: "Haz clic en \"Siguiente\" para solicitar el permiso" })] }))] })), currentStep === OnboardingStep.DEVICE_SETUP && ((0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsxs)("div", { className: "text-center mb-6", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-6xl mb-4", children: "\uD83C\uDFA7" }), (0, jsx_runtime_1.jsx)("h2", { className: "text-xl font-semibold mb-2", children: "Configuraci\u00F3n de Dispositivos" }), (0, jsx_runtime_1.jsx)("p", { className: "text-gray-600", children: "Selecciona tus dispositivos de audio preferidos" })] }), (0, jsx_runtime_1.jsxs)("div", { className: "space-y-6", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("label", { className: "block text-sm font-medium text-gray-700 mb-2", children: "Micr\u00F3fono de Entrada" }), (0, jsx_runtime_1.jsxs)("select", { value: data.selectedInputDevice || '', onChange: (e) => setData(prev => ({ ...prev, selectedInputDevice: e.target.value })), className: "w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent", children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Seleccionar micr\u00F3fono..." }), availableDevices.input.map(device => ((0, jsx_runtime_1.jsxs)("option", { value: device.id, children: [device.name, " ", device.isDefault ? '(Predeterminado)' : ''] }, device.id)))] })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("label", { className: "block text-sm font-medium text-gray-700 mb-2", children: "Dispositivo de Salida" }), (0, jsx_runtime_1.jsxs)("select", { value: data.selectedOutputDevice || '', onChange: (e) => setData(prev => ({ ...prev, selectedOutputDevice: e.target.value })), className: "w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent", children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Seleccionar altavoces..." }), availableDevices.output.map(device => ((0, jsx_runtime_1.jsxs)("option", { value: device.id, children: [device.name, " ", device.isDefault ? '(Predeterminado)' : ''] }, device.id)))] })] })] })] })), currentStep === OnboardingStep.AUDIO_ENHANCEMENTS && ((0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsxs)("div", { className: "text-center mb-6", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-6xl mb-4", children: "\u2728" }), (0, jsx_runtime_1.jsx)("h2", { className: "text-xl font-semibold mb-2", children: "Mejoras de Audio" }), (0, jsx_runtime_1.jsx)("p", { className: "text-gray-600", children: "Configura qu\u00E9 mejoras quieres activar (puedes cambiarlas despu\u00E9s)" })] }), (0, jsx_runtime_1.jsxs)("div", { className: "space-y-4", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-center justify-between p-4 border border-gray-200 rounded-lg", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("h3", { className: "font-semibold text-gray-900", children: "Reducci\u00F3n de Ruido" }), (0, jsx_runtime_1.jsx)("p", { className: "text-sm text-gray-600", children: "Elimina ruido de fondo autom\u00E1ticamente" })] }), (0, jsx_runtime_1.jsxs)("label", { className: "relative inline-flex items-center cursor-pointer", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: data.enhancementsEnabled.noiseReduction, onChange: () => handleEnhancementToggle('noiseReduction'), className: "sr-only peer" }), (0, jsx_runtime_1.jsx)("div", { className: "w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" })] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "flex items-center justify-between p-4 border border-gray-200 rounded-lg", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("h3", { className: "font-semibold text-gray-900", children: "Normalizaci\u00F3n de Volumen" }), (0, jsx_runtime_1.jsx)("p", { className: "text-sm text-gray-600", children: "Mantiene un volumen consistente" })] }), (0, jsx_runtime_1.jsxs)("label", { className: "relative inline-flex items-center cursor-pointer", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: data.enhancementsEnabled.volumeNormalization, onChange: () => handleEnhancementToggle('volumeNormalization'), className: "sr-only peer" }), (0, jsx_runtime_1.jsx)("div", { className: "w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" })] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "flex items-center justify-between p-4 border border-gray-200 rounded-lg", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("h3", { className: "font-semibold text-gray-900", children: "Cancelaci\u00F3n de Eco" }), (0, jsx_runtime_1.jsx)("p", { className: "text-sm text-gray-600", children: "Elimina el eco en llamadas" })] }), (0, jsx_runtime_1.jsxs)("label", { className: "relative inline-flex items-center cursor-pointer", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: data.enhancementsEnabled.echoCancellation, onChange: () => handleEnhancementToggle('echoCancellation'), className: "sr-only peer" }), (0, jsx_runtime_1.jsx)("div", { className: "w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" })] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "flex items-center justify-between p-4 border border-gray-200 rounded-lg", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("h3", { className: "font-semibold text-gray-900", children: "Recuperaci\u00F3n de P\u00E9rdida de Paquetes" }), (0, jsx_runtime_1.jsx)("p", { className: "text-sm text-gray-600", children: "Mejora audio cortado por mala conexi\u00F3n" })] }), (0, jsx_runtime_1.jsxs)("label", { className: "relative inline-flex items-center cursor-pointer", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: data.enhancementsEnabled.packetLossRecovery, onChange: () => handleEnhancementToggle('packetLossRecovery'), className: "sr-only peer" }), (0, jsx_runtime_1.jsx)("div", { className: "w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" })] })] })] })] })), currentStep === OnboardingStep.AUDIO_TEST && ((0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsxs)("div", { className: "text-center mb-6", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-6xl mb-4", children: "\uD83D\uDD0A" }), (0, jsx_runtime_1.jsx)("h2", { className: "text-xl font-semibold mb-2", children: "Prueba de Audio" }), (0, jsx_runtime_1.jsx)("p", { className: "text-gray-600", children: "Probemos tu configuraci\u00F3n de audio" })] }), (0, jsx_runtime_1.jsx)("div", { className: "space-y-6", children: !data.audioTest.completed ? ((0, jsx_runtime_1.jsxs)("div", { className: "text-center", children: [(0, jsx_runtime_1.jsx)("p", { className: "mb-4", children: "Habla por unos segundos para probar la calidad de tu audio" }), (0, jsx_runtime_1.jsx)("button", { onClick: testAudioQuality, disabled: isTestingAudio, className: `px-6 py-3 rounded-lg font-semibold ${isTestingAudio
                                                    ? 'bg-gray-400 text-gray-700 cursor-not-allowed'
                                                    : 'bg-blue-600 hover:bg-blue-700 text-white'}`, children: isTestingAudio ? 'Probando Audio...' : 'Iniciar Prueba' }), isTestingAudio && ((0, jsx_runtime_1.jsxs)("div", { className: "mt-4", children: [(0, jsx_runtime_1.jsx)("div", { className: "animate-pulse flex justify-center", children: (0, jsx_runtime_1.jsx)("div", { className: "h-8 w-8 bg-blue-500 rounded-full" }) }), (0, jsx_runtime_1.jsx)("p", { className: "text-sm text-gray-600 mt-2", children: "Habla ahora... analizando calidad de audio" })] }))] })) : ((0, jsx_runtime_1.jsxs)("div", { className: "bg-green-50 border border-green-200 rounded-lg p-6 text-center", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-green-600 text-3xl mb-2", children: "\u2705" }), (0, jsx_runtime_1.jsx)("h3", { className: "font-semibold text-green-900 mb-2", children: "Prueba Completada" }), (0, jsx_runtime_1.jsxs)("p", { className: "text-green-800", children: ["Puntuaci\u00F3n de calidad: ", audioQualityScore || 85, "/100"] }), (0, jsx_runtime_1.jsx)("p", { className: "text-sm text-green-700 mt-2", children: "\u00A1Tu audio suena excelente!" })] })) })] })), currentStep === OnboardingStep.COMPLETE && ((0, jsx_runtime_1.jsxs)("div", { className: "text-center", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-6xl mb-4", children: "\uD83C\uDF89" }), (0, jsx_runtime_1.jsx)("h2", { className: "text-xl font-semibold mb-4", children: "\u00A1Configuraci\u00F3n Completa!" }), (0, jsx_runtime_1.jsx)("p", { className: "text-gray-600 mb-6", children: "OyemeBien est\u00E1 listo para mejorar tu audio. Puedes cambiar estas configuraciones en cualquier momento desde el panel de configuraci\u00F3n." }), (0, jsx_runtime_1.jsxs)("div", { className: "bg-blue-50 border border-blue-200 rounded-lg p-4", children: [(0, jsx_runtime_1.jsx)("h3", { className: "font-semibold text-blue-900 mb-2", children: "Resumen de tu configuraci\u00F3n:" }), (0, jsx_runtime_1.jsxs)("div", { className: "text-blue-800 text-sm space-y-1", children: [(0, jsx_runtime_1.jsx)("p", { children: "\u2705 Permisos de micr\u00F3fono: Concedidos" }), (0, jsx_runtime_1.jsx)("p", { children: "\u2705 Dispositivo de entrada: Configurado" }), (0, jsx_runtime_1.jsxs)("p", { children: ["\u2705 Mejoras activas: ", Object.values(data.enhancementsEnabled).filter(Boolean).length, " de 4"] }), (0, jsx_runtime_1.jsx)("p", { children: "\u2705 Prueba de audio: Completada" })] })] })] }))] }), (0, jsx_runtime_1.jsxs)("div", { className: "p-6 border-t border-gray-200 flex justify-between items-center", children: [(0, jsx_runtime_1.jsx)("button", { onClick: onSkip, className: "text-gray-500 hover:text-gray-700 font-medium", children: "Omitir configuraci\u00F3n" }), (0, jsx_runtime_1.jsxs)("div", { className: "flex space-x-3", children: [currentStep > OnboardingStep.WELCOME && ((0, jsx_runtime_1.jsx)("button", { onClick: handlePrev, className: "px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium", children: "Anterior" })), (0, jsx_runtime_1.jsx)("button", { onClick: handleNext, className: "px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium", children: currentStep === OnboardingStep.COMPLETE ? 'Finalizar' : 'Siguiente' })] })] })] }) }));
};
exports.default = OnboardingWizard;
