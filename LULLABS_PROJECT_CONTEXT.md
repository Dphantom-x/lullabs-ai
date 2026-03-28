# LULLABS — Complete Project Context

## What is this document?
This is the complete project context for Lullabs, an AI-powered EdTech platform being built for a Google Gemini Live API + ADK hackathon (March 27-28, 2026, NYC). Feed this entire document to your AI coding assistant so it understands the full scope, architecture, design decisions, data schemas, and demo requirements.

---

## Project Overview

**Lullabs** transforms a child's daily school curriculum into personalized bedtime stories and interactive learning experiences. It has two modes:

1. **Bedtime Story Mode** — Parents upload their child's schoolwork (drawings, lesson plans, homework) and Lullabs generates a complete illustrated storybook that weaves curriculum concepts into a classic narrative template, integrates the child's own artwork as a recurring character, and ends with a personalized lullaby that references the story.

2. **Practice Mode (LeapFrog Mode)** — An interactive voice-and-visual learning experience where kids practice skills (telling time, phonics, counting) through Dora-the-Explorer-style call-and-response within an adventure story. Ends with an energetic dance song as a reward.

**Key distinction:** Bedtime Mode is a READING experience — the parent reads the generated book to the child. The AI does NOT narrate the story aloud. The ONLY audio the AI produces in Bedtime Mode is the lullaby at the end. Practice Mode IS the interactive voice experience powered by Gemini Live API.

---

## Hackathon Context

- **Event:** Google Gemini Live API + ADK Hackathon, NYC Open Data Week
- **Dates:** March 27 (evening kickoff) + March 28 (all-day build + demo)
- **Categories:** "The Live Agent" and "The Creative Storyteller"
- **Required tech:** Gemini Live API, Google ADK (Agent Development Kit)
- **Prize:** Up to 4 tickets to Google I/O + private pitch with AI Futures Fund
- **Anti-patterns explicitly banned:** Basic RAG, medical/mental health bots
- **Demo format:** 5-6 minute live presentation to judges and attendees
- **Our category:** Creative Storyteller (primary), Live Agent (secondary via Practice Mode)

---

## Tech Stack

- **Frontend:** React (Vite or Next.js) with CSS modules or Tailwind
- **AI Engine:** Google Gemini API (Vertex AI) for story generation, image generation, and music generation (Lyria)
- **Voice Interaction:** Gemini Live API for Practice Mode's interactive Q&A
- **Agent Orchestration:** Google ADK for multi-agent pipeline
- **UI Design:** Google Stitch for initial designs, then coded implementation
- **Development:** Claude Code + Google Antigravity IDE
- **Deployment:** Local for hackathon demo (no cloud deployment needed)
- **API Access:** Google Cloud credits provided at hackathon for Gemini API calls

---

## Design Language — Two Visual Modes

The app uses TWO distinct design aesthetics:

