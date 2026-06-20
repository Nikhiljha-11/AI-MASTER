# 🎓 Voice-Enabled AI Teaching Assistant

A hands-free, voice-powered classroom co-pilot built with **React + Vite**, **Google Gemini**, and the browser's native **Speech Recognition** and **Speech Synthesis** APIs.

Built for the **Connecting Dreams Foundation — Round 2 Technical Assignment (Option A)**.

---

## ✨ Features

### 1. Live Concept Simplification
- Teacher clicks the mic 🎤 and asks a question (e.g. *"Explain photosynthesis"*).
- Speech is converted to text in the browser (no audio is uploaded anywhere).
- The transcript is sent to **Google Gemini**, which returns a simple **Hinglish** explanation with bullet points and a relatable example.
- The explanation is shown in a clean card and can be **read aloud** with one click.

### 2. Voice-Triggered Quiz Generation
- Teacher says something like *"Generate 5 MCQs on Binary Search"* or *"Create a quiz on Photosynthesis."*
- The app detects quiz intent automatically and asks Gemini for structured JSON: 4-option MCQs with the correct answer marked.
- Quiz renders as interactive cards — click an option to instantly see if it's correct, with a short explanation.
- The whole quiz can also be **read aloud**.

---

## 🗂 Folder Structure

```
voice-ai-teacher/
├── public/
│   └── mic.svg                  # favicon
├── src/
│   ├── components/
│   │   ├── VoiceInput.jsx       # mic button + transcript + example chips
│   │   ├── AIResponse.jsx       # explanation card + speak button
│   │   └── QuizSection.jsx      # interactive MCQ quiz UI
│   ├── hooks/
│   │   ├── useSpeechRecognition.js  # wraps browser SpeechRecognition
│   │   └── useSpeechSynthesis.js    # wraps browser SpeechSynthesis
│   ├── services/
│   │   └── gemini.js            # Gemini API calls, prompt design, intent detection
│   ├── App.jsx                  # top-level orchestration
│   ├── main.jsx                 # React entry point
│   └── index.css                # all styling (dark, smartboard-friendly theme)
├── index.html
├── package.json
├── vite.config.js
├── .env.example
├── .gitignore
└── README.md
```

---

## 🧰 Tech Stack

| Layer            | Technology                                   |
|-------------------|-----------------------------------------------|
| Frontend          | React 18 + Vite + JavaScript                  |
| AI / LLM          | Google Gemini (`gemini-2.5-flash`) via `@google/genai` |
| Speech-to-Text    | Browser `SpeechRecognition` API               |
| Text-to-Speech    | Browser `SpeechSynthesis` API                 |
| Styling           | Plain CSS (CSS variables, no framework needed)|
| Deployment        | Vercel                                        |

---

## ⚙️ Local Setup

