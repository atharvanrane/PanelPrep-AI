// PanelPrep AI — NLP Evaluation, STAR Classifier, Filler/Hedging Analyzer & Adaptive Follow-ups

const FILLER_PATTERNS = [
  "um", "uh", "erm", "like", "you know", "basically", "actually",
  "literally", "sort of", "kind of", "i mean", "right?", "honestly"
];

const HEDGING_WORDS = [
  "maybe", "probably", "perhaps", "i guess", "i think maybe", "not sure",
  "might be", "somewhat", "just tried", "kinda", "sorta", "hopefully"
];

const POWER_VERBS = [
  "architected", "designed", "implemented", "reduced", "increased", "optimized",
  "eliminated", "scaled", "resolved", "instrumented", "measured", "owned",
  "automated", "shipped", "migrated", "quantized", "benchmarked", "led",
  "prioritized", "negotiated", "validated", "mitigated", "refactored"
];

const STAR_MARKERS = {
  situation: ["when i was", "at my", "our team", "we faced", "situation", "context", "previously", "project", "during", "production", "while working", "last year"],
  task: ["goal", "needed to", "responsible", "my role", "objective", "challenge", "task", "had to", "required", "deadline", "target"],
  action: ["i built", "i designed", "i led", "i implemented", "i analyzed", "i proposed", "i created", "i fixed", "i measured", "i wrote", "i debugged", "step", "decided", "introduced", "switched", "added"],
  result: ["result", "reduced", "increased", "improved", "saved", "dropped", "cut", "achieved", "impact", "outcome", "percent", "%", "ms", "latency", "revenue", "reliability", "uptime", "zero"]
};

