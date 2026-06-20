import { useState, useCallback, useEffect, useRef } from 'react'

/**
 * useSpeechSynthesis
 * Wraps the browser SpeechSynthesis API for reading AI responses aloud.
 *
 * Returns:
 *  - isSupported: boolean
 *  - isSpeaking: boolean
 *  - speak(text): void
 *  - stop(): void
 */
export function useSpeechSynthesis() {
  const [isSpeaking, setIsSpeaking] = useState(false)
  const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window
  const utteranceRef = useRef(null)

  useEffect(() => {
    return () => {
      if (isSupported) window.speechSynthesis.cancel()
    }
  }, [isSupported])

  const speak = useCallback(
    (text) => {
      if (!isSupported || !text) return

      // Strip markdown-ish characters so they aren't read aloud literally
      const cleanText = text
        .replace(/\*\*/g, '')
        .replace(/[-•]\s+/g, '. ')
        .replace(/\n+/g, '. ')

      window.speechSynthesis.cancel()

      const utterance = new SpeechSynthesisUtterance(cleanText)
      utterance.lang = 'hi-IN' // Hinglish reads reasonably well with Hindi-India voice
      utterance.rate = 0.95
      utterance.pitch = 1

      utterance.onstart = () => setIsSpeaking(true)
      utterance.onend = () => setIsSpeaking(false)
      utterance.onerror = () => setIsSpeaking(false)

      utteranceRef.current = utterance
      window.speechSynthesis.speak(utterance)
    },
    [isSupported]
  )

  const stop = useCallback(() => {
    if (isSupported) {
      window.speechSynthesis.cancel()
      setIsSpeaking(false)
    }
  }, [isSupported])

  return { isSupported, isSpeaking, speak, stop }
}
