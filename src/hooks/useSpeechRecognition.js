import { useState, useRef, useCallback, useEffect } from 'react'

// Browser vendor prefixes vary
const SpeechRecognitionAPI =
  typeof window !== 'undefined'
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null

/**
 * useSpeechRecognition
 * Wraps the browser SpeechRecognition API into a clean React hook.
 *
 * Returns:
 *  - isSupported: boolean
 *  - isListening: boolean
 *  - transcript: final transcript text
 *  - interimTranscript: live, not-yet-finalized text
 *  - error: string | null
 *  - startListening(): void
 *  - stopListening(): void
 *  - resetTranscript(): void
 */
export function useSpeechRecognition({ lang = 'en-IN' } = {}) {
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [interimTranscript, setInterimTranscript] = useState('')
  const [error, setError] = useState(null)
  const recognitionRef = useRef(null)
  const shouldKeepListeningRef = useRef(false)
  const restartTimeoutRef = useRef(null)

  const isSupported = Boolean(SpeechRecognitionAPI)

  useEffect(() => {
    if (!isSupported) return

    const recognition = new SpeechRecognitionAPI()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = lang
    recognition.maxAlternatives = 1

    recognition.onresult = (event) => {
      let finalText = ''
      let interimText = ''

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]
        if (result.isFinal) {
          finalText += result[0].transcript
        } else {
          interimText += result[0].transcript
        }
      }

      if (finalText) {
        setTranscript((prev) => (prev ? `${prev} ${finalText}`.trim() : finalText.trim()))
        setInterimTranscript('')
      } else {
        setInterimTranscript(interimText)
      }
    }

    recognition.onerror = (event) => {
      const messages = {
        'not-allowed': 'Microphone access was denied. Please allow microphone permissions.',
        'no-speech': 'No speech was detected. Please try speaking again.',
        'audio-capture': 'No microphone was found. Please connect a microphone.',
        network: 'Network error during speech recognition. Check your connection.',
      }
      setError(messages[event.error] || `Speech recognition error: ${event.error}`)
      setIsListening(false)
      shouldKeepListeningRef.current = false
    }

    recognition.onend = () => {
      setInterimTranscript('')

      if (shouldKeepListeningRef.current) {
        restartTimeoutRef.current = window.setTimeout(() => {
          try {
            recognition.start()
          } catch {
            shouldKeepListeningRef.current = false
            setIsListening(false)
          }
        }, 150)
        return
      }

      setIsListening(false)
    }

    recognitionRef.current = recognition

    return () => {
      shouldKeepListeningRef.current = false
      if (restartTimeoutRef.current) {
        clearTimeout(restartTimeoutRef.current)
      }
      recognition.onresult = null
      recognition.onerror = null
      recognition.onend = null
      try {
        recognition.stop()
      } catch {
        /* no-op */
      }
    }
  }, [isSupported, lang])

  const startListening = useCallback(() => {
    if (!isSupported || !recognitionRef.current) {
      setError('Speech recognition is not supported in this browser. Try Chrome or Edge.')
      return
    }
    setError(null)
    setTranscript('')
    setInterimTranscript('')
    shouldKeepListeningRef.current = true
    try {
      recognitionRef.current.start()
      setIsListening(true)
    } catch (err) {
      // Fires if start() is called while already running
      shouldKeepListeningRef.current = false
      setError('Could not start microphone. Please try again.')
    }
  }, [isSupported])

  const stopListening = useCallback(() => {
    shouldKeepListeningRef.current = false
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {
        /* no-op */
      }
    }
    setIsListening(false)
  }, [])

  const resetTranscript = useCallback(() => {
    setTranscript('')
    setInterimTranscript('')
    setError(null)
  }, [])

  return {
    isSupported,
    isListening,
    transcript,
    interimTranscript,
    error,
    startListening,
    stopListening,
    resetTranscript,
  }
}
