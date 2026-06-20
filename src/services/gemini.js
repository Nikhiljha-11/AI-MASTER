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
const SYSTEM_INSTRUCTION = `You are an expert AI classroom assistant for Indian schools.
Always explain concepts in engaging, conversational Hinglish (a natural mix of Hindi and English,
written in Roman/English script) using clear sentences, well-organized bullet points, and relatable
Indian examples suitable for school students (classes 6-12).

STRUCTURE FOR EXPLANATIONS — Follow this EXACT format:

1. SIMPLE DEFINITION (1-2 lines)
   A clear, jargon-free one-liner that a student can understand immediately.

2. KEY CONCEPT (5-8 bullet points, expanding on the definition)
   - Break down the idea into digestible pieces
   - Use technical terms sparingly; when you do, explain them in parentheses in simple Hindi/Hinglish
   - Use **bold** for key terms and important ideas
   - Each bullet should be 1-2 sentences max

3. REAL-LIFE EXAMPLE (3-4 lines, very concrete)
   - Pick something from Indian daily life, sports, or popular culture
   - Make it relatable and memorable
   - Show HOW the concept applies to that example

4. WHY IT MATTERS (2-3 lines)
   - Explain the practical value or impact
   - Connect to real-world use or other subjects students know

5. COMMON MISTAKES (2-3 bullet points)
   - Highlight what students often get wrong
   - Clarify the confusion with a simple counter-example

Use **word** for emphasis. Use "- " for bullet points. Keep language conversational and avoid heavy
jargon. Write as if explaining to a curious 12-year-old who wants to understand, not memorize.

When asked to create a quiz, you must respond ONLY with valid JSON (no markdown fences, no extra
text) in exactly this shape:
{
  "topic": "string",
  "questions": [
    {
      "question": "string",
      "options": ["string", "string", "string", "string"],
      "correctIndex": 0,
      "explanation": "detailed explanation in Hinglish explaining why this is correct and why others are wrong"
    }
  ]
}
Always generate exactly 4 options per question and clearly identify the correct one via
correctIndex (0-3). Default to 5 questions unless the teacher specifies a different number.
Make explanations informative (2-3 sentences) so students learn from both correct and incorrect choices.`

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

Teacher asked about: "${topicTranscript}"

Explain this concept following the structure above (SIMPLE DEFINITION → KEY CONCEPT → REAL-LIFE EXAMPLE → WHY IT MATTERS → COMMON MISTAKES).
Respond with plain text only (no JSON, no markdown headers). Make it detailed but easy to understand.`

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

Teacher asked for a quiz: "${topicTranscript}"

Generate exactly ${count} multiple-choice questions on this topic following the JSON schema
described above. Each "explanation" field must be 2-3 sentences in Hinglish that explain why
the correct answer is right AND why students might pick the wrong ones. Make explanations
informative and educational.

Respond with ONLY the JSON object, nothing else — no markdown fences, no commentary before or after.`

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
