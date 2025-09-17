import React, { useState, useEffect } from 'react';

interface AudioDevice {
  id: string;
  name: string;
  isDefault: boolean;
  isVirtual: boolean;
}

interface OnboardingData {
  selectedInputDevice?: string;
  selectedOutputDevice?: string;
  microphonePermission: boolean;
  enhancementsEnabled: {
    noiseReduction: boolean;
    volumeNormalization: boolean;
    echoCancellation: boolean;
    packetLossRecovery: boolean;
  };
  audioTest: {
    completed: boolean;
    qualityScore?: number;
  };
}

interface OnboardingWizardProps {
  isOpen: boolean;
  onComplete: (data: OnboardingData) => void;
  onSkip: () => void;
}

enum OnboardingStep {
  WELCOME = 0,
  PERMISSIONS = 1,
  DEVICE_SETUP = 2,
  AUDIO_ENHANCEMENTS = 3,
  AUDIO_TEST = 4,
  COMPLETE = 5
}

const OnboardingWizard: React.FC<OnboardingWizardProps> = ({ isOpen, onComplete, onSkip }) => {
  const [currentStep, setCurrentStep] = useState<OnboardingStep>(OnboardingStep.WELCOME);
  const [data, setData] = useState<OnboardingData>({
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

  const [availableDevices, setAvailableDevices] = useState<{
    input: AudioDevice[];
    output: AudioDevice[];
  }>({ input: [], output: [] });

  const [isTestingAudio, setIsTestingAudio] = useState(false);
  const [audioQualityScore, setAudioQualityScore] = useState<number | null>(null);

  useEffect(() => {
    if (isOpen && currentStep === OnboardingStep.DEVICE_SETUP) {
      loadAvailableDevices();
    }
  }, [isOpen, currentStep]);

  const loadAvailableDevices = async () => {
    try {
      const devices = await window.electronAPI.audio.getAvailableDevices();
      setAvailableDevices(devices);

      // Auto-select default devices
      const defaultInput = devices.input.find((d: AudioDevice) => d.isDefault);
      const defaultOutput = devices.output.find((d: AudioDevice) => d.isDefault);

      setData(prev => ({
        ...prev,
        selectedInputDevice: defaultInput?.id,
        selectedOutputDevice: defaultOutput?.id
      }));
    } catch (error) {
      console.error('Failed to load devices:', error);
    }
  };

  const requestMicrophonePermission = async () => {
    try {
      const permission = await window.electronAPI.audio.requestMicrophonePermission();
      setData(prev => ({ ...prev, microphonePermission: permission }));
      return permission;
    } catch (error) {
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
    } catch (error) {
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

  const handleEnhancementToggle = (enhancement: keyof OnboardingData['enhancementsEnabled']) => {
    setData(prev => ({
      ...prev,
      enhancementsEnabled: {
        ...prev.enhancementsEnabled,
        [enhancement]: !prev.enhancementsEnabled[enhancement]
      }
    }));
  };

  if (!isOpen) return null;

  const stepTitles = [
    'Bienvenido a OyemeBien',
    'Permisos de Micrófono',
    'Configuración de Dispositivos',
    'Mejoras de Audio',
    'Prueba de Audio',
    'Configuración Completa'
  ];

  const progressPercentage = ((currentStep + 1) / stepTitles.length) * 100;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-gray-200">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {stepTitles[currentStep]}
          </h1>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progressPercentage}%` }}
            ></div>
          </div>
          <p className="text-sm text-gray-500 mt-2">
            Paso {currentStep + 1} de {stepTitles.length}
          </p>
        </div>

        {/* Content */}
        <div className="p-6">
          {currentStep === OnboardingStep.WELCOME && (
            <div className="text-center">
              <div className="text-6xl mb-4">🎤</div>
              <h2 className="text-xl font-semibold mb-4">
                Mejora tu audio en tiempo real
              </h2>
              <p className="text-gray-600 mb-6">
                OyemeBien utiliza inteligencia artificial para mejorar la calidad de tu audio
                en videollamadas y reuniones. Te ayudaremos a configurar todo en pocos minutos.
              </p>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="font-semibold text-blue-900 mb-2">¿Qué configuraremos?</h3>
                <ul className="text-blue-800 text-sm space-y-1 text-left">
                  <li>• Permisos de micrófono</li>
                  <li>• Selección de dispositivos de audio</li>
                  <li>• Configuración de mejoras automáticas</li>
                  <li>• Prueba de calidad de audio</li>
                </ul>
              </div>
            </div>
          )}

          {currentStep === OnboardingStep.PERMISSIONS && (
            <div className="text-center">
              <div className="text-6xl mb-4">🔒</div>
              <h2 className="text-xl font-semibold mb-4">
                Permiso de Micrófono
              </h2>
              <p className="text-gray-600 mb-6">
                OyemeBien necesita acceso a tu micrófono para procesar y mejorar tu audio.
                Tu audio se procesa localmente y nunca se envía a internet.
              </p>
              {data.microphonePermission ? (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="text-green-600 text-2xl mb-2">✅</div>
                  <p className="text-green-800 font-semibold">Permiso concedido</p>
                  <p className="text-green-700 text-sm">Tu micrófono está listo para usar</p>
                </div>
              ) : (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="text-yellow-600 text-2xl mb-2">⚠️</div>
                  <p className="text-yellow-800 font-semibold">Se requiere permiso</p>
                  <p className="text-yellow-700 text-sm">
                    Haz clic en "Siguiente" para solicitar el permiso
                  </p>
                </div>
              )}
            </div>
          )}

          {currentStep === OnboardingStep.DEVICE_SETUP && (
            <div>
              <div className="text-center mb-6">
                <div className="text-6xl mb-4">🎧</div>
                <h2 className="text-xl font-semibold mb-2">
                  Configuración de Dispositivos
                </h2>
                <p className="text-gray-600">
                  Selecciona tus dispositivos de audio preferidos
                </p>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Micrófono de Entrada
                  </label>
                  <select
                    value={data.selectedInputDevice || ''}
                    onChange={(e) => setData(prev => ({ ...prev, selectedInputDevice: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Seleccionar micrófono...</option>
                    {availableDevices.input.map(device => (
                      <option key={device.id} value={device.id}>
                        {device.name} {device.isDefault ? '(Predeterminado)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Dispositivo de Salida
                  </label>
                  <select
                    value={data.selectedOutputDevice || ''}
                    onChange={(e) => setData(prev => ({ ...prev, selectedOutputDevice: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Seleccionar altavoces...</option>
                    {availableDevices.output.map(device => (
                      <option key={device.id} value={device.id}>
                        {device.name} {device.isDefault ? '(Predeterminado)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {currentStep === OnboardingStep.AUDIO_ENHANCEMENTS && (
            <div>
              <div className="text-center mb-6">
                <div className="text-6xl mb-4">✨</div>
                <h2 className="text-xl font-semibold mb-2">
                  Mejoras de Audio
                </h2>
                <p className="text-gray-600">
                  Configura qué mejoras quieres activar (puedes cambiarlas después)
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                  <div>
                    <h3 className="font-semibold text-gray-900">Reducción de Ruido</h3>
                    <p className="text-sm text-gray-600">Elimina ruido de fondo automáticamente</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.enhancementsEnabled.noiseReduction}
                      onChange={() => handleEnhancementToggle('noiseReduction')}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                  <div>
                    <h3 className="font-semibold text-gray-900">Normalización de Volumen</h3>
                    <p className="text-sm text-gray-600">Mantiene un volumen consistente</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.enhancementsEnabled.volumeNormalization}
                      onChange={() => handleEnhancementToggle('volumeNormalization')}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                  <div>
                    <h3 className="font-semibold text-gray-900">Cancelación de Eco</h3>
                    <p className="text-sm text-gray-600">Elimina el eco en llamadas</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.enhancementsEnabled.echoCancellation}
                      onChange={() => handleEnhancementToggle('echoCancellation')}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                  <div>
                    <h3 className="font-semibold text-gray-900">Recuperación de Pérdida de Paquetes</h3>
                    <p className="text-sm text-gray-600">Mejora audio cortado por mala conexión</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.enhancementsEnabled.packetLossRecovery}
                      onChange={() => handleEnhancementToggle('packetLossRecovery')}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>
              </div>
            </div>
          )}

          {currentStep === OnboardingStep.AUDIO_TEST && (
            <div>
              <div className="text-center mb-6">
                <div className="text-6xl mb-4">🔊</div>
                <h2 className="text-xl font-semibold mb-2">
                  Prueba de Audio
                </h2>
                <p className="text-gray-600">
                  Probemos tu configuración de audio
                </p>
              </div>

              <div className="space-y-6">
                {!data.audioTest.completed ? (
                  <div className="text-center">
                    <p className="mb-4">
                      Habla por unos segundos para probar la calidad de tu audio
                    </p>
                    <button
                      onClick={testAudioQuality}
                      disabled={isTestingAudio}
                      className={`px-6 py-3 rounded-lg font-semibold ${
                        isTestingAudio
                          ? 'bg-gray-400 text-gray-700 cursor-not-allowed'
                          : 'bg-blue-600 hover:bg-blue-700 text-white'
                      }`}
                    >
                      {isTestingAudio ? 'Probando Audio...' : 'Iniciar Prueba'}
                    </button>
                    {isTestingAudio && (
                      <div className="mt-4">
                        <div className="animate-pulse flex justify-center">
                          <div className="h-8 w-8 bg-blue-500 rounded-full"></div>
                        </div>
                        <p className="text-sm text-gray-600 mt-2">
                          Habla ahora... analizando calidad de audio
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
                    <div className="text-green-600 text-3xl mb-2">✅</div>
                    <h3 className="font-semibold text-green-900 mb-2">
                      Prueba Completada
                    </h3>
                    <p className="text-green-800">
                      Puntuación de calidad: {audioQualityScore || 85}/100
                    </p>
                    <p className="text-sm text-green-700 mt-2">
                      ¡Tu audio suena excelente!
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {currentStep === OnboardingStep.COMPLETE && (
            <div className="text-center">
              <div className="text-6xl mb-4">🎉</div>
              <h2 className="text-xl font-semibold mb-4">
                ¡Configuración Completa!
              </h2>
              <p className="text-gray-600 mb-6">
                OyemeBien está listo para mejorar tu audio. Puedes cambiar estas configuraciones
                en cualquier momento desde el panel de configuración.
              </p>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="font-semibold text-blue-900 mb-2">Resumen de tu configuración:</h3>
                <div className="text-blue-800 text-sm space-y-1">
                  <p>✅ Permisos de micrófono: Concedidos</p>
                  <p>✅ Dispositivo de entrada: Configurado</p>
                  <p>✅ Mejoras activas: {Object.values(data.enhancementsEnabled).filter(Boolean).length} de 4</p>
                  <p>✅ Prueba de audio: Completada</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-200 flex justify-between items-center">
          <button
            onClick={onSkip}
            className="text-gray-500 hover:text-gray-700 font-medium"
          >
            Omitir configuración
          </button>

          <div className="flex space-x-3">
            {currentStep > OnboardingStep.WELCOME && (
              <button
                onClick={handlePrev}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
              >
                Anterior
              </button>
            )}
            <button
              onClick={handleNext}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
            >
              {currentStep === OnboardingStep.COMPLETE ? 'Finalizar' : 'Siguiente'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OnboardingWizard;