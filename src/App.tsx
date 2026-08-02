import { useState } from 'react';
import './App.css';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { useDirectionAnalyzer } from './hooks/useDirectionAnalyzer';
import DirectionIndicator from './components/DirectionIndicator';
import WordDisplay from './components/WordDisplay';

function App() {
  const {
    transcript,
    isListening,
    isSupported,
    currentWordIndex,
    error: speechError,
    startListening,
    stopListening,
    resetTranscript,
  } = useSpeechRecognition();

  const {
    direction,
    isActive: directionActive,
    error: directionError,
    startAnalyzing,
    stopAnalyzing,
  } = useDirectionAnalyzer();

  const [isRunning, setIsRunning] = useState(false);

  const handleToggle = () => {
    if (isRunning) {
      stopListening();
      stopAnalyzing();
      setIsRunning(false);
    } else {
      resetTranscript();
      startListening();
      startAnalyzing();
      setIsRunning(true);
    }
  };

  const handleReset = () => {
    resetTranscript();
  };

  const error = speechError || directionError;

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="app-title">SoundScope</h1>
        <p className="app-subtitle">Real-time speech-to-text with directional audio</p>
      </header>

      {!isSupported && (
        <div className="browser-warning">
          Speech recognition is not supported in this browser. Try Chrome or Edge.
        </div>
      )}

      <main className="app-main">
        {/* Left: Direction Indicator */}
        <section className="panel panel-direction">
          <DirectionIndicator
            angle={direction.angle}
            energy={direction.energy}
            isStereo={direction.isStereo}
          />
        </section>

        {/* Center: Words */}
        <section className="panel panel-words">
          <WordDisplay
            words={transcript}
            currentWordIndex={currentWordIndex}
            isListening={isRunning}
          />
        </section>

        {/* Right: Controls & Info */}
        <section className="panel panel-controls">
          <div className="controls">
            <button
              className={`btn btn-primary ${isRunning ? 'btn-active' : ''}`}
              onClick={handleToggle}
              disabled={!isSupported}
            >
              <span className="btn-icon">
                {isRunning ? '■' : '●'}
              </span>
              {isRunning ? 'Stop' : 'Start'}
            </button>

            <button
              className="btn btn-secondary"
              onClick={handleReset}
              disabled={transcript.length === 0}
            >
              Clear
            </button>
          </div>

          <div className="status-section">
            <h3>Status</h3>
            <div className="status-row">
              <span className="status-label">Microphone</span>
              <span className={`status-dot ${isRunning ? 'status-active' : 'status-inactive'}`} />
              <span className="status-text">{isRunning ? 'Active' : 'Idle'}</span>
            </div>
            <div className="status-row">
              <span className="status-label">Speech</span>
              <span className={`status-dot ${isListening ? 'status-active' : 'status-inactive'}`} />
              <span className="status-text">{isListening ? 'Receiving' : 'Waiting'}</span>
            </div>
            <div className="status-row">
              <span className="status-label">Direction</span>
              <span className={`status-dot ${directionActive ? 'status-active' : 'status-inactive'}`} />
              <span className="status-text">{directionActive ? 'Analyzing' : 'Off'}</span>
            </div>
          </div>

          {error && (
            <div className="error-box">
              {error}
            </div>
          )}

          <div className="info-box">
            <h3>How it works</h3>
            <ul>
              <li>Press <strong>Start</strong> to begin listening</li>
              <li>Words appear as you speak</li>
              <li>The <strong>current word</strong> is highlighted and scaled</li>
              <li>The <strong>direction indicator</strong> shows where sound is coming from</li>
              <li>Stereo mics give accurate direction — mono shows frequency-based estimate</li>
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;