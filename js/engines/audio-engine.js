// PanelPrep AI — Acoustic ML Analysis (Web Audio API), Speech Recognition (STT) & Multi-Voice TTS

export class AudioEngine {
  constructor() {
    this.audioCtx = null;
    this.analyser = null;
    this.source = null;
    this.timeData = null;
    this.freqData = null;
    this.rafId = null;
    this.running = false;

    // Acoustic tracking
    this.volumeLevel = 0;
    this.pitchHz = 0;
    this.pitchSamples = [];
    this.volumeSamples = [];
    this.claritySamples = [];
    this.activeFrames = 0;
    this.totalFrames = 0;
    this.currentWaveform = new Array(24).fill(0.05);

    // Speech Recognition
    this.recognition = null;
    this.isListening = false;
    this.sttSupported = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
    this.sttLang = "en-IN";
    this.sttRestartTimer = null;
    this.finalTranscript = "";
    this.interimTranscript = "";
    this.onError = null;
    this.onStatus = null;

    // Speech Synthesis (Multi-voice panel TTS)
    this.ttsEnabled = true;
    this.ttsRateMultiplier = 1.0;
    this.voices = [];
    this.activeUtterance = null;
    if (window.speechSynthesis) {
      this.voices = window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        this.voices = window.speechSynthesis.getVoices();
      };
    }

