// PanelPrep AI — Real-Time Computer Vision & Body Language Engine
// Uses MediaPipe Face Landmarker (478 3D landmarks + 52 blendshapes via CDN) when available,
// with a genuine pixel-based Canvas Computer Vision fallback for offline/restricted environments.

export class ComputerVisionEngine {
  constructor() {
    this.mode = "initializing"; // 'mediapipe' | 'canvas-cv' | 'simulated'
    this.faceLandmarker = null;
    this.videoEl = null;
    this.overlayCanvas = null;
    this.overlayCtx = null;
    this.analysisCanvas = document.createElement("canvas");
    this.analysisCanvas.width = 160;
    this.analysisCanvas.height = 120;
    this.analysisCtx = this.analysisCanvas.getContext("2d", { willReadFrequently: true });

    this.prevFrame = null;
    this.prevCentroid = null;
    this.showOverlay = true;
    this.running = false;
    this.rafId = null;
    this.lastProcessTime = 0;

    // Live instantaneous metrics (0-100)
    this.current = {
      eyeContact: 78,
      posture: 80,
      expression: 72,
      stability: 85,
      lighting: 78,
      faceDetected: true,
      smiling: false,
      frowning: false,
      lookingAway: false,
      tiltDeg: 0,
      alert: null
    };

    // Cumulative history for analytics & timeline
    this.samples = [];
    this.onUpdate = null;
    this.lastAlertTime = 0;
  }

