import { useState } from 'react'

const LETTERS = ['A', 'B', 'C', 'D']

/**
 * QuizSection
 * Displays AI-generated MCQs. Teacher/students can click an option to
 * check it; correct/incorrect styling is revealed immediately. Includes
 * a "Read Aloud" action that speaks all questions + options using TTS,
 * and a "Reset" action to clear selections.
 */
export default function QuizSection({ quiz, isSpeaking, isSpeechSupported, onSpeak, onStop }) {
  const [selections, setSelections] = useState({}) // { questionIndex: optionIndex }

  if (!quiz || !quiz.questions || quiz.questions.length === 0) return null

  const handleSelect = (qIdx, oIdx) => {
    setSelections((prev) => ({ ...prev, [qIdx]: oIdx }))
  }

  const handleReset = () => setSelections({})

  const handleReadAloud = () => {
    const spoken = quiz.questions
      .map((q, i) => {
        const opts = q.options.map((o, j) => `Option ${LETTERS[j]}: ${o}`).join('. ')
        return `Question ${i + 1}. ${q.question}. ${opts}.`
      })
      .join(' ')
    onSpeak(spoken)
  }

  return (
    <div className="quiz-section">
      <h2>📝 Quiz{quiz.topic ? `: ${quiz.topic}` : ''}</h2>

      {quiz.questions.map((q, qIdx) => {
        const selected = selections[qIdx]
        const hasAnswered = selected !== undefined

        return (
          <div className="quiz-question" key={qIdx}>
            <div className="quiz-question-title">
              <span className="quiz-q-number">{qIdx + 1}</span>
              <span>{q.question}</span>
            </div>
            <div className="quiz-options">
              {q.options.map((option, oIdx) => {
                let cls = 'quiz-option'
                if (hasAnswered) {
                  if (oIdx === q.correctIndex) cls += ' correct'
                  else if (oIdx === selected) cls += ' incorrect'
                } else if (oIdx === selected) {
                  cls += ' selected'
                }

                return (
                  <button
                    key={oIdx}
                    className={cls}
                    onClick={() => handleSelect(qIdx, oIdx)}
                    disabled={hasAnswered}
                  >
                    <span className="option-letter">{LETTERS[oIdx]}</span>
                    <span>{option}</span>
                  </button>
                )
              })}
            </div>
            {hasAnswered && q.explanation && (
              <p style={{ marginTop: '12px', marginLeft: '32px', fontSize: '13.5px', color: 'var(--text-secondary)' }}>
                💡 {q.explanation}
              </p>
            )}
          </div>
        )
      })}

      <div className="quiz-actions">
        <button
          className="btn-secondary"
          onClick={isSpeaking ? onStop : handleReadAloud}
          disabled={!isSpeechSupported}
        >
          {isSpeaking ? '⏸️ Stop Reading' : '🔊 Read Quiz Aloud'}
        </button>
        <button className="btn-secondary" onClick={handleReset}>
          🔄 Reset Answers
        </button>
      </div>
    </div>
  )
}