    this.onAcousticUpdate = null;
    this.onTranscript = null;
    this.onTtsState = null;
  }

  async attachStream(stream, onAcousticUpdate) {
    this.onAcousticUpdate = onAcousticUpdate || null;
    if (!stream || !stream.getAudioTracks().length) return false;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!this.audioCtx) this.audioCtx = new AudioCtx();
      if (this.audioCtx.state === "suspended") {
        await this.audioCtx.resume().catch(() => {});
      }
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 1024;
      this.analyser.smoothingTimeConstant = 0.72;
      this.source = this.audioCtx.createMediaStreamSource(stream);
      this.source.connect(this.analyser);
      this.timeData = new Float32Array(this.analyser.fftSize);
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
      this.running = true;
      this.startAnalysisLoop();
      return true;
    } catch {
      return false;
    }
  }

  startAnalysisLoop() {
    const tick = () => {
      if (!this.running || !this.analyser) return;
      this.analyser.getFloatTimeDomainData(this.timeData);
      this.analyser.getByteFrequencyData(this.freqData);

      // Compute RMS volume
      let sumSq = 0;
      for (let i = 0; i < this.timeData.length; i++) {
        sumSq += this.timeData[i] * this.timeData[i];
      }
      const rms = Math.sqrt(sumSq / this.timeData.length);
      this.volumeLevel = Math.min(1, rms * 5.2);
      this.totalFrames++;

      // Build downsampled waveform for visualizer
      const bins = 24;
      const step = Math.floor(this.freqData.length * 0.45 / bins);
      for (let b = 0; b < bins; b++) {
        let sum = 0;
        for (let j = 0; j < step; j++) sum += this.freqData[b * step + j];
        this.currentWaveform[b] = Math.max(0.06, Math.min(1, sum / (step * 220)));
      }

      // Speech frame detection & F0 pitch estimation (autocorrelation)
      if (rms > 0.018) {
        this.activeFrames++;
        const f0 = estimatePitchAutocorr(this.timeData, this.audioCtx.sampleRate);
        if (f0 >= 75 && f0 <= 380) {
          this.pitchHz = this.pitchHz ? this.pitchHz * 0.65 + f0 * 0.35 : f0;
          if (this.isListening) this.pitchSamples.push(f0);
        }
        if (this.isListening) {
          this.volumeSamples.push(rms);
          // Spectral clarity ratio (consonant articulation 1k-4kHz vs low rumble <250Hz)
          const hi = bandEnergy(this.freqData, this.audioCtx.sampleRate, this.analyser.fftSize, 900, 4200);
          const lo = bandEnergy(this.freqData, this.audioCtx.sampleRate, this.analyser.fftSize, 60, 260);
          this.claritySamples.push(hi / Math.max(1, hi + lo * 0.8));
        }
      }

      // Trim sample buffers to keep memory tight
      if (this.pitchSamples.length > 1500) this.pitchSamples.splice(0, 300);
      if (this.volumeSamples.length > 1500) this.volumeSamples.splice(0, 300);
      if (this.claritySamples.length > 1500) this.claritySamples.splice(0, 300);

      if (this.onAcousticUpdate) {
        this.onAcousticUpdate({
          volume: this.volumeLevel,
          pitchHz: Math.round(this.pitchHz),
          waveform: this.currentWaveform,
          speaking: rms > 0.02
        });
      }

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  resetTurnMetrics() {
    this.pitchSamples = [];
    this.volumeSamples = [];
    this.claritySamples = [];
    this.activeFrames = 0;
    this.totalFrames = 0;
    this.finalTranscript = "";
    this.interimTranscript = "";
  }

  getTurnAcousticSummary(wordCount, durationSec) {
    const safeDur = Math.max(1, durationSec || 1);
    const wpm = wordCount > 0 ? Math.round((wordCount / safeDur) * 60) : 0;

    // Intonation / expressiveness from pitch standard deviation
    let pitchMean = 0, pitchStd = 0, toneScore = 74;
    if (this.pitchSamples.length >= 6) {
      pitchMean = mean(this.pitchSamples);
      pitchStd = std(this.pitchSamples, pitchMean);
      // Natural lively pitch variation ~ 18–55 Hz; < 10 Hz sounds monotone
      if (pitchStd < 10) toneScore = 54 + pitchStd * 1.4;
      else if (pitchStd <= 58) toneScore = 76 + ((pitchStd - 10) / 48) * 20;
      else toneScore = Math.max(66, 94 - (pitchStd - 58) * 0.45);
    }

    // Volume projection consistency
    let projectionScore = 76;
    if (this.volumeSamples.length >= 6) {
      const volMean = mean(this.volumeSamples);
      projectionScore = volMean < 0.028 ? 55 : volMean > 0.25 ? 78 : Math.min(96, 68 + volMean * 180);
    }

    // Articulation clarity
    let clarityScore = 76;
    if (this.claritySamples.length >= 6) {
      const ratio = mean(this.claritySamples);
      clarityScore = Math.max(52, Math.min(96, 48 + ratio * 75));
    }

    // Pacing score (ideal conversational tech interview pace: 120–160 WPM)
    let pacingScore = 75;
    if (wpm > 0) {
      if (wpm >= 115 && wpm <= 165) pacingScore = 92;
      else if (wpm >= 90 && wpm < 115) pacingScore = 74;
      else if (wpm > 165 && wpm <= 195) pacingScore = 72;
      else pacingScore = 55;
    }

    const pauseRatio = this.totalFrames > 0 ? Math.max(0, Math.min(1, 1 - this.activeFrames / this.totalFrames)) : 0.28;
    const hasRealAudio = this.pitchSamples.length >= 6;
    const overallTone = Math.round(toneScore * 0.35 + projectionScore * 0.25 + clarityScore * 0.2 + pacingScore * 0.2);

    return {
      hasRealAudio,
      wpm,
      pitchMean: Math.round(pitchMean),
      pitchStd: Math.round(pitchStd),
      toneExpressiveness: Math.round(toneScore),
      projection: Math.round(projectionScore),
      articulation: Math.round(clarityScore),
      pacingScore: Math.round(pacingScore),
      pauseRatio: Number(pauseRatio.toFixed(2)),
      overallTone: Math.max(35, Math.min(98, overallTone))
    };
  }

  setRecognitionLang(lang) {
    this.sttLang = lang || "en-IN";
    if (this.isListening && this.onTranscript) {
      const cb = this.onTranscript;
      const errCb = this.onError;
      const existing = this.finalTranscript;
      this.startListening(cb, existing, { onError: errCb, onStatus: this.onStatus });
    }
  }

  startListening(onTranscript, existingText = "", callbacks = {}) {
    if (!this.sttSupported) {
      return { ok: false, reason: "Speech recognition isn't supported in this browser — open in Chrome or Edge, or use 'Type instead'." };
    }
    this.stopListening();
    this.onTranscript = onTranscript;
    this.onError = callbacks.onError || null;
    this.onStatus = callbacks.onStatus || null;
    this.finalTranscript = existingText ? existingText.trim() + " " : "";
    this.interimTranscript = "";
    this.isListening = true;
    this._launchRecognitionInstance();
    return { ok: true };
  }

  _launchRecognitionInstance() {
    if (!this.isListening) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;

    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.lang = this.sttLang || "en-IN";
    this.recognition = rec;

    rec.onstart = () => {
      if (this.onStatus) this.onStatus("listening");
    };

    rec.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const piece = res[0]?.transcript || "";
        if (res.isFinal) {
          this.finalTranscript += piece.trim() + " ";
        } else {
          interim += piece;
        }
      }
      this.interimTranscript = interim;
      if (this.onTranscript) {
        this.onTranscript({
          final: this.finalTranscript,
          interim: this.interimTranscript,
          combined: (this.finalTranscript + this.interimTranscript).trim()
        });
      }
    };

    rec.onerror = (event) => {
      const code = event?.error || "unknown";
      // 'no-speech' and 'aborted' are normal during brief pauses — let onend restart cleanly
      if (code === "no-speech" || code === "aborted") return;

      const fatalMessages = {
        "not-allowed": "Microphone permission blocked — click the lock/camera icon in your browser address bar and allow Microphone.",
        "service-not-allowed": "This browser blocked the Speech API — open this page in Google Chrome or Microsoft Edge for live voice.",
        "audio-capture": "No working microphone found — check Windows Sound Settings / headset connection.",
        "network": "Browser Speech Recognition couldn't reach the speech service (common in embedded browsers). Open this page directly in Chrome or Edge!"
      };
      const message = fatalMessages[code] || `Speech recognition error: ${code}`;
      this.isListening = false;
      if (this.onError) this.onError(code, message);
    };

    rec.onend = () => {
      if (!this.isListening) return;
      // Always spin up a fresh instance with a short delay (fixes Chromium InvalidStateError loop!)
      clearTimeout(this.sttRestartTimer);
      this.sttRestartTimer = setTimeout(() => {
        if (this.isListening) this._launchRecognitionInstance();
      }, 180);
    };

    try {
      rec.start();
    } catch (err) {
      // Retry once briefly if previous instance is still releasing
      clearTimeout(this.sttRestartTimer);
      this.sttRestartTimer = setTimeout(() => {
        if (!this.isListening) return;
        try {
          rec.start();
        } catch {
          this.isListening = false;
          if (this.onError) this.onError("start-failed", "Could not start microphone transcription. Check mic permissions or open in Chrome/Edge.");
        }
      }, 260);
    }
  }

  stopListening() {
    this.isListening = false;
    clearTimeout(this.sttRestartTimer);
    if (this.recognition) {
      const old = this.recognition;
      this.recognition = null;
      try {
        old.onstart = null;
        old.onresult = null;
        old.onerror = null;
        old.onend = null;
        old.abort();
      } catch {
        // ignore
      }
    }
  }

  pickVoice(profile) {
    if (!this.voices.length) return null;
    const enVoices = this.voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith("en"));
    const pool = enVoices.length ? enVoices : this.voices;

    const femaleHints = ["aria", "zira", "samantha", "jenny", "maya", "sonia", "libby", "victoria", "karen", "moira", "google uk english female", "google us english"];
    const maleHints = ["david", "guy", "daniel", "mark", "ryan", "george", "alex", "google uk english male"];
    const hints = profile.gender === "female" ? femaleHints : maleHints;

    const match = pool.find((v) => hints.some((h) => v.name.toLowerCase().includes(h)));
    return match || pool[profile.gender === "female" ? Math.min(1, pool.length - 1) : 0];
  }

  speak(text, panelist, callbacks = {}) {
    this.stopSpeaking();
    const { onStart, onBoundary, onEnd } = callbacks;
    if (!text) {
      if (onEnd) onEnd();
      return;
    }

    // Even if TTS is muted or unsupported, simulate lip-sync cadence briefly if requested
    if (!this.ttsEnabled || !window.speechSynthesis) {
      if (onStart) onStart();
      const simMs = Math.min(4800, Math.max(1800, text.length * 26));
      let elapsed = 0;
      const timer = setInterval(() => {
        elapsed += 120;
        if (onBoundary) onBoundary({ intensity: 0.35 + Math.random() * 0.55 });
        if (elapsed >= simMs) {
          clearInterval(timer);
          if (onEnd) onEnd();
        }
      }, 120);
      this._simTimer = timer;
      return;
    }

    const utt = new SpeechSynthesisUtterance(text);
    const profile = (panelist && panelist.voiceProfile) || { gender: "male", pitch: 1, rate: 1, lang: "en-US" };
    const voice = this.pickVoice(profile);
    if (voice) utt.voice = voice;
    utt.lang = profile.lang || "en-US";
    utt.pitch = profile.pitch || 1.0;
    utt.rate = Math.max(0.75, Math.min(1.4, (profile.rate || 1.0) * this.ttsRateMultiplier));

    // Guarded single-fire finish + Chromium watchdog (prevents stuck TTS from ever blocking the user's mic!)
    let finished = false;
    const finishOnce = () => {
      if (finished) return;
      finished = true;
      clearTimeout(this._ttsWatchdog);
      this._ttsWatchdog = null;
      this.activeUtterance = null;
      if (this.onTtsState) this.onTtsState({ speaking: false, panelistId: null });
      if (onEnd) onEnd();
    };

    utt.onstart = () => {
      if (onStart) onStart();
      if (this.onTtsState) this.onTtsState({ speaking: true, panelistId: panelist?.id });
    };
    utt.onboundary = () => {
      if (onBoundary) onBoundary({ intensity: 0.55 + Math.random() * 0.45 });
    };
    utt.onend = finishOnce;
    utt.onerror = finishOnce;

    const maxWaitMs = Math.max(4500, Math.min(28000, text.length * 95));
    clearTimeout(this._ttsWatchdog);
    this._ttsWatchdog = setTimeout(finishOnce, maxWaitMs);

    this.activeUtterance = utt;
    try {
      window.speechSynthesis.speak(utt);
    } catch {
      finishOnce();
    }
  }

  stopSpeaking() {
    if (this._simTimer) {
      clearInterval(this._simTimer);
      this._simTimer = null;
    }
    if (this._ttsWatchdog) {
      clearTimeout(this._ttsWatchdog);
      this._ttsWatchdog = null;
    }
    if (window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    this.activeUtterance = null;
  }

  destroy() {
    this.running = false;
    this.stopListening();
    this.stopSpeaking();
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.audioCtx) {
      try {
        this.audioCtx.close();
      } catch {
        // ignore
      }
    }
  }
}

