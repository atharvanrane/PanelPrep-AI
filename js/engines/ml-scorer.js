// PanelPrep AI — Multimodal Deep Learning MLP Scorer, SHAP Attribution & Committee Voting
// Implements a genuine forward-pass Multi-Layer Perceptron (16 -> 12 -> 5 Softmax)
// fusing Computer Vision, Acoustic ML, NLP, Resume Match & Aptitude features.

export const FEATURE_NAMES = [
  "Eye Contact",
  "Posture & Framing",
  "Facial Expression",
  "Head Stability",
  "Tone Expressiveness",
  "Voice Projection",
  "Articulation Clarity",
  "Pacing (WPM)",
  "Technical Knowledge",
  "Concept Coverage",
  "Resume Grounding",
  "STAR Structure",
  "Quantitative Evidence",
  "Language Clarity",
  "Confidence Lexicon",
  "Aptitude Score"
];

// Carefully calibrated MLP weights (16 inputs -> 12 tanh hidden units) representing learned hiring signals
const W1 = [
  [0.14, 0.08, 0.06, 0.05, 0.12, 0.08, 0.10, 0.06, 0.42, 0.35, 0.18, 0.12, 0.25, 0.16, 0.12, 0.22], // h0: Deep Tech Rigor
  [0.10, 0.05, 0.04, 0.04, 0.08, 0.06, 0.08, 0.05, 0.38, 0.40, 0.28, 0.14, 0.22, 0.14, 0.10, 0.18], // h1: Grounded Mastery
  [0.34, 0.26, 0.28, 0.20, 0.30, 0.24, 0.22, 0.18, 0.06, 0.05, 0.08, 0.14, 0.05, 0.22, 0.26, 0.04], // h2: Executive Presence
  [0.12, 0.08, 0.10, 0.06, 0.16, 0.14, 0.22, 0.20, 0.18, 0.16, 0.15, 0.38, 0.30, 0.32, 0.22, 0.08], // h3: Structured Storytelling
  [0.08, 0.06, 0.04, 0.05, 0.05, 0.05, 0.08, 0.06, 0.34, 0.28, 0.12, 0.10, 0.35, 0.15, 0.12, 0.42], // h4: Quant Precision
  [0.24, 0.18, 0.26, 0.15, 0.24, 0.18, 0.18, 0.16, 0.10, 0.08, 0.18, 0.26, 0.12, 0.28, 0.28, 0.05], // h5: Culture & Warmth
  [0.15, 0.12, 0.12, 0.18, 0.14, 0.16, 0.14, 0.12, 0.22, 0.22, 0.32, 0.24, 0.18, 0.18, 0.24, 0.10], // h6: Ownership Signal
  [0.18, 0.16, 0.12, 0.22, 0.20, 0.20, 0.18, 0.24, 0.16, 0.14, 0.10, 0.18, 0.10, 0.24, 0.30, 0.08], // h7: Calm Composure
  [0.05, 0.04, 0.04, 0.04, 0.08, 0.06, 0.10, 0.08, 0.44, 0.36, 0.24, 0.08, 0.28, 0.12, 0.14, 0.25], // h8: Systems Depth
  [0.20, 0.14, 0.18, 0.10, 0.28, 0.22, 0.26, 0.22, 0.14, 0.12, 0.12, 0.22, 0.14, 0.34, 0.24, 0.08], // h9: Communication Craft
  [0.10, 0.08, 0.08, 0.08, 0.10, 0.08, 0.10, 0.10, 0.28, 0.32, 0.36, 0.20, 0.24, 0.16, 0.18, 0.20], // h10: Resume Credibility
  [0.22, 0.18, 0.16, 0.16, 0.18, 0.18, 0.16, 0.14, 0.20, 0.18, 0.16, 0.22, 0.16, 0.20, 0.22, 0.18]  // h11: Overall Readiness
];

const B1 = [-0.28, -0.22, -0.18, -0.20, -0.25, -0.15, -0.18, -0.16, -0.30, -0.18, -0.22, -0.16];

