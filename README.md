# JeevanSetu AI — Multilingual Healthcare Financial & Administrative Navigator

> **Protecting families beyond treatment.**

**JeevanSetu AI** is a voice-first, bilingual (Telugu & English) healthcare financial and administrative assistance platform built for Indian families. It transforms fragmented healthcare schemes, insurance terminology, hospital empanelment checks, and confusing itemized hospital bills into clear, accountable, actionable guidance grounded in verified Indian and Andhra Pradesh public-health rules.

---

## Key Capabilities (End-to-End Platform)

1. **Goal-First Intelligent Voice & Chat Navigator (`/assistant`)**
   - Bilingual **Sarvam AI Voice Pipeline**: live microphone recording (16kHz mono PCM WAV with 28-second auto-stop guard), Speech-to-Text (`saaras:v4`, `codemix` mode for Telugu, English, and mixed Telugu-English), transcript confirmation/editing before submission, and natural Text-to-Speech (`bulbul:v3`, voices `priya` / `simran`) with `1.0×` / `0.85×` playback speed.
   - **Contextual & Goal-First Intelligence**: remembers conversation history, `pendingQuestion` state, active goal, and speaker vs. patient age across all life stages (newborn days, infants, children, students, working adults, 70+ seniors, centenarians) without forced scripts or premature scheme dumping.
   - **Health Card Intelligence (In-Chat & Interactive)**: recognizes `"I have a health card"` / `"నా దగ్గర హెల్త్ కార్డు ఉంది"` immediately, asks which card/issuing body appears on the card via selectable chips (`PM-JAY`, `Dr. NTR Vaidya Seva`, `AP EHS`, `CGHS`, `ESIC`, `ECHS`, `ABHA Health ID`, `Private Health Insurance`, `Employer Group Cover`, `Not Sure / Check Card`) without asking irrelevant age/ration questions first, and explicitly distinguishes **ABHA Digital Health IDs** from cashless treatment insurance.

2. **Flagship Three-Level Bill Shield (`/bill-shield`)**
   - Analyses itemized hospital statements from manual/editable table rows, `.txt`/`.csv` uploads, or **12 synthetic realistic hospital bills**.
   - Classifies every line item and finding transparently:
     - **RED — Confirmed Calculation Difference**: provable arithmetic errors (`qty × unitPrice != billed`, discount mismatches, or printed net final-bill math differences).
     - **AMBER — To Clarify (Uncertain)**: estimate-to-final-bill increases (>15%, unless a separate arithmetic error exists), possible duplicate entries on the same date, ambiguous consumables, unitemized lump-sum charges, or policy/consumable exclusion checks—never overstated as fraud.
     - **GREEN — Mathematically Consistent (Verified Math)**: arithmetic checks out (explicitly noting that math consistency does not replace insurer/clinical necessity review).
   - Every RED/AMBER finding renders a **7-part bilingual explanation** (what was detected EN/TE, why it needs attention EN/TE, arithmetic/formula proof, what is still missing/uncertain, and polite hospital billing desk wording EN/TE).
   - Supports editable formal billing clarification letters, Download/Print/Copy audit reports, and **one-click Voice Assistant Bill Q&A handoff** (`Ask Voice Assistant About This Bill`).

3. **Interactive Demo Centre (`/demos` + Homepage `"Real Problems. Practical Solutions."`)**
   - **18 realistic citizen journeys** across ages and professions (software engineer, newborn child, college student, 70+ senior citizen, farmer, AP state employee, Central CGHS employee, daily-wage worker, private corporate employee, uninsured emergency, rejected claim appeal, overlapping benefits, etc.) plus **10 Health Card Intelligence guides**.
   - Supports **Start Demo**, **Continue with Voice**, **Edit Scenario** (dynamically recalculates scheme eligibility in real time), **Restart Demo**, and **Start My Own Assessment**.

4. **Financial Aid Discovery & Verified Navigator Tools (`/financial-aid` & `/assistant` tabs)**
   - Dynamic filterable scheme browser, Financial Risk Warnings, Non-Summing Financial Aid Stacker (`CGHS/ECHS vs. 70+ Vaya Vandana` single-scheme choice warning), Verified Official Contacts (`104`, `14555`, `155255`, `108`, `1800-11-2526`, etc.), Hospital Navigation (`officialContacts.json` & `hospitals.json`), Claim Rejection Appeal Drafter, Discharge & Ask-the-Doctor Checklists, and the **Personalized Healthcare Action Plan** (Download, **Copy**, Print + Supporting Official Sources).

---

## Architecture & Reasoning Transparency