export function analyzeResponseNLP(answerText, question, parsedResume, roundType = "technical") {
  const raw = (answerText || "").trim();
  const lower = raw.toLowerCase();
  const words = raw.match(/[a-zA-Z0-9'+%$.-]+/g) || [];
  const wordCount = words.length;
  const sentences = raw.split(/[.!?]+/).map((s) => s.trim()).filter((s) => s.length > 2);

  if (wordCount === 0) {
    return {
      wordCount: 0,
      sentenceCount: 0,
      uniqueRatio: 0,
      fillerCount: 0,
      fillersFound: [],
      hedgingCount: 0,
      hedgesFound: [],
      powerVerbs: [],
      ownershipRatio: 0.5,
      conceptCoverage: 0,
      matchedConcepts: [],
      missingConcepts: question?.concepts?.slice(0, 5) || [],
      quantCount: 0,
      quantMatches: [],
      star: { situation: false, task: false, action: false, result: false, score: 0 },
      clarityScore: 20,
      confidenceLexicon: 25,
      knowledgeScore: 15,
      resumeGrounding: 15,
      annotatedHtml: '<span class="muted">No answer captured.</span>'
    };
  }

  // Unique vocabulary ratio (lexical diversity)
  const lowerWords = words.map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, "")).filter(Boolean);
  const uniqueRatio = lowerWords.length ? new Set(lowerWords).size / lowerWords.length : 0;

  // Fillers
  let fillerCount = 0;
  const fillersFound = [];
  for (const f of FILLER_PATTERNS) {
    const escaped = f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const matches = lower.match(new RegExp(`\\b${escaped}\\b`, "g"));
    if (matches) {
      fillerCount += matches.length;
      fillersFound.push({ word: f, count: matches.length });
    }
  }
  const fillerDensity = fillerCount / Math.max(1, wordCount);

  // Hedging
  let hedgingCount = 0;
  const hedgesFound = [];
  for (const h of HEDGING_WORDS) {
    const escaped = h.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const matches = lower.match(new RegExp(`\\b${escaped}\\b`, "g"));
    if (matches) {
      hedgingCount += matches.length;
      hedgesFound.push(h);
    }
  }

  // Power verbs
  const powerVerbs = POWER_VERBS.filter((v) => new RegExp(`\\b${v}\\b`, "i").test(lower));

  // First-person ownership vs vague "we"
  const iCount = (lower.match(/\b(i|my|me)\b/g) || []).length;
  const weCount = (lower.match(/\b(we|our|us)\b/g) || []).length;
  const ownershipRatio = iCount + weCount > 0 ? iCount / (iCount + weCount) : 0.45;

  // Quantitative evidence (%, ms, $, x, numbers with units)
  const quantMatches = raw.match(/(?:\$[\d.,]+[kKmMbB]?|\d+(?:\.\d+)?%|\d+(?:\.\d+)?\s*(?:ms|s|sec|min|hr|x|MB|GB|TB|TPS|QPS|rps|users|requests|nodes|k|M|million|billion)\b)/gi) || [];
  const quantCount = quantMatches.length;

  // Concept coverage vs question rubric
  const expected = (question && question.concepts) || [];
  const matchedConcepts = expected.filter((c) => {
    const escaped = c.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(escaped, "i").test(lower) || fuzzyStemMatch(lower, c.toLowerCase());
  });
  const missingConcepts = expected.filter((c) => !matchedConcepts.includes(c));
  const rawCoverage = expected.length ? matchedConcepts.length / Math.min(expected.length, 8) : 0.55;
  const conceptCoverage = Math.round(Math.min(100, rawCoverage * 100));

  // Resume grounding score
  const resumeSkills = (parsedResume && parsedResume.skills) || [];
  const citedSkills = resumeSkills.filter((s) => lower.includes(s.toLowerCase()));
  const citedProject = parsedResume?.projects?.some((p) => lower.includes(p.title.toLowerCase().split(" ")[0]));
  const resumeGrounding = Math.round(
    Math.min(100, 42 + citedSkills.length * 14 + (citedProject ? 22 : 0) + (ownershipRatio > 0.45 ? 10 : 0))
  );

  // STAR structure classification
  const star = {
    situation: STAR_MARKERS.situation.some((m) => lower.includes(m)),
    task: STAR_MARKERS.task.some((m) => lower.includes(m)),
    action: STAR_MARKERS.action.some((m) => lower.includes(m)) || powerVerbs.length >= 2,
    result: STAR_MARKERS.result.some((m) => lower.includes(m)) || quantCount >= 1
  };
  const starHits = [star.situation, star.task, star.action, star.result].filter(Boolean).length;
  star.score = Math.round(starHits * 22 + (quantCount >= 1 ? 12 : 0));

  // Length adequacy
  const idealMin = roundType === "technical" ? 45 : 55;
  const lengthScore =
    wordCount < 15 ? 24 :
    wordCount < idealMin ? 48 + (wordCount / idealMin) * 32 :
    wordCount <= 260 ? 92 :
    Math.max(66, 92 - (wordCount - 260) * 0.12);

  // Clarity score
  const avgSentLen = sentences.length ? wordCount / sentences.length : wordCount;
  const sentBalance = avgSentLen >= 10 && avgSentLen <= 28 ? 92 : avgSentLen < 10 ? 74 : Math.max(58, 92 - (avgSentLen - 28) * 1.6);
  const clarityScore = Math.round(
    Math.max(25, Math.min(98, sentBalance * 0.45 + lengthScore * 0.35 + (1 - Math.min(0.18, fillerDensity) * 4.5) * 20))
  );

  // Confidence lexicon
  const confidenceLexicon = Math.round(
    Math.max(
      25,
      Math.min(
        98,
        66 + powerVerbs.length * 6 + ownershipRatio * 18 - hedgingCount * 8 - fillerCount * 2.5
      )
    )
  );

  // Technical / Domain Knowledge score
  const depthBonus = Math.min(20, quantCount * 5 + (raw.includes("trade-off") || raw.includes("tradeoff") ? 8 : 0) + (raw.includes("because") ? 4 : 0));
  const knowledgeScore = Math.round(
    Math.max(
      20,
      Math.min(98, conceptCoverage * 0.62 + lengthScore * 0.2 + depthBonus * 0.9)
    )
  );

  // Inline highlighted transcript for report replay
  const annotatedHtml = buildAnnotatedTranscript(raw, matchedConcepts, fillersFound.map((f) => f.word), hedgesFound);

  return {
    wordCount,
    sentenceCount: sentences.length,
    uniqueRatio: Number(uniqueRatio.toFixed(2)),
    fillerCount,
    fillersFound,
    fillerDensity: Number(fillerDensity.toFixed(3)),
    hedgingCount,
    hedgesFound,
    powerVerbs,
    ownershipRatio: Number(ownershipRatio.toFixed(2)),
    conceptCoverage,
    matchedConcepts,
    missingConcepts: missingConcepts.slice(0, 6),
    quantCount,
    quantMatches,
    star,
    clarityScore,
    confidenceLexicon,
    knowledgeScore,
    resumeGrounding,
    lengthScore: Math.round(lengthScore),
    annotatedHtml
  };
}

