import { useEffect, useState } from 'react'

/**
 * VoiceInput
 * Handles the microphone button UI, live transcript display, and
 * surfaces speech-recognition errors. Calls onTranscriptReady(text)
 * once a final transcript is captured.
 */
export default function VoiceInput({
  isSupported,
  isListening,
  transcript,
  interimTranscript,
  error,
  startListening,
  stopListening,
  resetTranscript,
  onTranscriptReady,
  disabled,
}) {
  const [typedQuestion, setTypedQuestion] = useState('')

  // When recognition stops and we have a final transcript, hand it off
  useEffect(() => {
    if (!isListening && transcript) {
      onTranscriptReady(transcript)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isListening, transcript])

  const handleMicClick = () => {
    if (isListening) {
      stopListening()
    } else {
      resetTranscript()
      startListening()
    }
  }

  const handleChipClick = (text) => {
    resetTranscript()
    onTranscriptReady(text)
  }

  const handleTypedSubmit = (event) => {
    event.preventDefault()
    const question = typedQuestion.trim()
    if (!question || disabled) return

    setTypedQuestion('')
    resetTranscript()
    onTranscriptReady(question)
  }

  return (
    <div className="voice-panel">
      <button
        className={`mic-button ${isListening ? 'listening' : ''}`}
        onClick={handleMicClick}
        disabled={disabled || !isSupported}
        aria-label={isListening ? 'Stop listening' : 'Start listening'}
        title={isListening ? 'Click to stop' : 'Click and speak'}
      >
        {isListening ? '⏹️' : '🎤'}
      </button>

      <p className="mic-hint">
        {!isSupported ? (
          <span style={{ color: 'var(--danger)' }}>
            Speech recognition isn't supported in this browser. Please use Chrome or Edge.
          </span>
        ) : isListening ? (
          <>🔴 Listening... click again to stop</>
        ) : (
          <>
            Click the mic and ask a question, e.g. <strong>"Explain photosynthesis"</strong> or{' '}
            <strong>"Generate 5 MCQs on Binary Search"</strong>
          </>
        )}
      </p>

      <form className="typed-question-card" onSubmit={handleTypedSubmit}>
        <label className="typed-question-label" htmlFor="typed-question-input">
          Or type your question here
        </label>
        <div className="typed-question-row">
          <textarea
            id="typed-question-input"
            className="typed-question-input"
            value={typedQuestion}
            onChange={(event) => setTypedQuestion(event.target.value)}
            placeholder="Example: Explain photosynthesis in simple words"
            rows={2}
            disabled={disabled}
          />
          <button className="btn-secondary typed-question-submit" type="submit" disabled={disabled || !typedQuestion.trim()}>
            Ask
          </button>
        </div>
      </form>

      <div className="example-chips">
        <button className="chip" onClick={() => handleChipClick('Explain Newton\'s First Law')}>
          Explain Newton's First Law
        </button>
        <button className="chip" onClick={() => handleChipClick('Generate 5 MCQs on Photosynthesis')}>
          Quiz on Photosynthesis
        </button>
        <button className="chip" onClick={() => handleChipClick('Explain Binary Search algorithm')}>
          Explain Binary Search
        </button>
      </div>

      {(transcript || interimTranscript) && (
        <div className={`transcript-box ${interimTranscript && !transcript ? 'interim' : ''}`}>
          <span className="label">🗣️ What you said</span>
          {transcript || interimTranscript}
        </div>
      )}

      {error && <div className="alert">⚠️ {error}</div>}
    </div>
  )
}