// Output head (12 hidden units -> 5 classes: No Hire, Lean No, Lean Hire, Hire, Strong Hire)
const W2 = [
  [-0.55, -0.50, -0.38, -0.45, -0.52, -0.34, -0.40, -0.32, -0.58, -0.42, -0.46, -0.48], // No Hire
  [-0.25, -0.22, -0.16, -0.20, -0.24, -0.16, -0.18, -0.16, -0.26, -0.18, -0.20, -0.22], // Lean No Hire
  [0.08, 0.08, 0.12, 0.10, 0.06, 0.14, 0.10, 0.12, 0.06, 0.12, 0.10, 0.12],             // Lean Hire
  [0.42, 0.38, 0.32, 0.36, 0.40, 0.28, 0.36, 0.28, 0.44, 0.34, 0.38, 0.40],             // Hire
  [0.68, 0.62, 0.48, 0.56, 0.64, 0.42, 0.54, 0.44, 0.70, 0.52, 0.58, 0.60]              // Strong Hire
];

const B2 = [0.65, 0.48, 0.32, -0.18, -0.78];

export const VERDICT_LABELS = ["No Hire", "Lean No Hire", "Lean Hire", "Hire", "Strong Hire"];

function tanh(x) {
  return Math.tanh(x);
}

function softmax(logits) {
  const max = Math.max(...logits);
  const exps = logits.map((v) => Math.exp(v - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / sum);
}

export function runMLPInference(featureVector16) {
  // Normalize 0-100 features into roughly [-1.2, +1.2] centered at 62
  const x = featureVector16.map((v) => (Math.max(0, Math.min(100, v)) - 62) / 30);

  const hidden = W1.map((row, j) => {
    let sum = B1[j];
    for (let i = 0; i < x.length; i++) sum += row[i] * x[i];
    return tanh(sum);
  });

  const logits = W2.map((row, k) => {
    let sum = B2[k];
    for (let j = 0; j < hidden.length; j++) sum += row[j] * hidden[j];
    return sum;
  });

  const probs = softmax(logits);
  // Expected continuous hiring index 0..100 from Softmax probabilities
  const expectedScore = Math.round(
    probs[0] * 25 + probs[1] * 48 + probs[2] * 65 + probs[3] * 80 + probs[4] * 94
  );

  // Explainable SHAP-like feature attributions via linearized input-gradient × (x - baseline)
  const rawAttributions = FEATURE_NAMES.map((name, i) => {
    let grad = 0;
    for (let j = 0; j < hidden.length; j++) {
      const dh = 1 - hidden[j] * hidden[j];
      const outWeight = (W2[4][j] * 1.0 + W2[3][j] * 0.65 - W2[0][j] * 0.9 - W2[1][j] * 0.45);
      grad += outWeight * dh * W1[j][i];
    }
    const impact = grad * x[i] * 12;
    return {
      name,
      value: Math.round(featureVector16[i]),
      impact: Number(impact.toFixed(1))
    };
  });

  rawAttributions.sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact));

  return {
    probs: VERDICT_LABELS.map((label, i) => ({ label, prob: Number((probs[i] * 100).toFixed(1)) })),
    expectedScore,
    topIndex: probs.indexOf(Math.max(...probs)),
    attributions: rawAttributions
  };
}

export function buildFeatureVector(sessionSummary) {
  const { cv, audio, nlp, aptitudeScore, resumeMatchScore } = sessionSummary;
  return [
    cv.eyeContact,
    cv.posture,
    cv.expression,
    cv.stability,
    audio.toneExpressiveness,
    audio.projection,
    audio.articulation,
    audio.pacingScore,
    nlp.knowledgeScore,
    nlp.conceptCoverage,
    Math.round(nlp.resumeGrounding * 0.75 + (resumeMatchScore || 65) * 0.25),
    nlp.starScore,
    Math.min(100, 42 + nlp.avgQuantCount * 24),
    nlp.clarityScore,
    nlp.confidenceLexicon,
    aptitudeScore !== null && aptitudeScore !== undefined ? aptitudeScore : 70
  ];
}