function fuzzyStemMatch(textLower, concept) {
  const stem = concept.split(" ")[0];
  if (stem.length < 5) return false;
  return textLower.includes(stem.slice(0, Math.min(stem.length - 1, 6)));
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

function buildAnnotatedTranscript(raw, matchedConcepts, fillers, hedges) {
  let html = escapeHtml(raw);

  // Highlight strong matched concepts (green)
  for (const c of matchedConcepts.slice(0, 12)) {
    const escaped = c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    html = html.replace(new RegExp(`\\b(${escaped})\\b`, "gi"), '<mark class="hl-good">$1</mark>');
  }
  // Highlight hedging (amber)
  for (const h of hedges.slice(0, 8)) {
    const escaped = h.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    html = html.replace(new RegExp(`\\b(${escaped})\\b`, "gi"), '<mark class="hl-warn">$1</mark>');
  }
  // Highlight filler words (rose)
  for (const f of fillers.slice(0, 10)) {
    const escaped = f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    html = html.replace(new RegExp(`\\b(${escaped})\\b`, "gi"), '<mark class="hl-bad">$1</mark>');
  }
  return html;
}

export function generateAdaptiveFollowUp(nlpResult, panelist, roundType) {
  if (!nlpResult || nlpResult.wordCount < 28) {
    return `That was quite brief — can you walk me through a concrete example, the trade-offs you weighed, and a measurable outcome?`;
  }
  if (nlpResult.quantCount === 0 && roundType === "technical") {
    return `Good framing. Quick follow-up: what exact metric or latency number proved that worked — and what happens if load jumps 10x?`;
  }
  if (nlpResult.missingConcepts && nlpResult.missingConcepts.length > 0 && nlpResult.conceptCoverage < 55) {
    const missed = nlpResult.missingConcepts[0];
    return `Interesting angle. How would you factor in "${missed}" here, especially under edge-case failures?`;
  }
  if (!nlpResult.star.result && roundType === "hr") {
    return `I appreciate the context — what was the concrete final result, and what would you do differently next time?`;
  }
  return `Solid point — that gives me a clear picture of how you approach it.`;
}

// Natural, stateful, multi-agent conversational turn generator (works 100% locally offline)
// Common tech/student concepts extracted directly from what the USER actually spoke
const GENERAL_TOPIC_TERMS = [
  "python", "java", "javascript", "typescript", "c++", "html", "css", "sql", "react",
  "node", "express", "mongodb", "postgresql", "mysql", "firebase", "redis", "kafka",
  "docker", "kubernetes", "aws", "git", "github", "api", "rest", "graphql", "websocket",
  "array", "arrays", "list", "lists", "loop", "loops", "function", "functions", "pointer",
  "pointers", "recursion", "binary search", "linear search", "hash", "hashmap", "dictionary",
  "stack", "queue", "tree", "graph", "sorting", "database", "table", "login", "password",
  "authentication", "frontend", "backend", "server", "website", "webpage", "app", "mobile",
  "android", "calculator", "portfolio", "tracker", "attendance", "chatbot", "machine learning",
  "deep learning", "ai", "model", "dataset", "training", "overfitting", "transformer",
  "rag", "llm", "hackathon", "club", "college", "exam", "assignment", "professor",
  "teacher", "friend", "friends", "teammate", "teammates", "teamwork", "bug", "error",
  "crash", "debugging", "print", "testing", "google", "youtube", "documentation", "notes",
  "practice", "consistency", "time management", "balance", "internship", "deadline",
  "cache", "caching", "latency", "scale", "load balancer", "index", "pagination"
];

function extractSpokenTopics(lowerText) {
  const hits = [];
  for (const term of GENERAL_TOPIC_TERMS) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`\\b${escaped}\\b`, "i").test(lowerText)) {
      hits.push(term);
    }
  }
  return Array.from(new Set(hits)).slice(0, 6);
}

