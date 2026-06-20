/**
 * AIResponse
 * Renders the AI's concept explanation in a clean card, with a button
 * to read it aloud using the browser's SpeechSynthesis API.
 */
export default function AIResponse({ text, isSpeaking, isSpeechSupported, onSpeak, onStop }) {
  if (!text) return null

  return (
    <div className="response-card">
      <div className="response-header">
        <h2>💡 Explanation</h2>
        <button
          className={`speak-btn ${isSpeaking ? 'speaking' : ''}`}
          onClick={isSpeaking ? onStop : () => onSpeak(text)}
          disabled={!isSpeechSupported}
          title={isSpeechSupported ? '' : 'Text-to-speech not supported in this browser'}
        >
          {isSpeaking ? '⏸️ Stop' : '🔊 Speak'}
        </button>
      </div>
      <div className="response-body">{renderFormattedText(text)}</div>
    </div>
  )
}

// Lightweight formatter: turns "- " lines into bullets and **bold** into <strong>
function renderFormattedText(text) {
  const lines = text.split('\n').filter((l) => l.trim().length > 0)
  const elements = []
  let currentList = []

  const flushList = (key) => {
    if (currentList.length > 0) {
      elements.push(
        <ul key={`ul-${key}`}>
          {currentList.map((item, idx) => (
            <li key={idx}>{renderBold(item)}</li>
          ))}
        </ul>
      )
      currentList = []
    }
  }

  lines.forEach((line, idx) => {
    const trimmed = line.trim()
    if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
      currentList.push(trimmed.replace(/^[-•]\s+/, ''))
    } else {
      flushList(idx)
      elements.push(<p key={`p-${idx}`}>{renderBold(trimmed)}</p>)
    }
  })
  flushList('end')

  return elements
}

// Converts **bold** markdown segments into <strong> tags
function renderBold(text) {
  const parts = text.split(/(\*\*.*?\*\*)/g)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i}>{part.slice(2, -2)}</strong>
    }
    return <span key={i}>{part}</span>
  })
}
