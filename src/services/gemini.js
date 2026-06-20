import { GoogleGenAI } from '@google/genai'

// ---------------------------------------------------------------------------
// Gemini client setup
// ---------------------------------------------------------------------------
const API_KEY = import.meta.env.VITE_GEMINI_API_KEY
const MODEL_NAME = 'gemini-2.5-flash'

let ai = null

function getClient() {
  if (!API_KEY) {
    throw new Error(
      'Gemini API key is missing. Add VITE_GEMINI_API_KEY to your .env file and restart the dev server.'
    )
  }
  if (!ai) {
    ai = new GoogleGenAI({ apiKey: API_KEY })
  }
  return ai
}

// ---------------------------------------------------------------------------
// System prompt — sets the persona & teaching style for every request
// ---------------------------------------------------------------------------
const SYSTEM_INSTRUCTION = `You are an AI classroom assistant for Indian schools.
Always explain concepts in simple, conversational Hinglish (a natural mix of Hindi and English,
written in Roman/English script) using short sentences, bullet points, relatable Indian examples,
and student-friendly language suitable for school students (classes 6-12).

Formatting rules for explanations:
- Start with a one-line simple definition.
- Follow with 3-6 bullet points breaking the concept down.
- Include at least one relatable real-life example.
- Keep sentences short and easy to read aloud.
- Avoid heavy jargon; if a technical term is needed, explain it immediately in simple words.
- Do NOT use markdown headers (#). Use plain text with "- " for bullet points and **word** for
  emphasis where helpful.

When asked to create a quiz, you must respond ONLY with valid JSON (no markdown fences, no extra
text) in exactly this shape:
{
  "topic": "string",
  "questions": [
    {
      "question": "string",
      "options": ["string", "string", "string", "string"],
      "correctIndex": 0,
      "explanation": "short string explaining why the answer is correct, in Hinglish"
    }
  ]
}
Always generate exactly 4 options per question and clearly identify the correct one via
correctIndex (0-3). Default to 5 questions unless the teacher specifies a different number.`

// ---------------------------------------------------------------------------
// Intent detection — figure out if the teacher wants an explanation or a quiz
// ---------------------------------------------------------------------------
const QUIZ_KEYWORDS = [
  'quiz', 'mcq', 'mcqs', 'multiple choice', 'test', 'questions on',
  'generate questions', 'create a quiz', 'banao quiz', 'prashn',
]

export function detectIntent(transcript) {
  const lower = transcript.toLowerCase()
  const isQuiz = QUIZ_KEYWORDS.some((kw) => lower.includes(kw))
  return isQuiz ? 'quiz' : 'explanation'
}

// Try to pull a requested question count out of the transcript, e.g. "5 MCQs"
function extractQuestionCount(transcript) {
  const match = transcript.match(/(\d+)\s*(mcqs?|questions?)/i)
  if (match) {
    const n = parseInt(match[1], 10)
    if (n > 0 && n <= 15) return n
  }
  return 5
}

// ---------------------------------------------------------------------------
// Public API: getExplanation
// ---------------------------------------------------------------------------
export async function getExplanation(topicTranscript) {
  const client = getClient()
  const prompt = `${SYSTEM_INSTRUCTION}

Teacher said: "${topicTranscript}"

Explain this concept following the formatting rules above. Respond with plain text only
(no JSON, no markdown headers).`

  try {
    const response = await client.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
    })
    const text = response.text
    if (!text || !text.trim()) {
      throw new Error('Gemini returned an empty response.')
    }
    return text.trim()
  } catch (err) {
    throw normalizeError(err)
  }
}

// ---------------------------------------------------------------------------
// Public API: getQuiz
// ---------------------------------------------------------------------------
export async function getQuiz(topicTranscript) {
  const client = getClient()
  const count = extractQuestionCount(topicTranscript)

  const prompt = `${SYSTEM_INSTRUCTION}

Teacher said: "${topicTranscript}"

Generate exactly ${count} multiple-choice questions on this topic following the JSON schema
described above. Respond with ONLY the JSON object, nothing else — no markdown fences, no
commentary before or after.`

  try {
    const response = await client.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
    })
    let text = (response.text || '').trim()

    // Defensive cleanup in case the model wraps JSON in markdown fences anyway
    text = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '')

    let parsed
    try {
      parsed = JSON.parse(text)
    } catch {
      throw new Error('AI response was not valid JSON. Please try asking again.')
    }

    if (!parsed.questions || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
      throw new Error('AI did not return any quiz questions. Please try again.')
    }

    // Validate / sanitize each question
    parsed.questions = parsed.questions
      .filter((q) => q && Array.isArray(q.options) && q.options.length === 4)
      .map((q) => ({
        question: String(q.question || '').trim(),
        options: q.options.map((o) => String(o).trim()),
        correctIndex:
          Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex <= 3
            ? q.correctIndex
            : 0,
        explanation: String(q.explanation || '').trim(),
      }))

    if (parsed.questions.length === 0) {
      throw new Error('AI returned malformed quiz data. Please try again.')
    }

    return parsed
  } catch (err) {
    throw normalizeError(err)
  }
}

// ---------------------------------------------------------------------------
// Error normalization — turn raw SDK / network errors into friendly messages
// ---------------------------------------------------------------------------
function normalizeError(err) {
  const msg = err?.message || String(err)

  if (msg.includes('API key') || msg.includes('API_KEY_INVALID')) {
    return new Error('Invalid or missing Gemini API key. Check your .env file.')
  }
  if (msg.includes('404') || msg.toLowerCase().includes('not found')) {
    return new Error('The Gemini model name is invalid or has been retired. Check the model ID in services/gemini.js against the current Gemini API docs.')
  }
  if (msg.includes('429') || msg.toLowerCase().includes('quota')) {
    return new Error('Gemini API rate limit reached. Please wait a moment and try again.')
  }
  if (msg.toLowerCase().includes('fetch') || msg.toLowerCase().includes('network')) {
    return new Error('Network error while contacting Gemini. Check your internet connection.')
  }
  return new Error(msg || 'Something went wrong while talking to Gemini.')
}
