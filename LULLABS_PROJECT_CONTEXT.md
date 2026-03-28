# LULLABS — Complete Project Context

## What is this document?
This is the complete, audited project context for Lullabs as it actually exists in code. Last updated March 28, 2026. Every detail below was verified by reading every source file in the repository.

---

## Section 1: Project Overview

**Lullabs** is an AI-powered EdTech platform that transforms a child's school curriculum into personalized bedtime stories and interactive learning experiences. Built for the Google Gemini Live API + ADK hackathon (March 27-28, 2026, NYC / NYC Open Data Week).

### Two Modes

1. **Bedtime Story Mode** — Parents upload homework or pick a curriculum topic, optionally upload a child's drawing, and select a story template. Lullabs generates a complete 10-page illustrated storybook that weaves curriculum concepts into a narrative adventure, integrates the child's drawing as a recurring character, and ends with a personalized AI-generated lullaby with synchronized lyrics.

2. **Practice Mode** — An interactive voice-and-visual learning experience where kids practice skills (telling time, phonics, counting) through adventure stories with Dora-the-Explorer-style call-and-response. Practice Mode uses either the Gemini Live API (via WebSocket to a Python backend) or browser-native Speech Recognition/Synthesis for voice interaction. Ends with an energetic dance song with movement prompts as a reward.

**Key distinction:** Bedtime Mode is a READING experience — the parent reads the generated book to the child. The only audio AI produces in Bedtime Mode is the lullaby at the end. Practice Mode IS the interactive voice experience.

### Hackathon Context
- **Event:** Google Gemini Live API + ADK Hackathon, NYC Open Data Week
- **Dates:** March 27 (evening kickoff) + March 28 (all-day build + demo)
- **Categories:** "The Creative Storyteller" (primary), "The Live Agent" (secondary via Practice Mode)
- **Required tech:** Gemini Live API, Google ADK (Agent Development Kit)
- **Demo format:** 5-6 minute live presentation to judges

---

## Section 2: Tech Stack (as actually used)

### Frontend
- **React 18.3.1** with **Vite 5.4.0** bundler
- **react-router-dom 6.26.0** for client-side routing
- **JSZip 3.10.1** for test run data export
- **Plain CSS** (no Tailwind, no CSS modules) with 4 CSS files
- **Google Fonts:** Quicksand (headings), Nunito (body), Lora (story text)