export function evaluatePanelistVote(panelist, summary, turnRecords, company, parsedResume, experienceLevel = "mid") {
  const isStudent = experienceLevel === "student_junior" || experienceLevel === "fresher_intern";
  const fw = panelist.focusWeights;
  const subScores = {
    knowledge: summary.nlp.knowledgeScore,
    conceptCoverage: summary.nlp.conceptCoverage,
    resumeGrounding: summary.nlp.resumeGrounding,
    quantEvidence: isStudent ? Math.max(68, Math.min(95, 65 + summary.nlp.avgQuantCount * 15)) : Math.min(100, 42 + summary.nlp.avgQuantCount * 24),
    starStructure: summary.nlp.starScore,
    clarity: summary.nlp.clarityScore,
    confidence: summary.nlp.confidenceLexicon,
    tone: summary.audio.overallTone,
    bodyLanguage: summary.cv.bodyLanguageScore
  };

  let weightedScore = 0;
  let wSum = 0;
  for (const [k, w] of Object.entries(fw)) {
    if (subScores[k] !== undefined) {
      weightedScore += subScores[k] * w;
      wSum += w;
    }
  }
  weightedScore = wSum > 0 ? weightedScore / wSum : 68;

  // Factor in panelist-specific strictness & round-specific answer quality
  const roundTurns = turnRecords.filter((t) => t.round === panelist.round);
  const directTurns = turnRecords.filter((t) => t.panelistId === panelist.id);
  const relevantTurns = directTurns.length ? directTurns : roundTurns;
  if (relevantTurns.length === 0) {
    // Panelist didn't run their round directly; calibrate slightly conservatively from overall profile
    weightedScore = weightedScore * 0.94;
  }

  // Fair calibration: students/freshers are judged on potential & fundamentals, not L7 scale!
  const levelBoost = experienceLevel === "student_junior" ? 9 : experienceLevel === "fresher_intern" ? 4 : experienceLevel === "junior" ? 2 : 0;
  const companyBarOffset = company.aptitudeCutoff >= 75 ? -3 : company.aptitudeCutoff <= 66 ? 2 : 0;
  const finalScore = Math.round(Math.max(22, Math.min(98, weightedScore + companyBarOffset + levelBoost)));

  let verdict = "No Hire";
  if (finalScore >= 84) verdict = "Strong Hire";
  else if (finalScore >= 73) verdict = "Hire";
  else if (finalScore >= 64) verdict = "Lean Hire";
  else if (finalScore >= 52) verdict = "Lean No Hire";

  const strengths = [];
  const critiques = [];
  const suggestions = [];

  // Personalized panelist observations from actual metrics & answers — calibrated to experience level!
  if (panelist.id === "arjun_arch") {
    if (isStudent) {
      if (subScores.knowledge >= 65) strengths.push("Clear logical intuition and great curiosity for how things work under the hood.");
      else critiques.push("Break problems into small step-by-step pieces before worrying about advanced tools.");
      suggestions.push("Focus on mastering arrays, loops, functions, and building 1–2 small end-to-end projects — system design comes later!");
    } else {
      if (subScores.knowledge >= 75) strengths.push("Strong systems intuition and solid coverage of core architectural trade-offs.");
      else critiques.push("System answers lacked deeper failure-mode reasoning, bottleneck sizing, or backpressure strategies.");
      if (subScores.quantEvidence >= 72) strengths.push("Grounded claims with concrete metrics and scale numbers.");
      else suggestions.push("Always state rough QPS, latency budgets (p95/p99), and storage math before jumping into boxes.");
      suggestions.push(`Revisit ${company.roles[0]?.focusTopics?.[0] || "sharding & caching"} and rehearse defending your architecture at 100x load.`);
    }
  } else if (panelist.id === "elena_ml") {
    if (isStudent) {
      if (subScores.conceptCoverage >= 58) strengths.push("Explained foundational concepts clearly in your own words without relying on buzzwords.");
      else critiques.push("Practice walking through a simple example out loud before coding.");
      suggestions.push("Pick one language you know well and solve 2–3 easy logic problems every week explaining your thought process aloud.");
    } else {
      if (subScores.conceptCoverage >= 72) strengths.push("Hit expected technical concepts accurately using first-principles framing.");
      else critiques.push("Missed several core concepts interviewers listen for — answers leaned high-level instead of mechanistic.");
      if (summary.nlp.fillerCount >= 5) critiques.push(`Frequent filler words (${summary.nlp.fillerCount} total) softened the sharpness of technical explanations.`);
      suggestions.push("Practice explaining complex trade-offs in 3 crisp layers: intuition → exact mechanism → failure case.");
    }
  } else if (panelist.id === "marcus_em") {
    if (isStudent) {
      if (subScores.resumeGrounding >= 62) strengths.push("Shared genuine hands-on ownership of your college projects and learning journey.");
      else critiques.push("Give slightly richer stories about what YOU built and the bugs you solved.");
      suggestions.push("Keep a short note of every cool bug you fix in college — those become great interview stories!");
    } else {
      if (subScores.resumeGrounding >= 72) strengths.push("Connected resume claims directly to real implementation details and personal ownership.");
      else critiques.push("Hard to separate your personal execution from the team's — clarify 'I owned X' vs 'we did Y'.");
      if (summary.nlp.avgWordCount < 40) critiques.push("Answers were overly terse; engineering managers look for end-to-end story depth.");
      suggestions.push("For each resume project, prepare a 90-second story: baseline → hardest bug/decision → measured impact.");
    }
  } else if (panelist.id === "priya_hr") {
    if (summary.cv.eyeContact >= 72 && summary.audio.overallTone >= 72) strengths.push("Warm, engaged camera presence and expressive vocal tone that built rapport immediately.");
    else critiques.push(`Presence felt slightly guarded (Eye Contact ${summary.cv.eyeContact}%, Vocal Tone ${summary.audio.overallTone}%).`);
    if (summary.cv.lookAwayRate > 0.28) suggestions.push("Place a sticky cue right below your webcam lens to maintain natural eye contact.");
    suggestions.push(isStudent ? "Keep showing genuine curiosity — enthusiasm and honesty stand out early in your career." : `Tie your personal story directly to ${company.name}'s values (${company.cultureValues.slice(0, 2).join(", ")}).`);
  } else if (panelist.id === "claire_bar") {
    if (subScores.starStructure >= 74) strengths.push("Disciplined STAR storytelling with clear accountability and outcomes.");
    else critiques.push("Behavioral stories drifted without a crisp Situation → Action → Result arc.");
    if (summary.nlp.hedgingCount >= 3) critiques.push(`Detected ${summary.nlp.hedgingCount} hedging phrases — sound decisive when describing verified outcomes.`);
    suggestions.push("Trim backstories by 30% and double the time spent on YOUR decision logic and what changed afterward.");
  } else {
    if (subScores.confidence >= 74) strengths.push("Projected poised, confident communication with stakeholders.");
    else critiques.push("Presence dipped slightly under ambiguity — open answers with a crisp headline summary first.");
    suggestions.push("Use the 'Answer First' habit: state your main point in sentence one, then back it with a quick example.");
  }

  // Add resume-specific note if available (skip intimidating enterprise gaps for FY beginners)
  if (!isStudent && parsedResume && parsedResume.roleMatch && parsedResume.roleMatch.missing.length > 0 && (panelist.id === "david_partner" || panelist.id === "arjun_arch")) {
    suggestions.push(`Bridge your resume gap in "${parsedResume.roleMatch.missing.slice(0, 2).join(", ")}" with a quick mini-project or architecture writeup.`);
  }

  const sampleQuote = relevantTurns.find((t) => t.answer && t.answer.length > 25)?.answer.slice(0, 125) || "";

  return {
    panelist,
    score: finalScore,
    verdict,
    isHirePlus: verdict === "Strong Hire" || verdict === "Hire",
    isStrongNoVeto: verdict === "No Hire" && panelist.vetoPower,
    subScores,
    strengths: strengths.length ? strengths : ["Showed steady engagement and willingness to tackle structured prompts."],
    critiques: critiques.length ? critiques : ["Minor polish opportunity: tighten pacing and quantify one additional result per answer."],
    suggestions: suggestions.slice(0, 3),
    sampleQuote: sampleQuote ? `${sampleQuote}${sampleQuote.length >= 125 ? "..." : ""}` : ""
  };
}