// Genuine local answer-comprehension classifier
export function comprehendUserAnswer(rawText, nlpResult) {
  const lower = (rawText || "").toLowerCase().trim();
  const spokenTopics = extractSpokenTopics(lower);
  const mentionsBeginnerLevel = /\b(first[\s-]?year|1st[\s-]?year|fy\b|f\.y\.|freshman|i'?m a student|college student|still learning|just started|beginner|no experience|haven'?t worked|never worked in production|don'?t have experience|second[\s-]?year|2nd[\s-]?year|sy\b|sophomore)\b/i.test(lower);
  const saysDontKnow = /\b(don'?t know|do not know|no idea|not sure|haven'?t learned|haven'?t studied|never used|never heard|don'?t remember|can'?t recall|blanking|too hard|too advanced|too technical|don'?t understand)\b/i.test(lower);
  const asksQuestionBack = /\?\s*$/.test(rawText.trim()) || /\b(what about you|what does your team|how does .* work here|can you tell me|is this role|what should i learn|should i focus)\b/i.test(lower);
  const mentionsPersonalProject = /\b(i built|i made|i created|my project|mini project|college project|capstone|hackathon|portfolio|website|app)\b/i.test(lower);
  const mentionsTeamOrConflict = /\b(teammate|group|club|friend|partner|manager|senior|disagreed|argument|conflict|helped|together)\b/i.test(lower);
  const mentionsApproach = /\b(first|then|because|so i|finally|step|reason|instead|prefer|compare|check|split|break)\b/i.test(lower);

  // Extract a clean short snippet from user's own phrasing for natural paraphrasing
  const words = rawText.trim().split(/\s+/);
  const cleanFirstClause = words.length <= 10
    ? rawText.replace(/[.!?]+$/, "")
    : rawText.split(/[,.;!?]/)[0].trim();

  return {
    spokenTopics,
    mentionsBeginnerLevel,
    saysDontKnow,
    asksQuestionBack,
    mentionsPersonalProject,
    mentionsTeamOrConflict,
    mentionsApproach,
    cleanFirstClause: cleanFirstClause.length >= 6 && cleanFirstClause.length <= 65 ? cleanFirstClause : "",
    isOnTopic: (nlpResult?.matchedConcepts?.length || 0) > 0 || spokenTopics.length > 0 || mentionsApproach || mentionsPersonalProject || mentionsTeamOrConflict
  };
}

export function generateConversationalTurn({
  candidateText,
  candidateFirstName,
  company,
  role,
  roundType,
  panelists,
  lastSpeaker,
  turnCount,
  maxTurns,
  topicQueue,
  topicIdx,
  usedFollowUpForTopic,
  parsedResume,
  nlpResult,
  experienceLevel = "mid"
}) {
  const text = (candidateText || "").trim();
  const lower = text.toLowerCase();
  const name = candidateFirstName || "there";
  const comp = comprehendUserAnswer(text, nlpResult);
  const isStudent = experienceLevel === "student_junior" || experienceLevel === "fresher_intern";
  const currentTopic = topicQueue[Math.min(topicIdx, topicQueue.length - 1)] || null;

  // 1. Mid-interview self-reported level change (e.g. "I'm a FY college student!")
  if (comp.mentionsBeginnerLevel && experienceLevel !== "student_junior") {
    const warmPanelist = panelists.find((p) => p.id === "marcus_em" || p.id === "priya_hr") || lastSpeaker;
    const starter = roundType === "technical"
      ? `Tell me about the programming language or mini-project you've enjoyed most in class so far — what does it do, and what's one thing you learned while building it?`
      : `What sparked your curiosity about tech, and what's something cool you hope to build during college?`;
    return {
      speaker: warmPanelist,
      emotion: "approving",
      reply: `Oh, thank you for telling us that, ${name} — that's super helpful! Let's dial it right down to your level; nobody expects senior production experience from a student. ${starter}`,
      nextTopicIdx: 0,
      isFollowUp: false,
      advanceTopic: false,
      done: false,
      countAsAnswer: false,
      recalibrateLevel: "student_junior"
    };
  }

  // 2. Natural repeat / clarify / thinking / greeting turns
  const asksRepeat = /\b(repeat|say that again|didn'?t catch|pardon|come again|sorry what)\b/.test(lower) && nlpResult.wordCount < 18;
  const asksClarify = /\b(can you clarify|what do you mean|could you explain|should i focus on|do you mean|which aspect)\b/.test(lower) && nlpResult.wordCount < 26;
  const asksToThink = /\b(give me a second|let me think|one moment|hmm|good question)\b/.test(lower) && nlpResult.wordCount < 14;
  const pureGreeting = /^(hi|hello|hey|good morning|good afternoon|good evening|yes|yeah|sure|ready|i'?m ready|sounds good|let'?s start|thank you|thanks)\b/.test(lower) && nlpResult.wordCount < 14;

  if (asksRepeat && currentTopic) {
    return {
      speaker: lastSpeaker,
      emotion: "approving",
      reply: `Of course, ${name} — let me rephrase that clearly. ${currentTopic.prompt}`,
      nextTopicIdx: topicIdx,
      isFollowUp: true,
      advanceTopic: false,
      done: false,
      countAsAnswer: false
    };
  }

  if (asksClarify) {
    const focus = isStudent
      ? `No need to overthink it! Just explain it in plain, everyday words using any class assignment, mini-project, or example you know.`
      : roundType === "technical"
        ? `Focus on your concrete design choices, failure handling, and the trade-offs you'd make at ${company.name}.`
        : `Feel free to pick one real story — what happened, what YOU personally decided, and how it turned out.`;
    return {
      speaker: lastSpeaker,
      emotion: "approving",
      reply: `Totally fair question! ${focus} Go ahead whenever you're ready.`,
      nextTopicIdx: topicIdx,
      isFollowUp: true,
      advanceTopic: false,
      done: false,
      countAsAnswer: false
    };
  }

  if (asksToThink) {
    return {
      speaker: lastSpeaker,
      emotion: "listening",
      reply: `Take your time, ${name} — no rush at all. Talk us through your thought process when you're ready.`,
      nextTopicIdx: topicIdx,
      isFollowUp: true,
      advanceTopic: false,
      done: false,
      countAsAnswer: false
    };
  }

  if (pureGreeting && turnCount === 0 && currentTopic) {
    return {
      speaker: lastSpeaker,
      emotion: "approving",
      reply: `Awesome, glad you're ready! Let's jump right in. ${currentTopic.prompt}`,
      nextTopicIdx: topicIdx,
      isFollowUp: false,
      advanceTopic: false,
      done: false,
      countAsAnswer: false
    };
  }

  // 3. Honest "I don't know / haven't learned that yet" — respond warmly & pivot cleanly!
  if (comp.saysDontKnow) {
    const nextIdx = Math.min(topicIdx + 1, topicQueue.length - 1);
    const nextTopic = topicQueue[nextIdx];
    const pivotSpeaker = panelists.find((p) => p.id !== lastSpeaker.id) || lastSpeaker;
    const hintText = comp.spokenTopics.length > 0
      ? `I really appreciate your honesty about ${comp.spokenTopics[0]} — saying "I don't know yet" is way better than guessing.`
      : `Totally okay, ${name} — I really respect the honesty instead of bluffing.`;

    if (nextTopic && nextIdx !== topicIdx && turnCount + 1 < maxTurns) {
      return {
        speaker: pivotSpeaker,
        emotion: "approving",
        reply: `${hintText} Let's switch to something more in your wheelhouse: ${nextTopic.prompt}`,
        nextTopicIdx: nextIdx,
        isFollowUp: false,
        advanceTopic: true,
        done: false,
        countAsAnswer: true
      };
    }
    return {
      speaker: lastSpeaker,
      emotion: "approving",
      reply: `${hintText} Take a guess from plain common sense — how would you *start* figuring it out if you saw this problem for the first time?`,
      nextTopicIdx: topicIdx,
      isFollowUp: true,
      advanceTopic: false,
      done: false,
      countAsAnswer: true
    };
  }

  // 4. Candidate asked a question back to the panel — answer it like a human!
  if (comp.asksQuestionBack && nlpResult.wordCount < 35) {
    const answerBack = /learn|focus|prepare|skill/i.test(lower)
      ? `Great question — focus on core problem-solving fundamentals, writing clean code you can explain line by line, and building small projects you genuinely care about.`
      : /team|stack|use|company/i.test(lower)
        ? `At ${company.name}, the team cares less about memorizing specific tools and way more about clear thinking, curiosity, and working well with others.`
        : `Good question — we're mainly trying to understand how you think through problems step by step, not test trivia.`;
    return {
      speaker: lastSpeaker,
      emotion: "approving",
      reply: `${answerBack} Coming back to our chat though — what's your own take on it?`,
      nextTopicIdx: topicIdx,
      isFollowUp: true,
      advanceTopic: false,
      done: false,
      countAsAnswer: false
    };
  }

  // 5. Natural wrap-up check
  if (turnCount + 1 >= maxTurns || (topicIdx >= topicQueue.length - 1 && usedFollowUpForTopic)) {
    const closer = panelists[panelists.length - 1] || lastSpeaker;
    const ack = buildGroundedAck(text, comp, nlpResult, name, isStudent);
    const nextHint = roundType === "technical"
      ? `That wraps up our technical chat — really enjoyed hearing your perspective, ${name}! Next up is the HR & Culture conversation.`
      : `That concludes our interview loop, ${name}! Thanks for such an honest, real conversation — our hiring committee is ready to share our collective vote and feedback.`;
    return {
      speaker: closer,
      emotion: "approving",
      reply: `${ack} ${nextHint}`,
      nextTopicIdx: topicIdx + 1,
      isFollowUp: false,
      advanceTopic: true,
      done: true,
      countAsAnswer: true
    };
  }

  // 6. Grounded acknowledgment that ACTUALLY echoes what the candidate said!
  const ack = buildGroundedAck(text, comp, nlpResult, name, isStudent);

  // 7. Decide: follow-up on THEIR actual words vs hand off to next panelist/topic
  const minComfortWords = isStudent ? 20 : 36;
  const shouldProbeDeeper =
    !usedFollowUpForTopic &&
    (nlpResult.wordCount < minComfortWords || (nlpResult.conceptCoverage < 50 && !isStudent) || (comp.mentionsPersonalProject && nlpResult.wordCount < 55));

  if (shouldProbeDeeper) {
    const otherPanelist = panelists.find((p) => p.id !== lastSpeaker.id) || lastSpeaker;
    const jumpIn = comp.spokenTopics.length > 0 && panelists.length > 1 && turnCount % 2 === 1;
    const speaker = jumpIn ? otherPanelist : lastSpeaker;
    const prefix = jumpIn ? `Ooh, jumping in on what you just said about ${comp.spokenTopics[0]} — ` : `${ack} `;

    let probe = "";
    if (comp.mentionsPersonalProject) {
      probe = isStudent
        ? `what was the hardest part or bug you ran into while building that, and how did you figure it out?`
        : `what design choice are you most proud of in that project, and what would you change if you rebuilt it?`;
    } else if (comp.spokenTopics.length >= 1) {
      const t = comp.spokenTopics[0];
      probe = isStudent
        ? `can you give me a quick real example of how you used ${t} — even something small from class or practice?`
        : `how did ${t} behave when inputs grew or something unexpected went wrong?`;
    } else if (comp.mentionsTeamOrConflict) {
      probe = `how did the other person react, and what did you take away from working through that together?`;
    } else if (nlpResult.wordCount < 16) {
      probe = isStudent
        ? `could you say a bit more in your own words — even a rough example helps us understand how you think!`
        : `could you walk through a concrete example so we can see how you actually applied that?`;
    } else if (!isStudent && nlpResult.quantCount === 0 && roundType === "technical") {
      probe = `roughly what measurable impact or scale did that involve — latency, users, or errors saved?`;
    } else if (roundType === "hr" && !nlpResult.star.result) {
      probe = `and how did things actually turn out in the end?`;
    } else {
      probe = `what made you choose that approach over other options you considered?`;
    }

    return {
      speaker,
      emotion: comp.isOnTopic ? "approving" : "thinking",
      reply: `${prefix}${probe}`,
      nextTopicIdx: topicIdx,
      isFollowUp: true,
      advanceTopic: false,
      done: false,
      countAsAnswer: true
    };
  }

  // 8. Smooth panelist-to-panelist handoff to the NEXT topic
  const nextIdx = Math.min(topicIdx + 1, topicQueue.length - 1);
  const nextTopic = topicQueue[nextIdx];
  const nextSpeaker =
    panelists.find((p) => p.id === nextTopic?.panelistId) ||
    panelists.find((p) => p.id !== lastSpeaker.id) ||
    lastSpeaker;

  const firstNext = nextSpeaker.name.split(" ")[0];
  const handoff = nextSpeaker.id !== lastSpeaker.id
    ? `${ack} Let me pass it to ${firstNext} for the next question.`
    : `${ack} Let's move to something slightly different.`;

  return {
    speaker: nextSpeaker,
    emotion: "speaking",
    reply: `${handoff} ${nextTopic.prompt}`,
    nextTopicIdx: nextIdx,
    isFollowUp: false,
    advanceTopic: true,
    done: false,
    countAsAnswer: true
  };
}

function buildGroundedAck(rawText, comp, nlp, firstName, isStudent) {
  const quant = (nlp.quantMatches && nlp.quantMatches[0]) || null;
  const userTopic = comp.spokenTopics[0] || (nlp.matchedConcepts && nlp.matchedConcepts[0]) || null;
  const userTopic2 = comp.spokenTopics[1] || null;

  if (quant && userTopic) {
    return `Nice — mentioning ${userTopic} with ${quant} is really specific, ${firstName}.`;
  }
  if (userTopic && userTopic2) {
    return `Got it — linking ${userTopic} and ${userTopic2} makes total sense.`;
  }
  if (userTopic) {
    return isStudent
      ? `Cool, I like that you brought up ${userTopic}!`
      : `Good point on ${userTopic}, ${firstName}.`;
  }
  if (comp.mentionsPersonalProject) {
    return `That sounds like a really solid hands-on project, ${firstName}.`;
  }
  if (comp.mentionsTeamOrConflict) {
    return `I appreciate how you thought about the people side of that situation.`;
  }
  if (nlp.wordCount >= 45) {
    return `Thanks for walking through that clearly, ${firstName}.`;
  }
  if (comp.cleanFirstClause && comp.cleanFirstClause.split(" ").length <= 8) {
    return `Right, hearing "${comp.cleanFirstClause}" gives good context.`;
  }
  return isStudent
    ? `Nice, thanks for sharing that honestly, ${firstName}.`
    : `Okay, I hear where you're coming from.`;
}

export function generateInstantCoachTip(nlpResult, audioSummary, cvSummary, experienceLevel = "mid") {
  const isBeginner = experienceLevel === "student_junior" || experienceLevel === "fresher_intern";
  const tips = [];
  if (nlpResult.fillerCount >= 3) tips.push(`Watch filler words (${nlpResult.fillerCount} detected: ${nlpResult.fillersFound.slice(0, 2).map((f) => `"${f.word}"`).join(", ")}).`);
  if (nlpResult.hedgingCount >= 2) tips.push(`Replace hedging phrases like "${nlpResult.hedgesFound[0]}" with clear, direct statements.`);
  if (!isBeginner && nlpResult.quantCount === 0) tips.push(`Add 1–2 concrete numbers (%, ms, $, scale) to boost credibility.`);
  if (isBeginner && nlpResult.wordCount < 18) tips.push(`Add one quick example or story from class/projects so the panel sees how you think.`);
  if (audioSummary && audioSummary.wpm > 175) tips.push(`Pace was fast (${audioSummary.wpm} WPM) — pause briefly between key ideas.`);
  if (cvSummary && cvSummary.eyeContact < 58) tips.push(`Keep eyes closer to the webcam lens when finishing sentences.`);
  if (tips.length === 0) tips.push(`Clear, genuine answer! Natural delivery and good pacing.`);
  return tips.slice(0, 2).join(" ");
}
