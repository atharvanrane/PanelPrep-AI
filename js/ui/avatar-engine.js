// PanelPrep AI — Real-Time Animated AI Interviewer Avatars (Canvas 2D Studio Engine)
// Supports smooth lip-sync, natural blinking, breathing, head nods, gaze drift,
// eyebrow emotion states, and distinct studio looks for all 6 AI panelists.

export class AvatarController {
  constructor(canvas, panelist) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.panelist = panelist;
    this.state = "idle"; // 'speaking' | 'listening' | 'thinking' | 'approving' | 'skeptical' | 'note-taking' | 'idle'
    this.mouthTarget = 0;
    this.mouthOpen = 0;
    this.mouthWidth = 1;
    this.speakEnergy = 0;
    this.blinkProgress = 0;
    this.nextBlinkAt = performance.now() + 1800 + Math.random() * 2600;
    this.seed = hashString(panelist.id);
    this.lastBoundaryAt = 0;
  }

  setState(newState) {
    this.state = newState;
    if (newState !== "speaking") {
      this.mouthTarget = 0;
    }
  }

  pulseSpeech(intensity = 0.8) {
    this.speakEnergy = Math.min(1, intensity);
    this.lastBoundaryAt = performance.now();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const targetW = Math.max(180, Math.round(rect.width * dpr));
    const targetH = Math.max(130, Math.round(rect.height * dpr));
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
  }

  render(ts) {
    this.resize();
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const s = Math.min(w / 320, h / 210);
    const t = ts * 0.001 + this.seed;
    const ap = this.panelist.appearance;

    ctx.save();
    ctx.clearRect(0, 0, w, h);

    // 1. Studio Depth-of-Field Background
    const bgGrad = ctx.createLinearGradient(0, 0, w, h);
    bgGrad.addColorStop(0, this.panelist.bgGradient[0]);
    bgGrad.addColorStop(1, this.panelist.bgGradient[1]);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Soft studio bokeh light orbs & architectural depth lines
    ctx.save();
    ctx.globalAlpha = 0.16;
    const orbX = w * (0.2 + 0.05 * Math.sin(t * 0.4));
    const orbY = h * 0.25;
    const orbGrad = ctx.createRadialGradient(orbX, orbY, 4, orbX, orbY, 120 * s);
    orbGrad.addColorStop(0, this.panelist.accentColor);
    orbGrad.addColorStop(1, "transparent");
    ctx.fillStyle = orbGrad;
    ctx.beginPath();
    ctx.arc(orbX, orbY, 120 * s, 0, Math.PI * 2);
    ctx.fill();

    // Subtle glass-panel lines in background office
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(w * 0.72, 0); ctx.lineTo(w * 0.72, h);
    ctx.moveTo(w * 0.72, h * 0.42); ctx.lineTo(w, h * 0.42);
    ctx.stroke();
    ctx.restore();

    // Active speaker ambient glow halo behind head
    if (this.state === "speaking") {
      const halo = ctx.createRadialGradient(w * 0.5, h * 0.45, 25 * s, w * 0.5, h * 0.45, 130 * s);
      halo.addColorStop(0, hexToRgba(this.panelist.accentColor, 0.32 + Math.sin(t * 8) * 0.06));
      halo.addColorStop(1, "transparent");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);
    }

    // 2. Animation kinematics (breathing, nods, tilts, lip-sync, blinks)
    const breathY = Math.sin(t * 1.45) * 2.2 * s;
    let headTilt = Math.sin(t * 0.55) * 0.025;
    let headY = breathY;
    let gazeX = Math.sin(t * 0.42) * 1.8;
    let gazeY = 0;

    if (this.state === "speaking") {
      headTilt += Math.sin(t * 3.1) * 0.032;
      headY += Math.sin(t * 4.5) * 1.5 * s;
      // Continuous syllable lip-sync envelope boosted by TTS boundary pulses
      const sincePulse = ts - this.lastBoundaryAt;
      const pulseBoost = sincePulse < 260 ? 0.35 : 0;
      const syllable = Math.abs(Math.sin(t * 11.5)) * 0.55 + Math.abs(Math.sin(t * 17.3)) * 0.3 + pulseBoost;
      this.mouthTarget = Math.min(1, syllable * (0.65 + this.speakEnergy * 0.35));
      this.mouthWidth = 0.85 + 0.32 * Math.sin(t * 7.2);
    } else if (this.state === "listening") {
      // Periodic encouraging nod while candidate talks
      const nodPhase = Math.sin(t * 2.2);
      if (nodPhase > 0.65) headY += (nodPhase - 0.65) * 14 * s;
      headTilt += 0.035;
      this.mouthTarget = 0.05;
    } else if (this.state === "approving") {
      headY += Math.sin(t * 5.2) * 4.5 * s;
      this.mouthTarget = 0.14;
    } else if (this.state === "thinking" || this.state === "note-taking") {
      headTilt -= 0.055;
      gazeX = -2.2;
      gazeY = this.state === "note-taking" ? 3.2 : -2.2;
      this.mouthTarget = 0;
    } else if (this.state === "skeptical") {
      headTilt -= 0.04;
      this.mouthTarget = 0.02;
    } else {
      this.mouthTarget = 0;
    }

    this.mouthOpen = this.mouthOpen * 0.68 + this.mouthTarget * 0.32;

    // Natural blink timer
    if (ts >= this.nextBlinkAt) {
      this.blinkProgress = 1;
      this.nextBlinkAt = ts + 2600 + Math.random() * 3400;
    } else if (this.blinkProgress > 0) {
      this.blinkProgress = Math.max(0, this.blinkProgress - 0.12);
    }
    const eyeOpen = this.blinkProgress > 0.45 ? 0.12 : 1;

    // Origin centered on face
    const cx = w * 0.5;
    const cy = h * 0.46;

    // 3. Torso / Suit / Shoulders
    ctx.save();
    ctx.translate(cx, h * 0.99 + breathY * 0.45);
    // Jacket shoulders
    ctx.fillStyle = ap.jacket;
    ctx.beginPath();
    ctx.moveTo(-98 * s, 10 * s);
    ctx.quadraticCurveTo(-92 * s, -48 * s, -36 * s, -54 * s);
    ctx.lineTo(36 * s, -54 * s);
    ctx.quadraticCurveTo(92 * s, -48 * s, 98 * s, 10 * s);
    ctx.closePath();
    ctx.fill();

    // Inner shirt V
    ctx.fillStyle = ap.shirt;
    ctx.beginPath();
    ctx.moveTo(-26 * s, -54 * s);
    ctx.lineTo(0, -4 * s);
    ctx.lineTo(26 * s, -54 * s);
    ctx.closePath();
    ctx.fill();

    // Crisp lapels / collar
    ctx.fillStyle = ap.collar;
    ctx.beginPath();
    ctx.moveTo(-24 * s, -55 * s);
    ctx.lineTo(-10 * s, -34 * s);
    ctx.lineTo(-30 * s, -38 * s);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(24 * s, -55 * s);
    ctx.lineTo(10 * s, -34 * s);
    ctx.lineTo(30 * s, -38 * s);
    ctx.closePath();
    ctx.fill();

    // Jacket rim highlight
    ctx.strokeStyle = hexToRgba(this.panelist.accentColor, 0.35);
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.moveTo(-90 * s, -6 * s);
    ctx.quadraticCurveTo(-82 * s, -46 * s, -34 * s, -53 * s);
    ctx.stroke();
    ctx.restore();

    // 4. Neck & Head Transform
    ctx.save();
    ctx.translate(cx, cy + headY);
    ctx.rotate(headTilt);

    // Back hair layer for long/bob/bun hairstyles
    this.drawBackHair(ctx, ap, s);

    // Neck
    ctx.fillStyle = ap.skinShadow;
    ctx.beginPath();
    ctx.roundRect(-16 * s, 30 * s, 32 * s, 44 * s, 12 * s);
    ctx.fill();

    // Ears
    ctx.fillStyle = ap.skinShadow;
    ctx.beginPath();
    ctx.ellipse(-41 * s, 2 * s, 8 * s, 13 * s, -0.1, 0, Math.PI * 2);
    ctx.ellipse(41 * s, 2 * s, 8 * s, 13 * s, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Face shape with soft 3D shading gradient
    const faceGrad = ctx.createRadialGradient(-10 * s, -14 * s, 8 * s, 0, 2 * s, 56 * s);
    faceGrad.addColorStop(0, ap.skin);
    faceGrad.addColorStop(1, ap.skinShadow);
    ctx.fillStyle = faceGrad;
    ctx.beginPath();
    if (ap.faceShape === "square") {
      ctx.roundRect(-41 * s, -46 * s, 82 * s, 90 * s, [36 * s, 36 * s, 24 * s, 24 * s]);
    } else if (ap.faceShape === "heart") {
      ctx.moveTo(0, -48 * s);
      ctx.bezierCurveTo(46 * s, -46 * s, 44 * s, 6 * s, 28 * s, 28 * s);
      ctx.quadraticCurveTo(0, 48 * s, -28 * s, 28 * s);
      ctx.bezierCurveTo(-44 * s, 6 * s, -46 * s, -46 * s, 0, -48 * s);
    } else {
      ctx.ellipse(0, -2 * s, 40 * s, 47 * s, 0, 0, Math.PI * 2);
    }
    ctx.fill();

    // Subtle cheek warmth
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = "#e11d48";
    ctx.beginPath();
    ctx.ellipse(-22 * s, 10 * s, 10 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(22 * s, 10 * s, 10 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Facial hair (beard / stubble / goatee)
    this.drawFacialHair(ctx, ap, s);

    // Subtle nose shading
    ctx.strokeStyle = hexToRgba("#3b2314", 0.25);
    ctx.lineWidth = 1.8 * s;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-2 * s, -5 * s);
    ctx.quadraticCurveTo(-4 * s, 8 * s, 2 * s, 11 * s);
    ctx.quadraticCurveTo(6 * s, 11 * s, 5 * s, 8 * s);
    ctx.stroke();

    // Eyes
    this.drawEyes(ctx, s, eyeOpen, gazeX, gazeY, ap);

    // Eyebrows (expressive!)
    this.drawEyebrows(ctx, s, ap, t);

    // Glasses
    if (ap.glasses) {
      this.drawGlasses(ctx, s, ap);
    }

    // Animated Lip-Sync Mouth
    this.drawMouth(ctx, s, ap);

    // Front hair layer
    this.drawFrontHair(ctx, ap, s);

    ctx.restore();

    // 5. Subtle Corner Equalizer when speaking
    if (this.state === "speaking") {
      ctx.save();
      const bx = w - 42 * s;
      const by = 18 * s;
      for (let i = 0; i < 4; i++) {
        const bh = (6 + Math.abs(Math.sin(t * 10 + i * 1.4)) * 14) * s;
        ctx.fillStyle = this.panelist.accentColor;
        ctx.beginPath();
        ctx.roundRect(bx + i * 7 * s, by + (18 * s - bh) / 2, 4 * s, bh, 2 * s);
        ctx.fill();
      }
      ctx.restore();
    }

    // 6. Subtle frame rim for active speaker
    if (this.state === "speaking") {
      ctx.strokeStyle = hexToRgba(this.panelist.accentColor, 0.72);
      ctx.lineWidth = 3 * s;
      ctx.strokeRect(1.5 * s, 1.5 * s, w - 3 * s, h - 3 * s);
    }

    ctx.restore();
  }

  drawBackHair(ctx, ap, s) {
    ctx.fillStyle = ap.hair;
    if (ap.hairStyle === "shoulder_wave") {
      ctx.beginPath();
      ctx.moveTo(-46 * s, -12 * s);
      ctx.quadraticCurveTo(-56 * s, 32 * s, -44 * s, 64 * s);
      ctx.lineTo(44 * s, 64 * s);
      ctx.quadraticCurveTo(56 * s, 32 * s, 46 * s, -12 * s);
      ctx.closePath();
      ctx.fill();
    } else if (ap.hairStyle === "bob_sharp") {
      ctx.beginPath();
      ctx.moveTo(-46 * s, -14 * s);
      ctx.quadraticCurveTo(-50 * s, 26 * s, -38 * s, 40 * s);
      ctx.lineTo(38 * s, 40 * s);
      ctx.quadraticCurveTo(50 * s, 26 * s, 46 * s, -14 * s);
      ctx.closePath();
      ctx.fill();
    } else if (ap.hairStyle === "sleek_bun") {
      ctx.beginPath();
      ctx.arc(0, -48 * s, 22 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawFrontHair(ctx, ap, s) {
    ctx.fillStyle = ap.hair;
    if (ap.hairStyle === "short_modern" || ap.hairStyle === "short_clean") {
      ctx.beginPath();
      ctx.arc(0, -14 * s, 42 * s, Math.PI * 1.02, Math.PI * 1.98);
      ctx.quadraticCurveTo(32 * s, -44 * s, 0, -34 * s);
      ctx.quadraticCurveTo(-28 * s, -42 * s, -42 * s, -12 * s);
      ctx.closePath();
      ctx.fill();
    } else if (ap.hairStyle === "fade_curly") {
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(i * 10 * s, -38 * s - Math.abs(i % 2) * 3 * s, 12 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(0, -18 * s, 40 * s, Math.PI * 1.06, Math.PI * 1.94);
      ctx.fill();
    } else if (ap.hairStyle === "shoulder_wave") {
      ctx.beginPath();
      ctx.moveTo(-43 * s, -10 * s);
      ctx.quadraticCurveTo(-46 * s, -54 * s, 4 * s, -52 * s);
      ctx.quadraticCurveTo(46 * s, -52 * s, 44 * s, -8 * s);
      ctx.quadraticCurveTo(22 * s, -34 * s, -6 * s, -30 * s);
      ctx.quadraticCurveTo(-28 * s, -30 * s, -43 * s, -10 * s);
      ctx.closePath();
      ctx.fill();
    } else if (ap.hairStyle === "sleek_bun") {
      ctx.beginPath();
      ctx.arc(0, -12 * s, 42 * s, Math.PI * 1.0, Math.PI * 2.0);
      ctx.quadraticCurveTo(18 * s, -36 * s, -4 * s, -28 * s);
      ctx.quadraticCurveTo(-24 * s, -36 * s, -42 * s, -12 * s);
      ctx.closePath();
      ctx.fill();
    } else if (ap.hairStyle === "bob_sharp") {
      ctx.beginPath();
      ctx.moveTo(-44 * s, -8 * s);
      ctx.quadraticCurveTo(-46 * s, -56 * s, 2 * s, -52 * s);
      ctx.quadraticCurveTo(46 * s, -54 * s, 44 * s, -6 * s);
      ctx.quadraticCurveTo(26 * s, -36 * s, -2 * s, -28 * s);
      ctx.quadraticCurveTo(-24 * s, -34 * s, -44 * s, -8 * s);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawFacialHair(ctx, ap, s) {
    if (ap.beard === "none") return;
    ctx.save();
    if (ap.beard === "stubble") {
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = ap.hair;
      ctx.beginPath();
      ctx.ellipse(0, 27 * s, 28 * s, 18 * s, 0, 0, Math.PI);
      ctx.fill();
    } else if (ap.beard === "trimmed") {
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = ap.hair;
      ctx.beginPath();
      ctx.moveTo(-36 * s, 10 * s);
      ctx.quadraticCurveTo(-34 * s, 42 * s, 0, 45 * s);
      ctx.quadraticCurveTo(34 * s, 42 * s, 36 * s, 10 * s);
      ctx.quadraticCurveTo(24 * s, 30 * s, 0, 31 * s);
      ctx.quadraticCurveTo(-24 * s, 30 * s, -36 * s, 10 * s);
      ctx.closePath();
      ctx.fill();
    } else if (ap.beard === "goatee") {
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = ap.hair;
      ctx.beginPath();
      ctx.ellipse(0, 35 * s, 14 * s, 11 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawEyes(ctx, s, eyeOpen, gazeX, gazeY, ap) {
    const positions = [-17, 17];
    for (const ex of positions) {
      ctx.save();
      ctx.translate(ex * s, -8 * s);
      // Sclera
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.ellipse(0, 0, 8.2 * s, Math.max(1.2, 5.2 * eyeOpen) * s, 0, 0, Math.PI * 2);
      ctx.fill();

      if (eyeOpen > 0.3) {
        // Iris & pupil
        ctx.fillStyle = "#2b1d14";
        ctx.beginPath();
        ctx.arc(gazeX * 0.55 * s, gazeY * 0.45 * s, 3.8 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#0b0f17";
        ctx.beginPath();
        ctx.arc(gazeX * 0.55 * s, gazeY * 0.45 * s, 2.0 * s, 0, Math.PI * 2);
        ctx.fill();
        // Catchlight reflection
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc((gazeX * 0.55 + 1.3) * s, (gazeY * 0.45 - 1.4) * s, 1.15 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      // Eyelid stroke
      ctx.strokeStyle = ap.hair;
      ctx.lineWidth = 1.8 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0, 8.5 * s, Math.max(1.2, 5.2 * eyeOpen) * s, 0, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawEyebrows(ctx, s, ap, t) {
    let leftOffset = 0, rightOffset = 0;
    let slant = 0;
    if (this.state === "speaking") {
      const raise = Math.sin(t * 2.8) * 1.8;
      leftOffset = -raise;
      rightOffset = -raise;
    } else if (this.state === "approving") {
      leftOffset = -3.2;
      rightOffset = -3.2;
    } else if (this.state === "skeptical") {
      leftOffset = -3.4;
      rightOffset = 1.8;
      slant = 2;
    } else if (this.state === "thinking") {
      leftOffset = 1.8;
      rightOffset = 1.8;
      slant = -1.6;
    }

    ctx.strokeStyle = ap.hair;
    ctx.lineWidth = (ap.eyebrowThickness || 2.8) * s;
    ctx.lineCap = "round";

    // Left brow
    ctx.beginPath();
    ctx.moveTo(-26 * s, (-20 + leftOffset) * s);
    ctx.quadraticCurveTo(-17 * s, (-24 + leftOffset - slant) * s, -8 * s, (-20 + leftOffset + slant * 0.5) * s);
    ctx.stroke();

    // Right brow
    ctx.beginPath();
    ctx.moveTo(8 * s, (-20 + rightOffset + slant * 0.5) * s);
    ctx.quadraticCurveTo(17 * s, (-24 + rightOffset - slant) * s, 26 * s, (-20 + rightOffset) * s);
    ctx.stroke();
  }

  drawGlasses(ctx, s, ap) {
    ctx.save();
    ctx.strokeStyle = ap.glassesStyle === "cat_eye" ? "#1e293b" : "#334155";
    ctx.lineWidth = 2.1 * s;
    ctx.fillStyle = "rgba(186, 230, 253, 0.08)";

    for (const ex of [-17, 17]) {
      if (ap.glassesStyle === "round") {
        ctx.beginPath();
        ctx.arc(ex * s, -8 * s, 11.5 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.roundRect((ex - 12.5) * s, -17 * s, 25 * s, 17 * s, 4 * s);
        ctx.fill();
        ctx.stroke();
      }
    }
    // Bridge
    ctx.beginPath();
    ctx.moveTo(-5 * s, -9 * s);
    ctx.lineTo(5 * s, -9 * s);
    ctx.stroke();
    ctx.restore();
  }

  drawMouth(ctx, s, ap) {
    const mw = (13.5 * this.mouthWidth) * s;
    const mh = Math.max(1.8, 10.5 * this.mouthOpen) * s;
    const smile = this.state === "approving" ? 5 * s : this.state === "listening" ? 3 * s : this.state === "skeptical" ? -1.5 * s : 2.2 * s;
    const my = 24 * s;

    ctx.save();
    if (this.mouthOpen > 0.14) {
      // Open speaking mouth with teeth glint
      ctx.fillStyle = "#450a18";
      ctx.beginPath();
      ctx.ellipse(0, my, mw * 0.85, mh, 0, 0, Math.PI * 2);
      ctx.fill();

      // Upper teeth highlight
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.ellipse(0, my - mh * 0.45, mw * 0.58, Math.max(1.5 * s, mh * 0.28), 0, 0, Math.PI);
      ctx.fill();

      // Lip outline
      ctx.strokeStyle = "#9f3a4b";
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.ellipse(0, my, mw * 0.85, mh, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Relaxed / subtle smile curve
      ctx.strokeStyle = "#8a3a43";
      ctx.lineWidth = 2.4 * s;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-mw * 0.85, my - smile * 0.3);
      ctx.quadraticCurveTo(0, my + smile, mw * 0.85, my - smile * 0.3);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export class PanelAvatarStage {
  constructor() {
    this.controllers = new Map();
    this.rafId = null;
    this.running = false;
  }

  mount(entries) {
    // entries: [{ panelist, canvas }]
    this.controllers.clear();
    for (const { panelist, canvas } of entries) {
      if (canvas) {
        this.controllers.set(panelist.id, new AvatarController(canvas, panelist));
      }
    }
    if (!this.running) {
      this.running = true;
      const tick = (ts) => {
        if (!this.running) return;
        for (const ctrl of this.controllers.values()) {
          ctrl.render(ts);
        }
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
  }

  setSpeaker(activeId, othersState = "listening") {
    for (const [id, ctrl] of this.controllers.entries()) {
      if (id === activeId) ctrl.setState("speaking");
      else ctrl.setState(othersState);
    }
  }

  setAllState(state) {
    for (const ctrl of this.controllers.values()) ctrl.setState(state);
  }

  pulseSpeaker(activeId, intensity = 0.8) {
    const ctrl = this.controllers.get(activeId);
    if (ctrl) ctrl.pulseSpeech(intensity);
  }

  destroy() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.controllers.clear();
  }
}

function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 1000;
  return h * 0.17;
}

function hexToRgba(hex, alpha) {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
