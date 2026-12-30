// PanelPrep AI — Main Application Controller

import {
  COMPANIES,
  getCompanyById,
  getRoleById,
  getPanelForRound,
  getAllPanelists
} from "./data/companies.js";
import {
  APTITUDE_QUESTIONS,
  SAMPLE_RESUMES,
  TECHNICAL_QUESTION_BANK,
  HR_QUESTION_BANK,
  TIERED_TECHNICAL_QUESTIONS,
  TIERED_HR_QUESTIONS
} from "./data/questions.js";
import {
  EXPERIENCE_LEVELS,
  extractTextFromFile,
  parseResume,
  computeRoleMatch,
  buildResumeQuestions
} from "./engines/resume-parser.js";
import { ComputerVisionEngine } from "./engines/cv-engine.js";
import { AudioEngine } from "./engines/audio-engine.js";
import {
  analyzeResponseNLP,
  generateConversationalTurn,
  generateInstantCoachTip
} from "./engines/nlp-engine.js";
import {
  buildFeatureVector,
  runMLPInference,
  evaluatePanelistVote,
  conveneHiringCommittee
} from "./engines/ml-scorer.js";
import { loadLLMConfig, saveLLMConfig, generateLLMConversationReply } from "./engines/llm-client.js";
import { PanelAvatarStage } from "./ui/avatar-engine.js";
import { renderCommitteeReport } from "./ui/report-view.js";

// ============== Central App State ==============
const state = {
  view: "setup",
  companyId: COMPANIES[0].id,
  roleId: COMPANIES[0].roles[0].id,
  parsedResume: null,
  experienceLevel: "mid", // auto-detected from resume, manually overridable, and live-adapted mid-call!
  loopQueue: ["aptitude", "technical", "hr"], // default full loop
  currentQueueIdx: 0,
  mediaStream: null,
  simulationMode: false,
  cameraEnabled: true,
  overlayEnabled: true,
  llmConfig: loadLLMConfig(),

  // Aptitude state
  aptQuestions: [],
  aptIndex: 0,
  aptAnswers: {},
  aptFlags: new Set(),
  aptTimerSec: 600,
  aptTimerId: null,
  aptSubmitted: false,
  aptResult: null,

  // Conversational panel interview state
  activeRound: null, // 'technical' | 'hr'
  roundPanelists: [],
  roundQuestions: [],
  qIndex: 0,
  turnCount: 0,
  maxTurns: 6,
  followUpDoneForCurrent: false,
  inFollowUp: false,
  activePromptObj: null,
  convoHistory: [],
  callPhase: "idle", // 'speaking' | 'listening' | 'thinking' | 'done' | 'idle'
  handsFreeMic: true,
  silencePauseMs: 2600,
  liveUtterance: "",
  lastSpeechActivityTs: 0,
  silenceCheckId: null,
  isProcessingTurn: false,
  pendingRoundWrapUp: false,
  turnStartTime: 0,
  roundStartTime: 0,
  studioTimerId: null,
  turnRecords: [],
  lastReportData: null
};

const cvEngine = new ComputerVisionEngine();
const audioEngine = new AudioEngine();
const avatarStage = new PanelAvatarStage();

// ============== DOM Helper ==============
const $ = (id) => document.getElementById(id);

function showToast(msg, ms = 3200) {
  const el = $("app-toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add("hidden"), ms);
}

function setView(viewName) {
  state.view = viewName;
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  const target = $(`view-${viewName}`);
  if (target) target.classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
  updateStepper(viewName);
}

function updateStepper(activeKey) {
  const stepKey = activeKey === "preflight" ? state.loopQueue[0] || "setup" : activeKey === "studio" ? state.activeRound : activeKey;
  const order = ["setup", "aptitude", "technical", "hr", "report"];
  const idx = order.indexOf(stepKey);
  document.querySelectorAll("#round-stepper .step-pill").forEach((pill) => {
    const pIdx = order.indexOf(pill.dataset.step);
    pill.classList.remove("active", "done");
    if (pIdx === idx) pill.classList.add("active");
    else if (pIdx < idx) pill.classList.add("done");
  });
}

// ============== Initialization ==============
function init() {
  renderCompanies();
  renderRoles();
  renderPanelPreview();
  bindSetupEvents();
  bindPreflightEvents();
  bindAptitudeEvents();
  bindStudioEvents();
  bindSettingsEvents();
  updateLLMBadge();

  // Pre-load default sample resume so user can test immediately or replace with their own
  const defaultSample = SAMPLE_RESUMES.fullstack.text;
  $("resume-textarea").value = defaultSample;
  handleParseResume(defaultSample, true);
}

// ============== VIEW 1: Setup Hub ==============
function renderCompanies() {
  const grid = $("company-grid");
  grid.innerHTML = COMPANIES.map((co) => `
    <button type="button" class="company-card ${co.id === state.companyId ? "selected" : ""}" data-co="${co.id}">
      <div class="co-head">
        <div class="co-badge" style="background:${co.brandColor}">${co.badge}</div>
        <div>
          <div class="co-name">${co.name}</div>
          <div class="co-tier">${co.tier}</div>
        </div>
      </div>
      <div class="co-tagline">${co.tagline}</div>
    </button>
  `).join("");

  grid.querySelectorAll(".company-card").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.companyId = btn.dataset.co;
      const co = getCompanyById(state.companyId);
      state.roleId = co.roles[0].id;
      renderCompanies();
      renderRoles();
      recomputeResumeMatch();
    });
  });
}

function renderRoles() {
  const co = getCompanyById(state.companyId);
  $("selected-company-name").textContent = co.name;
  $("company-bar-badge").textContent = `Cutoff ${co.aptitudeCutoff}% • Quorum ${co.hireQuorum}/6`;

  const list = $("role-list");
  list.innerHTML = co.roles.map((role) => {
    const matchedSet = new Set(
      state.parsedResume && state.roleId === role.id ? (state.parsedResume.roleMatch?.matched || []) : []
    );
    return `
      <div class="role-card ${role.id === state.roleId ? "selected" : ""}" data-role="${role.id}">
        <div class="role-top">
          <span class="role-title">${role.title}</span>
          <span class="role-level">${role.level}</span>
        </div>
        <div class="role-summary">${role.summary}</div>
        <div class="role-skills">
          ${role.requiredSkills.slice(0, 8).map((s) => `<span class="skill-chip ${matchedSet.has(s) ? "match" : ""}">${s}</span>`).join("")}
        </div>
      </div>
    `;
  }).join("");

  list.querySelectorAll(".role-card").forEach((card) => {
    card.addEventListener("click", () => {
      state.roleId = card.dataset.role;
      renderRoles();
      recomputeResumeMatch();
    });
  });
}

function renderPanelPreview() {
  const all = getAllPanelists();
  $("panel-preview-grid").innerHTML = all.map((p) => `
    <div class="pp-card">
      <div class="pp-avatar" style="background:${p.accentColor}">${p.name.split(" ").map((x) => x[0]).slice(0, 2).join("")}</div>
      <div class="pp-name">${p.name}</div>
      <div class="pp-role">${p.shortRole}</div>
      <div class="pp-tags">
        <span class="pp-round ${p.round}">${p.round === "technical" ? "TECH" : "HR"}</span>
        ${p.vetoPower ? '<span class="veto-tag">VETO</span>' : ""}
      </div>
    </div>
  `).join("");
}

