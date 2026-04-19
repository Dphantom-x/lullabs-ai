# Lullabs AI — Business Context

> **Purpose of this file:** Drop-in context for any new chat (Claude, ChatGPT, advisors, contractors, investors). Skim it in 2 minutes and you'll know what Lullabs is, where it stands today, and what we're trying to figure out next.
>
> **Companion docs:** `LULLABS_PROJECT_CONTEXT.md` (905-line technical deep-dive), `DEPLOY.md` (deploy steps).
>
> **Maintenance:** This file is updated by Claude after every meaningful change to the product, business model, or launch plan. See "Changelog" at the bottom.

---

## 1. The 30-Second Pitch

**Lullabs turns today's school lessons into tonight's bedtime story.**

Parents upload a homework photo (or pick a curriculum topic). Lullabs generates a 10-page illustrated storybook that weaves the concept into a narrative — starring characters built from the kid's own drawings — and ends with a personalized AI lullaby. A separate "Practice Mode" runs voice-driven skill drills (telling time, phonics, counting) that reward the child with a 90-second dance song.

**Tagline:** *Turn today's lessons into tonight's adventures.*

**Name origin:** Lullaby + Labs.

---

## 2. The Problem We're Solving

- **Forgetting curve:** Kids forget ~67% of what they learn within 24 hours without reinforcement.
- **Sleep-based memory consolidation:** Peer-reviewed research shows 10–20% retention boost when material is reviewed pre-sleep.
- **Enrichment inequality (NYC focus):** High-income families spend ~$6,588/yr on enrichment vs $734/yr for low-income — a 9× gap. NYC math proficiency: District 2 = 71.8%, District 7 = 42.3% (29.5 pt equity gap).
- **Parent pain:** Bedtime is already happening. Homework is already happening. We're combining two existing rituals into one premium experience.

---

## 3. Who It's For

- **Primary persona:** Engaged parents of K–3 kids (ages 5–9) who already read at bedtime and care about academic outcomes.
- **Secondary persona:** Parents of struggling readers / kids with learning differences who need repetition without it feeling like a drill.
- **Geography for launch:** NYC first (we have the data and the equity story), then expand US-wide.
- **Not for:** Older kids (4th grade+), classroom/teacher use (different product), pure entertainment seekers.

---

## 4. Product — What Exists Today

Two distinct experiences in one app:

### A. Bedtime Story Mode (passive reading)
1. Parent uploads homework photo + kid's drawing (or picks a template).
2. Vision Agent extracts curriculum concept + character traits.
3. Director Agent plans a 10-page story using the **P-C-R-I-V framework** (Premise → Characters → Rising action → Integration → Victory).
4. Imagen renders watercolor illustrations sequentially.
5. Lyria generates a 2-minute lullaby; Gemini transcribes lyrics with timestamps.
6. Reader UI: 4 immersive layout types, swipe/tap navigation, lullaby player with synced lyrics.

### B. Practice Mode (interactive drills)
1. Kid picks a skill (telling time, phonics, counting).
2. Voice-driven adventure with Dora-style call-and-response (Gemini Live API + WebSocket).
3. Reward: 90-second dance song with on-screen movement prompts + confetti.

### Supporting features
- **Parent Dashboard** with NYC Open Data integration (real district assessment metrics).
- **Library** of 11 bedtime book covers + 8 practice covers.
- **Demo Mode** (default ON): two hardcoded story flows + 3 pre-generated MP3 lullabies. Triple-tap logo to toggle to live API mode.
- **Test Panel** with full-pipeline runners and ZIP export of generated assets.

---

## 5. Tech Stack (Quick Reference)

- **Frontend:** React 18 + Vite 5 + React Router 6, plain CSS, JSZip. Served by Nginx in a Docker multi-stage build, deployed to Google Cloud Run (us-east1, 512Mi).
- **AI Models:**
  - `gemini-2.5-flash` — story generation, vision analysis, voice eval
  - `imagen-4.0-generate-001` — illustrations (watercolor style)
  - `lyria-3-pro-preview` — 2-min lullabies
  - `lyria-3-clip-preview` — 90-sec dance songs
  - `gemini-2.5-flash-native-audio-latest` — real-time voice (Practice Mode)
- **Backend:** FastAPI WebSocket relay (Python, port 8000) for Gemini Live audio. **Not yet containerized.**
- **Architecture:** Agent-to-Agent (A2A) protocol v0.3, 5 agent cards in `src/agents/` (Director, Vision, Illustration, Audio, Voice).
- **No database, no auth, no user accounts yet.**

Codebase size: ~7,433 LOC across 56 JS/JSX files. Clean — no TODOs/FIXMEs.

---

## 6. Origin Story & Current Status

- Built for the **Google Gemini Live + ADK Hackathon** (Mar 27–28, 2026, NYC Open Data Week).
- Two commits in repo. Currently on branch `claude/review-and-launch-planning-5xywP` (post-hackathon planning).
- **MVP works end-to-end** — full story pipeline runs against real Google APIs.
- Today's date: **2026-04-19**. Roughly 3 weeks post-hackathon.

---

## 7. Launch Readiness Scorecard

