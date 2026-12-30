// PanelPrep AI — Hiring Committee Deliberation & Final Multimodal Report Renderer

import {
  renderRadarChartSVG,
  renderTimelineSVG,
  renderSHAPBarsHTML,
  renderAptitudeBarsHTML
} from "./charts.js";

function verdictClass(verdict) {
  if (verdict === "Strong Hire") return "v-strong";
  if (verdict === "Hire") return "v-hire";
  if (verdict === "Lean Hire") return "v-lean";
  if (verdict === "Lean No Hire") return "v-leanno";
  return "v-no";
}

export function renderCommitteeReport(container, data, callbacks = {}) {
  const {
    company,
    role,
    parsedResume,
    aptitudeResult,
    votes,
    committee,
    mlpOutput,
    summary,
    cvSamples,
    turnRecords
  } = data;

  const radarAxes = [
    { label: "Knowledge", value: summary.nlp.knowledgeScore },
    { label: "Language", value: summary.nlp.clarityScore },
    { label: "Tone & Pace", value: summary.audio.overallTone },
    { label: "Body Lang", value: summary.cv.bodyLanguageScore },
    { label: "Structure", value: summary.nlp.starScore },
    { label: "Resume Fit", value: summary.nlp.resumeGrounding }
  ];

  const techVotes = votes.filter((v) => v.panelist.round === "technical");
  const hrVotes = votes.filter((v) => v.panelist.round === "hr");

  container.innerHTML = `
    <div class="report-shell">
      <div class="report-topbar">
        <div>
          <span class="eyebrow">HIRING COMMITTEE FINAL PACKET</span>
          <h2>${company.name} — ${role.title}</h2>
          <p class="muted">Candidate: <strong>${parsedResume?.name || "Candidate"}</strong> • Level Target: ${role.level} • Engine: Multimodal MLP (16→12→5 Softmax) + CV + Acoustic + NLP</p>
        </div>
        <div class="report-actions no-print">
          <button class="btn btn-ghost" id="btn-export-json">Export JSON</button>
          <button class="btn btn-ghost" id="btn-print-report">Print / Save PDF</button>
          <button class="btn btn-primary" id="btn-new-interview">New Interview Loop</button>
        </div>
      </div>

      <!-- Collective Decision Banner -->
      <section class="decision-banner ${committee.badgeClass}" id="decision-banner">
        <div class="decision-left">
          <div class="decision-chip">${committee.decision}</div>
          <h3>${committee.headline}</h3>
          <p>${committee.rationale}</p>
          <div class="decision-meta">
            <span><strong>Level Calibration:</strong> ${committee.levelCall}</span>
            <span><strong>Quorum:</strong> ${committee.hireCount}/${votes.length} Hire+ (Req. ${committee.quorumRequired})</span>
            <span><strong>Aptitude Gate:</strong> ${aptitudeResult ? `${aptitudeResult.score}% (${committee.aptitudePassed ? "PASS" : "BELOW CUTOFF"})` : "Skipped"}</span>
          </div>
        </div>
        <div class="decision-score-ring">
          <div class="ring-val mono">${committee.weightedAvg}</div>
          <div class="ring-sub">Committee Score</div>
          <div class="ring-prob">MLP P(Hire+): ${committee.mlpHireProbability}%</div>
        </div>
      </section>

      <!-- Live Panel Vote Tally -->
      <section class="report-card">
        <div class="card-head-row">
          <div>
            <h3>Collective Panel Vote Breakdown</h3>
            <p class="muted">Votes reveal in real time just like a real hiring committee debrief. Staff Architect & Bar Raiser hold veto power.</p>
          </div>
          <div class="tally-pills">
            <span class="pill good">${committee.hireCount} Hire+</span>
            <span class="pill warn">${committee.leanHireCount} Lean Hire</span>
            <span class="pill bad">${committee.noHireCount} No / Lean No</span>
          </div>
        </div>

        <div class="vote-grid">
          ${votes.map((v, idx) => `
            <div class="vote-card reveal-card" style="animation-delay:${idx * 140}ms">
              <div class="vote-card-top">
                <div class="vote-avatar-dot" style="background:${v.panelist.accentColor}">${v.panelist.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}</div>
                <div class="vote-meta">
                  <div class="vote-name">${v.panelist.name} ${v.panelist.vetoPower ? '<span class="veto-tag">VETO</span>' : ""}</div>
                  <div class="vote-role">${v.panelist.shortRole} • Wt ${v.panelist.weight}x</div>
                </div>
                <div class="vote-score mono">${v.score}</div>
              </div>
              <div class="verdict-pill ${verdictClass(v.verdict)}">${v.verdict}</div>
              <div class="vote-round-tag">${v.panelist.round === "technical" ? "Technical Panel" : "HR & Culture Panel"}</div>
            </div>
          `).join("")}
        </div>
      </section>

      <!-- Multimodal Analytics Row -->
      <div class="report-two-col">
        <section class="report-card">
          <h3>6-Axis Competency Radar</h3>
          <p class="muted">Synthesized from Computer Vision, Acoustic ML, NLP, and Resume alignment.</p>
          <div class="radar-wrap">${renderRadarChartSVG(radarAxes)}</div>
          <div class="mini-kpi-row">
            <div><span class="kpi-num">${summary.cv.eyeContact}%</span><span class="kpi-lbl">Eye Contact</span></div>
            <div><span class="kpi-num">${summary.audio.wpm || "—"}</span><span class="kpi-lbl">Avg WPM</span></div>
            <div><span class="kpi-num">${summary.nlp.fillerCount}</span><span class="kpi-lbl">Fillers</span></div>
            <div><span class="kpi-num">${summary.nlp.starScore}%</span><span class="kpi-lbl">STAR Depth</span></div>
          </div>
        </section>

        <section class="report-card">
          <h3>Deep Learning MLP — Feature Attribution</h3>
          <p class="muted">SHAP-style signed contributions explaining what boosted (cyan) or hurt (rose) your hiring score.</p>
          ${renderSHAPBarsHTML(mlpOutput.attributions)}
          <div class="softmax-strip">
            ${mlpOutput.probs.map((p) => `
              <div class="sm-item">
                <span class="sm-lbl">${p.label}</span>
                <span class="sm-val mono">${p.prob}%</span>
              </div>
            `).join("")}
          </div>
        </section>
      </div>

      <div class="report-two-col">
        <section class="report-card">
          <h3>Body Language & Presence Timeline</h3>
          <p class="muted">Live CV tracking trend across your interview session (Mode: <strong>${summary.cv.mode === "mediapipe" ? "MediaPipe 478-Point 3D Mesh" : summary.cv.mode === "canvas-cv" ? "Pixel-CV Fallback" : "Simulation"}</strong>).</p>
          ${renderTimelineSVG(cvSamples)}
          <div class="telemetry-notes">
            <span>Posture: <strong>${summary.cv.posture}%</strong></span>
            <span>Expression: <strong>${summary.cv.expression}%</strong></span>
            <span>Stability: <strong>${summary.cv.stability}%</strong></span>
            <span>Vocal Tone: <strong>${summary.audio.overallTone}%</strong></span>
          </div>
        </section>

        <section class="report-card">
          <h3>Round 1: Quantitative Aptitude Mastery</h3>
          <p class="muted">${aptitudeResult ? `Score: ${aptitudeResult.score}% (${aptitudeResult.correct}/${aptitudeResult.total}) vs ${company.name} cutoff ${company.aptitudeCutoff}%` : "Not attempted in this session."}</p>
          ${renderAptitudeBarsHTML(aptitudeResult?.categoryStats)}
        </section>
      </div>

      <!-- Detailed Individual AI Feedback -->
      <section class="report-card">
        <h3>Individual AI Interviewer Feedback & Suggestions</h3>
        <p class="muted">Unfiltered critiques and targeted action items from every member of your interview panel.</p>

        <h4 class="panel-divider">Technical Panel (${techVotes.length} Interviewers)</h4>
        <div class="feedback-list">
          ${techVotes.map((v) => renderFeedbackItem(v)).join("")}
        </div>

        <h4 class="panel-divider">HR & Culture-Fit Panel (${hrVotes.length} Interviewers)</h4>
        <div class="feedback-list">
          ${hrVotes.map((v) => renderFeedbackItem(v)).join("")}
        </div>
      </section>

      <!-- Transcript Replay with Inline Highlights -->
      <section class="report-card">
        <div class="card-head-row">
          <div>
            <h3>Question-by-Question Transcript & AI Critique</h3>
            <p class="muted">Highlights: <mark class="hl-good">Strong Concepts</mark> • <mark class="hl-warn">Hedging</mark> • <mark class="hl-bad">Filler Words</mark></p>
          </div>
        </div>
        ${turnRecords.length === 0 ? `<p class="muted">No live panel answers recorded yet.</p>` : `
          <div class="transcript-replay-list">
            ${turnRecords.map((t, i) => `
              <div class="replay-item">
                <div class="replay-head">
                  <span class="badge-round">${t.round.toUpperCase()}</span>
                  <strong>Q${i + 1} • ${t.panelistName}</strong>
                  <span class="replay-scores mono">Know ${t.nlp.knowledgeScore}% • Clarity ${t.nlp.clarityScore}% • Tone ${t.audio.overallTone}% • Fillers ${t.nlp.fillerCount}</span>
                </div>
                <p class="replay-q">${t.prompt}</p>
                <div class="replay-ans">${t.nlp.annotatedHtml}</div>
                <div class="replay-tip"><strong>Coaching Tip:</strong> ${t.coachTip}</div>
                ${t.idealHint ? `<div class="replay-ideal"><strong>What strong candidates cover:</strong> ${t.idealHint}</div>` : ""}
              </div>
            `).join("")}
          </div>
        `}
      </section>
    </div>
  `;

  // Wire report actions
  container.querySelector("#btn-export-json")?.addEventListener("click", () => callbacks.onExport?.());
  container.querySelector("#btn-print-report")?.addEventListener("click", () => window.print());
  container.querySelector("#btn-new-interview")?.addEventListener("click", () => callbacks.onRestart?.());
}

function renderFeedbackItem(v) {
  return `
    <div class="feedback-card">
      <div class="fb-head">
        <div>
          <strong>${v.panelist.name}</strong> <span class="muted">— ${v.panelist.role}</span>
        </div>
        <div class="fb-badges">
          <span class="verdict-pill sm ${verdictClass(v.verdict)}">${v.verdict}</span>
          <span class="mono fb-score">${v.score}/100</span>
        </div>
      </div>
      ${v.sampleQuote ? `<blockquote class="fb-quote">“${v.sampleQuote}”</blockquote>` : ""}
      <div class="fb-cols">
        <div>
          <span class="fb-col-title good">What Impressed</span>
          <ul>${v.strengths.map((s) => `<li>${s}</li>`).join("")}</ul>
        </div>
        <div>
          <span class="fb-col-title bad">Constructive Critique</span>
          <ul>${v.critiques.map((c) => `<li>${c}</li>`).join("")}</ul>
        </div>
        <div>
          <span class="fb-col-title accent">Actionable Next Steps</span>
          <ul>${v.suggestions.map((s) => `<li>${s}</li>`).join("")}</ul>
        </div>
      </div>
    </div>
  `;
}
