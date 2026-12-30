# PanelPrep AI — Multi-Agent Tech Interview Simulator

An interactive, browser-based tech interview preparation studio that simulates a full real-world hiring loop — **Quantitative Aptitude Gate → 3-Member Technical Panel → 3-Member HR & Culture Panel → Collective Hiring Committee Vote**.

## Key Features
- **6 Fictional Tech Companies & 18 Roles** (`NebulaCloud Systems`, `VortexAI Labs`, `FinPulse Technologies`, `PixelForge Interactive`, `MediCore Digital`, `SwiftCart Logistics`) — each with custom aptitude cutoffs, culture values, required skill graphs, and hiring quorum rules.
- **Resume Upload & Local AI Parser** — Supports `.pdf`, `.txt`, `.md`, pasted text, plus 3 one-click sample resumes. Extracts skills, metrics, projects, likely probe points, and computes a TF-IDF cosine similarity **Role Match Score**. Interviewers directly reference your projects and skill gaps!
- **Real-Time Animated AI Interviewer Avatars** — 6 distinct Canvas 2D animated panelists with live lip-sync, eye blinking, nodding while listening, emotion states (`speaking`, `listening`, `thinking`, `note-taking`), active speaker spotlight glow, and distinct multi-voice TTS speech profiles.
- **Interactive Camera & Microphone Studio** — Green-room pre-flight check with live framing guide & mic VU meter, live Speech-to-Text (STT) transcription, filler word counter, editable answer/code scratchpad, plus a Simulation / Text Mode fallback if you don't want to enable camera/mic.
- **AI, ML & Deep Learning Multimodal Analysis**
  - **Computer Vision (`js/engines/cv-engine.js`)**: Loads **MediaPipe Face Landmarker** (478 3D landmarks + 52 blendshapes via CDN when online) with a genuine pixel-level YCbCr/frame-diff CV fallback offline. Measures eye contact, posture, facial expression, and head stability with toggleable overlay.
  - **Acoustic ML (`js/engines/audio-engine.js`)**: Real Web Audio API FFT + autocorrelation $F_0$ pitch tracking, intonation expressiveness, volume projection, spectral clarity, and WPM pacing.
  - **NLP & STAR Evaluation (`js/engines/nlp-engine.js`)**: Concept coverage scoring, STAR structural classifier, filler/hedging/power-verb detectors, ownership ratio, inline annotated transcript replay, and adaptive follow-up questions.
  - **Deep Learning MLP Scorer (`js/engines/ml-scorer.js`)**: 16→12→5 Softmax Multi-Layer Perceptron fusing all multimodal signals into Hire probabilities + SHAP-style signed feature attribution.
  - **Optional Live LLM Upgrade (`js/engines/llm-client.js`)**: Connect a Gemini or OpenAI API key in **AI Settings** (stored only in your browser) for live generative follow-up questions.
- **Collective Hiring Committee Vote & Final Packet** — Animated committee debrief showing all 6 votes, **veto power** enforcement (Staff Architect & Bar Raiser), quorum rule evaluation, 6-axis radar chart, body language timeline, SHAP attribution bars, aptitude topic mastery, individual AI critiques & suggestions, transcript replay with highlights, JSON export, and print/PDF styling.

## Quick Start (Zero Dependencies!)
Double-click **`Start-PanelPrep.bat`** in `c:\Atharva\Antigravity Projects\panel-prep-ai\`, or run:
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File ".\server.ps1"
```
Your browser opens automatically to `http://127.0.0.1:8085/`. (Best experience in **Chrome** or **Edge** for live microphone Web Speech API support.)