function bindSetupEvents() {
  $("brand-home").addEventListener("click", () => {
    stopAllActiveSessions();
    setView("setup");
  });

  const dropzone = $("resume-dropzone");
  const fileInput = $("resume-file-input");

  $("btn-browse-resume").addEventListener("click", (e) => {
    e.stopPropagation();
    fileInput.click();
  });
  dropzone.addEventListener("click", () => fileInput.click());

  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("dragover");
  });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
  dropzone.addEventListener("drop", async (e) => {
    e.preventDefault();
    dropzone.classList.remove("dragover");
    const file = e.dataTransfer?.files?.[0];
    if (file) await handleResumeFile(file);
  });

  fileInput.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (file) await handleResumeFile(file);
  });

  document.querySelectorAll("[data-sample]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sample = SAMPLE_RESUMES[btn.dataset.sample];
      if (!sample) return;
      $("resume-textarea").value = sample.text;
      handleParseResume(sample.text);
      showToast(`Loaded sample: ${sample.label}`);
    });
  });

  $("btn-parse-resume").addEventListener("click", () => {
    handleParseResume($("resume-textarea").value);
  });

  // Launch buttons
  $("btn-start-full").addEventListener("click", () => beginLoop(["aptitude", "technical", "hr"]));
  $("btn-jump-aptitude").addEventListener("click", () => beginLoop(["aptitude"]));
  $("btn-jump-tech").addEventListener("click", () => beginLoop(["technical"]));
  $("btn-jump-hr").addEventListener("click", () => beginLoop(["hr"]));
}

async function handleResumeFile(file) {
  $("resume-parse-status").textContent = `Reading ${file.name}…`;
  try {
    const text = await extractTextFromFile(file);
    $("resume-textarea").value = text;
    handleParseResume(text);
    showToast(`Parsed "${file.name}" successfully!`);
  } catch (err) {
    $("resume-parse-status").textContent = err.message;
    showToast(err.message, 4500);
  }
}

function handleParseResume(text, silent = false) {
  const clean = (text || "").trim();
  if (clean.length < 20) {
    $("resume-parse-status").textContent = "Please upload or paste a fuller resume (20+ characters).";
    return;
  }
  const role = getRoleById(state.companyId, state.roleId);
  state.parsedResume = parseResume(clean, role);
  state.experienceLevel = state.parsedResume.experienceLevel || "mid";
  renderResumeSummary();
  renderRoles();
  const lvl = EXPERIENCE_LEVELS[state.experienceLevel];
  $("resume-parse-status").textContent = `Detected: ${lvl.shortLabel} • ${state.parsedResume.skills.length} skills.`;
  if (!silent) showToast(`Resume analyzed — ${lvl.shortLabel} level (${state.parsedResume.roleMatch?.score || 0}% match)`);
}

function recomputeResumeMatch() {
  if (!state.parsedResume) return;
  const role = getRoleById(state.companyId, state.roleId);
  state.parsedResume.roleMatch = computeRoleMatch(state.parsedResume, role);
  renderResumeSummary();
  renderRoles();
}

function renderResumeSummary() {
  const box = $("resume-summary");
  const r = state.parsedResume;
  if (!r) {
    box.classList.add("hidden");
    return;
  }
  const match = r.roleMatch || { score: 0, matched: [], missing: [] };
  const activeLvl = state.experienceLevel || r.experienceLevel || "mid";
  box.classList.remove("hidden");
  box.innerHTML = `
    <div class="rs-top">
      <div>
        <div class="rs-name">${r.name} <span class="muted tiny">• ~${r.yearsExperience} yrs exp</span></div>
        <div class="muted tiny">${r.projects.length} project(s) • ${r.metrics.length} quantified metric(s) • ${r.wordCount} words</div>
      </div>
      <div class="match-badge">${match.score}% Role Match</div>
    </div>
    <div class="rs-level-row">
      <span><strong>Interview Difficulty Level:</strong></span>
      <select id="resume-level-select" class="level-select">
        ${Object.values(EXPERIENCE_LEVELS).map((lv) => `<option value="${lv.id}" ${lv.id === activeLvl ? "selected" : ""}>${lv.label}</option>`).join("")}
      </select>
    </div>
    <div class="role-skills">
      ${match.matched.slice(0, 7).map((s) => `<span class="skill-chip match">✓ ${s}</span>`).join("")}
      ${activeLvl !== "student_junior" ? match.missing.slice(0, 4).map((s) => `<span class="skill-chip miss">gap: ${s}</span>`).join("") : ""}
    </div>
    ${r.probePoints.length ? `
      <ul class="rs-probes">
        ${r.probePoints.slice(0, 2).map((p) => `<li><strong>Panel Plan:</strong> ${p}</li>`).join("")}
      </ul>
    ` : ""}
    <div class="rs-tip-llm">💡 Tip: Questions auto-adapt to this level. For deepest open-ended conversation, add a Gemini/OpenAI key in <strong>AI Settings</strong>.</div>
  `;

  box.querySelector("#resume-level-select")?.addEventListener("change", (e) => {
    state.experienceLevel = e.target.value;
    const lv = EXPERIENCE_LEVELS[state.experienceLevel];
    showToast(`Interview calibrated to: ${lv.label}`);
  });
}

function beginLoop(queue) {
  if (!state.parsedResume && $("resume-textarea").value.trim().length > 20) {
    handleParseResume($("resume-textarea").value, true);
  }
  state.loopQueue = queue;
  state.currentQueueIdx = 0;
  state.turnRecords = [];
  state.aptResult = null;
  cvEngine.resetStats();

  // If queue includes live panel interviews (tech/hr), ask for camera/mic via Green Room first!
  if (queue.includes("technical") || queue.includes("hr")) {
    openPreflight();
  } else {
    startCurrentQueueStep();
  }
}

// ============== VIEW 2: Pre-Flight Green Room ==============
function openPreflight() {
  setView("preflight");
  $("diag-stt").textContent = audioEngine.sttSupported ? "Available" : "Text Fallback";
  $("diag-stt").className = `diag-badge ${audioEngine.sttSupported ? "ok" : "warn"}`;
  $("diag-tts").textContent = window.speechSynthesis ? "Ready" : "Simulated";
  $("diag-tts").className = `diag-badge ${window.speechSynthesis ? "ok" : "warn"}`;
}

function bindPreflightEvents() {
  $("btn-enable-devices").addEventListener("click", async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
        audio: { echoCancellation: true, noiseSuppression: true }
      });
      state.mediaStream = stream;
      state.simulationMode = false;
      state.cameraEnabled = true;

      const pv = $("preflight-video");
      pv.srcObject = stream;
      $("preflight-cam-placeholder").classList.add("hidden");
      $("diag-cam").textContent = "Live";
      $("diag-cam").className = "diag-badge ok";
      $("diag-mic").textContent = "Live";
      $("diag-mic").className = "diag-badge ok";

      // Attach Web Audio API analyzer for live VU meter
      await audioEngine.attachStream(stream, (ac) => {
        if (state.view === "preflight") {
          $("preflight-mic-bar").style.width = `${Math.min(100, Math.round(ac.volume * 100))}%`;
        } else if (state.view === "studio") {
          updateLiveAudioUI(ac);
        }
      });

      // Initialize Vision AI Engine (MediaPipe 478-point Face Landmarker or Canvas CV fallback)
      $("diag-cv").textContent = "Loading AI…";
      const mode = await cvEngine.init(pv, null);
      $("diag-cv").textContent = mode === "mediapipe" ? "MediaPipe 3D Mesh" : "Pixel-CV Active";
      $("diag-cv").className = "diag-badge ok";
      showToast("Camera, microphone & AI Vision ready!");
    } catch (err) {
      $("diag-cam").textContent = "Denied / Unavailable";
      $("diag-cam").className = "diag-badge warn";
      $("diag-mic").textContent = "Unavailable";
      $("diag-mic").className = "diag-badge warn";
      showToast("Could not access camera/mic — you can continue in Simulation Mode.", 4200);
    }
  });

  $("toggle-overlay-preflight").addEventListener("change", (e) => {
    state.overlayEnabled = e.target.checked;
    cvEngine.setOverlayVisible(state.overlayEnabled);
  });

  $("btn-enter-interview").addEventListener("click", () => {
    if (!state.mediaStream) {
      state.simulationMode = true;
      cvEngine.setSimulatedMode();
    }
    startCurrentQueueStep();
  });

  $("btn-sim-mode").addEventListener("click", () => {
    state.simulationMode = true;
    cvEngine.setSimulatedMode();
    startCurrentQueueStep();
  });
}