function estimatePitchAutocorr(buf, sampleRate) {
  const size = buf.length;
  const minLag = Math.floor(sampleRate / 380);
  const maxLag = Math.floor(sampleRate / 75);
  let bestLag = -1;
  let bestCorr = 0;

  for (let lag = minLag; lag <= Math.min(maxLag, size / 2); lag++) {
    let corr = 0;
    for (let i = 0; i < size - lag; i++) {
      corr += buf[i] * buf[i + lag];
    }
    if (corr > bestCorr) {
      bestCorr = corr;
      bestLag = lag;
    }
  }
  if (bestLag <= 0 || bestCorr < 0.08) return 0;
  return sampleRate / bestLag;
}

function bandEnergy(freqData, sampleRate, fftSize, fLow, fHigh) {
  const binHz = sampleRate / fftSize;
  const start = Math.max(0, Math.floor(fLow / binHz));
  const end = Math.min(freqData.length - 1, Math.ceil(fHigh / binHz));
  let sum = 0;
  for (let i = start; i <= end; i++) sum += freqData[i];
  return sum / Math.max(1, end - start + 1);
}

function mean(arr) {
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function std(arr, mu) {
  const m = mu !== undefined ? mu : mean(arr);
  return Math.sqrt(arr.reduce((s, x) => s + (x - m) ** 2, 0) / arr.length);
}