- **Frontend (`src/`)**: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, React Router, Lucide React.
- **Backend (`server/`)**: Node.js HTTP server (`server/index.mjs`) with CORS headers, in-memory rate limiting, audio validation (`audioValidation.mjs`), and structured error serialization.
- **Knowledge Base & Retrieval (`server/knowledge/`, `server/services/ragRetriever.mjs`)**:
  - **13 curated scheme records** (`schemes.json`, schema version `2026.11.1`, last reviewed `2026-11-27`), **4 insurance concept guides** (`insuranceConcepts.json`), **9 official contacts** (`officialContacts.json`), and **6 AP/Central tertiary hospitals** (`hospitals.json`).
  - Uses **retrieval-augmented rule-based reasoning** (`verified-rag-and-rules`): multilingual synonym expansion (English, Telugu script, and Romanized Telugu), TF-IDF-style indexed document retrieval (`rag_index.json`, 17 documents), deterministic eligibility rules (`eligibilityEngine.mjs`), financial risk warnings, and output safety validation (`safetyValidator.mjs`).
  - **Gemini Provider Governance**: Gemini remains **inactive** (`ENABLE_GEMINI_PROVIDER=false`, `GEMINI_AGE_ELIGIBILITY_CONFIRMED=false`) until age and provider terms eligibility are confirmed.

---

## Zero-Key Quick Start & Optional Voice Setup

### Prerequisites
- **Node.js 18+** (tested on Node 20+)
- **No API keys or `.env` files are required** to run and evaluate the platform.

### Option A: Docker Compose Startup (Port 3000, Zero-Key — Recommended for Evaluators)
No `.env` file or API keys are required:
```bash
git clone https://github.com/hoshikagunturu-ctrl/JeevanSetu-AI.git
cd JeevanSetu-AI
docker compose up --build
```
Open **`http://localhost:3000`** once both containers are healthy (`frontend` Nginx serves the React app and proxies `/api/*` to `backend:8787`). Optional voice credentials can be passed without editing tracked files (`SARVAM_API_KEY=... docker compose up --build`).

### Option B: Local Zero-Key Startup (Without Docker)
```bash
# 1. Install dependencies
npm install

# 2. Start Backend API (http://127.0.0.1:8787)
npm run server

# 3. In a second terminal, start Frontend Vite App (http://localhost:5173)
npm run dev
```
Without `.env` credentials:
- `/api/health` reports `mode: "key-required"` (`sarvamVoice: false`, `geminiReasoning: false`).
- Homepage (`/`), Text Assistant (`/assistant`), RAG & deterministic eligibility engine, Health Card Intelligence, Financial Aid Discovery (`/financial-aid`), Three-Level Bill Shield (`/bill-shield`), Interactive Demo Centre (`/demos`), Hospital Navigator, and Personalized Action Plan work completely.
- Live Sarvam STT microphone & TTS audio playback are gracefully disabled (never simulated or faked).

### Option C: Enable Optional Live Sarvam Voice (STT & TTS)
Copy `server/.env.example` to `server/.env` (excluded from Git via `.gitignore`):
```bash
cp server/.env.example server/.env
```
Add your Sarvam AI key in `server/.env`:
```env
PORT=8787
HOST=127.0.0.1
SARVAM_API_KEY=your_sarvam_api_key_here
SARVAM_STT_MODEL=saaras:v4
SARVAM_STT_MODE=codemix
SARVAM_TTS_MODEL=bulbul:v3
SARVAM_TTS_SPEAKER_TE=priya
SARVAM_TTS_SPEAKER_EN=simran
ENABLE_GEMINI_PROVIDER=false
GEMINI_AGE_ELIGIBILITY_CONFIRMED=false
ALLOWED_ORIGIN=http://localhost:5173
```
> **Security Rule:** Never prefix secret keys with `VITE_` or place API secrets in `src/`. All Sarvam API calls run strictly on the backend server, and Gemini remains inactive.

Then start both servers with `npm run server` and `npm run dev` (same as Option B) and open `http://localhost:5173/`.

### Deployment Notes (Vercel Full-Stack & Hackathon Hosting)
- **Vercel Serverless Architecture (`vercel.json` + `api/index.mjs`)**: All `/api/*` endpoints run as a unified Vercel Serverless Function (`api/index.mjs` -> `server/app.mjs`) with `server/knowledge/**` bundled automatically and SPA client routes rewritten to `/index.html`.
- **HTTPS Microphone Requirement**: Browsers block `navigator.mediaDevices.getUserMedia()` on non-HTTPS remote origins (`https://*.vercel.app` works cleanly; `http://localhost` works locally).
- **Vercel Environment Variables (Optional Live Voice)**: Core text assistant, RAG, Health Card Intelligence, Financial Aid Discovery, Demo Centre, and Bill Shield work on Vercel **without any environment variables**. To enable live Sarvam voice on Vercel, add `SARVAM_API_KEY` (and optional `SARVAM_STT_MODEL=saaras:v4`, `SARVAM_TTS_MODEL=bulbul:v3`) in **Vercel Project Settings -> Environment Variables** (never `VITE_`-prefixed) and redeploy.
- **Standalone Node Hosting (Render / Railway / VPS)**: Set `HOST=0.0.0.0`, `NODE_ENV=production`, `ALLOWED_ORIGIN=https://your-frontend-domain.com`, and configure `SARVAM_API_KEY` privately.

---

## Privacy & Safety Safeguards

