/**
 * Voice Learning Trainer Component
 * Interactive voice training interface
 */

import React, { useState, useEffect, useRef } from 'react';

interface VoiceLearningTrainerProps {
  isEnabled: boolean;
  learningProgress: number;
  currentProfileId: string | null;
}

interface TrainingSession {
  id: string;
  startTime: number;
  endTime?: number;
  duration?: number;
  samplesProcessed: number;
  qualityImprovement: number;
  status: 'active' | 'completed' | 'paused';
}

interface TrainingExercise {
  id: string;
  name: string;
  description: string;
  duration: number; // seconds
  instructions: string[];
  script?: string;
  category: 'basic' | 'environmental' | 'advanced';
}

export const VoiceLearningTrainer: React.FC<VoiceLearningTrainerProps> = ({
  isEnabled,
  learningProgress,
  currentProfileId
}) => {
  // State management
  const [isTraining, setIsTraining] = useState(false);
  const [currentSession, setCurrentSession] = useState<TrainingSession | null>(null);
  const [selectedExercise, setSelectedExercise] = useState<TrainingExercise | null>(null);
  const [sessionProgress, setSessionProgress] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [qualityScore, setQualityScore] = useState(0);

  // Refs
  const sessionTimerRef = useRef<NodeJS.Timeout | null>(null);
  const exerciseTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Training exercises
  const trainingExercises: TrainingExercise[] = [
    {
      id: 'basic-speaking',
      name: 'Basic Voice Calibration',
      description: 'Speak naturally to establish your baseline voice characteristics',
      duration: 60,
      category: 'basic',
      instructions: [
        'Speak in your normal, conversational voice',
        'Read the provided text naturally',
        'Maintain consistent volume and pace',
        'Avoid whispering or shouting'
      ],
      script: `
Hello, this is a voice calibration exercise. I am speaking in my normal, everyday voice.
The quick brown fox jumps over the lazy dog. This sentence contains all letters of the alphabet.
I enjoy using this voice enhancement technology to improve my audio quality during calls and meetings.
Technology has made communication much easier and more efficient in recent years.
`
    },
    {
      id: 'volume-variation',
      name: 'Volume Range Training',
      description: 'Train across different volume levels for better normalization',
      duration: 90,
      category: 'basic',
      instructions: [
        'Start with quiet speech, gradually increase volume',
        'Practice consistent volume control',
        'Include natural volume variations',
        'End with normal speaking volume'
      ],
      script: `
Starting with a quiet voice... Now speaking a bit louder...
Getting to normal conversation level... And now speaking clearly and confidently.
This exercise helps the system understand my full volume range and speaking dynamics.
`
    },
    {
      id: 'environmental',
      name: 'Environment Adaptation',
      description: 'Train voice recognition in different acoustic environments',
      duration: 120,
      category: 'environmental',
      instructions: [
        'Speak while simulating different environments',
        'Try speaking near different surfaces (wall, window)',
        'Test with background noise if available',
        'Maintain natural speech patterns'
      ]
    },
    {
      id: 'emotion-range',
      name: 'Emotional Range Training',
      description: 'Train across different emotional expressions and tones',
      duration: 180,
      category: 'advanced',
      instructions: [
        'Express different emotions naturally',
        'Vary your tone and inflection',
        'Include excitement, concern, happiness, and neutrality',
        'Keep speech clear and understandable'
      ],
      script: `
I'm excited about this new technology! It's really impressive how well it works.
Now speaking with concern: I hope the audio quality is coming through clearly.
In a happy tone: This is wonderful and I'm enjoying the training process.
Back to neutral: Technology continues to advance and improve our daily lives.
`
    },
    {
      id: 'pronunciation',
      name: 'Pronunciation & Clarity',
      description: 'Focus on clear pronunciation and speech clarity',
      duration: 120,
      category: 'advanced',
      instructions: [
        'Enunciate clearly and precisely',
        'Practice challenging word combinations',
        'Vary speech rate while maintaining clarity',
        'Focus on consonant and vowel distinction'
      ],
      script: `
Red leather, yellow leather. Unique New York. Toy boat, toy boat, toy boat.
The thirty-three thieves thought that they thrilled the throne throughout Thursday.
She sells seashells by the seashore. The shells she sells are surely seashells.
Peter Piper picked a peck of pickled peppers.
`
    }
  ];

  // Start training session
  const startTraining = async (exercise?: TrainingExercise) => {
    if (!isEnabled) {
      alert('Voice learning must be enabled to start training');
      return;
    }

    try {
      // Start learning session
      await window.electronAPI.invoke('voice-learning:start-learning-session', currentProfileId);

      const session: TrainingSession = {
        id: `session_${Date.now()}`,
        startTime: Date.now(),
        samplesProcessed: 0,
        qualityImprovement: 0,
        status: 'active'
      };

      setCurrentSession(session);
      setIsTraining(true);
      setSelectedExercise(exercise || null);
      setSessionProgress(0);

      // Start session timer
      sessionTimerRef.current = setInterval(() => {
        if (session.startTime) {
          const elapsed = (Date.now() - session.startTime) / 1000;
          const duration = exercise?.duration || 300; // Default 5 minutes
          const progress = Math.min(100, (elapsed / duration) * 100);
          setSessionProgress(progress);

          if (progress >= 100) {
            stopTraining();
          }
        }
      }, 1000);

      // Start audio monitoring
      startAudioMonitoring();

    } catch (error) {
      console.error('Failed to start training session:', error);
      alert('Failed to start training session');
    }
  };

  // Stop training session
  const stopTraining = async () => {
    try {
      // Stop learning session
      await window.electronAPI.invoke('voice-learning:stop-learning-session');

      if (currentSession) {
        const updatedSession: TrainingSession = {
          ...currentSession,
          endTime: Date.now(),
          duration: (Date.now() - currentSession.startTime) / 1000,
          status: 'completed'
        };
        setCurrentSession(updatedSession);
      }

      setIsTraining(false);
      setSelectedExercise(null);
      setSessionProgress(0);

      // Clear timers
      if (sessionTimerRef.current) {
        clearInterval(sessionTimerRef.current);
        sessionTimerRef.current = null;
      }

      // Stop audio monitoring
      stopAudioMonitoring();

    } catch (error) {
      console.error('Failed to stop training session:', error);
    }
  };

  // Audio monitoring
  const startAudioMonitoring = () => {
    // Listen for audio data updates
    const handleAudioData = (data: any) => {
      if (data && data.data) {
        // Calculate audio level
        const samples = data.data;
        let sum = 0;
        for (let i = 0; i < samples.length; i++) {
          sum += samples[i] * samples[i];
        }
        const rms = Math.sqrt(sum / samples.length);
        const level = Math.min(100, rms * 1000); // Scale for display
        setAudioLevel(level);
      }
    };

    const handleQualityUpdate = (quality: any) => {
      if (quality && typeof quality.overallScore === 'number') {
        setQualityScore(quality.overallScore);
      }
    };

    window.electronAPI.on('audio:data-update', handleAudioData);
    window.electronAPI.on('audio:quality-update', handleQualityUpdate);

    return () => {
      window.electronAPI.off('audio:data-update', handleAudioData);
      window.electronAPI.off('audio:quality-update', handleQualityUpdate);
    };
  };

  const stopAudioMonitoring = () => {
    // Audio monitoring cleanup is handled by the return function above
  };

  // Format time
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (sessionTimerRef.current) {
        clearInterval(sessionTimerRef.current);
      }
      if (exerciseTimerRef.current) {
        clearInterval(exerciseTimerRef.current);
      }
    };
  }, []);

  return (
    <div className="voice-learning-trainer">
      {/* Training Status */}
      <div className="trainer-status">
        <div className="status-header">
          <h3>Voice Training</h3>
          <div className="status-indicators">
            <div className={`indicator ${isEnabled ? 'active' : 'inactive'}`}>
              <span className="indicator-dot"></span>
              <span>Learning {isEnabled ? 'Enabled' : 'Disabled'}</span>
            </div>
            {isTraining && (
              <div className="indicator active">
                <span className="indicator-dot recording"></span>
                <span>Training Active</span>
              </div>
            )}
          </div>
        </div>

        {/* Progress overview */}
        <div className="progress-overview">
          <div className="progress-item">
            <span className="progress-label">Overall Progress</span>
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{ width: `${learningProgress}%` }}
              ></div>
            </div>
            <span className="progress-value">{learningProgress.toFixed(0)}%</span>
          </div>

          {isTraining && (
            <div className="progress-item">
              <span className="progress-label">Session Progress</span>
              <div className="progress-bar">
                <div
                  className="progress-fill training"
                  style={{ width: `${sessionProgress}%` }}
                ></div>
              </div>
              <span className="progress-value">{sessionProgress.toFixed(0)}%</span>
            </div>
          )}
        </div>
      </div>

      {/* Active Training Session */}
      {isTraining && currentSession ? (
        <div className="active-training">
          <div className="training-header">
            <h4>
              {selectedExercise ? selectedExercise.name : 'Free Training Session'}
            </h4>
            <button
              className="stop-button"
              onClick={stopTraining}
            >
              Stop Training
            </button>
          </div>

          {/* Real-time feedback */}
          <div className="training-feedback">
            <div className="feedback-row">
              <div className="feedback-item">
                <span className="feedback-label">Audio Level</span>
                <div className="audio-level-meter">
                  <div
                    className="level-bar"
                    style={{ width: `${audioLevel}%` }}
                  ></div>
                </div>
                <span className="feedback-value">{audioLevel.toFixed(0)}%</span>
              </div>

              <div className="feedback-item">
                <span className="feedback-label">Quality Score</span>
                <div className="quality-indicator">
                  <span className={`quality-score ${qualityScore >= 80 ? 'excellent' : qualityScore >= 60 ? 'good' : 'fair'}`}>
                    {qualityScore.toFixed(0)}%
                  </span>
                </div>
              </div>

              <div className="feedback-item">
                <span className="feedback-label">Session Time</span>
                <span className="session-time">
                  {formatTime((Date.now() - currentSession.startTime) / 1000)}
                </span>
              </div>
            </div>
          </div>

          {/* Exercise instructions */}
          {selectedExercise && (
            <div className="exercise-instructions">
              <h5>Instructions</h5>
              <ul>
                {selectedExercise.instructions.map((instruction, index) => (
                  <li key={index}>{instruction}</li>
                ))}
              </ul>

              {selectedExercise.script && (
                <div className="exercise-script">
                  <h5>Reading Script</h5>
                  <div className="script-text">
                    {selectedExercise.script}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Training Exercises */
        <div className="training-exercises">
          <div className="exercises-header">
            <h4>Training Exercises</h4>
            <p>Select an exercise to improve voice recognition for specific scenarios</p>
          </div>

          <div className="exercises-grid">
            {trainingExercises.map(exercise => (
              <div key={exercise.id} className={`exercise-card ${exercise.category}`}>
                <div className="exercise-header">
                  <h5>{exercise.name}</h5>
                  <span className="exercise-category">{exercise.category}</span>
                </div>

                <p className="exercise-description">{exercise.description}</p>

                <div className="exercise-details">
                  <span className="exercise-duration">
                    Duration: {formatTime(exercise.duration)}
                  </span>
                </div>

                <button
                  className="exercise-button"
                  onClick={() => startTraining(exercise)}
                  disabled={!isEnabled}
                >
                  Start Exercise
                </button>
              </div>
            ))}
          </div>

          {/* Quick training option */}
          <div className="quick-training">
            <div className="quick-training-card">
              <h5>Quick Training</h5>
              <p>Start a free-form training session without specific exercises</p>
              <button
                className="quick-training-button"
                onClick={() => startTraining()}
                disabled={!isEnabled}
              >
                Start Quick Training
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Training Tips */}
      <div className="training-tips">
        <h4>💡 Training Tips</h4>
        <ul>
          <li>Find a quiet environment for best results</li>
          <li>Speak naturally and maintain consistent volume</li>
          <li>Complete multiple short sessions rather than one long session</li>
          <li>Try different exercises to improve various aspects of voice recognition</li>
          <li>Regular training helps maintain and improve profile accuracy</li>
        </ul>
      </div>
    </div>
  );
};