function startCurrentQueueStep() {
  const step = state.loopQueue[state.currentQueueIdx];
  if (!step) {
    runHiringCommitteeDeliberation();
    return;
  }
  if (step === "aptitude") startAptitudeRound();
  else if (step === "technical") startPanelRound("technical");
  else if (step === "hr") startPanelRound("hr");
}

function advanceQueue() {
  state.currentQueueIdx++;
  startCurrentQueueStep();
}

// ============== VIEW 3: Round 1 — Quantitative Aptitude ==============
function startAptitudeRound() {
  const co = getCompanyById(state.companyId);
  const role = getRoleById(state.companyId, state.roleId);
  const levelInfo = EXPERIENCE_LEVELS[state.experienceLevel || "mid"];

  // Pick 10 balanced questions filtered by candidate experience level!
  const allowedDiffs = levelInfo.aptitudeDiffs || ["Easy", "Medium", "Hard"];
  let matching = APTITUDE_QUESTIONS.filter(
    (q) => (q.tracks.includes(role.track) || q.tracks.includes("all")) && allowedDiffs.includes(q.difficulty)
  );
  if (matching.length < 8) {
    matching = APTITUDE_QUESTIONS.filter((q) => q.tracks.includes(role.track) || q.tracks.includes("all"));
  }
  const shuffled = [...matching].sort(() => Math.random() - 0.5);
  state.aptQuestions = shuffled.slice(0, Math.min(10, shuffled.length));
  state.aptIndex = 0;
  state.aptAnswers = {};
  state.aptFlags = new Set();
  state.aptSubmitted = false;
  state.aptTimerSec = 600;

  $("apt-title").textContent = `${co.name} — Quantitative Aptitude Assessment`;
  $("apt-subtitle").textContent = `${state.aptQuestions.length} questions • Level: ${levelInfo.shortLabel} • Cutoff: ${co.aptitudeCutoff}%`;
  $("apt-result-card").classList.add("hidden");
  $("btn-apt-submit").classList.remove("hidden");
  $("btn-apt-submit").textContent = "Submit Test";

  setView("aptitude");
  renderAptitudeQuestion();
  renderAptitudeMap();

  clearInterval(state.aptTimerId);
  updateAptTimerDisplay();
  state.aptTimerId = setInterval(() => {
    if (state.aptSubmitted) return;
    state.aptTimerSec--;
    updateAptTimerDisplay();
    if (state.aptTimerSec <= 0) {
      submitAptitudeTest();
    }
  }, 1000);
}

function updateAptTimerDisplay() {
  const m = String(Math.floor(Math.max(0, state.aptTimerSec) / 60)).padStart(2, "0");
  const s = String(Math.max(0, state.aptTimerSec) % 60).padStart(2, "0");
  $("apt-timer").textContent = `${m}:${s}`;
}

function renderAptitudeQuestion() {
  const q = state.aptQuestions[state.aptIndex];
  if (!q) return;
  $("apt-q-category").textContent = q.category;
  $("apt-q-diff").textContent = q.difficulty;
  $("apt-q-counter").textContent = `Question ${state.aptIndex + 1} / ${state.aptQuestions.length}`;
  $("apt-q-prompt").textContent = q.prompt;
  $("btn-apt-flag").textContent = state.aptFlags.has(q.id) ? "★ Flagged" : "Flag";

  const opts = $("apt-options");
  const chosen = state.aptAnswers[q.id];
  const letters = ["A", "B", "C", "D"];
  opts.innerHTML = q.options.map((opt, idx) => {
    let cls = "";
    if (state.aptSubmitted) {
      if (idx === q.answer) cls = "correct";
      else if (idx === chosen && chosen !== q.answer) cls = "wrong";
    } else if (idx === chosen) {
      cls = "selected";
    }
    return `
      <button type="button" class="apt-opt ${cls}" data-opt="${idx}" ${state.aptSubmitted ? "disabled" : ""}>
        <span class="opt-key">${letters[idx]}</span>
        <span>${opt}</span>
      </button>
    `;
  }).join("");

  if (!state.aptSubmitted) {
    opts.querySelectorAll(".apt-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.aptAnswers[q.id] = Number(btn.dataset.opt);
        renderAptitudeQuestion();
        renderAptitudeMap();
      });
    });
  }

  const exp = $("apt-explanation");
  if (state.aptSubmitted) {
    exp.classList.remove("hidden");
    exp.innerHTML = `<strong>Explanation:</strong> ${q.explanation}`;
  } else {
    exp.classList.add("hidden");
  }

  $("btn-apt-prev").disabled = state.aptIndex === 0;
  $("btn-apt-next").disabled = state.aptIndex === state.aptQuestions.length - 1;
}

function renderAptitudeMap() {
  $("apt-map-grid").innerHTML = state.aptQuestions.map((q, idx) => {
    const cls = [
      "map-btn",
      state.aptAnswers[q.id] !== undefined ? "answered" : "",
      state.aptFlags.has(q.id) ? "flagged" : "",
      idx === state.aptIndex ? "current" : ""
    ].join(" ");
    return `<button type="button" class="${cls}" data-idx="${idx}">${idx + 1}</button>`;
  }).join("");

  $("apt-map-grid").querySelectorAll(".map-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.aptIndex = Number(btn.dataset.idx);
      renderAptitudeQuestion();
      renderAptitudeMap();
    });
  });
}

function bindAptitudeEvents() {
  $("btn-apt-prev").addEventListener("click", () => {
    if (state.aptIndex > 0) {
      state.aptIndex--;
      renderAptitudeQuestion();
      renderAptitudeMap();
    }
  });
  $("btn-apt-next").addEventListener("click", () => {
    if (state.aptIndex < state.aptQuestions.length - 1) {
      state.aptIndex++;
      renderAptitudeQuestion();
      renderAptitudeMap();
    }
  });
  $("btn-apt-flag").addEventListener("click", () => {
    const q = state.aptQuestions[state.aptIndex];
    if (state.aptFlags.has(q.id)) state.aptFlags.delete(q.id);
    else state.aptFlags.add(q.id);
    renderAptitudeQuestion();
    renderAptitudeMap();
  });
  $("btn-apt-submit").addEventListener("click", () => {
    if (state.aptSubmitted) {
      advanceQueue();
    } else {
      submitAptitudeTest();
    }
  });
}