- **No Sensitive ID Collection**: Detects Aadhaar-like (12-digit) and ABHA-like (14-digit) patterns and immediately warns users not to enter Aadhaar, ABHA, OTPs, or bank account numbers; numbers are redacted before processing (`safetyValidator.mjs`).
- **No Unverified Claims or Medical Diagnoses**: Forbidden patterns block eligibility guarantees (`"guaranteed approval"`) and medical/dosage advice; emergency symptoms (`chest pain`, `severe bleeding`, etc.) trigger immediate `108 / 112` triage before paperwork.
- **Official Source Allowlisting**: Every scheme/concept source URL is checked against the verified knowledge allowlist before leaving the backend.
- **Synthetic Demo Data**: All 12 Bill Shield bills (`src/data/billShieldMock.ts`) and 18 Demo Centre scenarios (`src/data/demosCatalog.ts`) are 100% synthetic educational fixtures with fictional names.

---

## Automated Verification & Evaluation Commands

```bash
# 1. Production TypeScript check & Vite bundle
npm run build

# 2. Knowledge base schema & official URL validation
npm run knowledge:validate

# 3. Automated unit & API integration tests (30 tests across 5 suites)
npm test

# 4. Multilingual 600-scenario evaluation + universal persona evaluation
npm run eval
node server/eval/runUniversalEvaluation.mjs
```

---

## Known Limitations & Roadmap

- **Bill Shield File Parsing Scope**: Supports manual itemized entry, editable rows, clean `.txt`/`.csv` tabular extracts, and 12 built-in demo invoices. Scanned PDFs and camera receipt OCR are **not** performed client-side or server-side—users with PDFs/images are transparently guided to enter key lines or paste extracted text.
- **Voice Turn Length & Accents**: Sarvam synchronous `/speech-to-text` supports up to 30 seconds per turn (recorder auto-stops at 28s). Heavy regional accents or hospital background noise can reduce recognition accuracy—always review/edit the confirmation transcript before sending.
- **Preliminary Eligibility Only**: Final scheme eligibility, active rice-card/employee mapping, and hospital empanelment must be confirmed at the hospital Aarogya Mitra / Ayushman Mitra / TPA desk or official portals (`104`, `14555`, `155255`).
- **Roadmap**: Optional age/terms-verified Gemini natural-language synthesis layer on top of the verified RAG store, verified receipt OCR worker, and expanded regional language packs beyond Telugu and English.

---

## YouTube Demonstration Script (Target: 2 Minutes 50 Seconds)

- **0:00–0:25 | Opening & Problem Context (`/`)**
  - *Navigation*: Open `http://localhost:5173/`, pause on hero (*"Protecting families beyond treatment"*), then scroll smoothly to **"Real Problems. Practical Solutions."**
  - *Narration*: *"Indian families rarely struggle only with medical care—they lose savings to confusing health cards, unverified exclusions, and rushed hospital bills. JeevanSetu AI is a multilingual Telugu-English healthcare financial and administrative navigator built to give families clear, accountable answers without dark patterns or fake guarantees."*

- **0:25–1:05 | Demo 1: Goal-First Health Card Intelligence (`/assistant`)**
  - *Navigation*: Click **Try Voice Assistant** (`/assistant`), submit `"I have a health card"`, wait for card chips without any age/ration questionnaire, click **`ABHA Health ID`**.
  - *Narration*: *"Suppose someone walks in saying 'I have a health card.' Instead of forcing them through an unrelated age and ration questionnaire, JeevanSetu immediately asks which logo is on the card—while reminding them never to share Aadhaar or ABHA digits. Choosing ABHA clarifies a critical misconception right away: ABHA is a digital health records ID, NOT cashless hospitalization insurance, and points straight to 14555, 104, and abdm.gov.in."*

- **1:05–1:50 | Demo 2: Interactive Demo Centre & Action Plan (`/demos` → `/assistant`)**
  - *Navigation*: Open `/demos`, click **Edit Scenario** on **Senior Citizen (70+ Years)** or **College Student**, tweak age/district, click **Run Edited Scenario**, switch to **Action Plan Summary**, click **Copy Action Plan**.
  - *Narration*: *"Across 18 realistic citizen journeys and 10 health card guides in our Demo Centre, families can adapt any profile live. JeevanSetu tracks conversation context across Telugu, English, and mixed speech, enforces non-summing coordination rules like CGHS versus 70+ Vaya Vandana, and generates a downloadable, printable, one-click copyable Action Plan with verified government sources."*

- **1:50–2:50 | Demo 3: Flagship Three-Level Bill Shield & Voice Q&A Handoff (`/bill-shield` → `/assistant`)**
  - *Navigation*: Open `/bill-shield`, view **1. Surgical ICU & Implant Statement**, point to **RED**, **AMBER**, and **GREEN** badges plus bilingual 7-part findings, then click **Ask Voice Assistant About This Bill**.
  - *Narration*: *"Finally, our flagship Three-Level Bill Shield separates mathematical facts from honest questions. RED flags provable arithmetic differences—like quantity times unit price or missing discounts. AMBER highlights estimate-to-final-bill jumps over 15%, possible same-day duplicates, and unitemized consumables to clarify politely—never exaggerating uncertainty as fraud. And with one click on 'Ask Voice Assistant About This Bill', the analyzed bill transfers into the navigator so families know the exact rupee difference and billing desk question to ask next."*