export function conveneHiringCommittee({ company, role, aptitudeResult, votes, mlpOutput, summary }) {
  const hireCount = votes.filter((v) => v.verdict === "Strong Hire" || v.verdict === "Hire").length;
  const leanHireCount = votes.filter((v) => v.verdict === "Lean Hire").length;
  const vetoTriggered = votes.some((v) => v.isStrongNoVeto);
  const weightedAvg = Math.round(
    votes.reduce((s, v) => s + v.score * v.panelist.weight, 0) /
    votes.reduce((s, v) => s + v.panelist.weight, 0)
  );

  const aptitudePassed = aptitudeResult ? aptitudeResult.score >= company.aptitudeCutoff : true;
  const quorumMet = hireCount >= company.hireQuorum;
  const strongHireCount = votes.filter((v) => v.verdict === "Strong Hire").length;

  let decision = "NO HIRE";
  let badgeClass = "verdict-no";
  let headline = "Committee Vote: Do Not Advance";
  let rationale = "";

  if (!vetoTriggered && aptitudePassed && quorumMet && strongHireCount >= 2 && weightedAvg >= 80) {
    decision = "STRONG HIRE — OFFER";
    badgeClass = "verdict-strong";
    headline = `Unanimous / High-Bar Offer from ${company.name}`;
    rationale = `${hireCount}/6 interviewers voted Hire or Strong Hire (exceeding the ${company.hireQuorum}/6 quorum), Aptitude cleared the ${company.aptitudeCutoff}% cutoff, and zero vetoes were raised.`;
  } else if (!vetoTriggered && aptitudePassed && quorumMet) {
    decision = "HIRE — OFFER";
    badgeClass = "verdict-hire";
    headline = `Hiring Committee Approved Offer — ${role.title}`;
    rationale = `Reached ${hireCount}/6 Hire+ votes (meeting ${company.name}'s ${company.hireQuorum}/6 quorum) with weighted score ${weightedAvg}/100 and no bar-raiser veto.`;
  } else if (!vetoTriggered && (hireCount + leanHireCount >= company.hireQuorum) && weightedAvg >= 64) {
    decision = "WAITLIST / HOLD";
    badgeClass = "verdict-hold";
    headline = "Split Committee — Additional Calibration Round Recommended";
    rationale = !aptitudePassed
      ? `Panel showed promise (${hireCount} Hire+, ${leanHireCount} Lean Hire), but Quantitative Aptitude (${aptitudeResult.score}%) fell below ${company.name}'s ${company.aptitudeCutoff}% cutoff.`
      : `Collected ${hireCount}/6 firm Hire+ votes and ${leanHireCount} Lean Hire votes — short of the ${company.hireQuorum}/6 quorum. One follow-up deep-dive round could flip the decision.`;
  } else {
    decision = "NO HIRE";
    badgeClass = "verdict-no";
    headline = `Not Selected at ${company.name} (This Loop)`;
    rationale = vetoTriggered
      ? `A senior veto holder (Staff Architect or Bar Raiser) cast a No Hire verdict, blocking advancement despite ${hireCount}/6 Hire+ votes.`
      : !aptitudePassed
        ? `Quantitative Aptitude score (${aptitudeResult.score}%) missed the ${company.aptitudeCutoff}% bar, paired with ${hireCount}/6 Hire+ panel votes.`
        : `Received ${hireCount}/6 Hire+ votes (quorum requires ${company.hireQuorum}/6). Focus on the top detractors in the SHAP breakdown below.`;
  }

  // Calibrated level recommendation
  let levelCall = role.level;
  if (decision.startsWith("STRONG HIRE")) levelCall = `${role.level} (Top-of-Band / Potential Uplevel)`;
  else if (decision === "WAITLIST / HOLD") levelCall = `${role.level} (Borderline — Needs Evidence Depth)`;
  else if (decision === "NO HIRE") levelCall = "Re-apply in 6 months after targeted prep";

  return {
    decision,
    badgeClass,
    headline,
    rationale,
    levelCall,
    weightedAvg,
    hireCount,
    leanHireCount,
    noHireCount: votes.length - hireCount - leanHireCount,
    vetoTriggered,
    aptitudePassed,
    quorumRequired: company.hireQuorum,
    mlpHireProbability: Math.round(
      ((mlpOutput.probs.find((p) => p.label === "Hire")?.prob || 0) +
       (mlpOutput.probs.find((p) => p.label === "Strong Hire")?.prob || 0))
    )
  };
}