function submitAptitudeTest() {
  clearInterval(state.aptTimerId);
  state.aptSubmitted = true;

  let correct = 0;
  const categoryStats = {};
  for (const q of state.aptQuestions) {
    if (!categoryStats[q.category]) categoryStats[q.category] = { correct: 0, total: 0 };
    categoryStats[q.category].total++;
    if (state.aptAnswers[q.id] === q.answer) {
      correct++;
      categoryStats[q.category].correct++;
    }
  }
  const score = Math.round((correct / Math.max(1, state.aptQuestions.length)) * 100);
  const co = getCompanyById(state.companyId);
  const passed = score >= co.aptitudeCutoff;

  state.aptResult = { score, correct, total: state.aptQuestions.length, passed, categoryStats };

  renderAptitudeQuestion();
  const nextLabel = state.currentQueueIdx + 1 < state.loopQueue.length
    ? "Proceed to Live Panel →"
    : "View Hiring Committee Report →";
  $("btn-apt-submit").textContent = nextLabel;

  const resCard = $("apt-result-card");
  resCard.classList.remove("hidden");
  resCard.innerHTML = `
    <h3>Round 1 Result</h3>
    <div style="font-size:2rem;font-weight:900;color:${passed ? "var(--green)" : "var(--amber)"}" class="mono">${score}%</div>
    <p class="tiny muted">${correct}/${state.aptQuestions.length} correct • Cutoff ${co.aptitudeCutoff}% (${passed ? "PASSED GATE" : "BELOW CUTOFF — you may still practice panel rounds"})</p>
    <button type="button" class="btn btn-primary btn-block btn-sm" style="margin-top:10px" id="btn-apt-continue">${nextLabel}</button>
  `;
  resCard.querySelector("#btn-apt-continue").addEventListener("click", () => advanceQueue());
  showToast(`Aptitude complete: ${score}% (${passed ? "Passed" : "Below Cutoff"})`);
}

function buildLevelQuestionQueue(roundType, co, role, level) {
  const resumeQs = buildResumeQuestions(state.parsedResume, co, role, level);
  let basePool;
  if (roundType === "technical") {
    basePool = TIERED_TECHNICAL_QUESTIONS[level] || TECHNICAL_QUESTION_BANK[role.track] || TECHNICAL_QUESTION_BANK.systems;
  } else {
    basePool = TIERED_HR_QUESTIONS[level] || HR_QUESTION_BANK;
  }
  const personalized = basePool.map((q) => ({
    ...q,
    prompt: q.prompt.replaceAll("{company}", co.name).replaceAll("{role}", role.title)
  }));
  return roundType === "technical"
    ? [...resumeQs.dynamicTech, ...personalized].slice(0, 4)
    : [...resumeQs.dynamicHr, ...personalized].slice(0, 4);
}

// ============== VIEW 4: Live Multi-Agent Panel Studio ==============
function startPanelRound(roundType) {
  state.activeRound = roundType;
  state.roundPanelists = getPanelForRound(roundType);
  const co = getCompanyById(state.companyId);
  const role = getRoleById(state.companyId, state.roleId);
  const activeLevel = state.experienceLevel || state.parsedResume?.experienceLevel || "mid";
  const levelInfo = EXPERIENCE_LEVELS[activeLevel];

  const combined = buildLevelQuestionQueue(roundType, co, role, activeLevel);

  state.roundQuestions = combined;
  state.qIndex = 0;
  state.turnCount = 0;
  state.maxTurns = roundType === "technical" ? 6 : 5;
  state.inFollowUp = false;
  state.followUpDoneForCurrent = false;
  state.convoHistory = [];
  state.liveUtterance = "";
  state.isProcessingTurn = false;
  state.pendingRoundWrapUp = false;
  state.handsFreeMic = true;
  state.roundStartTime = Date.now();

  $("studio-round-badge").textContent = `${roundType === "technical" ? "TECHNICAL" : "HR"} • ${levelInfo.shortLabel.toUpperCase()}`;
  $("studio-company-role").textContent = `${co.name} • ${role.title}`;
  $("candidate-nameplate-text").textContent = state.parsedResume?.name?.split(" ")[0] || "You";
  $("critique-feed").innerHTML = `<li class="good">Live call connected. Wait for the greeting, then just talk naturally — no submit button!</li>`;
  $("convo-feed").innerHTML = "";
  $("btn-mic-toggle").classList.remove("muted-mic");
  $("mic-btn-label").textContent = "Hands-Free Mic ON";

  setView("studio");
  mountStudioAvatars();
  attachStudioVideoAndCV();

  // Studio timer
  clearInterval(state.studioTimerId);
  state.studioTimerId = setInterval(() => {
    const sec = Math.floor((Date.now() - state.roundStartTime) / 1000);
    const mm = String(Math.floor(sec / 60)).padStart(2, "0");
    const ss = String(sec % 60).padStart(2, "0");
    $("studio-timer").textContent = `${mm}:${ss}`;
  }, 1000);

  startSilenceMonitor();

  // Natural spoken call opener!
  const firstName = (state.parsedResume?.name || "").split(" ")[0] || "there";
  const openerPanelist = state.roundPanelists.find((p) => p.id === combined[0]?.panelistId) || state.roundPanelists[0];
  const others = state.roundPanelists.filter((p) => p.id !== openerPanelist.id).map((p) => p.name.split(" ")[0]).join(" and ");
  const openingSpeech = roundType === "technical"
    ? `Hey ${firstName}, thanks for hopping on with us today! I'm ${openerPanelist.name.split(" ")[0]}, and I'm joined by ${others}. We'll keep this conversational — feel free to think out loud. To kick things off: ${combined[0].prompt}`
    : `Hi ${firstName}, great to meet you! I'm ${openerPanelist.name.split(" ")[0]}, joined by ${others} from ${co.name}. Let's just have an open conversation. ${combined[0].prompt}`;

  speakPanelistTurn(openerPanelist, openingSpeech, {
    emotion: "speaking",
    topicRef: combined[0],
    isFollowUp: false,
    done: false
  });
}

function mountStudioAvatars() {
  const row = $("panel-avatars-row");
  row.innerHTML = state.roundPanelists.map((p) => `
    <div class="avatar-tile" id="av-tile-${p.id}">
      <canvas id="av-canvas-${p.id}"></canvas>
      <span class="avatar-state-chip" id="av-state-${p.id}">LISTENING</span>
      <div class="avatar-plate">
        <div>
          <div class="av-name">${p.name} ${p.vetoPower ? '<span class="veto-tag">VETO</span>' : ""}</div>
          <div class="av-role">${p.shortRole}</div>
        </div>
        <span class="av-style">${p.styleTag}</span>
      </div>
    </div>
  `).join("");

  const entries = state.roundPanelists.map((p) => ({
    panelist: p,
    canvas: $(`av-canvas-${p.id}`)
  }));
  avatarStage.mount(entries);
}

function setAvatarUIState(activeId, stateLabel = "SPEAKING", otherLabel = "LISTENING") {
  state.roundPanelists.forEach((p) => {
    const tile = $(`av-tile-${p.id}`);
    const chip = $(`av-state-${p.id}`);
    if (p.id === activeId) {
      tile?.classList.add("speaking");
      if (chip) chip.textContent = stateLabel;
    } else {
      tile?.classList.remove("speaking");
      if (chip) chip.textContent = otherLabel;
    }
  });
  if (activeId) avatarStage.setSpeaker(activeId, otherLabel === "TAKING NOTES" ? "note-taking" : "listening");
  else avatarStage.setAllState("listening");
}

