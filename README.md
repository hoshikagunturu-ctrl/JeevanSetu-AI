# JeevanSetu AI — Phase 1

> **Protecting families beyond treatment.**

JeevanSetu AI is a multilingual, voice-first healthcare financial and administrative assistance platform designed for Indian families. Phase 1 establishes the editorial visual identity, gradient design system, responsive architecture, and clearly labelled interactive demonstrations across four frontend routes, alongside a lightweight Node.js backend scaffold for future API integrations.

## Features in Phase 1 (Interactive Demonstration Mode)

1. **Homepage (`/`)**:
   - Editorial hero with animated Sunset Intelligence mesh gradients, Indian-inspired geometric patterns, interactive microphone orb, and smoothly transitioning EN / తెలుగు / हिन्दी greetings.
   - Interactive Voice Demonstration simulating all 6 voice states (`Ready to listen`, `Listening`, `Understanding your situation`, `Processing`, `Speaking`, `Conversation completed`) with a simulated Telugu conversation.
   - Asymmetric Bento Feature Showcase for Voice Assistant, Financial Aid Discovery, and Bill Shield.
   - Three-step *How It Works* journey, *Our Mission* editorial section, and *Privacy & Trust* boundaries.
2. **Voice Playground (`/assistant`)**:
   - Voice-first microphone orb, Telugu/English language selector, waveform animation, transcript, suggested family prompts, playback/stop/reset controls, and text input fallback.
3. **Financial Aid Discovery (`/financial-aid`)**:
   - Accessible 5-step household & hospital context questionnaire with progress bar, illustrative sample scheme cards, and an interactive document preparation checklist.
4. **Bill Shield (`/bill-shield`)**:
   - Local-only drag-and-drop preview zone, synthetic hospital statements, itemized expense table, animated counters, clarification cards, and plain-language EN / తెలుగు / हिन्दी summary switcher.

## Tech Stack

- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, Framer Motion, Lucide React, React Router
- **Backend Scaffold**: Lightweight Node.js HTTP server (`server/index.mjs`) with `.env.example` prepared for Phases 2–5

## Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Start the Vite development server
npm run dev

# 3. (Optional) Start the Phase 1 lightweight Node.js API scaffold on port 8787
npm run server

# 4. Build for production & typecheck
npm run build
```

## Boundaries & Privacy

- Phase 1 uses **fictional patient details and synthetic hospital bills only**.
- No Aadhaar numbers, ABHA IDs, or confidential medical records are requested.
- JeevanSetu AI provides financial and administrative guidance only; it does not diagnose medical conditions, guarantee scheme eligibility, or guarantee financial savings.
- No API keys are stored or exposed in frontend code. Live Sarvam AI (Phase 2), Scheme Discovery (Phase 4), and Document Analysis (Phase 5) integrations will run securely via server-side environment variables.
