# RakshaSwarm — Voice-First & Zero-Touch Parallel Emergency Dispatch Engine

Built for the **Scaler × Wispr Flow Hackathon ("India Runs on Voice" — Round 2)** by **Chegondi Kiran** (B.Tech 3rd Year, DVR & Dr. HS MIC College of Technology, Andhra Pradesh).

RakshaSwarm transforms a **single spoken sentence**, a **covert women's night-safety code-phrase**, or a **48G crash-impact sensor** into **5 concurrent hospital, police patrol, cloud-evidence, and family rescue actions**—cutting emergency responder lock-in from 35+ minutes of sequential phone calls down to **under 20 seconds**.

---

## Quick Start (One Command — Zero Secret Keys Required)

RakshaSwarm starts and runs its complete end-to-end voice-first emergency workflow **out of the box without any `.env` file or secret API keys**.

### Option 1: Docker Compose (Recommended for Evaluation)

```bash
docker compose up --build
```

Open **http://localhost:3000** in your browser.

### Option 2: Local Node.js (>= 18)

```bash
npm install
npm start
```

Open **http://localhost:3000**.

---

## Project Folder Structure

```text
raksha-swarm/
├── server/
│   ├── index.js               # Express + WebSocket (/ws) + REST (/api/dispatch) server
│   ├── nluEngine.js           # Zero-key multilingual NLU (Telugish, Hinglish, Tanglish, EN)
│   └── swarmOrchestrator.js   # 5-worker parallel fan-out & 8s circuit-breaker failover
├── public/
│   ├── index.html             # Voice-first emergency command interface
│   ├── styles.css             # High-contrast emergency tactical UI
│   └── app.js                 # Web Speech API, Web Audio bandpass filter, TTS & radar
├── api/
│   └── index.js               # Serverless entry point for optional Vercel live deployment
├── pitch-deck/
│   └── RakshaSwarm_Pitch_Deck.pdf  # Round 2 machine-readable text PDF pitch deck
├── demo/
│   └── YOUTUBE_DEMO_SCRIPT_AND_SUBMISSION_GUIDE.md  # 2-min demo walkthrough & Round 2 notes
├── scripts/
│   └── generate-deck.js       # PDFKit generator for the pitch deck
├── Dockerfile                 # Lightweight node:20-alpine container image
├── docker-compose.yml         # Single-command startup mapping port 3000:3000
├── .env.example               # Placeholder optional environment variables
└── package.json
```

---

## Core Voice-First Flows Implemented

1. **Direct Multilingual / Wispr Flow Voice Dispatch (`MODE_MEDICAL_SWARM`)**
   - Hold `Spacebar`, tap the Microphone Orb, or dictate directly via **Wispr Flow** in **Telugish, Hinglish, Tanglish, or Indian English**.
   - Extracts crisis type, symptoms, and landmark; fans out 5 parallel workers; fails over from full/busy hospitals (`0 ICU beds` / `>8s timeout`); locks the first available ICU bed + ALS ambulance; and speaks back confirmation in the caller's language.

2. **Covert Women's Night-Safety Safe-Phrase (`MODE_STEALTH_SAFETY`)**
   - Speaking a casual disguised phrase (default: `"blue gate"`, e.g. *"Amma, blue gate lock chesava?"*) triggers a realistic **incoming speaker deterrent call** (*"Beta, I see your live GPS at Benz Circle, police patrol van #19 is 2 minutes behind your cab"*) while silently locking a nearby police interceptor patrol and streaming encrypted audio/GPS evidence.

3. **500m Thrown-Phone Crash Dead-Man Switch (`MODE_CRASH_DEADMAN`)**
   - On high-G crash detection, opens the mic automatically for a **10-second audible voice check**. If the rider is unconscious or the phone landed 480m away, it auto-dispatches using **Dual GPS Pins** (Impact Origin vs. Resting Phone Location) + pre-saved Medical ID (`Blood Group O+ve`, allergies) and activates a **100% volume Roadside SOS Audio Beacon + Strobe** so passersby can speak updates.

4. **89dB Traffic Noise & Garbled Speech Fail-Safe (`MODE_NOISE_FALLBACK`)**
   - Applies a Web Audio `300Hz–3400Hz` vocal bandpass filter and **Zero-Repeat Fail-Safe**: if speech is slurred or unintelligible, it never asks an injured victim to repeat three times—immediately dispatching via live GPS + Medical ID + raw audio clip.

---

## Environment Variables (`.env.example`)

No `.env` file is required. Optional variables in `.env.example`:
- `PORT=3000` — HTTP/WebSocket port (defaults to `3000`)
- `GEMINI_API_KEY` — Optional cloud NLU augmentation (shows `"LLM Key: not set · Zero-Key Regional NLU Active"` when unset)
- `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` — Optional PSTN telephony bridge