### 1. Prerequisites
- Node.js **18+**
- A free **Google Gemini API key** from [Google AI Studio](https://aistudio.google.com/app/apikey)
- A Chromium-based browser (**Chrome or Edge** — required for `SpeechRecognition` support; Firefox/Safari support is limited or absent)

### 2. Clone & Install
```bash
git clone https://github.com/<your-username>/voice-ai-teacher.git
cd voice-ai-teacher
npm install
```

### 3. Configure Environment Variables
Copy the example file and add your key:
```bash
cp .env.example .env
```
Edit `.env`:
```
VITE_GEMINI_API_KEY=your_actual_gemini_api_key_here
```

> ⚠️ The variable **must** be prefixed with `VITE_` — Vite only exposes env vars to client code if they start with `VITE_`. Never commit your real `.env` file (it's already in `.gitignore`).

### 4. Run the Dev Server
```bash
npm run dev
```
Open the printed local URL (usually `http://localhost:5173`) in **Chrome**.

Your browser will ask for **microphone permission** — click **Allow**.

### 5. Build for Production
```bash
npm run build
npm run preview   # optional: preview the production build locally
```

---

## 🗣 How to Use

1. Click the big microphone button.
2. Speak a topic, e.g.:
   - *"Explain Newton's First Law"*
   - *"What is photosynthesis"*
3. The app shows your transcript, then displays a Hinglish explanation card.
4. Click **🔊 Speak** to have it read aloud.
5. To generate a quiz, say something like:
   - *"Generate 5 MCQs on Binary Search"*
   - *"Create a quiz on the Solar System"*
6. Click any option in the quiz to instantly see right/wrong feedback, or use **🔊 Read Quiz Aloud**.

You can also click the example chips below the mic button to try it instantly without speaking.

---

## 🧠 How Intent Detection Works

`src/services/gemini.js` checks the transcript for quiz-related keywords (`quiz`, `mcq`, `test`, `questions on`, etc.). If found, it routes to `getQuiz()`, which prompts Gemini to return **strict JSON** (validated and sanitized before rendering). Otherwise it routes to `getExplanation()`, which prompts Gemini for a Hinglish, bullet-pointed explanation.

The system prompt (also in `gemini.js`) enforces:
- Simple, conversational Hinglish suitable for school students
- Short sentences, bullet points, relatable examples
- For quizzes: exactly 4 options per question, with the correct index clearly marked

---

## 🛡 Error Handling

- **Microphone errors** (permission denied, no mic found, no speech detected) are caught and shown as friendly inline alerts.
- **API errors** (missing/invalid key, rate limits, network failures, malformed JSON from the model) are normalized into readable messages with a **Retry** button.
- **Unsupported browsers** are detected up front; the mic button is disabled with a clear explanation instead of failing silently.

---

## 🌐 Localization

This app is designed for a **Haryana government school** classroom where students and teachers communicate in **Hinglish** (a natural Hindi-English code-mix), not formal Hindi or formal English.

| Layer | Localization choice | Why |
|---|---|---|
| **Speech-to-Text** | `SpeechRecognition.lang = 'en-IN'` | India-accented English recognition handles Hinglish speech (e.g. "photosynthesis kya hota hai") far better than `en-US`, since it's tuned to Indian English phonetics and code-mixed speech patterns. |
| **LLM output** | System prompt explicitly instructs Gemini to respond in **conversational Hinglish, written in Roman/English script** | Matches how teachers and students actually read on a shared smart board — Devanagari script would slow down reading for many students, and mixed-script rendering is inconsistent across browsers/projectors. |
| **Text-to-Speech** | `SpeechSynthesisUtterance.lang = 'hi-IN'` | The Hindi-India voice reads Hinglish text far more naturally (correct word stress, no garbled pronunciation) than an English voice would. |
| **Vocabulary** | Prompt instructs Gemini to immediately explain any unavoidable technical term in simple words | Keeps explanations accessible regardless of a student's English proficiency level. |
| **Visual mode** | "📺 Smart Board Mode" toggle (see below) | Classrooms vary in projector size/quality; content needs to stay readable whether on a teacher's laptop or a large smart board at the back of the room. |

**Future localization extensions** (noted, not required for this prototype):
- A toggle for pure-Hindi (Devanagari) output for schools that prefer it.
- Regional language voices beyond Hindi (e.g. Punjabi, given Haryana's border with Punjab).
- Adjustable TTS speech rate for different listening comprehension levels.

---

## 🖥 Smart Board Mode (Empathy/UX)

Because the assignment context is a **teacher standing at a smart board**, not a person sitting at a laptop, the interface includes a **"📺 Smart Board Mode"** toggle in the header that:
- Roughly doubles font sizes across transcript, explanation, and quiz text
- Enlarges the microphone button and all clickable touch targets
- Increases card border contrast so content is distinguishable from a projector at a distance

This directly addresses a real constraint from the assignment: a teacher can't lean in to read small text while managing a class, and students at the back of the room need to read projected content without squinting.

Other empathy-driven choices:
- **Zero typing required** — the entire flow (ask → explain/quiz → speak aloud) works by voice and click only, matching the "hands-free co-pilot" brief.
- **One-tap example chips** let a teacher demo the tool instantly without a working microphone (useful in a noisy classroom or live demo).
- **Plain-language error messages** (no stack traces or jargon) since the end user is a teacher, not a developer.

---

> ⚠️ **Note on model lifecycle:** Google retires Gemini model versions on an accelerating schedule (Gemini 1.5 is already fully shut down as of 2026; `gemini-2.5-flash` is scheduled to retire October 2026). If you see `404` errors on `generateContent` calls, check the model ID in `src/services/gemini.js` against [Google's current deprecations page](https://ai.google.dev/gemini-api/docs/deprecations) and update `MODEL_NAME` accordingly. This project also uses the current `@google/genai` SDK — the older `@google/generative-ai` package is now legacy and should not be reintroduced.

---

## 🚀 Deployment (Vercel)

### Option 1: Vercel Dashboard
1. Push this project to a GitHub repository.
2. Go to [vercel.com](https://vercel.com) → **New Project** → import your repo.
3. Vercel auto-detects Vite. Confirm:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Under **Environment Variables**, add:
   - `VITE_GEMINI_API_KEY` = `your_actual_gemini_api_key`
5. Click **Deploy**.

### Option 2: Vercel CLI
```bash
npm install -g vercel
vercel login
vercel
# Follow prompts, then set the env var:
vercel env add VITE_GEMINI_API_KEY
vercel --prod
```

> 🔒 Note: Since this is a client-side app, the Gemini key is bundled into the frontend JS at build time. For a real classroom deployment, consider proxying Gemini calls through a small serverless backend so the key is never exposed to the browser. For this assignment's scope (client-only, as specified), the key is read via `import.meta.env.VITE_GEMINI_API_KEY`.

---

## 🧪 Known Browser Limitations

- `SpeechRecognition` is best supported in **Chrome/Edge** on desktop. It is not supported in Firefox and has partial support in Safari.
- `SpeechSynthesis` voice quality for Hindi/Hinglish varies by OS and installed voices.
- Both APIs require a secure context (`https://` or `localhost`) — Vercel deployments satisfy this automatically.

---

## 📄 License
This project was built as a technical assignment submission and is free to use/modify for educational purposes.