function attachStudioVideoAndCV() {
  const sv = $("studio-video");
  const overlay = $("studio-overlay-canvas");
  if (state.mediaStream && !state.simulationMode) {
    sv.srcObject = state.mediaStream;
    $("studio-sim-banner").classList.add("hidden");
    cvEngine.videoEl = sv;
    cvEngine.overlayCanvas = overlay;
    cvEngine.overlayCtx = overlay.getContext("2d");
    cvEngine.setOverlayVisible(state.overlayEnabled);
    $("studio-cv-chip").textContent = cvEngine.mode === "mediapipe" ? "MediaPipe 3D Mesh" : "Pixel-CV Live";
  } else {
    $("studio-sim-banner").classList.remove("hidden");
    $("studio-cv-chip").textContent = "Simulation Mode";
  }

  cvEngine.start((metrics) => {
    if (state.view !== "studio") return;
    updateLiveTelemetryUI(metrics);
  });
}

function updateLiveTelemetryUI(m) {
  const setBar = (id, val) => {
    const clamped = Math.round(Math.max(0, Math.min(100, val)));
    const bar = $(`tm-${id}-bar`);
    const txt = $(`tm-${id}-val`);
    if (bar) bar.style.width = `${clamped}%`;
    if (txt) txt.textContent = `${clamped}%`;
  };
  setBar("eye", m.eyeContact);
  setBar("posture", m.posture);
  setBar("expr", m.expression);
  setBar("stab", m.stability);

  const toast = $("live-coach-toast");
  if (m.alert && !state.simulationMode) {
    toast.textContent = m.alert;
    toast.classList.remove("hidden");
  } else {
    toast.classList.add("hidden");
  }
}

function updateLiveAudioUI(ac) {
  $("tm-pitch-val").textContent = ac.pitchHz ? `${ac.pitchHz} Hz` : "— Hz";
  $("tm-vol-val").textContent = `${Math.round(ac.volume * 100)}%`;

  // Voice Activity Detection (VAD): keep resetting silence countdown while talking
  if (state.callPhase === "listening" && ac.speaking) {
    if (state.liveUtterance.trim().length > 0) {
      state.lastSpeechActivityTs = Date.now();
    } else if (ac.volume > 0.14) {
      // Give immediate visual proof the microphone hears the user even before STT returns words
      if (!state._heardSpeechAt) state._heardSpeechAt = Date.now();
      const subEl = $("live-subtitle-text");
      if (subEl && !state.liveUtterance && Date.now() - state._heardSpeechAt < 3500) {
        subEl.textContent = "Hearing your voice… transcribing…";
      } else if (subEl && !state.liveUtterance && Date.now() - state._heardSpeechAt >= 3500 && !state._sttWarned) {
        state._sttWarned = true;
        subEl.textContent = `Mic hears you, but this browser isn't returning transcripts. Open ${window.location.origin}/ in Google Chrome or Microsoft Edge, try switching Accent, or use 'Type instead' below.`;
        $("chat-fallback-row").classList.remove("hidden");
        pushCritiqueFeed("Voice detected on mic, but Speech-to-Text returned empty — try Chrome/Edge or check Accent.", "warn");
      }
    }
  }

  // Draw crisp live audio waveform
  const canvas = $("audio-waveform-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const bars = ac.waveform || [];
  const bw = w / Math.max(1, bars.length);
  bars.forEach((amp, i) => {
    const bh = Math.max(4, amp * (h - 10));
    ctx.fillStyle = ac.speaking ? "#10b981" : "rgba(99, 102, 241, 0.45)";
    ctx.fillRect(i * bw + 2, (h - bh) / 2, Math.max(2, bw - 4), bh);
  });
}

function playReadyChime() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = audioEngine.audioCtx || new AC();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(784, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
  } catch {
    // ignore chime error
  }
}

function setCallPhase(phase, labelText) {
  state.callPhase = phase;
  const pill = $("call-phase-pill");
  const wrap = $("candidate-video-wrap");
  const halo = $("turn-halo-badge");
  const subBox = $("live-subtitle-box");
  const micBtn = $("btn-mic-toggle");
  const replyNow = $("btn-reply-now");

  pill.className = `call-phase-pill ${phase}`;
  if (phase === "speaking") {
    pill.textContent = labelText || "Panel Speaking…";
    wrap.classList.remove("your-turn");
    halo.classList.add("hidden");
    subBox.classList.remove("active-speech");
    micBtn.classList.remove("listening-live");
    replyNow.classList.add("hidden");
    $("silence-bar-wrap").classList.add("hidden");
  } else if (phase === "listening") {
    pill.textContent = labelText || "Your Turn — Speak";
    wrap.classList.add("your-turn");
    halo.classList.remove("hidden");
    $("turn-halo-text").textContent = state.handsFreeMic ? "Your turn — speak naturally" : "Mic muted (use Type instead)";
    subBox.classList.add("active-speech");
    if (state.handsFreeMic) micBtn.classList.add("listening-live");
  } else if (phase === "thinking") {
    pill.textContent = labelText || "Thinking…";
    wrap.classList.remove("your-turn");
    halo.classList.add("hidden");
    subBox.classList.remove("active-speech");
    micBtn.classList.remove("listening-live");
    replyNow.classList.add("hidden");
    $("silence-bar-wrap").classList.add("hidden");
  } else {
    pill.textContent = labelText || "Call Wrapped Up";
    wrap.classList.remove("your-turn");
    halo.classList.add("hidden");
    replyNow.classList.add("hidden");
    $("silence-bar-wrap").classList.add("hidden");
  }
}

function appendConvoBubble(role, speakerName, text) {
  const feed = $("convo-feed");
  if (!feed) return;
  const empty = feed.querySelector(".convo-empty");
  if (empty) empty.remove();
  const div = document.createElement("div");
  div.className = `convo-msg ${role === "candidate" ? "candidate" : "panel"}`;
  const who = document.createElement("span");
  who.className = "convo-who";
  who.textContent = speakerName;
  const body = document.createElement("span");
  body.textContent = text;
  div.appendChild(who);
  div.appendChild(body);
  feed.appendChild(div);
  feed.scrollTop = feed.scrollHeight;
}

function speakPanelistTurn(panelist, spokenText, opts = {}) {
  const { emotion = "speaking", topicRef = null, isFollowUp = false, done = false } = opts;
  audioEngine.stopListening(); // Echo prevention: never listen while AI talks!
  state.liveUtterance = "";
  state.pendingRoundWrapUp = done;

  const activeTopic = topicRef || state.roundQuestions[Math.min(state.qIndex, state.roundQuestions.length - 1)] || state.activePromptObj;
  state.activePromptObj = { ...activeTopic, prompt: spokenText, panelist };

  state.convoHistory.push({ role: "panel", speakerId: panelist.id, speakerName: panelist.name, text: spokenText });
  appendConvoBubble("panel", panelist.name, spokenText);

  $("studio-q-progress").textContent = `Live Call • Exchange ${Math.min(state.turnCount + 1, state.maxTurns)}/${state.maxTurns}`;
  $("active-speaker-badge").textContent = `${panelist.name} • ${panelist.shortRole}`;
  $("active-prompt-text").textContent = spokenText;
  $("active-resume-tag").classList.toggle("hidden", !activeTopic?.fromResume || isFollowUp);
  $("active-followup-tag").classList.toggle("hidden", !isFollowUp);
  $("live-subtitle-text").textContent = `${panelist.name.split(" ")[0]} is speaking…`;
  $("live-subtitle-text").classList.add("muted-sub");
  updateLiveAnswerCounts();

  setCallPhase("speaking", `${panelist.name.split(" ")[0]} Speaking…`);
  setAvatarUIState(panelist.id, "SPEAKING", emotion === "thinking" ? "THINKING" : "LISTENING");

  audioEngine.speak(spokenText, panelist, {
    onStart: () => {
      if (state.view !== "studio") return;
      setAvatarUIState(panelist.id, "SPEAKING", "LISTENING");
    },
    onBoundary: (b) => avatarStage.pulseSpeaker(panelist.id, b.intensity),
    onEnd: () => {
      if (state.view !== "studio") return;
      if (state.pendingRoundWrapUp) {
        setCallPhase("done", "Round Complete");
        setAvatarUIState(null, "APPROVING", "APPROVING");
        avatarStage.setAllState("approving");
        $("live-subtitle-text").textContent = "Moving to the next step in a moment…";
        setTimeout(() => {
          if (state.view === "studio" && state.pendingRoundWrapUp) {
            finishCurrentPanelRound();
          }
        }, 2200);
        return;
      }
      openCandidateTurn();
    }
  });
}