| Category | Status | Notes |
|---|---|---|
| Core product (story + practice) | ✅ Works | End-to-end pipeline functional |
| UI polish | ✅ Strong | 40+ animations, immersive layouts |
| Backend deployment | ⚠️ Partial | Python relay not in Docker build |
| API key security | ❌ Bad | `.env` committed to git, key exposed |
| Auth + user accounts | ❌ None | Required for any saved-state feature |
| Database / persistence | ❌ None | All state in-memory; nothing saved |
| Payments / monetization | ❌ None | No Stripe, no pricing page wired up |
| Waitlist capture | ❌ Stub | Landing page email input is dead |
| Analytics / monitoring | ❌ None | No Sentry, no Mixpanel, no GA |
| Error boundaries | ❌ None | No React error boundaries |
| Accessibility | ❌ Weak | Minimal ARIA, no alt text strategy |
| Tests | ❌ None | Manual test panel only |
| CI/CD | ❌ None | Manual `gcloud run deploy` |
| Legal (ToS, Privacy, COPPA) | ❌ None | **Critical** — kids' product needs COPPA/GDPR-K compliance |

**Overall: MVP-ready for demos and design partners. Not ready for paid public launch.**

---

## 8. Business Model — Open Questions

We have not committed to a monetization model yet. Candidates to evaluate:

1. **Subscription** ($9.99–$19.99/mo) — unlimited stories, save library, dashboard tracking. Highest LTV, fits premium feel.
2. **Per-story credits** ($0.99–$2.99/story) — lower friction trial, pay-as-you-go. Good for first-time users.
3. **Freemium** — N free demo stories/month, paywall for personalized characters + curriculum upload.
4. **B2B2C via schools/districts** — NYC equity story is strong here; longer sales cycle but bigger contracts.
5. **Hybrid** — freemium consumer + district pilot program funded separately.

**Unit economics to figure out:** Cost per story (Gemini + Imagen + Lyria call costs at scale), cost per voice-practice session, retention curve assumptions.

---

## 9. Competitive Landscape (To Research)

Initial named comps to investigate:
- **Khan Academy Kids** — free, high quality, no personalization
- **Lingumi / Speak / Duolingo Kids** — language-focused, gamified
- **Storybird, Once Upon a Bot** — AI story generators (not curriculum-tied)
- **Bedtime Stories app, Calm Kids** — sleep-focused, not educational
- **Outschool, Prodigy** — interactive learning, classroom-leaning

**Our wedge:** No one combines (a) personalized characters from kid's drawings, (b) curriculum-tied narrative, and (c) sleep-science-backed bedtime ritual in one product.

---

## 10. Top Priorities to Reach Public Launch

Roughly in order:

1. **Security:** Rotate Gemini API key, remove `.env` from git history, use Cloud Run secrets.
2. **Backend hardening:** Containerize `server.py`, deploy alongside frontend, add health checks.
3. **Auth + persistence:** Pick stack (Firebase Auth + Firestore is fastest), enable saved stories, simple parent profile.
4. **Waitlist:** Wire up landing page email input → email service (Resend/Loops/ConvertKit).
5. **Compliance:** COPPA-compliant privacy policy, ToS, parental consent flow. **Non-negotiable for a kids' product in the US.**
6. **Payments:** Stripe integration, pricing page, one selected pricing model.
7. **Analytics:** Sentry for errors, PostHog or Mixpanel for product events, basic funnel tracking.
8. **Cost guardrails:** Per-user/day rate limits on Gemini/Imagen/Lyria calls; budget alerts in GCP.
9. **Demo mode toggle:** Default to live mode for real users, keep demo for marketing/sales calls.
10. **Beta program:** Recruit 20–50 NYC parents, free 30-day access, weekly feedback loop.

---

## 11. Go-to-Market Hypotheses (To Validate)

- **Channel 1: Parent-creator content** — short-form video (TikTok/Reels) of "watch my kid's drawing become a bedtime story." Visually irresistible.
- **Channel 2: NYC equity angle** — earned media via NYC Open Data Week, NYC1, Chalkbeat NY. Story: "AI bedtime stories for NYC's achievement gap."
- **Channel 3: School partnerships** — pilot with 1–2 NYC charter networks, generate testimonials.
- **Channel 4: Parent communities** — Big Little Feelings, Busy Toddler audiences (Instagram), Reddit r/Parenting.
- **Channel 5: Pediatrician / sleep consultant referrals** — sleep-science angle.

---

## 12. Open Questions for Brainstorming

- Pricing model? (Sub vs credits vs freemium vs B2B2C)
- Save & reread vs ephemeral story? (Storage cost vs emotional pull of "ours forever")
- Voice/dance reward — keep in MVP or cut to ship faster?
- Do we need a kid-facing app + parent-facing app, or one?
- iOS app vs PWA only at launch?
- Curriculum coverage — start NY Common Core only, or broader?
- Should the AI call be sync or async (email "your story is ready")? Affects cost and UX.
- COPPA: collect zero PII about the child, or build proper consent flow?

---

## 13. How To Use This File

- **Starting a new chat?** Paste this whole file as the first message.
- **Quick check-in?** Read sections 1, 7, 10.
- **Investor / advisor briefing?** Sections 1–4 + 7–11.
- **Engineering onboarding?** This file + `LULLABS_PROJECT_CONTEXT.md`.

---

## Changelog

Claude updates this section after each meaningful change. Format: `YYYY-MM-DD — what changed — why it matters`.

- **2026-04-19** — Initial creation. Captured post-hackathon state: MVP works end-to-end, no auth/payments/persistence/compliance yet, on branch `claude/review-and-launch-planning-5xywP`.