### AI Models (exact strings from code)
| Model | Purpose | Called via |
|-------|---------|-----------|
| `gemini-2.5-flash` | Story generation, drawing analysis, homework analysis, voice evaluation, lyrics transcription, practice lessons, dance movements | `geminiCall()` in apiConfig.js |
| `imagen-4.0-generate-001` | Illustration generation (children's book style) | `imagenCall()` in apiConfig.js |
| `lyria-3-pro-preview` | Lullaby audio generation (2 min, soft acoustic) | `lyriaCall()` in apiConfig.js |
| `lyria-3-clip-preview` | Dance song audio generation (90s, upbeat) | Direct fetch in danceGenerator.js |
| `gemini-2.5-flash-native-audio-latest` | Gemini Live API for real-time voice interaction | server.py WebSocket relay |

### API Endpoints
- **Gemini Text:** `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}`
- **Imagen:** `https://generativelanguage.googleapis.com/v1beta/models/imagen-4.0-generate-001:predict?key={key}`
- **Lyria:** `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}` (with audio response modality)
- **Gemini Live WebSocket:** `ws://localhost:8000/ws/practice` (via Python FastAPI relay)

### Backend (Practice Mode voice only)
- **FastAPI** Python server (`server.py`)
- Relays audio between browser WebSocket and Gemini Live API
- Uses `google-genai` library, `Puck` voice preset
- Dependencies: fastapi, uvicorn, websockets, google-genai, python-dotenv

### Deployment
- **Docker** multi-stage build (Node 20 alpine → Nginx alpine)
- **Google Cloud Run** (us-east1, 512Mi memory, port 8080)
- Nginx serves static build with SPA routing fallback

---

## Section 3: Architecture

### A2A Agent Structure
The app implements a local Agent-to-Agent (A2A) protocol (v0.3) with 5 agent cards in `src/agents/`:

| Agent | File | Model | Role |
|-------|------|-------|------|
| **Director Agent** | `director-agent.json` | gemini-2.5-flash | Orchestrates story pipeline, plans page sequences, delegates to other agents |
| **Vision Agent** | `vision-agent.json` | gemini-2.5-flash | Analyzes uploaded images (drawings → character descriptions, homework → curriculum extraction) |
| **Illustration Agent** | `illustration-agent.json` | imagen-4.0-generate-001 | Generates children's book illustrations with sequential context chaining |
| **Audio Agent** | `audio-agent.json` | lyria-3-pro-preview | Generates lullaby audio, then lyrics via Gemini transcription |
| **Voice Agent** | `voice-agent.json` | gemini-2.5-flash | Powers Practice Mode Q&A, evaluates spoken answers |

**Registry** (`src/agents/registry.js`): Local agent discovery and task delegation with console logging. In production would be a distributed service.

### Story Generation Pipeline (Bedtime Mode)
1. **Drawing Analysis** (`drawingAnalyzer.js`) — Gemini Vision analyzes child's drawing → returns character name, personality, colors, story role
2. **Homework Analysis** (`homeworkAnalyzer.js`) — Gemini Vision analyzes homework photo → returns subject, topic, key concepts
3. **Director Agent** (`storyDirector.js`) — Gemini creates a 10-page story plan with the P-C-R-I-V framework (Premise, Characters, Rising action, Integration, Victory). Uses detailed system prompt with layout types, mood progression, curriculum integration rules. Has hardcoded optimized plans for two demo combos (Forest Fairy + Handwashing, Knight's Quest + Telling Time)
4. **Illustration Generation** (`storyDirector.js`) — Imagen generates illustrations sequentially with style prefix: "Children's book illustration in warm watercolor style, soft edges, dreamlike quality, gentle lighting." First page blocks; remaining pages generate in background (max 3 parallel)
5. **Lullaby Pipeline** (`lullabyPipeline.js`) — Lyria generates 2-minute acoustic lullaby → Gemini transcribes synchronized lyrics from the audio → stored in audioStore

### Practice Mode Architecture
- **Pre-built practice story** (`practiceStoryData.js`): "Dr. When and the Time Travelers" — 9 pages with `agentContext` fields for each interactive page
- **GeminiLiveButton** component: Hold-to-talk WebSocket connection to FastAPI backend, which relays audio to Gemini Live API
- **Fallback**: VoiceInteraction component using browser Speech Recognition/Synthesis with Gemini evaluation for answer checking
- **Dance reward**: Lyria generates 90s upbeat song → Gemini generates synchronized movement prompts

### Progressive Streaming / Async Loading
- Story generation returns at ~40-50% progress (page 1 illustration ready)
- User starts reading while remaining illustrations generate in background
- Lullaby generates in background — LullabyPlayer polls `hasLullabyAudio()` until ready
- `useStoryGeneration` hook manages all state and exposes `addIllustration()` for progressive updates

### Demo Mode vs Real Mode
- **Demo mode** (default: `true`, toggled via `?demo=true` URL param or triple-tap logo)
- In demo mode: `useStoryGeneration.startGeneration()` simulates 700ms-stepped progress, returns `demoBedtimeStory` data
- Two **cached demo combos** in StoryCreator detect specific template+topic combinations and load pre-generated assets from `/cached-demo1/` or `/cached-demo2/` directories (director plans, illustrations, lullaby audio+lyrics)
- `LoadingOverlay` in demo mode animates 0→100% over configurable duration, dismisses itself

---

## Section 4: Every Screen (with routes)

### `/` — Landing Page (`LandingPage.jsx`)
- Hero section: "Lullabs" logo, tagline "Turn today's lessons into tonight's adventures", "Open App" button
- 3 feature cards: Bedtime Stories, Practice Mode, AI Lullabies
- 3 stat cards: 67% (forgetting curve), 10-20% (sleep retention boost), 9x (enrichment spending gap)
- Waitlist email signup form (non-functional)
- Footer: "Built with Google Gemini, Lyria & Imagen" + Instagram/LinkedIn links
- Hidden test button: visible with `?test=true`, calls `testApiConnection()`
- Logo tap triggers `useDemoMode` hook for demo mode toggle
- **Design:** Warm, premium, editorial (parent aesthetic)

### `/app` — App Shell (`AppShell.jsx`)
- TabBar at top: 🌙 "Bedtime Stories" / ⚙️ "Practice Mode" toggle
- Renders LullabyLibrary or PracticeLibrary based on `activeTab` state
- Hidden clickable div for toggling back from practice to bedtime
- **Design:** Tab bar has brown background (#543A2A) with cream active state

### `/app` (Bedtime tab active) — Lullaby Library (`LullabyLibrary.jsx`)
- Dark navy background (`library-bg` class)
- "+ New" card navigates to `/app/create`
- Grid of 11 `BookCover` components from `fakeBedtimeBooks`
- Bottom nav: 4 icons (home 🏠, book 📖, search 🔍, settings ⚙️) — settings icon navigates to `/app/dashboard`
- **Design:** Deep dark theme, 4-column grid, 3:4 aspect ratio book cards

### `/app` (Practice tab active) — Practice Library (`PracticeLibrary.jsx`)
- Bright yellow/blue background with scenery image header
- Genre filter buttons: All, Adventure 🏔️, Fantasy 🧙, Animals 🐾, Mystery 🔎, Science 🔬, Fairytales 🧚 (6 genres from `practiceGenres`)
- Grid of 8 `BookCover` components from `fakePracticeBooks` (only `isPlayable` ones navigate)
- Bottom nav: "Home" button + page indicator
- **Design:** Kid aesthetic — saturated colors, 3D genre buttons, grass-green bottom nav

### `/app/create` — Story Creator (`StoryCreator.jsx`)
- Full-screen starry background
- Panel 1: 6 story template cards in 3-column grid (Knight's Quest, Pirate Treasure, Space Explorer, Forest Fairy, Underwater Adventure, Dragon's Riddle) with cover images from `/creat-page-ui/`
- Panel 2: Toggle between "Pick a Topic" (grade/subject/topic dropdowns) and "Upload Homework" (image upload)
- Panel 3: Drawing upload area with preview
- "Create Tonight's Story" button → checks for cached demo combos → starts generation → shows LoadingOverlay → navigates to `/app/read/{id}`
- **Design:** Dark translucent panel with backdrop blur over starry background

### `/app/read/:bookId` — Storybook Reader (`StorybookReader.jsx`)
- Full-screen immersive reader with 4 bedtime layout types:
  - `vignetteCaption` — centered framed image + bottom caption
  - `fullBleedNoText` — full-bleed image only
  - `minimalText` — text overlay on colored background
  - `fullBleedOverlay` — full-bleed image with positioned text overlay (topLeft, topRight, bottomLeft, bottomRight, center)
- Navigation: tap left/right sides, arrow keys, touch swipe (>50px threshold)
- TopBar (auto-hides after 3s): back button, title, page counter
- Bedtime interactive pages: MultipleChoiceInteraction or VoiceInteraction overlays (blocked until completed)
- Final page: "The End" with flourish, moon icon, "Play Lullaby" button → `/app/lullaby/{id}`
- Illustration loading with shimmer placeholder, fallback emoji if generation fails
- **Design:** Immersive, no chrome by default

### `/app/practice/:bookId` — Practice Reader (same `StorybookReader.jsx`)
- Same component, different behavior when `isPractice` detected from bookId
- Practice layout: illustration (top) + text panel (bottom) + GeminiLiveButton (red hold-to-talk button, bottom-right)
- Auto-narration via browser Speech Synthesis on each page
- Score tracking across interactive pages
- Celebration page: 🏆 trophy, score message, "Ready to Dance?" button → `/app/dance/{id}`
- **Design:** Brighter, more interactive feel

### `/app/lullaby/:id` — Lullaby Player (`LullabyPlayer.jsx`)
- Full-screen dark starry background with 50 animated CSS stars
- States: Waiting (moon + "Composing lullaby..."), Playing (title, waveform animation, lyrics, controls), Goodnight (large moon + "Goodnight, {name}")
- Lyrics sync via `LyricsScroller` component (active line highlighted, auto-scrolls)
- Volume fade: linear decrease from `fadeStartTime` to end of track
- Audio controls: play/pause toggle, restart, save/download
- Diagnostic panel on error (shows blob URL status, audio store state)
- **Design:** Maximum sleepiness — low contrast, slow animations, gentle pulsing

### `/app/dance/:id` — Dance Song Player (`DanceSongPlayer.jsx`)
- Pre-dance screen: 💃 emoji, title, "Let's Dance!" button
- During dance: animated dancer (video with emoji fallback), MovementPrompt component showing current movement with emoji, progress bar, cycling background hue
- Post-dance: Confetti explosion, "YOU DID IT!", replay/back buttons
- Uses `useAudioPlayer` hook for audio playback
- Fallback timer when no audio (100ms intervals simulating playback)
- **Design:** Maximum energy — cycling rainbow background, bouncy animations

### `/app/dashboard` — Parent Dashboard (`ParentDashboard.jsx`)
- **Actually built as a live screen** (not just a mockup!)
- Header: back button, child avatar, "Emma · Grade 1 · District 2"
- Progress overview: 4 stat cards (Books Read: 12, Practice Sessions: 8, Reading Time: 3.5hrs, Streak: 5 days)
- Math benchmarks: Emma (72%) vs District 2 (71.8%) vs Citywide (62.5%) vs District 7 (42.3%) — bar chart visualization
- Reading benchmarks: Emma (65%) vs district/citywide comparisons
- Equity gap callout box with NYC achievement gap data
- Subjects studied: 4 progress bars (Math 72%, Reading 65%, Science 45%, Life Skills 80%) with topic lists
- Recent activity: 5 hardcoded activity items with emoji/title/type/date
- **Data source:** `nycOpenData.json` for real NYC district statistics
- **Design:** All inline styles, clean dashboard layout

---

## Section 5: Every Component

| Component | File | Purpose | Used By |
|-----------|------|---------|---------|
| **BookCover** | `BookCover.jsx` | Book card with cover image/emoji, title, progress bar. Two modes: bedtime (dark card) and practice (bright card with border). Staggered animation delay. | LullabyLibrary, PracticeLibrary |
| **ChildProfile** | `ChildProfile.jsx` | Shows DEMO_CHILD avatar + name + context label ("Bookshelf" / "Learning Lab") | TabBar area (imported but may be unused in final layout) |
| **Confetti** | `Confetti.jsx` | 50 animated confetti pieces with random colors, sizes, rotation. 7-color palette. | StorybookReader (correct answer), DanceSongPlayer (finale) |
| **GeminiLiveButton** | `GeminiLiveButton.jsx` | Red circular hold-to-talk button (fixed bottom-right). WebSocket to `ws://localhost:8000/ws/practice`. AudioWorklet for PCM capture. States: idle→connecting→listening→thinking→speaking. Spacebar support. Internal `AudioQueueManager` class. | StorybookReader (practice mode pages) |
| **LoadingOverlay** | `LoadingOverlay.jsx` | Full-screen galaxy/stars overlay with animated moon, progressive star ring illumination, cycling messages. Background image from `/creat-page-ui/loading_202603280304.png`. Demo mode auto-animates; real mode tracks external progress. | StoryCreator |
| **LyricsScroller** | `LyricsScroller.jsx` | Scrollable lyrics display with active line highlighting based on currentTime. Auto-scrolls to center active line. | LullabyPlayer |
| **MovementPrompt** | `MovementPrompt.jsx` | Shows current dance movement emoji + text, re-keys on movement change for animation restart. | DanceSongPlayer |
| **MultipleChoiceInteraction** | `MultipleChoiceInteraction.jsx` | Question + 3 choice buttons. Green/red feedback, celebration animation, 1.5s retry delay, 1.2s correct delay before callback. | StorybookReader (bedtime interactive pages) |
| **PagePreview** | `PagePreview.jsx` | 180×240px thumbnail + fullscreen modal variant. Renders all 4 layout types. | TestPanel |
| **TabBar** | `TabBar.jsx` | Two-tab toggle: 🌙 Bedtime Stories / ⚙️ Practice Mode. Brown background (#543A2A), pill shape. | AppShell |
| **TestPanel** | `TestPanel.jsx` | Fixed floating dev panel (bottom-right, z-index 9999). API connection test, isolated Lyria/Imagen tests, Demo 1 & 2 runners, live preview runners, loading screen preview. Progress bars, ZIP download, page preview overlay. Visible when `?test=true`. | App.jsx (conditional) |
| **TopBar** | `TopBar.jsx` | Back button + title + page info. Auto-hides after 3s. Shows on tap in top 60px area. | StorybookReader |
| **VoiceInteraction** | `VoiceInteraction.jsx` | Full voice Q&A overlay with states: speaking→listening→processing→correct/incorrect/gaveAnswer. Browser Speech Recognition + Synthesis. Gemini evaluation fallback. Max attempts with answer reveal. Includes `HelpAgent` sub-component (Gemini tutor chat modal, red ? button). Text input fallback when no Speech Recognition. | StorybookReader (bedtime interactive pages) |

---

## Section 6: Data Schemas (actual shapes from code)

### DEMO_CHILD (`demo.js`)
```javascript
{ name: 'Emma', avatar: 'E', grade: 'Grade 1' }
```

### demoBedtimeStory (`demo.js`)
```javascript
{
  id: 'demo-bedtime-1',
  title: 'The Knight and the Clock Tower',
  curriculum: { grade: 'Grade 1', subject: 'Math', topic: 'Telling Time' },
  characterName: 'Sparkle',
  pages: [
    {
      pageNumber: 1,
      layout: 'vignetteCaption' | 'fullBleedNoText' | 'minimalText' | 'fullBleedOverlay',
      text: '...',
      textPosition: 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight' | 'center',
      textColor: '#...',
      illustrationPrompt: '...',
      hasInteraction: true | false,
      interactionType: 'multipleChoice' | 'voice',
      interactionData: { question, correctAnswer, options, hint, voiceAcceptableAnswers },
      isLastPage: boolean
    }
    // ... 10 pages total
  ],
  lullaby: {
    id: 'demo-lullaby-1',
    title: 'Sparkle\'s Starlight Song',
    audioUrl: '/lullaby/The_Knights_Pillow_Home.mp3',
    durationSeconds: 120,
    fadeStartTime: 90,
    lyrics: [{ startTime: 0, line: '...' }, ...] // ~24 lines
  }
}
```

### demoPracticeLesson (`demo.js`)
```javascript
{
  id: 'demo-practice-1',
  title: 'The Clock Tower Adventure',
  curriculum: { grade: 'Grade 1', subject: 'Math', topic: 'Telling Time' },
  characterName: 'Professor Tick',
  pages: [/* 10 pages with interactionType: 'voice' | 'multipleChoice' */],
  danceSong: {
    id: 'demo-dance-1',
    title: 'The Time Dance!',
    audioUrl: '/lullaby/Twelve_O_Clock_Mountain.mp3',
    durationSeconds: 90,
    bpm: 120,
    movements: [{ text, startTime, duration, emoji }],
    lyrics: [{ startTime, line }]
  }
}
```

### practiceStory (`practiceStoryData.js`)
```javascript
{
  id: 'practice-drwhen-1',
  title: 'Dr. When and the Time Travelers',
  curriculum: { grade: 'Grade 1', subject: 'Math', topic: 'Telling Time' },
  characterName: 'Dr. When',
  pages: [
    {
      pageNumber: 1,
      illustration: '/practice-content/pg1_202603280449.jpeg',
      illustrationEmoji: '🦉',
      text: '...',
      narration: '...',  // auto-spoken by Speech Synthesis
      hasInteraction: true | false,
      agentContext: {     // for GeminiLiveButton
        correctAnswer: '3 o\'clock',
        topic: 'Telling Time',
        pageDescription: '...',
        hints: ['...']
      }
    }
    // ... 9 pages total
  ],
  danceSong: { /* similar to demoPracticeLesson.danceSong */ }
}
```

### Story Templates (`storyTemplates.js`) — 6 templates
```javascript
{
  id: 'knights-quest' | 'pirate-treasure' | 'space-explorer' | 'forest-fairy' | 'underwater-adventure' | 'dragons-riddle',
  title: 'The Knight\'s Quest' | 'Pirate Treasure Hunt' | 'Space Explorer' | 'Forest Fairy' | 'Underwater Adventure' | 'The Dragon\'s Riddle',
  icon: '⚔️' | '🏴‍☠️' | '🚀' | '🧚' | '🐠' | '🐉',
  coverPlaceholder: '/creat-page-ui/Cover_for_{name}_202603280153.jpeg',
  setting: '...',
  protagonist: '...',
  companionRole: '...',
  challenges: [
    { position: 'beginning' | 'middle' | 'climax', narrativeSetup: '...', curriculumSlot: '...' }
  ],
  windDown: ['...', '...'],
  totalTargetPages: 10,
  moodProgression: ['wonder', 'excitement', 'curiosity', 'tension', 'triumph', 'peace']
}
```

### Curriculum Topics (`curriculumTopics.js`)
```javascript
// grades: ['Grade 1', 'Grade 2', 'Grade 3']
// subjects: { 'Grade 1': ['Math', 'Reading'], 'Grade 2': ['Math', 'Reading', 'Science'], ... }
// topics: { 'Math': ['Telling Time', 'Addition', 'Shapes & Colors'], ... }
// curriculumTopics: 4 topic objects with full question arrays
{
  id: 'telling-time',
  grade: 'Grade 1',
  subject: 'Math',
  topic: 'Telling Time',
  questions: [{
    id: 'tt-1',
    questionText: '...',
    correctAnswer: '...',
    supportedInteractions: ['voice', 'multipleChoice'],
    voiceAcceptableAnswers: ['...'],
    multipleChoiceOptions: ['...'],
    illustrationPrompt: '...',
    difficulty: 1 | 2 | 3,
    hint: '...'
  }]
}
```

### Fake Books (`fakeBooks.js`)
```javascript
// fakeBedtimeBooks: 11 books
{ id, title, author, coverColor, coverImage, progress, badge, dateCreated }
// coverImage paths: /static/bedtime/*.jpeg

// fakePracticeBooks: 8 books
{ id, title, coverImage, progress, genre, isPlayable, badge }
// coverImage paths: /static/practice mode/*.jpeg
// Only books with isPlayable: true navigate to reader

// practiceGenres: 6 genres
{ id, name, icon, bgColor }
// Icons: 🏔️ 🧙 🐾 🔎 🔬 🧚
```

### Lullaby Specs (`lullabySpecs.js`)
```javascript
{
  style: 'Soft acoustic lullaby',
  tempo: '60-70 BPM',
  instruments: ['gentle piano', 'music box', 'soft acoustic guitar', 'optional light strings'],
  mood: ['calming', 'warm', 'peaceful', 'sleepy'],
  duration: '2-3 minutes',
  fadeOut: 'last 30-45 seconds',
  vocals: 'Gentle female vocal, soft and breathy, like a parent singing',
  structure: 'Verse – Chorus – Verse – Chorus – Gentle Outro (humming)'
}
```

### Dance Movements (`danceMovements.js`)
```javascript
// movementVocabulary: 13 movements
{ text: 'Jump up and down!', emoji: '🦘', energy: 'high' | 'medium' | 'low' }
// sequenceMovements(durationSeconds, bpm) creates timed sequence
```

---

## Section 7: Engine Files

### `apiConfig.js` — Central API Configuration
- Exports: `API_KEY`, model constants, `geminiCall()`, `imagenCall()`, `lyriaCall()`, `base64ToBlob()`
- API key from `VITE_GEMINI_API_KEY` environment variable
- `geminiCall(model, payload)` → POST to Gemini generateContent endpoint → returns JSON
- `imagenCall(prompt, options)` → POST to Imagen predict endpoint → returns base64 data URL (PNG)
- `lyriaCall(model, prompt)` → POST to Gemini with audio response modality → returns `{audio: {mimeType, data}, lyricsText}`
- Error handling: checks `response.ok`, throws descriptive errors

### `storyDirector.js` — Director Agent (Story Planning)
- **Model:** gemini-2.5-flash
- **Prompt:** Massive system prompt with P-C-R-I-V framework, layout type definitions, mood progression rules, curriculum integration requirements. User prompt includes template data, curriculum, character analysis.
- **Special:** Has demo-optimized hardcoded plot outlines for Forest Fairy + Handwashing and Knight's Quest + Telling Time combos
- **Input:** `{template, curriculum, characterAnalysis, childName, drawingName, drawingImageBase64}`
- **Output:** `{title, globalStyle, colorPalette, characters, pages[], lullabySummary}`
- **Also exports:** `generateIllustrationForPage(page)` (Imagen) and `generateIllustrationsSequentially(plan, callbacks)` (batched, max 3 parallel)

### `storyGenerator.js` — Alternative Story Generator
- **Model:** gemini-2.5-flash + imagen-4.0-generate-001
- **Prompt:** System rules for bedtime story (layout types, text length, mood progression, curriculum integration). Illustration style prefix: "Children's book illustration in warm watercolor style..."
- **Input:** `{template, curriculum, character, childName, drawingName}`
- **Output:** `{title, pages[], lullabySummary}`

### `storyPipeline.js` — Full Pipeline Orchestrator
- Chains: drawing analysis → story generation → first illustration → returns early (50% progress)
- Returns callbacks: `generateRemainingIllustrations()` and `generateLullaby()` for background execution
- Uses A2A agent discovery/delegation logging

### `lullabyPipeline.js` — Lullaby Generation
- **Step 1:** Lyria generates 2-min acoustic lullaby (80 BPM, 3/4 time, waltz, pentatonic scale)
- **Step 2:** Gemini transcribes lyrics from audio with timestamps
- **Fallback:** Hardcoded fallback lyrics if Gemini transcription fails
- **Storage:** Audio blob stored in `audioStore.js` (in-memory with Object URL)
- **Output:** `{id, title, audioUrl, audioBase64, audioMimeType, durationSeconds, lyrics[], fadeStartTime, log[]}`

### `lullabyGenerator.js` — Standalone Lullaby Generator
- Similar to lullabyPipeline but standalone with direct fetch calls
- Lyria prompt: "soft acoustic lullaby with gentle piano and music box, 60-70 BPM"
- Gemini prompt: transcribe synchronized lyrics from audio

### `drawingAnalyzer.js` — Drawing Analysis
- **Model:** gemini-2.5-flash
- **Prompt:** Analyze child's drawing → depiction, colors, features, character name, personality, story role
- **Input:** File object, base64 string, or data URL
- **Output:** `{depiction, colors[], features[], suggestedName, personality, storyRole}`

### `homeworkAnalyzer.js` — Homework Analysis
- **Model:** gemini-2.5-flash
- **Prompt:** Analyze homework image → subject, topic, key concepts, summary
- **Input:** base64 string + mimeType
- **Output:** `{subject, topic, keyConcepts[], summary}`

### `practiceGenerator.js` — Practice Lesson Generator
- **Model:** gemini-2.5-flash
- **Prompt:** Create 10-page interactive lesson with alternating story/challenge pages, progressive difficulty
- **Input:** `{curriculum, childName, characterName}`
- **Output:** `{title, pages[]}` with multipleChoice and voice interaction types

### `danceGenerator.js` — Dance Song + Movements
- **Audio:** lyria-3-clip-preview generates 90s upbeat children's dance song (120 BPM)
- **Movements:** gemini-2.5-flash generates synchronized movement prompts every 5 seconds with emoji + lyrics from audio
- **Output:** `{audioUrl, audioBytes}` and `{movements[], lyrics[]}`

### `voiceInteraction.js` — Voice Interaction Utilities
- `speakText(text, onEnd)` — Browser Speech Synthesis
- `listenForSpeech({onResult, onError, timeoutMs})` — Browser Speech Recognition (8s default timeout)
- `evaluateWithGemini({question, correctAnswer, transcribedText, attemptNumber, maxAttempts})` — Gemini evaluates child's spoken answer with generous matching
- `evaluateLocally({transcribedText, correctAnswer, acceptableAnswers})` — Fuzzy string matching fallback
- `isSpeechRecognitionAvailable()`, `isSpeechSynthesisAvailable()` — Feature detection

### `livePreviewPipeline.js` — Progressive Demo Pipeline
- `runLivePreviewDemo1/2()` — Runs full pipeline with 4 callbacks: onProgress, onFirstPageReady, onIllustration, onLullabyReady
- Allows progressive UI updates as content generates

### `demoTestRunners.js` — Full Pipeline Test Runners
- `runDemo1/2(onProgress)` — Runs complete pipeline end-to-end, exports results as ZIP (includes director plan JSON, illustration PNGs, analysis results, lullaby audio, pipeline log)
- Uses JSZip for packaging

### `jsonUtils.js` — Robust JSON Parsing
- `safeParseJSON(rawText, fallback)` — 6 progressive strategies: direct parse → strip markdown fences → extract JSON object → fix trailing commas → aggressive repair → line-by-line regex extraction
- Critical for handling Gemini's sometimes-malformed JSON responses

### `audioStore.js` — In-Memory Audio Storage
- Module-level Blob storage with Object URL management
- `storeLullabyAudio(blob, meta)`, `getLullabyUrl()`, `getLullabyBlob()`, `getLullabyMeta()`, `hasLullabyAudio()`, `clearLullabyAudio()`

### `lyricsParser.js` — Lyria Lyrics Parser
- `parseLyriaLyrics(rawText)` — Parses Lyria's raw text output into structured `{lyrics[], sections[], totalDuration, raw}`

### `pipelineLogger.js` — Pipeline Timing Logger
- `createPipelineLogger()` — Returns `{startStep(name, model), endStep(step, success, error), getLog()}`
- Tracks timing and success/failure of each pipeline step

### `testConnection.js` — API Health Check
- `testApiConnection()` — Sends "Say 'Lullabs connection OK'" to Gemini, returns `{success, response, latencyMs, error}`

---

## Section 8: Styling System

### Two Palettes

**Bedtime (bedtime.css):**
- Background: `#1F2937` (dark gray-blue)
- Accent: `#FDE68A` (moon yellow)
- Bottom nav: `#543A2A` (warm brown)
- Book cards: transparent background, subtle borders
- Aesthetic: "A parent reading by lamplight"

**Practice (practice.css):**
- Background: `#FDF5DF` (warm cream) body, `#C4E4F9` (sky blue) header, `#F8E39D` (sunny yellow) content
- Accent: `#E86B2F` (orange)
- Bottom nav: `#AADA77` (grass green) with orange pill buttons
- Book cards: 3px borders, drop shadows, high contrast
- Genre buttons: colored backgrounds with 3D press effect
- Aesthetic: "A colorful playground"

### Story Creator (story-creator.css)
- Full-screen starry background with fixed attachment
- Creator panel: max-width 600px, dark translucent background (rgba 85%), backdrop blur
- 3-column template grid with 1:1 aspect ratio cards
- Brown submit button (#6D5141) with yellow text

### 4 Storybook Page Layout Types
1. **vignetteCaption** — Centered circular/framed image + caption text below
2. **fullBleedNoText** — Image fills entire page, no text
3. **minimalText** — Text-only with italic styling, colored background
4. **fullBleedOverlay** — Image fills page, text overlay positioned at one of 5 positions (topLeft, topRight, bottomLeft, bottomRight, center) with text color per page

### Key Animations (shared.css)
- `fadeIn`, `fadeInUp`, `fadeInScale` — entrance animations
- `slideInRight`, `slideInLeft` — page transitions
- `pulse`, `gentlePulse`, `float` — ambient effects
- `bounce`, `bounceIn` — celebration effects
- `confettiDrop` — confetti falling
- `shimmer` — loading placeholder
- `starryTwinkle` — star animations
- `gradientShift` — background color cycling

### Fonts
- **Quicksand** (400-700) — Headings, rounded friendly feel
- **Nunito** (400-700) — Body text, readable
- **Lora** (400-700) — Story text, serif storybook feel

---

## Section 9: Demo Mode

### Pre-Cached Content

**Demo Bedtime Story** (`demo.js`):
- Title: "The Knight and the Clock Tower"
- Character: Sparkle (from butterfly drawing)
- 10 pages with telling time curriculum integrated
- 2 interactive pages (multipleChoice + voice)
- Lullaby: "Sparkle's Starlight Song" (audio: `/lullaby/The_Knights_Pillow_Home.mp3`, 120s, fade at 90s, 24 lyric lines)

**Demo Practice Lesson** (`demo.js`):
- Title: "The Clock Tower Adventure"
- Character: Professor Tick
- 10 pages with 5 interactions (voice + multipleChoice)
- Dance Song: "The Time Dance!" (audio: `/lullaby/Twelve_O_Clock_Mountain.mp3`, 90s, 120 BPM, 13 movements, 16 lyric lines)

**Practice Story** (`practiceStoryData.js`):
- Title: "Dr. When and the Time Travelers"
- Character: Dr. When (owl)
- 9 pages with pre-generated illustrations (`/practice-content/pg1-9_202603280449.jpeg`)
- Uses GeminiLiveButton for interaction (not VoiceInteraction)
- Dance Song: 90s, 120 BPM

**Cached Demo Combos** (loaded from public directories):
- `cachedDemo1.js`: Forest Fairy + Upload Homework → loads from `/cached-demo1/` (director plan + 10 illustrations + lullaby audio + lyrics)
- `cachedDemo2.js`: Knight's Quest + Pick Topic + Telling Time → loads from `/cached-demo2/`

**Pre-loaded Lullaby Audio Files** (`/public/lullaby/`):
- `The_Knights_Pillow_Home.mp3`
- `The_Winter_Moth.mp3`
- `Twelve_O_Clock_Mountain.mp3`

**Demo Drawings** (`demo.js`):
- 3 samples: butterfly 🦋, flower 🌸, house 🏠 (emoji placeholders, no actual image files)

### How Demo Mode Is Toggled
- Default: `true` (set in `useDemoMode.jsx` — hardcoded for hackathon)
- URL param: `?demo=true`
- Gesture: Triple-tap logo (3 taps within timeout toggles `isDemoMode`)

### Demo Flow End-to-End
1. Land on `/` → click "Open App" → `/app`
2. Library shows 11 fake bedtime books + "New" card
3. Click "New" → `/app/create`
4. Select template + topic (or upload homework/drawing)
5. If combo matches cached demo → loads pre-generated assets
6. Else if demo mode → simulates 700ms-step progress → loads `demoBedtimeStory`
7. LoadingOverlay shows galaxy animation → navigates to `/app/read/{id}`
8. Reader shows story pages → flip through → "The End" → "Play Lullaby"
9. LullabyPlayer plays audio with lyrics → "Goodnight, Emma"
10. For practice: PracticeLibrary → select book → practice reader with voice → celebration → dance

### Test Panel (`?test=true`)
- Visible when URL has `?test=true`
- Provides buttons for: API connection test, isolated Lyria/Imagen/Lyrics tests, Demo 1 & 2 full pipeline runs (with ZIP download), Live Preview demos, Loading screen preview
- Shows API key (masked), progress bars, image previews, fullscreen page preview
- Prevents concurrent operations

---

## Section 10: Deployment

### Dockerfile
```dockerfile
# Stage 1: Build
FROM node:20-alpine
ARG VITE_GEMINI_API_KEY
ENV VITE_GEMINI_API_KEY=$VITE_GEMINI_API_KEY
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Serve
FROM nginx:alpine
COPY --from=0 /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
```

### Nginx Configuration
- Port 8080
- SPA routing: `try_files $uri $uri/ /index.html`
- Static asset caching: 1 year expiry for js, css, png, jpg, jpeg, gif, svg, mp3, mp4, webm, ogg, wav
- Security headers: X-Frame-Options SAMEORIGIN, X-Content-Type-Options nosniff

### Cloud Run Deployment (from DEPLOY.md)
```bash
gcloud run deploy lullabs \
  --source . \
  --region us-east1 \
  --allow-unauthenticated \
  --set-env-vars VITE_GEMINI_API_KEY=your-key-here \
  --memory 512Mi \
  --port 8080
```

### Environment Variables
| Variable | Purpose | Used By |
|----------|---------|---------|
| `VITE_GEMINI_API_KEY` | Google AI API key for all Gemini/Imagen/Lyria calls | apiConfig.js (frontend), server.py (backend) |
| `GEMINI_API_KEY` | Fallback key name | server.py |

### Python Backend (Practice Mode only)
- `server.py` — FastAPI with WebSocket relay to Gemini Live API
- Run with: `uvicorn server:app --host 0.0.0.0 --port 8000`
- Required for GeminiLiveButton's real-time voice feature
- **Not containerized** in the Dockerfile (frontend-only Docker build)

---

## Section 11: NYC Open Data Integration

### Data File: `src/data/nycOpenData.json`
- **Source:** NYC Department of Education, 2023-2024 School Year Assessment Results
- **Data URL:** `https://data.cityofnewyork.us/Education/2023-2024-School-Year-Assessment-Results/jqux-vfcv`
- **Last Updated:** 2025

### Metrics Included

**Citywide:**
- K-2 Math median: 62.5% above median
- K-2 Reading median: 58.2% above median
- Grade 3 Math proficient: 57.3%
- Grade 3 ELA proficient: 52.1%

**4 Districts with full breakdowns:**
| District | Area | K2 Math | K2 Reading | G3 Math | G3 ELA |
|----------|------|---------|------------|---------|--------|
| District 2 | Manhattan (affluent) | 71.8% | 67.3% | 68.5% | 63.2% |
| District 7 | South Bronx | 42.3% | 38.9% | 35.2% | 29.8% |
| District 10 | NW Bronx | 55.1% | 51.2% | 48.7% | 43.5% |
| District 15 | Brooklyn (Park Slope) | 68.2% | 64.5% | 65.1% | 60.8% |

**Equity Gap Analysis:**
- Math gap: 29.5 points (District 2 vs District 7)
- Reading gap: 28.4 points
- Grade 3 ELA gap: 33.4 points
- Narrative: "Children in District 7 (South Bronx) score 29+ points below District 2 (Manhattan)"

**Tutoring Costs:**
- NYC average: $40-$150/hour
- Annual enrichment spending gap: High-income $6,588 vs Low-income $734 (9:1 ratio)

**Sleep Science Citations:**
- Sleep consolidation boost: 10-20% retention improvement
- Children benefit more than adults (deeper slow-wave sleep)
- Citations: Payne 2012, Urbain et al. 2020, Wilhelm et al. 2013

### How It's Used
- ParentDashboard displays Emma's scores alongside District 2, Citywide, and District 7 averages as bar charts
- Equity gap callout box highlights the achievement disparity
- Landing page stat cards reference the 67%, 10-20%, and 9x figures
- Pitch deck uses all statistics for the "problem" section

---

## Section 12: What's Fully Functional vs Static/Mockup

### Fully Functional (makes real API calls)
- **Story generation pipeline** — Drawing analysis → Director Agent → Sequential illustration generation → Lullaby pipeline (all via Gemini/Imagen/Lyria)
- **Homework analysis** — Gemini Vision extracts curriculum from uploaded photos
- **Drawing analysis** — Gemini Vision creates character descriptions from children's drawings
- **Illustration generation** — Imagen creates watercolor-style children's book illustrations
- **Lullaby generation** — Lyria creates 2-minute lullabies, Gemini transcribes lyrics
- **Dance song generation** — Lyria creates upbeat 90s songs, Gemini generates movement prompts
- **Practice lesson generation** — Gemini creates interactive 10-page lessons
- **Voice evaluation** — Gemini evaluates spoken answers with generous matching
- **API connection test** — Verifiable from test panel
- **Gemini Live voice** — Real-time WebSocket voice interaction (requires Python backend running)
- **Test panel** — Full pipeline test runners with ZIP export

### Uses Pre-Cached/Demo Data (functional but skips API calls)
- **Demo bedtime story** — "The Knight and the Clock Tower" loaded from `demo.js`
- **Demo practice lesson** — "The Clock Tower Adventure" loaded from `demo.js`
- **Practice story (Dr. When)** — Pre-generated with static illustrations in `/practice-content/`
- **Cached Demo 1** — Forest Fairy + Homework combo loads from `/cached-demo1/`
- **Cached Demo 2** — Knight's Quest + Telling Time combo loads from `/cached-demo2/`
- **Lullaby audio** — 3 pre-generated MP3 files in `/public/lullaby/`

### Static Placeholders / Decorative
- **11 bedtime book covers** in LullabyLibrary — clickable but load demo story data (images are real AI-generated covers in `/static/bedtime/`)
- **8 practice book covers** in PracticeLibrary — only `isPlayable` ones navigate; others are decorative (images in `/static/practice mode/`)
- **Genre filtering** in PracticeLibrary — buttons exist but filtering behavior is basic (shows all or filters by genre field)
- **Waitlist signup** on Landing Page — form exists but doesn't store emails
- **Landing Page social links** — Instagram/LinkedIn links present
- **Drawing gallery** — 3 demo drawings are emoji placeholders (`🦋`, `🌸`, `🏠`), not actual image files
- **Bottom nav icons** in LullabyLibrary — home/book/search/settings icons; only settings (→ dashboard) is functional

### Fully Built (not just mockup)
- **Parent Dashboard** — Live screen at `/app/dashboard` with real NYC Open Data, bar charts, progress tracking (hardcoded values for Emma)

---

## Section 13: File Structure (actual)

```
lullabs-ai/
├── .claude/
│   └── settings.local.json
├── .dockerignore
├── .env                              # VITE_GEMINI_API_KEY
├── .gcloudignore
├── .gitignore
├── beedtime-ui.jpg                   # UI reference screenshot
├── DEPLOY.md                         # Cloud Run deployment instructions
├── Dockerfile                        # Multi-stage Node→Nginx build
├── help.txt                          # CLI help reference
├── index.html                        # HTML entry point (Google Fonts, title)
├── kidspracticemode.jpg              # UI reference screenshot
├── loading screen.jpg                # UI reference screenshot
├── LULLABS_PROJECT_CONTEXT.md        # This file
├── nginx.conf                        # SPA routing + caching config
├── package.json                      # React 18 + Vite 5 + JSZip
├── package-lock.json
├── requirements.txt                  # FastAPI + google-genai
├── server.py                         # FastAPI WebSocket relay for Gemini Live
├── vite.config.js                    # Port 3000, base '/'
│
├── public/
│   ├── pcm-processor.js             # AudioWorklet for mic capture (16kHz PCM)
│   ├── creat-page-ui/               # Story creator UI assets
│   │   ├── Cover_for_dragon_*.jpeg
│   │   ├── Cover_for_forest_*.jpeg
│   │   ├── Cover_for_Knights_*.jpeg
│   │   ├── Cover_for_pirate_*.jpeg
│   │   ├── Cover_for_space_*.jpeg
│   │   ├── Cover_for_underwater_*.jpeg
│   │   ├── loading_*.png             # Loading overlay background
│   │   └── Show_starry_background_*.jpeg
│   ├── demo1 content/
│   │   └── activity.jpg              # Demo homework image
│   ├── demo2 content/
│   │   └── drawing.png               # Demo drawing image
│   ├── lullaby/
│   │   ├── The_Knights_Pillow_Home.mp3
│   │   ├── The_Winter_Moth.mp3
│   │   └── Twelve_O_Clock_Mountain.mp3
│   ├── practice-content/
│   │   ├── pg1_*.jpeg through pg9_*.jpeg  # Dr. When illustrations
│   ├── static/
│   │   ├── bedtime/                  # 11 AI-generated book cover images
│   │   │   ├── Book_cover_Drift_*.jpeg
│   │   │   ├── Book_cover_Dreamland_*.jpeg
│   │   │   ├── Book_cover_Goodnight_*.jpeg
│   │   │   ├── Book_cover_Lullaby_*.jpeg
│   │   │   ├── Book_cover_Magic_*.jpeg
│   │   │   ├── Book_cover_Night-Night_*.jpeg
│   │   │   ├── Book_cover_Once_*.jpeg
│   │   │   ├── Book_cover_Sweet_*.jpeg
│   │   │   ├── Book_cover_The_*.jpeg
│   │   │   ├── Book_cover_Whispering_*.jpeg
│   │   │   └── Starry_Night_Stories_*.jpeg
│   │   └── practice mode/            # 8 AI-generated practice covers
│   │       ├── Book_cover_fill_*.jpeg
│   │       ├── can_you_show_*.jpg
│   │       ├── Captain_Clean's_Germ_*.jpeg
│   │       ├── Dr._When_Time_*.jpeg
│   │       ├── Kids_book_cover_*(1).jpeg
│   │       ├── Kids_book_cover_*(2).jpeg
│   │       ├── Kids_book_cover_*.jpeg (x2)
│   │       ├── Owl_fox_scenery_*.jpeg
│   │       └── Professor_Penny's_Money_*.jpeg
│   └── test runs/                    # Saved pipeline test outputs (ZIPs)
│       ├── demo1-*.zip (x3)
│       └── demo2-*.zip (x2)
│
└── src/
    ├── App.jsx                       # Router: all routes + DemoProvider + StoryGenerationProvider
    ├── main.jsx                      # Entry point: React 18 createRoot
    │
    ├── agents/
    │   ├── audio-agent.json          # A2A card: Lyria lullaby generation
    │   ├── director-agent.json       # A2A card: Story pipeline orchestration
    │   ├── illustration-agent.json   # A2A card: Imagen illustration generation
    │   ├── registry.js               # Local A2A agent discovery + delegation
    │   ├── vision-agent.json         # A2A card: Drawing/homework analysis
    │   └── voice-agent.json          # A2A card: Practice mode voice Q&A
    │
    ├── components/
    │   ├── BookCover.jsx             # Book card (bedtime/practice variants)
    │   ├── ChildProfile.jsx          # Avatar + name + context label
    │   ├── Confetti.jsx              # Animated celebration confetti (50 pieces)
    │   ├── GeminiLiveButton.jsx      # Hold-to-talk WebSocket voice (Practice Mode)
    │   ├── LoadingOverlay.jsx        # Galaxy/star/moon loading animation
    │   ├── LyricsScroller.jsx        # Time-synced lyrics display
    │   ├── MovementPrompt.jsx        # Dance movement emoji + text
    │   ├── MultipleChoiceInteraction.jsx  # 3-option quiz with feedback
    │   ├── PagePreview.jsx           # Thumbnail + fullscreen page preview
    │   ├── TabBar.jsx                # Bedtime/Practice mode toggle
    │   ├── TestPanel.jsx             # Dev test panel (?test=true)
    │   ├── TopBar.jsx                # Auto-hiding back/title/page bar
    │   └── VoiceInteraction.jsx      # Speech Recognition Q&A + HelpAgent chat
    │
    ├── data/
    │   ├── cachedDemo1.js            # Pre-cached Forest Fairy + Homework demo
    │   ├── cachedDemo2.js            # Pre-cached Knight's Quest + Telling Time demo
    │   ├── curriculumTopics.js       # Grade/subject/topic/questions data
    │   ├── danceMovements.js         # 13 movement types + sequencer function
    │   ├── demo.js                   # DEMO_CHILD, demoBedtimeStory, demoPracticeLesson, demoDrawings
    │   ├── fakeBooks.js              # 11 bedtime + 8 practice fake library books + 6 genres
    │   ├── lullabySpecs.js           # Lullaby generation parameters + lyrics prompt
    │   ├── nycOpenData.json          # NYC DOE district assessment data + equity stats
    │   ├── practiceStoryData.js      # "Dr. When and the Time Travelers" (9 pages + dance)
    │   └── storyTemplates.js         # 6 story templates with narrative structure
    │
    ├── engine/
    │   ├── apiConfig.js              # API key, model constants, geminiCall, imagenCall, lyriaCall
    │   ├── audioStore.js             # In-memory lullaby audio blob storage
    │   ├── danceGenerator.js         # Lyria dance song + Gemini movement generation
    │   ├── demoTestRunners.js        # Demo 1 & 2 full pipeline runners with ZIP export
    │   ├── drawingAnalyzer.js        # Gemini Vision drawing → character description
    │   ├── homeworkAnalyzer.js       # Gemini Vision homework → curriculum extraction
    │   ├── jsonUtils.js              # safeParseJSON with 6 fallback strategies
    │   ├── livePreviewPipeline.js    # Progressive pipeline with streaming callbacks
    │   ├── lullabyGenerator.js       # Standalone Lyria lullaby + Gemini lyrics
    │   ├── lullabyPipeline.js        # Full lullaby pipeline with audioStore integration
    │   ├── lyricsParser.js           # Lyria raw text → structured lyrics
    │   ├── pipelineLogger.js         # Step timing and success/failure logger
    │   ├── practiceGenerator.js      # Gemini practice lesson generation
    │   ├── storyDirector.js          # Director Agent with P-C-R-I-V framework
    │   ├── storyGenerator.js         # Alternative story + illustration generator
    │   ├── storyPipeline.js          # Full pipeline orchestrator
    │   ├── testConnection.js         # API health check
    │   └── voiceInteraction.js       # Speech Recognition/Synthesis + Gemini evaluation
    │
    ├── hooks/
    │   ├── useAudioPlayer.js         # HTML5 Audio with fade, seeking, lifecycle
    │   ├── useDemoMode.jsx           # DemoProvider context + triple-tap toggle
    │   ├── usePageFlip.js            # Page navigation with swipe/keyboard/animation
    │   └── useStoryGeneration.jsx    # StoryGenerationProvider context + full pipeline state
    │
    ├── pages/
    │   ├── AppShell.jsx              # Tab container: LullabyLibrary / PracticeLibrary
    │   ├── DanceSongPlayer.jsx       # Dance reward with movements + audio + confetti
    │   ├── LandingPage.jsx           # Marketing page: hero + features + stats + waitlist
    │   ├── LullabyLibrary.jsx        # Bedtime book grid + bottom nav
    │   ├── LullabyPlayer.jsx         # Lullaby audio + lyrics + stars + goodnight
    │   ├── ParentDashboard.jsx       # Progress stats + NYC data benchmarks
    │   ├── PracticeLibrary.jsx       # Practice book grid + genre filter
    │   ├── StorybookReader.jsx       # Shared reader: bedtime layouts + practice interactions
    │   └── StoryCreator.jsx          # Template + topic + upload → generation
    │
    └── styles/
        ├── bedtime.css               # Dark/warm palette for bedtime mode
        ├── practice.css              # Bright/playful palette for practice mode
        ├── shared.css                # Global reset, animations, shared components
        └── story-creator.css         # Starry background, creator panel, template grid
```

---

## Appendix: Known Issues and Notes

1. **No TODO comments** found anywhere in the codebase — all features are implemented to their intended scope.
2. **GeminiLiveButton** connects to `ws://localhost:8000/ws/practice` — requires the Python `server.py` to be running separately. Not containerized in the Docker build.
3. **Cached demo directories** (`/cached-demo1/`, `/cached-demo2/`) are referenced in code but no actual files exist in the `public/` directory at this time — these would need to be generated from test runs.
4. **Demo drawings** are emoji placeholders, not actual image files.
5. **The `.env` file contains an API key** committed to the repository.
6. **PracticeLibrary genre filtering** works but is basic — filters `fakePracticeBooks` by genre field.
7. **`storyGenerator.js` vs `storyDirector.js`** — Two parallel story generation approaches exist. `storyDirector.js` (Director Agent with P-C-R-I-V framework) is the primary one used by `storyPipeline.js` and the test runners. `storyGenerator.js` is an alternative/earlier version.
8. **Forward-only navigation** in StorybookReader — back/prev page is not supported in the page flip handler (intentional for story flow).
9. **Volume fade** is implemented via `setInterval` in `useAudioPlayer.js`, not Web Audio API gain nodes.
10. **ParentDashboard** uses hardcoded values for Emma's scores (Math 72%, Reading 65%) — not connected to any actual tracking.