function openCandidateTurn() {
  state.turnStartTime = Date.now();
  state.liveUtterance = "";
  state.lastSpeechActivityTs = 0;
  state._heardSpeechAt = 0;
  state._sttWarned = false;
  audioEngine.resetTurnMetrics();
  setCallPhase("listening", "Your Turn — Just Talk");
  setAvatarUIState(null, "LISTENING", "LISTENING");
  $("live-subtitle-text").textContent = state.handsFreeMic && audioEngine.sttSupported
    ? "Listening… start speaking whenever you're ready."
    : "Mic off or unavailable — click 'Type instead' below to chat!";
  $("live-subtitle-text").classList.add("muted-sub");
  $("btn-reply-now").classList.add("hidden");

  // Ensure mic stream audio analysis is awake
  if (audioEngine.audioCtx && audioEngine.audioCtx.state === "suspended") {
    audioEngine.audioCtx.resume().catch(() => {});
  }

  if (state.handsFreeMic && audioEngine.sttSupported) {
    playReadyChime();
    const res = audioEngine.startListening(
      ({ final, interim, combined }) => {
        if (state.callPhase !== "listening" || state.isProcessingTurn) return;
        const trimmed = (combined || "").trim();
        if (!trimmed) return;
        state.liveUtterance = trimmed;
        state.lastSpeechActivityTs = Date.now();
        state._heardSpeechAt = 0;
        $("live-subtitle-text").classList.remove("muted-sub");
        $("live-subtitle-text").textContent = trimmed;
        $("btn-reply-now").classList.remove("hidden");
        updateLiveAnswerCounts();
      },
      "",
      {
        onStatus: (st) => {
          if (st === "listening" && state.callPhase === "listening" && !state.liveUtterance) {
            $("turn-halo-text").textContent = "Listening live — speak now";
          }
        },
        onError: (code, message) => {
          $("live-subtitle-text").textContent = message;
          $("live-subtitle-text").classList.add("muted-sub");
          $("turn-halo-text").textContent = "Speech service unavailable";
          $("chat-fallback-row").classList.remove("hidden");
          pushCritiqueFeed(`Mic / STT issue (${code}): ${message}`, "warn");
          showToast(message, 5500);
        }
      }
    );

    if (!res.ok) {
      $("chat-fallback-row").classList.remove("hidden");
      $("live-subtitle-text").textContent = res.reason;
      showToast(res.reason, 4800);
    }
  } else if (!audioEngine.sttSupported) {
    $("chat-fallback-row").classList.remove("hidden");
    $("live-subtitle-text").textContent = `This browser doesn't support Speech Recognition — open ${window.location.origin}/ in Chrome/Edge or use 'Type instead'.`;
  }
}

