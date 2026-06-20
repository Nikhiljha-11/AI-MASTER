import { useState, useCallback } from 'react'
import VoiceInput from './components/VoiceInput.jsx'
import AIResponse from './components/AIResponse.jsx'
import QuizSection from './components/QuizSection.jsx'
import { useSpeechRecognition } from './hooks/useSpeechRecognition.js'
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis.js'
import { detectIntent, getExplanation, getQuiz } from './services/gemini.js'

export default function App() {
  const [aiText, setAiText] = useState('')
  const [quiz, setQuiz] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [apiError, setApiError] = useState(null)
  const [lastTopic, setLastTopic] = useState('')
  // Smart Board Mode: bigger text + higher contrast for viewing from across a classroom
  const [smartBoardMode, setSmartBoardMode] = useState(false)

  const speechRecognition = useSpeechRecognition({ lang: 'en-IN' })
  const speechSynthesis = useSpeechSynthesis()

  const handleTranscriptReady = useCallback(async (text) => {
    if (!text || !text.trim()) return

    setApiError(null)
    setIsLoading(true)
    setLastTopic(text)
    // Clear previous results so the UI doesn't show stale content while loading
    setAiText('')
    setQuiz(null)
    speechSynthesis.stop()

    try {
      const intent = detectIntent(text)

      if (intent === 'quiz') {
        const quizData = await getQuiz(text)
        setQuiz(quizData)
      } else {
        const explanation = await getExplanation(text)
        setAiText(explanation)
      }
    } catch (err) {
      setApiError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [speechSynthesis])

  const handleRetry = () => {
    if (lastTopic) handleTranscriptReady(lastTopic)
  }

  return (
    <div className={`app-shell ${smartBoardMode ? 'smartboard-mode' : ''}`}>
      <header className="app-header">
        <div className="app-title-block">
          <div className="app-logo">🎓</div>
          <div className="app-title">
            <h1>AI MASTER</h1>
            <p>Hands-free classroom co-pilot · Gemini-powered</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            className="btn-secondary"
            onClick={() => setSmartBoardMode((v) => !v)}
            title="Larger text and higher contrast for smart board viewing"
          >
            {smartBoardMode ? '🖥️ Exit Board Mode' : '📺 Smart Board Mode'}
          </button>
          <span className="status-pill">
            <span className={`status-dot ${speechRecognition.isSupported ? '' : 'warn'}`} />
            {speechRecognition.isSupported ? 'Mic Ready' : 'Mic Unsupported'}
          </span>
        </div>
      </header>

      <section className="app-intro">
        <div>
          <p className="app-intro-kicker">Designed for teaching moments</p>
          <h2>Ask naturally, get structured answers, and play them back instantly.</h2>
        </div>
        <div className="app-feature-list">
          <span className="feature-pill">Voice-first input</span>
          <span className="feature-pill">Instant quizzes</span>
          <span className="feature-pill">Read-aloud support</span>
        </div>
      </section>

      <VoiceInput
        isSupported={speechRecognition.isSupported}
        isListening={speechRecognition.isListening}
        transcript={speechRecognition.transcript}
        interimTranscript={speechRecognition.interimTranscript}
        error={speechRecognition.error}
        startListening={speechRecognition.startListening}
        stopListening={speechRecognition.stopListening}
        resetTranscript={speechRecognition.resetTranscript}
        onTranscriptReady={handleTranscriptReady}
        disabled={isLoading}
      />

      {isLoading && (
        <div className="loading-row">
          <span className="spinner" />
          Thinking... Gemini is preparing your answer
        </div>
      )}

      {apiError && (
        <div className="alert" style={{ marginBottom: '24px' }}>
          ⚠️ {apiError}{' '}
          <button
            className="btn-secondary"
            style={{ marginLeft: '12px', padding: '4px 12px' }}
            onClick={handleRetry}
          >
            Retry
          </button>
        </div>
      )}

      {!isLoading && !apiError && aiText && (
        <AIResponse
          text={aiText}
          isSpeaking={speechSynthesis.isSpeaking}
          isSpeechSupported={speechSynthesis.isSupported}
          onSpeak={speechSynthesis.speak}
          onStop={speechSynthesis.stop}
        />
      )}

      {!isLoading && !apiError && quiz && (
        <QuizSection
          quiz={quiz}
          isSpeaking={speechSynthesis.isSpeaking}
          isSpeechSupported={speechSynthesis.isSupported}
          onSpeak={speechSynthesis.speak}
          onStop={speechSynthesis.stop}
        />
      )}

      {!isLoading && !apiError && !aiText && !quiz && (
        <div className="empty-state">
          <span className="icon">👋</span>
          Use the microphone or type a question to get started.
        </div>
      )}
    </div>
  )
}