### Parent/Adult Aesthetic (Bedtime Mode, Story Creator, Landing Page, Settings)
- **Mood:** Warm, premium, trustworthy, calming — like Headspace or Calm
- **Colors:** Deep navy (#0B1226), soft indigo (#2D2B55), warm cream (#FFF8E7), gold accent (#D4A854), muted lavender (#9B8EC4)
- **Typography:** Quicksand for headings (rounded, friendly), Nunito for body (readable), Lora for story text (serif, storybook feel)
- **Corners:** 12-16px border radius everywhere
- **Shadows:** Soft, warm-toned box shadows
- **Animations:** Slow, gentle, nothing sudden
- **Feel:** "A parent reading by lamplight"

### Kid/Play Aesthetic (Practice Mode Library, Interactive Lessons, Dance Player)
- **Mood:** Bright, playful, tactile, energetic — like LeapFrog or Duolingo Kids
- **Colors:** Warm coral (#FF6B6B), sunny yellow (#FFE66D), sky blue (#4ECDC4), fresh green (#95E08E), bright orange (#FF9F43), cloud white (#FFF)
- **Typography:** Quicksand Bold for headings, Nunito for body, all larger font sizes
- **Corners:** 16-24px border radius, more rounded/pill shapes
- **Shadows:** Colorful, playful shadows
- **Animations:** Bouncy, springy, celebratory
- **Feel:** "A colorful playground"

### Shared Elements
- Tab bar at top switches between modes (visual theme changes with tab)
- Child's name and avatar shown in both modes ("Emma's Bookshelf" / "Emma's Learning Lab")
- BookCover component is reused but styled differently per mode

---

## Screen-by-Screen Breakdown

### Screen 1: Landing Page (route: /)
**Purpose:** Public marketing page. Not connected to the app demo.
**Users see:** Hero with Lullabs logo and tagline "Turn today's lessons into tonight's adventures", feature overview of two modes, 3 research stat cards (forgetting curve, sleep consolidation, equity gap), waitlist email signup, social links (Instagram, LinkedIn), "Built with Google Gemini, ADK, and Lyria" badge strip.
**Interactions:** Email signup (can be non-functional), social links open in new tab.
**Design:** Parent aesthetic. Warm, premium, editorial.
**NOT connected to the demo app** — demo runs separately on local device.

### Screen 2: App Shell with Tab Navigation (route: /app)
**Purpose:** Main app container. Always visible.
**Layout:** Top tab bar with two tabs: "Bedtime Stories" (moon icon, bedtime palette when active) and "Practice Mode" (sun icon, practice palette when active). Below tabs: child profile strip ("Emma's Library" + small avatar). Content area below renders the active tab's library.
**Default:** Bedtime Stories tab is active on load.
**Behavior:** Tapping a tab switches content with crossfade animation. The entire color scheme shifts between bedtime (dark/warm) and practice (bright/colorful) palettes.

### Screen 3: Lullaby Mode Library (rendered inside /app when Bedtime tab active)
**Purpose:** Bookshelf of past bedtime stories.
**Layout:** Dark navy background. Responsive grid of BookCover cards (2 cols mobile, 3-4 cols tablet/desktop). First item is "+ New Story" card (dashed border, plus icon, "Create tonight's story"). Remaining 6-8 items are static fake book covers with titles, illustrations, and dates.
**Interactions:** Tap "+ New Story" → navigates to Story Creator. Tap a completed story → opens Storybook Reader with that story. Most covers are non-functional (static decoration).
**Data:** Array of LullabyBook objects (see schemas below).

### Screen 4: Story Creator / Upload Page (route: /app/create)
**Purpose:** Parent configures tonight's bedtime story.
**Layout:** Three sections in cards, stacked vertically:
1. **"Choose a Story"** — Horizontal scrollable row of 5-6 story template cards (Knight's Quest, Pirate Treasure Hunt, Space Explorer, Forest Fairy, Underwater Adventure, Dragon's Riddle). Single-select.
2. **"Today's Lesson"** — Toggle between "Pick a topic" (grade > subject > topic dropdowns) and "Upload homework" (photo upload zone). For demo: pre-selected Grade 1 > Math > Telling Time.
3. **"Emma's Drawing"** — Upload zone (dashed border, camera icon) with "Choose from past drawings" gallery (2-3 pre-loaded). For demo: pre-loaded butterfly drawing.
**Bottom:** "Create Tonight's Story" button. Disabled until template + topic selected. Drawing optional but encouraged.
**On submit:** Navigates to Loading Screen → then Storybook Reader.
**Demo mode:** Skips generation, loads cached story after 4-second loading screen.

### Screen 5: Loading Screen (overlay, 4 seconds in demo)
**Purpose:** Build anticipation while story generates.
**Layout:** Full-screen dark starry background with gentle twinkling animation. Cycling text messages in center: "Weaving Emma's drawing into the story..." → "Adding today's math lesson..." → "Composing a lullaby..." → "Almost ready..."
**Behavior:** In demo mode, shows for exactly 4 seconds then transitions to Storybook Reader. In real mode, shows until generation completes.

### Screen 6: Storybook Reader (route: /app/read/:bookId)
**Purpose:** The core reading experience. Parent reads aloud to child.
**Layout:** Full-screen, immersive. NO visible chrome by default. Each page: large illustration (~65% of screen, top), story text in serif font on semi-translucent dark panel (~35%, bottom). Page number in bottom corner. Background color subtly shifts warmer/darker as story progresses.
**Navigation:** Horizontal swipe left/right with page-flip animation (CSS transform rotateY with perspective). Optional paper-turning sound effect (toggleable).
**Hidden top bar:** Swipe down or tap top edge reveals: back arrow, story title, page counter (e.g., "3 of 12"). Auto-hides after 3 seconds.
**Final page:** "The End" with decorative flourish, moon icon, and "Play Emma's Lullaby" button. Tapping transitions to Lullaby Player.
**IMPORTANT:** This screen is the SAME component for both Bedtime and Practice modes. Practice mode adds interactive overlays on certain pages (see Screen 10).

### Screen 7: Lullaby Player (route: /app/lullaby/:id)
**Purpose:** Plays the AI-generated lullaby after the bedtime story.
**Layout:** Full-screen dark starry background with very slow twinkling particles. Center: lullaby title in cream text, gentle pulsing circle or waveform animation. Below: scrolling lyrics area (current line highlighted and centered). Bottom: play/pause, restart, exit buttons.
**Audio behavior:** HTML5 Audio or Web Audio API. Programmatic volume fade from 1.0 to 0.0 over last 30-45 seconds using gain node or setInterval. When complete: "Goodnight, Emma" message with exit/restart.
**Lyrics sync:** Divide total duration by number of lines for approximate timing. Current line highlights brighter and slightly larger.
**Design:** Everything sleepy — low contrast, slow animations, nothing jarring.

### Screen 8: Practice Mode Library (rendered inside /app when Practice tab active)
**Purpose:** Library of interactive learning adventures.
**Layout:** BRIGHT background (practice palette). Horizontal scrollable genre pills at top: "All", "Telling Time", "Letter Sounds", "Counting", "Shapes & Colors", "Words of the Day". Tapping filters the grid. Book grid below (same BookCover component but bright/colorful styling). First book has "New!" badge and is the only functional one. 8-12 total covers.
**Interactions:** Tap genre pill to filter. Tap functional book → opens Practice Lesson Reader.
**Design:** Kid aesthetic — saturated colors, big rounded shapes, playful.

### Screen 9: Practice Lesson Reader (route: /app/practice/:bookId)
**Purpose:** Interactive learning experience with Dora-style Q&A.
**Layout:** SAME base as Storybook Reader (full-screen, swipe navigation, hidden top bar). But on pages where `hasInteraction: true`, the bottom panel becomes an interactive zone instead of passive text.
**Interaction types:**
- **Voice (Gemini Live API):** Question text displayed, pulsing mic button, character avatar asking. States: idle → listening → processing → correct (green check + "Amazing!") → incorrect (gentle "Try again!").
- **Tap/Click:** Tappable zones on the illustration with subtle glow. Correct tap = celebration. Wrong = gentle retry.
- **Multiple Choice:** 2-3 large illustrated answer buttons. Correct = confetti + advance. Wrong = button shakes + encouragement.
**Page doesn't advance until interaction is completed.**
**Final page:** Celebration screen: "Amazing job, Emma! You got 4 out of 5!" with confetti, trophy, and "Ready to dance?" button.

### Screen 10: Dance Song Player (route: /app/dance/:id)
**Purpose:** Energetic reward song with movement instructions.
**Layout:** COMPLETE visual contrast from lullaby. Bright saturated background, bouncing color shifts. Center: animated character dancing (CSS sprite or bouncing illustration). Large movement prompts cycling in big bold text: "JUMP UP AND DOWN!" → "WIGGLE YOUR ARMS!" → "SPIN AROUND!" → "CLAP YOUR HANDS!" Each prompt bounces in and stays 4-5 seconds.
**Audio:** Energetic song playing. Movement prompts synced to timing. Optional lyrics at bottom (secondary).
**End:** "YOU DID IT!" with fireworks/confetti, "Dance Again!" and "Back to Library" buttons.
**Design:** Maximum energy. Think Just Dance for toddlers.

### Screen 11: Parent Dashboard (PITCH DECK ONLY — not built as live UI)
**Purpose:** Shows where parents monitor child's progress.
**Content:** Child profile + streak, subjects studied (Reading, Math, Science with progress bars), words learned count, books read count, reading time total, recent activity timeline.
**Implementation:** Static mockup image in the pitch deck slides. NOT a live screen in the app.

---

## Data Schemas

### LullabyBook (Bedtime Story)
```typescript
interface LullabyBook {
  id: string;
  title: string;
  coverImage: string;
  dateCreated: string;
  dateRead: string | null;
  pageCount: number;
  curriculum: {
    grade: string;
    subject: string;
    topic: string;
  };
  storyTemplate: string;
  characterName: string;
  characterDrawing: string;
  pages: StoryPage[];
  lullaby: Lullaby | null;
}
```

### StoryPage
```typescript
interface StoryPage {
  pageNumber: number;
  illustration: string;
  illustrationPrompt: string;
  text: string;
  isLastPage: boolean;
  // Practice mode only:
  hasInteraction: boolean;
  interactionType?: 'voice' | 'tap' | 'multipleChoice' | 'drag';
  interactionData?: {
    question: string;
    correctAnswer: string;
    acceptableAnswers?: string[];
    options?: string[];
    hint: string;
    tapZones?: { x: number; y: number; width: number; height: number; isCorrect: boolean }[];
  };
}
```

### Lullaby
```typescript
interface Lullaby {
  id: string;
  title: string;
  audioUrl: string;
  durationSeconds: number;
  lyrics: { line: string; startTime: number }[];
  storySummary: string;
  fadeStartTime: number;
}
```

### DanceSong
```typescript
interface DanceSong {
  id: string;
  title: string;
  audioUrl: string;
  durationSeconds: number;
  bpm: number;
  movements: {
    text: string;
    startTime: number;
    duration: number;
    emoji: string;
  }[];
  lyrics?: { line: string; startTime: number }[];
}
```

### StoryTemplate
```typescript
interface StoryTemplate {
  id: string;
  title: string;
  coverPlaceholder: string;
  setting: string;
  protagonist: string;
  companionRole: string;
  challenges: {
    position: 'beginning' | 'middle' | 'climax';
    narrativeSetup: string;
    curriculumSlot: string;
  }[];
  windDown: string[];
  totalTargetPages: number;
  moodProgression: string[];
}
```

### CurriculumTopic
```typescript
interface CurriculumTopic {
  id: string;
  grade: string;
  subject: string;
  topic: string;
  questions: {
    id: string;
    questionText: string;
    correctAnswer: string;
    supportedInteractions: ('voice' | 'tap' | 'multipleChoice')[];
    voiceAcceptableAnswers?: string[];
    multipleChoiceOptions?: string[];
    illustrationPrompt: string;
    difficulty: 1 | 2 | 3;
    hint: string;
  }[];
}
```

### StoryCreationInput
```typescript
interface StoryCreationInput {
  storyTemplate: { id: string; title: string };
  curriculum: {
    grade: string;
    subject: string;
    topic: string;
    homeworkImageUrl?: string;
  };
  drawing: {
    imageUrl: string;
    characterName?: string;
    description?: string;
  };
  childName: string;
  specialRequests?: string;
}
```

---

## Demo Presentation Script (5-6 minutes)

### Opening: The Problem (60 seconds)
- Start with equity statistics: achievement gap between Manhattan/Bronx, private tutoring costs ($40-150/hr), 84% of low-income families can't access after-school programs
- Introduce the forgetting curve: students forget 67% within 24 hours without review
- Sleep consolidation science: reviewing before sleep improves retention 10-20%, children benefit MORE than adults due to deeper slow-wave sleep
- "What if every child had a personalized learning companion that turned today's lessons into tonight's adventures?"

### The Solution: Lullabs (30 seconds)
- One sentence: "Lullabs transforms your child's daily curriculum into personalized bedtime stories and interactive learning experiences, powered by Google Gemini"
- Two modes: Bedtime Stories for parents to read, Practice Mode for kids to play

### Demo — Bedtime Mode (2 minutes)
- Show library screen: "This is Emma's bookshelf. She's been using Lullabs for a few weeks."
- Tap "+ New Story": "Tonight, Emma's parent uploads today's work."
- Story Creator: show selecting Knight's Quest template, Grade 1 Math Telling Time, uploading Emma's butterfly drawing
- Hit "Create" → loading screen (4 seconds)
- Open the generated storybook: flip through 3-4 pages, POINT OUT the butterfly character ("See — Emma's own drawing became Sparkle the butterfly, the knight's companion")
- Show a page where the knight encounters a clock riddle: "The story naturally weaves in today's math lesson"
- Flip to last page → play lullaby: "And at the end, a personalized lullaby that references the story and gradually fades as Emma falls asleep"
- Play 15-20 seconds of lullaby with lyrics scrolling

### Demo — Practice Mode (1.5 minutes)
- Switch to Practice tab: "But Lullabs isn't just for bedtime"
- Show Practice library with genre categories
- Open "The Clock Tower Adventure": flip through a couple pages showing the story
- Hit an interactive page: "Now the AI asks Emma directly — can you tell me what time the clock shows?"
- Show the voice interaction working (or simulate it)
- Skip to celebration: "4 out of 5! Ready to dance?"
- Play dance song: "Every lesson ends with a reward — because learning should be fun"
- Show 10 seconds of dance prompts

### Closing: The Vision (60 seconds)
- "We're not just building an app. We're fighting the enrichment gap with AI."
- Show parent dashboard mockup: "Parents can track progress across subjects"
- Mention Google tools: "Built on Gemini for story generation, Gemini Live API for interactive Q&A, Lyria for music, and ADK for multi-agent orchestration"
- Final stat: "By making reinforcement learning fun and accessible, Lullabs gives every child — regardless of zip code — the same advantage as private tutoring. Because the forgetting curve doesn't care about your income."

---

## What We're Actually Building for the Hackathon

### Fully functional:
- 1 complete bedtime story (10-12 pages) generated by our engine
- 1 lullaby (generated by Gemini/Lyria, with lyrics and fade-out)
- 1 practice lesson (telling time, 8-10 pages with 5 interactions)
- 1 dance song (with movement prompts)
- Storybook reader with page-flip animation
- Lullaby player with lyrics sync and volume fade
- Practice lesson reader with voice/tap/multiple-choice interactions
- Dance song player with movement prompts
- Story creator upload page (functional for demo path)
- Both libraries with mixed real + static content

### Static/fake (selling the vision):
- 6-8 fake bedtime story covers in lullaby library
- 8-12 fake practice book covers in practice library
- 2-3 past drawings in the drawing gallery
- Parent dashboard (mockup in pitch deck only)
- Landing page waitlist (collects emails but doesn't store them)

### Demo mode:
- All generated content is pre-cached from our actual engine
- Loading screen shows for 4 seconds then loads cached results
- Hidden toggle (triple-tap logo or ?demo=true) enables demo mode
- In demo mode: story creator skips API calls, loads cached storybook
- Content was genuinely generated by our pipeline — not hand-crafted

---

## File Structure
```
lullabs/
├── public/
│   ├── assets/
│   │   ├── covers/          # Book cover images (real + fake)
│   │   ├── illustrations/   # Story page illustrations
│   │   ├── drawings/        # Sample kid drawings
│   │   ├── audio/           # Lullaby + dance song files
│   │   └── icons/           # UI icons
│   └── index.html
├── src/
│   ├── pages/
│   │   ├── LandingPage.jsx
│   │   ├── AppShell.jsx          # Tab container
│   │   ├── LullabyLibrary.jsx
│   │   ├── PracticeLibrary.jsx
│   │   ├── StoryCreator.jsx
│   │   ├── StorybookReader.jsx   # Shared between both modes
│   │   ├── LullabyPlayer.jsx
│   │   ├── DanceSongPlayer.jsx
│   │   └── LoadingScreen.jsx
│   ├── components/
│   │   ├── TabBar.jsx
│   │   ├── BookCover.jsx
│   │   ├── PageFlipper.jsx
│   │   ├── AudioPlayer.jsx
│   │   ├── VoiceInteraction.jsx
│   │   ├── TapInteraction.jsx
│   │   ├── MultipleChoiceInteraction.jsx
│   │   ├── MovementPrompt.jsx
│   │   ├── LyricsScroller.jsx
│   │   ├── ChildProfile.jsx
│   │   └── TopBar.jsx
│   ├── data/
│   │   ├── demo.js               # All pre-cached demo content
│   │   ├── storyTemplates.js     # 5-6 classic story structures
│   │   ├── curriculumTopics.js   # Grade/subject/topic/questions
│   │   ├── danceMovements.js     # Movement vocabulary + sequencer
│   │   ├── lullabySpecs.js       # Lullaby generation parameters
│   │   └── fakeBooks.js          # Static fake library items
│   ├── engine/
│   │   ├── storyGenerator.js     # Gemini prompt pipeline for stories
│   │   ├── lullabyGenerator.js   # Gemini/Lyria prompt for lullabies
│   │   ├── drawingAnalyzer.js    # Gemini Vision for kid drawings
│   │   ├── practiceGenerator.js  # Practice lesson generation
│   │   └── danceGenerator.js     # Dance song generation
│   ├── styles/
│   │   ├── bedtime.css           # Dark/warm palette variables
│   │   ├── practice.css          # Bright/playful palette variables
│   │   └── shared.css            # Shared components, animations
│   ├── hooks/
│   │   ├── useAudioPlayer.js
│   │   ├── usePageFlip.js
│   │   └── useDemoMode.js
│   ├── App.jsx
│   └── main.jsx
├── package.json
└── vite.config.js
```

---

## Key Technical Decisions

1. **Single StorybookReader component** serves both modes. Practice mode sets `hasInteraction: true` on certain pages, which renders interaction overlays. Bedtime mode has all `hasInteraction: false`.

2. **Volume fade** is handled in the audio player, not in the generated audio file. Web Audio API gain node or setInterval reducing volume over last 30-45 seconds.

3. **Lyrics sync** uses approximate timing: total duration / number of lines = time per line. Good enough for hackathon; production would use forced alignment.

4. **Page-flip animation** is CSS-only: `transform: rotateY()` with `perspective` on the container. No WebGL.

5. **Demo mode** uses a React context provider that returns cached data instead of making API calls. Toggle via URL param or hidden gesture.

6. **Two color palettes** are implemented as CSS custom property sets. Switching tabs changes a data attribute on the app container, which triggers a different set of variables.

7. **Voice interaction** (Practice Mode only) uses Gemini Live API with WebSocket connection. VAD silence timeout set to 2500ms for children's slower responses. Fallback after 8 seconds of silence: "Take your time! The answer is [hint]."

---

## Pitch Deck Statistics to Include

- Students forget 67% of new information within 24 hours without review (Ebbinghaus forgetting curve, replicated Murre & Dros 2015)
- Reviewing before sleep improves retention 10-20% vs daytime review (Payne 2012)
- Children's sleep produces stronger memory consolidation than adults due to deeper slow-wave sleep (Urbain et al. 2020, Wilhelm et al. 2013)
- 23.6 percentage-point ELA proficiency gap between Manhattan (58.7%) and Bronx (35.1%) in 2024 NYC assessments
- Private tutoring costs $40-150/hour in NYC
- 84% of low-income families wanting after-school programs cannot access them (America After 3PM 2025)
- High-income families spend 9x more on enrichment than low-income families ($6,588 vs $734 per child/year)
- Interactive AI characters produce significantly better learning outcomes than passive content (Georgetown/Calvert 2020)
- Google's LearnLM produces 11 percentage points higher retention than standard digital readers