function startSilenceMonitor() {
  clearInterval(state.silenceCheckId);
  state.silenceCheckId = setInterval(() => {
    if (state.view !== "studio" || state.callPhase !== "listening" || state.isProcessingTurn) {
      $("silence-bar-wrap")?.classList.add("hidden");
      return;
    }
    const text = state.liveUtterance.trim();
    const wordCount = (text.match(/[a-zA-Z0-9']+/g) || []).length;
    if (wordCount < 2 || !state.lastSpeechActivityTs) {
      $("silence-bar-wrap")?.classList.add("hidden");
      return;
    }

    const silentMs = Date.now() - state.lastSpeechActivityTs;
    const threshold = state.silencePauseMs || 2600;
    const pct = Math.min(100, Math.round((silentMs / threshold) * 100));

    $("silence-bar-wrap").classList.remove("hidden");
    $("silence-bar-fill").style.width = `${pct}%`;

    if (silentMs >= threshold) {
      $("silence-bar-wrap").classList.add("hidden");
      handleCandidateFinishedSpeaking(text);
    }
  }, 100);
}

function updateLiveAnswerCounts() {
  const text = state.liveUtterance || "";
  const words = (text.match(/[a-zA-Z0-9']+/g) || []).length;
  const fillers = (text.toLowerCase().match(/\b(um|uh|erm|like|you know|basically|actually|literally)\b/g) || []).length;
  $("live-word-count").textContent = `${words} words this turn`;
  $("live-filler-count").textContent = `${fillers} fillers`;
  $("tm-fillers-val").textContent = `${fillers}`;
  const elapsedMin = Math.max(0.15, (Date.now() - state.turnStartTime) / 60000);
  $("tm-wpm-val").textContent = words > 3 ? `${Math.round(words / elapsedMin)}` : "0";
}

function pushCritiqueFeed(msg, tone = "info") {
  const ul = $("critique-feed");
  const li = document.createElement("li");
  if (tone === "warn" || tone === "good") li.className = tone;
  li.textContent = msg;
  ul.prepend(li);
  while (ul.children.length > 6) ul.removeChild(ul.lastChild);
}

function bindStudioEvents() {
  $("btn-replay-prompt").addEventListener("click", () => {
    if (!state.activePromptObj) return;
    const { prompt, panelist } = state.activePromptObj;
    audioEngine.stopListening();
    setCallPhase("speaking", `${panelist.name.split(" ")[0]} Speaking…`);
    setAvatarUIState(panelist.id, "SPEAKING", "LISTENING");
    audioEngine.speak(prompt, panelist, {
      onBoundary: (b) => avatarStage.pulseSpeaker(panelist.id, b.intensity),
      onEnd: () => openCandidateTurn()
    });
  });

  // Barge-in / Interrupt button — cut off interviewer and take the floor immediately!
  $("btn-interrupt").addEventListener("click", () => {
    audioEngine.stopSpeaking();
    state.pendingRoundWrapUp = false;
    openCandidateTurn();
    showToast("You have the floor — speak now!");
  });

  // Force end-of-turn early (for long thinkers who want an immediate response)
  $("btn-reply-now").addEventListener("click", () => {
    const text = state.liveUtterance.trim();
    if (text) handleCandidateFinishedSpeaking(text);
  });

  $("stt-lang-select").addEventListener("change", (e) => {
    const lang = e.target.value;
    audioEngine.setRecognitionLang(lang);
    showToast(`Speech recognition accent set to ${lang}`);
  });

  $("silence-pace-select").addEventListener("change", (e) => {
    state.silencePauseMs = Number(e.target.value) || 2600;
    showToast(`Auto-reply pause set to ${(state.silencePauseMs / 1000).toFixed(1)}s`);
  });

  $("btn-toggle-tts").addEventListener("click", () => {
    audioEngine.ttsEnabled = !audioEngine.ttsEnabled;
    if (!audioEngine.ttsEnabled) audioEngine.stopSpeaking();
    $("btn-toggle-tts").textContent = audioEngine.ttsEnabled ? "🔊 Voice ON" : "🔇 Voice MUTED";
  });

  $("btn-toggle-overlay").addEventListener("click", () => {
    state.overlayEnabled = !state.overlayEnabled;
    cvEngine.setOverlayVisible(state.overlayEnabled);
    $("btn-toggle-overlay").textContent = state.overlayEnabled ? "🎯 AI Overlay" : "🎯 Overlay OFF";
  });

  $("btn-toggle-cam").addEventListener("click", () => {
    if (!state.mediaStream) {
      showToast("No live camera stream active.");
      return;
    }
    state.cameraEnabled = !state.cameraEnabled;
    state.mediaStream.getVideoTracks().forEach((t) => (t.enabled = state.cameraEnabled));
    $("btn-toggle-cam").textContent = state.cameraEnabled ? "📷 Cam ON" : "📷 Cam OFF";
  });

  $("btn-mic-toggle").addEventListener("click", () => {
    state.handsFreeMic = !state.handsFreeMic;
    const btn = $("btn-mic-toggle");
    if (state.handsFreeMic) {
      btn.classList.remove("muted-mic");
      $("mic-btn-label").textContent = "Hands-Free Mic ON";
      if (state.callPhase === "listening") openCandidateTurn();
    } else {
      btn.classList.add("muted-mic");
      btn.classList.remove("listening-live");
      $("mic-btn-label").textContent = "Mic Muted";
      audioEngine.stopListening();
      $("turn-halo-text").textContent = "Mic muted — unmute or type";
    }
  });

  // Optional keyboard chat toggle for no-mic users
  $("btn-toggle-chat-input").addEventListener("click", () => {
    const row = $("chat-fallback-row");
    row.classList.toggle("hidden");
    if (!row.classList.contains("hidden")) $("chat-text-input").focus();
  });

  const sendTypedTurn = () => {
    const input = $("chat-text-input");
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    audioEngine.stopSpeaking();
    state.pendingRoundWrapUp = false;
    handleCandidateFinishedSpeaking(text);
  };
  $("btn-chat-send").addEventListener("click", sendTypedTurn);
  $("chat-text-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendTypedTurn();
    }
  });

  $("btn-end-round").addEventListener("click", () => finishCurrentPanelRound());
}

async function handleCandidateFinishedSpeaking(utteranceText) {
  const cleanText = (utteranceText || "").trim();
  if (!cleanText || state.isProcessingTurn) return;

  state.isProcessingTurn = true;
  audioEngine.stopListening();
  audioEngine.stopSpeaking();
  $("silence-bar-wrap").classList.add("hidden");

  const durationSec = Math.max(2, (Date.now() - state.turnStartTime) / 1000);
  const { panelist, prompt, idealHint } = state.activePromptObj;
  const candidateName = state.parsedResume?.name?.split(" ")[0] || "You";

  appendConvoBubble("candidate", candidateName, cleanText);
  state.convoHistory.push({ role: "candidate", speakerName: candidateName, text: cleanText });

  const nlp = analyzeResponseNLP(cleanText, state.activePromptObj, state.parsedResume, state.activeRound);
  const audioSummary = audioEngine.getTurnAcousticSummary(nlp.wordCount, durationSec);
  const cvSummary = cvEngine.getSummary();
  const activeLevel = state.experienceLevel || state.parsedResume?.experienceLevel || "mid";
  const coachTip = generateInstantCoachTip(nlp, audioSummary, cvSummary, activeLevel);

  // Brief realistic "thinking / nodding" beat so conversation feels alive!
  setCallPhase("thinking", "Panel reacting…");
  avatarStage.setAllState("thinking");
  $("live-subtitle-text").textContent = "Got it — panel is responding…";
  $("live-subtitle-text").classList.add("muted-sub");

  const co = getCompanyById(state.companyId);
  const role = getRoleById(state.companyId, state.roleId);

  let nextTurn = null;
  if (state.llmConfig.enabled && state.llmConfig.apiKey) {
    const llmReply = await generateLLMConversationReply({
      config: state.llmConfig,
      panelists: state.roundPanelists,
      company: co,
      role,
      roundType: state.activeRound,
      history: state.convoHistory,
      resumeSummary: state.parsedResume
        ? `${state.parsedResume.name}, LEVEL: ${EXPERIENCE_LEVELS[activeLevel].label} (${EXPERIENCE_LEVELS[activeLevel].tone}), ~${state.parsedResume.yearsExperience} yrs exp, skills: ${state.parsedResume.skills.slice(0, 12).join(", ")}, projects: ${state.parsedResume.projects.map((p) => p.title).join(", ")}`
        : `LEVEL: ${EXPERIENCE_LEVELS[activeLevel].label}`,
      turnCount: state.turnCount,
      maxTurns: state.maxTurns,
      liveTelemetry: { eyeContact: cvSummary.eyeContact, tone: audioSummary.overallTone }
    });
    if (llmReply) {
      nextTurn = {
        speaker: llmReply.speaker,
        emotion: llmReply.emotion,
        reply: llmReply.reply,
        nextTopicIdx: Math.min(state.qIndex + 1, state.roundQuestions.length - 1),
        isFollowUp: !llmReply.done,
        advanceTopic: false,
        done: llmReply.done,
        countAsAnswer: true
      };
    }
  }

  if (!nextTurn) {
    await delay(550); // Natural human beat before speaking back
    nextTurn = generateConversationalTurn({
      candidateText: cleanText,
      candidateFirstName: candidateName === "You" ? "there" : candidateName,
      company: co,
      role,
      roundType: state.activeRound,
      panelists: state.roundPanelists,
      lastSpeaker: panelist,
      turnCount: state.turnCount,
      maxTurns: state.maxTurns,
      topicQueue: state.roundQuestions,
      topicIdx: state.qIndex,
      usedFollowUpForTopic: state.followUpDoneForCurrent,
      parsedResume: state.parsedResume,
      nlpResult: nlp,
      experienceLevel: activeLevel
    });
  }

  // Live mid-interview recalibration! (e.g., candidate said "I'm a FY college student!")
  if (nextTurn.recalibrateLevel && nextTurn.recalibrateLevel !== state.experienceLevel) {
    state.experienceLevel = nextTurn.recalibrateLevel;
    state.roundQuestions = buildLevelQuestionQueue(state.activeRound, co, role, state.experienceLevel);
    state.qIndex = 0;
    state.followUpDoneForCurrent = false;
    const lv = EXPERIENCE_LEVELS[state.experienceLevel];
    $("studio-round-badge").textContent = `${state.activeRound === "technical" ? "TECHNICAL" : "HR"} • ${lv.shortLabel.toUpperCase()}`;
    pushCritiqueFeed(`Panel adapted difficulty live to: ${lv.label}`, "good");
    showToast(`Panel switched to ${lv.shortLabel} level!`);
  }

  // Record substantive spoken turns for final ML/DL committee scoring & transcript report
  if (nextTurn.countAsAnswer) {
    state.turnRecords.push({
      round: state.activeRound,
      panelistId: panelist.id,
      panelistName: panelist.name,
      prompt,
      answer: cleanText,
      idealHint,
      nlp,
      audio: audioSummary,
      coachTip
    });
    state.turnCount++;
    $("turn-coach-feedback").textContent = coachTip;
    pushCritiqueFeed(
      `${panelist.name.split(" ")[0]} noted: ${nlp.knowledgeScore}% depth • ${coachTip}`,
      nlp.knowledgeScore >= 70 ? "good" : "warn"
    );
  }

  if (nextTurn.advanceTopic) {
    state.qIndex = nextTurn.nextTopicIdx;
    state.followUpDoneForCurrent = false;
  } else if (nextTurn.isFollowUp && nextTurn.countAsAnswer) {
    state.followUpDoneForCurrent = true;
  }

  state.isProcessingTurn = false;
  const topicRef = state.roundQuestions[Math.min(state.qIndex, state.roundQuestions.length - 1)];
  speakPanelistTurn(nextTurn.speaker, nextTurn.reply, {
    emotion: nextTurn.emotion,
    topicRef,
    isFollowUp: nextTurn.isFollowUp,
    done: nextTurn.done
  });
}

function finishCurrentPanelRound() {
  audioEngine.stopListening();
  audioEngine.stopSpeaking();
  clearInterval(state.studioTimerId);
  clearInterval(state.silenceCheckId);
  state.pendingRoundWrapUp = false;
  cvEngine.stop();
  avatarStage.destroy();
  advanceQueue();
}

function stopAllActiveSessions() {
  clearInterval(state.aptTimerId);
  clearInterval(state.studioTimerId);
  clearInterval(state.silenceCheckId);
  state.pendingRoundWrapUp = false;
  audioEngine.stopListening();
  audioEngine.stopSpeaking();
  cvEngine.stop();
  avatarStage.destroy();
}

// ============== VIEW 5: Hiring Committee Deliberation & Report ==============
async function runHiringCommitteeDeliberation() {
  const overlay = $("deliberation-overlay");
  overlay.classList.remove("hidden");
  const steps = ["ds-1", "ds-2", "ds-3", "ds-4"];
  steps.forEach((s) => $(s).className = "ds-item");

  for (let i = 0; i < steps.length; i++) {
    $(steps[i]).classList.add("active");
    await delay(520);
    $(steps[i]).classList.remove("active");
    $(steps[i]).classList.add("done");
  }

  const company = getCompanyById(state.companyId);
  const role = getRoleById(state.companyId, state.roleId);
  const cv = cvEngine.getSummary();

  // Aggregate Audio & NLP across answered turns (fallback baselines if round skipped)
  const turns = state.turnRecords;
  const avgOf = (arr, fn, fallback) => arr.length ? Math.round(arr.reduce((s, x) => s + fn(x), 0) / arr.length) : fallback;

  const audio = {
    wpm: avgOf(turns, (t) => t.audio.wpm, 0),
    toneExpressiveness: avgOf(turns, (t) => t.audio.toneExpressiveness, 68),
    projection: avgOf(turns, (t) => t.audio.projection, 70),
    articulation: avgOf(turns, (t) => t.audio.articulation, 72),
    pacingScore: avgOf(turns, (t) => t.audio.pacingScore, 70),
    overallTone: avgOf(turns, (t) => t.audio.overallTone, 70)
  };

  const nlp = {
    knowledgeScore: avgOf(turns, (t) => t.nlp.knowledgeScore, 62),
    conceptCoverage: avgOf(turns, (t) => t.nlp.conceptCoverage, 58),
    resumeGrounding: avgOf(turns, (t) => t.nlp.resumeGrounding, state.parsedResume?.roleMatch?.score || 60),
    starScore: avgOf(turns, (t) => t.nlp.star.score, 58),
    clarityScore: avgOf(turns, (t) => t.nlp.clarityScore, 66),
    confidenceLexicon: avgOf(turns, (t) => t.nlp.confidenceLexicon, 65),
    avgQuantCount: turns.length ? turns.reduce((s, t) => s + t.nlp.quantCount, 0) / turns.length : 0.4,
    avgWordCount: turns.length ? Math.round(turns.reduce((s, t) => s + t.nlp.wordCount, 0) / turns.length) : 0,
    fillerCount: turns.reduce((s, t) => s + t.nlp.fillerCount, 0),
    hedgingCount: turns.reduce((s, t) => s + t.nlp.hedgingCount, 0)
  };

  const summary = {
    cv,
    audio,
    nlp,
    aptitudeScore: state.aptResult ? state.aptResult.score : null,
    resumeMatchScore: state.parsedResume?.roleMatch?.score || 65
  };

  const featVec = buildFeatureVector(summary);
  const mlpOutput = runMLPInference(featVec);
  const activeLevel = state.experienceLevel || state.parsedResume?.experienceLevel || "mid";
  const votes = getAllPanelists().map((p) => evaluatePanelistVote(p, summary, turns, company, state.parsedResume, activeLevel));
  const committee = conveneHiringCommittee({
    company,
    role,
    aptitudeResult: state.aptResult,
    votes,
    mlpOutput,
    summary
  });

  state.lastReportData = {
    company,
    role,
    parsedResume: state.parsedResume,
    aptitudeResult: state.aptResult,
    votes,
    committee,
    mlpOutput,
    summary,
    cvSamples: cvEngine.samples,
    turnRecords: turns
  };

  overlay.classList.add("hidden");
  setView("report");

  renderCommitteeReport($("report-container"), state.lastReportData, {
    onExport: () => exportReportJSON(state.lastReportData),
    onRestart: () => {
      stopAllActiveSessions();
      setView("setup");
    }
  });
}

function exportReportJSON(data) {
  const clean = {
    exportedAt: new Date().toISOString(),
    company: data.company.name,
    role: data.role.title,
    candidate: data.parsedResume?.name || "Candidate",
    decision: data.committee.decision,
    weightedScore: data.committee.weightedAvg,
    mlpHireProbability: data.committee.mlpHireProbability,
    aptitude: data.aptitudeResult,
    votes: data.votes.map((v) => ({
      interviewer: v.panelist.name,
      role: v.panelist.role,
      verdict: v.verdict,
      score: v.score,
      strengths: v.strengths,
      critiques: v.critiques,
      suggestions: v.suggestions
    })),
    summaryMetrics: data.summary,
    shapAttributions: data.mlpOutput.attributions
  };
  const blob = new Blob([JSON.stringify(clean, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `panelprep-report-${data.company.id}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast("Exported Hiring Committee report JSON.");
}

// ============== Optional LLM Settings Modal ==============
function bindSettingsEvents() {
  $("btn-open-settings").addEventListener("click", () => {
    const cfg = state.llmConfig;
    $("cfg-llm-enabled").checked = Boolean(cfg.enabled);
    $("cfg-llm-provider").value = cfg.provider || "gemini";
    $("cfg-llm-model").value = cfg.model || "gemini-2.0-flash";
    $("cfg-llm-key").value = cfg.apiKey || "";
    $("settings-modal").classList.remove("hidden");
  });

  const close = () => $("settings-modal").classList.add("hidden");
  $("btn-close-settings").addEventListener("click", close);
  $("btn-cancel-settings").addEventListener("click", close);

  $("cfg-llm-provider").addEventListener("change", (e) => {
    $("cfg-llm-model").value = e.target.value === "openai" ? "gpt-4o-mini" : "gemini-2.0-flash";
  });

  $("btn-save-settings").addEventListener("click", () => {
    state.llmConfig = {
      enabled: $("cfg-llm-enabled").checked,
      provider: $("cfg-llm-provider").value,
      model: $("cfg-llm-model").value.trim() || "gemini-2.0-flash",
      apiKey: $("cfg-llm-key").value.trim()
    };
    saveLLMConfig(state.llmConfig);
    updateLLMBadge();
    close();
    showToast(state.llmConfig.enabled && state.llmConfig.apiKey ? "Live LLM follow-ups enabled!" : "Using Local ML/DL Engine.");
  });
}

function updateLLMBadge() {
  const active = state.llmConfig?.enabled && state.llmConfig?.apiKey;
  $("llm-status-badge").textContent = active
    ? `Live ${state.llmConfig.provider.toUpperCase()} + Local ML`
    : "Local ML/DL Engine";
}

function delay(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// Boot
init();