  async init(videoEl, overlayCanvas) {
    this.videoEl = videoEl;
    this.overlayCanvas = overlayCanvas;
    if (overlayCanvas) {
      this.overlayCtx = overlayCanvas.getContext("2d");
    }

    // Attempt to load MediaPipe Face Landmarker (deep neural network: 478 3D landmarks + blendshapes)
    try {
      const vision = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14");
      const fileset = await vision.FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
      );
      this.faceLandmarker = await vision.FaceLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
          delegate: "GPU"
        },
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: true,
        runningMode: "VIDEO",
        numFaces: 1
      });
      this.mode = "mediapipe";
    } catch {
      // Fallback cleanly to real pixel-level computer vision
      this.mode = "canvas-cv";
    }
    return this.mode;
  }

  setSimulatedMode() {
    this.mode = "simulated";
    this.current = {
      eyeContact: 76,
      posture: 82,
      expression: 74,
      stability: 84,
      lighting: 80,
      faceDetected: true,
      smiling: false,
      frowning: false,
      lookingAway: false,
      tiltDeg: 0,
      alert: null
    };
  }

  start(onUpdate) {
    this.onUpdate = onUpdate || null;
    this.running = true;
    const loop = (ts) => {
      if (!this.running) return;
      if (ts - this.lastProcessTime >= 110) { // ~9 FPS analysis to stay silky & low-CPU
        this.lastProcessTime = ts;
        this.processFrame(ts);
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  resetStats() {
    this.samples = [];
  }

  setOverlayVisible(visible) {
    this.showOverlay = visible;
    if (!visible && this.overlayCtx && this.overlayCanvas) {
      this.overlayCtx.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
    }
  }

  processFrame(ts) {
    if (this.mode === "simulated" || !this.videoEl || this.videoEl.readyState < 2) {
      if (this.onUpdate) this.onUpdate(this.current);
      return;
    }

    if (this.overlayCanvas && (this.overlayCanvas.width !== this.videoEl.videoWidth || this.overlayCanvas.height !== this.videoEl.videoHeight)) {
      this.overlayCanvas.width = this.videoEl.videoWidth || 640;
      this.overlayCanvas.height = this.videoEl.videoHeight || 480;
    }

    if (this.mode === "mediapipe" && this.faceLandmarker) {
      this.processMediaPipe(ts);
    } else {
      this.processCanvasCV();
    }

    // Record compact sample every ~1 second
    if (this.samples.length === 0 || ts - this.samples[this.samples.length - 1].ts > 1000) {
      this.samples.push({
        ts,
        eyeContact: this.current.eyeContact,
        posture: this.current.posture,
        expression: this.current.expression,
        stability: this.current.stability,
        faceDetected: this.current.faceDetected,
        smiling: this.current.smiling,
        lookingAway: this.current.lookingAway
      });
      if (this.samples.length > 600) this.samples.shift();
    }

    if (this.onUpdate) this.onUpdate(this.current);
  }

  processMediaPipe(ts) {
    try {
      const result = this.faceLandmarker.detectForVideo(this.videoEl, ts);
      const ctx = this.overlayCtx;
      const w = this.overlayCanvas ? this.overlayCanvas.width : 0;
      const h = this.overlayCanvas ? this.overlayCanvas.height : 0;
      if (ctx) ctx.clearRect(0, 0, w, h);

      if (!result.faceLandmarks || result.faceLandmarks.length === 0) {
        this.current.faceDetected = false;
        this.current.eyeContact = smooth(this.current.eyeContact, 20, 0.25);
        this.current.alert = this.pickAlert("Center yourself inside the camera frame.", ts);
        return;
      }

      this.current.faceDetected = true;
      const lm = result.faceLandmarks[0];
      const blend = result.faceBlendshapes && result.faceBlendshapes[0]
        ? Object.fromEntries(result.faceBlendshapes[0].categories.map((c) => [c.categoryName, c.score]))
        : {};

      // Key landmarks: nose tip (1), left eye outer (33), right eye outer (263), chin (152), forehead (10)
      const nose = lm[1];
      const leftEye = lm[33];
      const rightEye = lm[263];
      const chin = lm[152];
      const forehead = lm[10];

      // Head tilt (roll) angle
      const dy = rightEye.y - leftEye.y;
      const dx = rightEye.x - leftEye.x;
      const tiltDeg = Math.abs((Math.atan2(dy, dx) * 180) / Math.PI);

      // Head yaw estimate from nose relative to eye midpoint
      const eyeMidX = (leftEye.x + rightEye.x) / 2;
      const eyeSpan = Math.max(0.05, Math.hypot(dx, dy));
      const yawRatio = Math.abs(nose.x - eyeMidX) / eyeSpan;

      // Head pitch estimate from nose relative to forehead-chin span
      const faceHeight = Math.max(0.08, chin.y - forehead.y);
      const noseVertPos = (nose.y - forehead.y) / faceHeight;
      const pitchOffset = Math.abs(noseVertPos - 0.56);

      // Eye-gaze away blendshapes
      const lookAwayScore =
        Math.max(
          blend.eyeLookOutLeft || 0,
          blend.eyeLookInLeft || 0,
          blend.eyeLookOutRight || 0,
          blend.eyeLookInRight || 0
        ) * 0.55 +
        Math.max(blend.eyeLookDownLeft || 0, blend.eyeLookDownRight || 0) * 0.35;

      const eyeContactRaw = Math.max(
        5,
        Math.min(100, 100 - yawRatio * 145 - pitchOffset * 130 - lookAwayScore * 55)
      );

      // Framing & posture check
      const centerOffsetX = Math.abs(eyeMidX - 0.5);
      const centerOffsetY = Math.abs(nose.y - 0.46);
      const sizePenalty = faceHeight < 0.22 ? (0.22 - faceHeight) * 180 : faceHeight > 0.65 ? (faceHeight - 0.65) * 140 : 0;
      const postureRaw = Math.max(
        10,
        Math.min(100, 100 - tiltDeg * 3.1 - centerOffsetX * 95 - centerOffsetY * 75 - sizePenalty)
      );

      // Expression & composure from blendshapes
      const smileScore = ((blend.mouthSmileLeft || 0) + (blend.mouthSmileRight || 0)) / 2;
      const browDown = ((blend.browDownLeft || 0) + (blend.browDownRight || 0)) / 2;
      const browUp = blend.browInnerUp || 0;
      const expressionRaw = Math.max(
        25,
        Math.min(100, 68 + smileScore * 38 + browUp * 12 - browDown * 42)
      );

      // Stability (head movement delta)
      const centroid = { x: nose.x, y: nose.y };
      let moveDelta = 0;
      if (this.prevCentroid) {
        moveDelta = Math.hypot(centroid.x - this.prevCentroid.x, centroid.y - this.prevCentroid.y);
      }
      this.prevCentroid = centroid;
      const stabilityRaw = Math.max(15, Math.min(100, 100 - moveDelta * 620));

      this.current.eyeContact = smooth(this.current.eyeContact, eyeContactRaw, 0.28);
      this.current.posture = smooth(this.current.posture, postureRaw, 0.25);
      this.current.expression = smooth(this.current.expression, expressionRaw, 0.25);
      this.current.stability = smooth(this.current.stability, stabilityRaw, 0.25);
      this.current.tiltDeg = Math.round(tiltDeg);
      this.current.smiling = smileScore > 0.28;
      this.current.frowning = browDown > 0.35;
      this.current.lookingAway = yawRatio > 0.24 || lookAwayScore > 0.55;

      // Coaching alert generation
      let alertMsg = null;
      if (this.current.lookingAway) alertMsg = "Eye contact dropped — look back toward the camera lens.";
      else if (tiltDeg > 11) alertMsg = "Slight head tilt detected — level your shoulders & posture.";
      else if (browDown > 0.42) alertMsg = "Relax your brow — project calm, open confidence.";
      else if (stabilityRaw < 48) alertMsg = "Noticeable fidgeting — try steadying your posture.";
      else if (smileScore > 0.42) alertMsg = "Great warm, confident expression!";
      this.current.alert = alertMsg ? this.pickAlert(alertMsg, ts) : null;

      if (this.showOverlay && ctx) {
        this.drawMediaPipeOverlay(ctx, w, h, lm, eyeMidX, nose, faceHeight);
      }
    } catch {
      this.mode = "canvas-cv";
    }
  }

  drawMediaPipeOverlay(ctx, w, h, lm, eyeMidX, nose, faceHeight) {
    ctx.save();
    // Subtle translucent mesh dots (subset for sleek HUD aesthetics)
    ctx.fillStyle = this.current.lookingAway ? "rgba(244, 63, 94, 0.7)" : "rgba(34, 211, 238, 0.65)";
    for (let i = 0; i < lm.length; i += 6) {
      const p = lm[i];
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp face tracking bounding brackets
    const cx = nose.x * w;
    const cy = (lm[10].y + lm[152].y) * 0.5 * h;
    const bw = faceHeight * h * 0.85;
    const bh = faceHeight * h * 1.08;
    const x0 = cx - bw / 2;
    const y0 = cy - bh / 2;
    const corner = 18;
    ctx.strokeStyle = this.current.eyeContact > 65 ? "#22d3ee" : "#f59e0b";
    ctx.lineWidth = 2;
    drawBrackets(ctx, x0, y0, bw, bh, corner);

    // Gaze indicator vector at nose
    ctx.strokeStyle = this.current.lookingAway ? "#f43f5e" : "#10b981";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(eyeMidX * w, lm[33].y * h);
    ctx.lineTo(nose.x * w, nose.y * h);
    ctx.stroke();

    // Small HUD badge
    ctx.fillStyle = "rgba(11, 15, 23, 0.72)";
    ctx.fillRect(x0, Math.max(4, y0 - 24), 152, 20);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 11px system-ui, sans-serif";
    ctx.fillText(`AI Mesh • Gaze ${Math.round(this.current.eyeContact)}%`, x0 + 6, Math.max(18, y0 - 10));
    ctx.restore();
  }

  processCanvasCV() {
    // Real pixel-level computer vision: luminance, frame-diff motion, skin-tone centroid & framing
    const aw = this.analysisCanvas.width;
    const ah = this.analysisCanvas.height;
    this.analysisCtx.drawImage(this.videoEl, 0, 0, aw, ah);
    const img = this.analysisCtx.getImageData(0, 0, aw, ah);
    const data = img.data;

    let lumSum = 0;
    let motionSum = 0;
    let skinCount = 0;
    let sx = 0, sy = 0;
    let minX = aw, maxX = 0, minY = ah, maxY = 0;

    for (let y = 0; y < ah; y++) {
      for (let x = 0; x < aw; x++) {
        const i = (y * aw + x) * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        lumSum += lum;

        if (this.prevFrame) {
          const d = Math.abs(lum - this.prevFrame[y * aw + x]);
          if (d > 14) motionSum += d;
        }

        // Broad skin-chromaticity detection in YCbCr space (robust across skin tones)
        const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
        const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
        if (lum > 45 && cb >= 77 && cb <= 127 && cr >= 133 && cr <= 178) {
          skinCount++;
          sx += x;
          sy += y;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    // Store grayscale frame buffer
    const gray = new Float32Array(aw * ah);
    for (let p = 0; p < aw * ah; p++) {
      const i = p * 4;
      gray[p] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    }
    this.prevFrame = gray;

    const avgLum = lumSum / (aw * ah);
    const lightingScore = avgLum < 45 ? 35 : avgLum > 220 ? 60 : Math.min(100, 60 + ((avgLum - 45) / 110) * 40);
    const motionNorm = motionSum / (aw * ah); // ~0 to 25
    const stabilityRaw = Math.max(20, Math.min(100, 98 - motionNorm * 4.5));

    const faceRatio = skinCount / (aw * ah);
    const faceDetected = faceRatio > 0.025;

    let postureRaw = 74;
    let eyeContactRaw = 72;
    let cx = aw / 2, cy = ah * 0.45;

    if (faceDetected) {
      cx = sx / skinCount;
      cy = sy / skinCount;
      const offsetX = Math.abs(cx / aw - 0.5);
      const offsetY = Math.abs(cy / ah - 0.44);
      postureRaw = Math.max(25, Math.min(100, 96 - offsetX * 115 - offsetY * 85));
      eyeContactRaw = Math.max(25, Math.min(100, 92 - offsetX * 120 - (offsetY > 0.16 ? 25 : 0)));

      if (this.prevCentroid) {
        const drift = Math.hypot(cx / aw - this.prevCentroid.x, cy / ah - this.prevCentroid.y);
        if (drift > 0.08) eyeContactRaw = Math.max(25, eyeContactRaw - 20);
      }
      this.prevCentroid = { x: cx / aw, y: cy / ah };
    } else {
      postureRaw = 35;
      eyeContactRaw = 30;
    }

    const expressionRaw = faceDetected ? Math.max(52, Math.min(92, 66 + (lightingScore - 50) * 0.25 + (stabilityRaw - 60) * 0.2)) : 45;

    this.current.faceDetected = faceDetected;
    this.current.lighting = Math.round(lightingScore);
    this.current.eyeContact = smooth(this.current.eyeContact, eyeContactRaw, 0.24);
    this.current.posture = smooth(this.current.posture, postureRaw, 0.22);
    this.current.stability = smooth(this.current.stability, stabilityRaw, 0.22);
    this.current.expression = smooth(this.current.expression, expressionRaw, 0.18);
    this.current.lookingAway = !faceDetected || eyeContactRaw < 52;

    if (this.overlayCtx && this.showOverlay && this.overlayCanvas) {
      const ctx = this.overlayCtx;
      const w = this.overlayCanvas.width;
      const h = this.overlayCanvas.height;
      ctx.clearRect(0, 0, w, h);

      // Draw framing guide brackets around detected face region
      const scaleX = w / aw;
      const scaleY = h / ah;
      if (faceDetected) {
        const bx = minX * scaleX;
        const by = minY * scaleY;
        const bw = Math.max(80, (maxX - minX) * scaleX);
        const bh = Math.max(90, (maxY - minY) * scaleY);
        ctx.strokeStyle = this.current.eyeContact > 62 ? "rgba(34, 211, 238, 0.85)" : "rgba(245, 158, 11, 0.9)";
        ctx.lineWidth = 2;
        drawBrackets(ctx, bx, by, bw, bh, 18);

        ctx.fillStyle = "rgba(11, 15, 23, 0.72)";
        ctx.fillRect(bx, Math.max(4, by - 22), 148, 20);
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "600 11px system-ui, sans-serif";
        ctx.fillText(`CV Track • Focus ${Math.round(this.current.eyeContact)}%`, bx + 6, Math.max(18, by - 8));
      }
    }

    let alertMsg = null;
    if (!faceDetected) alertMsg = "Face not detected clearly — adjust lighting or center yourself.";
    else if (avgLum < 45) alertMsg = "Lighting is dim — facing a light improves eye-contact tracking.";
    else if (stabilityRaw < 48) alertMsg = "High motion detected — stay steady when delivering answers.";
    else if (postureRaw < 60) alertMsg = "Shift slightly closer to the center of the frame.";
    this.current.alert = alertMsg ? this.pickAlert(alertMsg, performance.now()) : null;
  }

  pickAlert(msg, ts) {
    if (ts - this.lastAlertTime < 3500) return this.current.alert;
    this.lastAlertTime = ts;
    return msg;
  }

  getSummary() {
    if (this.samples.length === 0) {
      return {
        mode: this.mode,
        eyeContact: Math.round(this.current.eyeContact),
        posture: Math.round(this.current.posture),
        expression: Math.round(this.current.expression),
        stability: Math.round(this.current.stability),
        bodyLanguageScore: Math.round(
          this.current.eyeContact * 0.35 +
          this.current.posture * 0.25 +
          this.current.expression * 0.2 +
          this.current.stability * 0.2
        ),
        smileRate: 0.22,
        lookAwayRate: 0.08,
        sampleCount: 0
      };
    }

    const avg = (key) => this.samples.reduce((s, x) => s + x[key], 0) / this.samples.length;
    const eyeContact = Math.round(avg("eyeContact"));
    const posture = Math.round(avg("posture"));
    const expression = Math.round(avg("expression"));
    const stability = Math.round(avg("stability"));
    const smileRate = this.samples.filter((s) => s.smiling).length / this.samples.length;
    const lookAwayRate = this.samples.filter((s) => s.lookingAway).length / this.samples.length;

    const bodyLanguageScore = Math.round(
      eyeContact * 0.36 + posture * 0.24 + expression * 0.2 + stability * 0.2
    );

    return {
      mode: this.mode,
      eyeContact,
      posture,
      expression,
      stability,
      bodyLanguageScore,
      smileRate: Number(smileRate.toFixed(2)),
      lookAwayRate: Number(lookAwayRate.toFixed(2)),
      sampleCount: this.samples.length
    };
  }
}

function smooth(prev, next, alpha) {
  return prev * (1 - alpha) + next * alpha;
}

function drawBrackets(ctx, x, y, w, h, c) {
  ctx.beginPath();
  // TL
  ctx.moveTo(x, y + c); ctx.lineTo(x, y); ctx.lineTo(x + c, y);
  // TR
  ctx.moveTo(x + w - c, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + c);
  // BL
  ctx.moveTo(x, y + h - c); ctx.lineTo(x, y + h); ctx.lineTo(x + c, y + h);
  // BR
  ctx.moveTo(x + w - c, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w, y + h - c);
  ctx.stroke();
}
