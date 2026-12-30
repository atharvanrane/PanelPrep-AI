// PanelPrep AI — Client-Side Resume Parser & Role Match Engine

export const EXPERIENCE_LEVELS = {
  student_junior: {
    id: "student_junior",
    label: "FY / SY College Student (Beginner)",
    shortLabel: "FY / SY Student",
    minWords: 22,
    aptitudeDiffs: ["Easy", "Medium"],
    barOffset: 10,
    expectMetrics: false,
    tone: "Encouraging, foundational, focused on logic & curiosity — no senior system design expectations."
  },
  fresher_intern: {
    id: "fresher_intern",
    label: "Final Year / Fresher / Intern",
    shortLabel: "Fresher / Intern",
    minWords: 32,
    aptitudeDiffs: ["Easy", "Medium"],
    barOffset: 5,
    expectMetrics: false,
    tone: "Focuses on CS fundamentals, personal/academic projects, teamwork, and learning agility."
  },
  junior: {
    id: "junior",
    label: "Junior Engineer (1–2 yrs)",
    shortLabel: "Junior (1–2 yrs)",
    minWords: 38,
    aptitudeDiffs: ["Easy", "Medium", "Hard"],
    barOffset: 2,
    expectMetrics: true,
    tone: "Practical coding, debugging, APIs, databases, and collaboration."
  },
  mid: {
    id: "mid",
    label: "Mid-Level / SDE-II (2–4 yrs)",
    shortLabel: "Mid-Level",
    minWords: 45,
    aptitudeDiffs: ["Medium", "Hard"],
    barOffset: 0,
    expectMetrics: true,
    tone: "End-to-end ownership, trade-offs, performance, and measurable production impact."
  },
  senior: {
    id: "senior",
    label: "Senior / Lead / Staff (5+ yrs)",
    shortLabel: "Senior / Lead",
    minWords: 50,
    aptitudeDiffs: ["Medium", "Hard"],
    barOffset: -4,
    expectMetrics: true,
    tone: "High-bar architecture, scale/reliability invariants, leadership, and org-level trade-offs."
  }
};

const SKILL_TAXONOMY = {
  languages: [
    "python", "javascript", "typescript", "java", "c++", "c#", "go", "golang",
    "rust", "sql", "bash", "html", "css", "kotlin", "swift", "scala", "r", "c"
  ],
  frontend: [
    "react", "next.js", "vue", "angular", "react native", "redux", "state management",
    "websockets", "canvas", "webgl", "three.js", "glsl", "shaders", "accessibility",
    "wcag", "tailwind", "figma", "webassembly", "performance", "css"
  ],
  backend: [
    "node.js", "express", "fastapi", "django", "spring", "microservices", "rest",
    "graphql", "grpc", "kafka", "rabbitmq", "redis", "postgresql", "mysql",
    "mongodb", "snowflake", "spark", "airflow", "etl", "system design",
    "distributed systems", "caching", "load balancing", "concurrency",
    "multithreading", "acid", "low latency", "data modeling", "encryption", "security"
  ],
  cloud: [
    "aws", "gcp", "azure", "docker", "kubernetes", "terraform", "linux",
    "prometheus", "grafana", "ci/cd", "github actions", "git", "monitoring",
    "networking", "incident response", "mlops", "testing"
  ],
  ml: [
    "machine learning", "deep learning", "pytorch", "tensorflow", "scikit-learn",
    "xgboost", "nlp", "transformers", "llm", "rag", "embeddings", "attention",
    "fine-tuning", "lora", "computer vision", "reinforcement learning",
    "vector database", "faiss", "feature engineering", "a/b testing",
    "statistics", "probability", "linear algebra", "time series", "pandas",
    "anomaly detection", "evaluation", "prompt engineering", "distributed training", "cuda"
  ],
  product: [
    "analytics", "data visualization", "offline", "mobile", "api", "algorithms", "data structures"
  ]
};

const ALL_SKILLS = Array.from(new Set(Object.values(SKILL_TAXONOMY).flat()));

const ACTION_VERBS = [
  "architected", "designed", "built", "led", "owned", "reduced", "improved",
  "optimized", "scaled", "migrated", "implemented", "automated", "launched",
  "trained", "quantized", "resolved", "created", "developed", "engineered", "shipped"
];

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasSkill(textLower, skill) {
  const escaped = escapeRegex(skill);
  const pattern = (skill === "r" || skill === "c" || skill === "go" || skill === "c++" || skill === "c#")
    ? new RegExp(`(^|[^a-z0-9+.#])${escaped}([^a-z0-9+.#]|$)`, "i")
    : new RegExp(`\\b${escaped}\\b`, "i");
  return pattern.test(textLower);
}

export async function extractTextFromFile(file) {
  if (!file) throw new Error("No file provided.");
  const ext = (file.name.split(".").pop() || "").toLowerCase();

  if (ext === "txt" || ext === "md" || ext === "csv" || file.type.startsWith("text/")) {
    return await file.text();
  }

  if (ext === "pdf" || file.type === "application/pdf") {
    // Try PDF.js from CDN first for accurate layout text extraction
    try {
      const pdfjs = await loadPdfJs();
      const buffer = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: buffer }).promise;
      const pages = [];
      for (let i = 1; i <= Math.min(pdf.numPages, 6); i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        pages.push(content.items.map((item) => item.str).join(" "));
      }
      const extracted = pages.join("\n").trim();
      if (extracted.length > 40) return extracted;
    } catch {
      // Fallback below for offline environments
    }

    // Lightweight offline PDF raw text-stream fallback
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const latin = new TextDecoder("latin1").decode(bytes);
    const chunks = [];
    const tjRegex = /\(([^()]{2,200})\)\s*Tj/g;
    let m;
    while ((m = tjRegex.exec(latin)) !== null) {
      chunks.push(m[1].replace(/\\([()\\])/g, "$1"));
    }
    const readable = chunks.join(" ").replace(/[^\x20-\x7E\n]/g, " ").replace(/\s{2,}/g, " ").trim();
    if (readable.length > 50) return readable;

    throw new Error(
      "Could not decode this PDF offline. Please paste your resume text directly or upload a .txt / .md file."
    );
  }

  // Try plain text read as last resort
  return await file.text();
}

let pdfJsPromise = null;
function loadPdfJs() {
  if (pdfJsPromise) return pdfJsPromise;
  pdfJsPromise = (async () => {
    const mod = await import("https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs");
    mod.GlobalWorkerOptions.workerSrc =
      "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs";
    return mod;
  })();
  return pdfJsPromise;
}

export function parseResume(rawText, role = null) {
  const cleanText = (rawText || "").replace(/\r\n/g, "\n").trim();
  const lines = cleanText.split("\n").map((l) => l.trim()).filter(Boolean);
  const lower = cleanText.toLowerCase();

  // Extract candidate name (first non-empty short line without email/url/header keywords)
  let name = "Candidate";
  for (const line of lines.slice(0, 4)) {
    if (
      line.length >= 3 &&
      line.length <= 42 &&
      !line.includes("@") &&
      !line.toLowerCase().includes("resume") &&
      !line.toLowerCase().includes("curriculum") &&
      !line.includes("http") &&
      !/^\d/.test(line)
    ) {
      name = line.replace(/[|•,].*$/, "").trim();
      break;
    }
  }

  const emailMatch = cleanText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const email = emailMatch ? emailMatch[0] : "";

  // Years of experience heuristic
  const expMatch = cleanText.match(/(\d+(?:\.\d+)?)\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:experience|exp)/i);
  const yearsExperience = expMatch ? parseFloat(expMatch[1]) : inferYearsFromDates(cleanText);

  // Skill extraction by category
  const skillsByCategory = {};
  const allFoundSkills = [];
  for (const [cat, skills] of Object.entries(SKILL_TAXONOMY)) {
    const matched = skills.filter((s) => hasSkill(lower, s));
    if (matched.length) {
      skillsByCategory[cat] = matched;
      allFoundSkills.push(...matched);
    }
  }
  const skills = Array.from(new Set(allFoundSkills));

  // Extract quantified metrics (% / ms / x / $ / users / TPS / events)
  const metricMatches = cleanText.match(
    /(?:\$[\d.,]+[kKmMbB]?|\d+(?:\.\d+)?%|\d+(?:\.\d+)?\s*(?:ms|s|x|TPS|rps|QPS|M\+|k\+|million|billion)\b|\b\d{1,3}(?:,\d{3})+\+?)/gi
  ) || [];
  const metrics = Array.from(new Set(metricMatches.map((m) => m.trim()))).slice(0, 12);

  // Extract project / bullet highlights
  const bullets = lines
    .filter((l) => /^([•\-*▪]|[\d]+\.)\s+/.test(l) || (l.length > 48 && l.length < 220 && ACTION_VERBS.some((v) => l.toLowerCase().includes(v))))
    .map((l) => l.replace(/^([•\-*▪]|[\d]+\.)\s+/, "").trim())
    .slice(0, 14);

  // Extract named projects (lines after PROJECTS header or "Name: description")
  const projects = extractProjects(lines);

  // Action verb count
  const actionVerbsFound = ACTION_VERBS.filter((v) => new RegExp(`\\b${v}\\b`, "i").test(lower));

  // Extract coursework & clubs (especially valuable for students!)
  const coursework = extractCoursework(cleanText);
  const experienceLevel = detectExperienceLevel(cleanText, yearsExperience, bullets, skills);
  const levelInfo = EXPERIENCE_LEVELS[experienceLevel];

  // Identify likely interview probe points tailored to experience level
  const probePoints = [];
  if (experienceLevel === "student_junior") {
    probePoints.push("Student / beginner profile detected — panel will focus on core logic, learning mindset & simple projects (no senior system design!).");
    if (skills.length > 0) {
      probePoints.push(`Will ask beginner-friendly questions on ${skills.slice(0, 3).join(", ")}.`);
    }
    if (projects.length > 0) {
      probePoints.push(`Will casually chat about how you built "${projects[0].title}".`);
    }
  } else if (experienceLevel === "fresher_intern") {
    probePoints.push("Fresher / Intern profile — expect CS fundamentals, API/DB basics, and deep dives into academic or hackathon projects.");
    if (projects.length > 0) {
      probePoints.push(`Will walk through your role and bugs fixed in "${projects[0].title}".`);
    }
  } else {
    if (metrics.length < 2) {
      probePoints.push("Limited quantified metrics — interviewers will press for concrete numbers & impact.");
    }
    if (!bullets.some((b) => /\b(test|ci\/cd|monitoring|slo|postmortem|eval|benchmark)\b/i.test(b))) {
      probePoints.push("No explicit testing/reliability or evaluation workflow mentioned — likely follow-up.");
    }
    if (bullets.some((b) => b.toLowerCase().includes("scaled") || b.toLowerCase().includes("distributed"))) {
      probePoints.push("Claims of scale/distributed systems — prepare to defend exact bottlenecks and trade-offs.");
    }
    if (projects.length > 0) {
      probePoints.push(`Will probe architecture details of "${projects[0].title}".`);
    }
  }

  // Education hint
  const eduLine = lines.find((l) => /\b(b\.?tech|b\.?e\.?|b\.?s\.?|m\.?s\.?|m\.?tech|b\.?sc|bca|mca|ph\.?d|university|institute|college|gpa|cgpa|first year|fy|second year|sy|freshman|sophomore)\b/i.test(l)) || "";

  const parsed = {
    rawText: cleanText,
    name,
    email,
    yearsExperience,
    experienceLevel,
    levelLabel: levelInfo.label,
    education: eduLine,
    coursework,
    skills,
    skillsByCategory,
    metrics,
    bullets,
    projects,
    actionVerbsFound,
    probePoints,
    wordCount: cleanText.split(/\s+/).filter(Boolean).length
  };

  if (role) {
    parsed.roleMatch = computeRoleMatch(parsed, role);
  }
  return parsed;
}

export function detectExperienceLevel(cleanText, yearsExperience, bullets, skills) {
  const lower = (cleanText || "").toLowerCase();

  // Strong FY / SY / Beginner college student signals
  const fySignals = /\b(first[\s-]?year|1st[\s-]?year|fy\b|f\.y\.|freshman|second[\s-]?year|2nd[\s-]?year|sy\b|s\.y\.|sophomore|beginner|self[\s-]?taught|aspiring|currently learning|no work experience)\b/i;
  const futureGrad = /\b(2028|2029|2030|2031)\b/.test(lower) && !/\b(senior|staff|principal|lead engineer)\b/i.test(lower);
  const seniorSignals = /\b(senior|staff|principal|architect|tech lead|engineering manager|director|vp)\b/i.test(lower);
  const fresherSignals = /\b(fresher|final[\s-]?year|4th[\s-]?year|3rd[\s-]?year|ty\b|t\.y\.|be\b|intern\b|internship|undergraduate|graduating|class of 2026|class of 2027|entry[\s-]?level|bootcamp)\b/i;
  const hasFullTimeExp = /\b(software engineer|developer|data scientist|sde|ml engineer|backend engineer|frontend engineer)\b/i.test(lower) && !/\b(intern|aspiring|student|future|seeking)\b/i.test(lower);

  if (fySignals.test(lower) || (futureGrad && !hasFullTimeExp)) return "student_junior";
  if (seniorSignals || yearsExperience >= 4.6) return "senior";
  if (yearsExperience >= 2.3 && hasFullTimeExp) return "mid";
  if (fresherSignals.test(lower) && yearsExperience < 1.5) return "fresher_intern";
  if (yearsExperience <= 0.5 && !hasFullTimeExp) return skills.length <= 6 ? "student_junior" : "fresher_intern";
  if (yearsExperience < 2.3) return hasFullTimeExp ? "junior" : "fresher_intern";
  return "mid";
}

function extractCoursework(text) {
  const courses = [
    "data structures", "algorithms", "oop", "object oriented", "dbms", "database",
    "operating systems", "computer networks", "c programming", "python", "java",
    "web development", "machine learning", "mathematics", "discrete math", "linear algebra"
  ];
  const lower = text.toLowerCase();
  return courses.filter((c) => lower.includes(c)).slice(0, 6);
}

function inferYearsFromDates(text) {
  const lower = text.toLowerCase();
  if (/\b(first[\s-]?year|1st[\s-]?year|fy\b|freshman|fresher)\b/i.test(lower)) return 0;
  if (/\b(second[\s-]?year|2nd[\s-]?year|sy\b|sophomore)\b/i.test(lower)) return 0.2;
  if (/\b(intern|internship|student)\b/i.test(lower) && !/\b(202[0-3])\s*[–-]\s*(present|202[5-6])\b/i.test(lower)) return 0.5;
  const years = (text.match(/\b(20\d{2}|19\d{2})\b/g) || []).map(Number).filter((y) => y <= 2027);
  if (years.length >= 2) {
    const span = Math.max(...years) - Math.min(...years);
    if (span >= 1 && span <= 25) return Math.min(span, 12);
  }
  return 0.5;
}

function extractProjects(lines) {
  const projects = [];
  let inProjects = false;
  for (const line of lines) {
    if (/^projects?\b/i.test(line) && line.length < 30) {
      inProjects = true;
      continue;
    }
    if (inProjects && /^(education|experience|skills|certifications|awards)\b/i.test(line) && line.length < 30) {
      break;
    }
    if (inProjects) {
      const cleaned = line.replace(/^[•\-*▪]\s*/, "");
      const parts = cleaned.split(/[:—–-]/);
      if (parts.length >= 2 && parts[0].trim().length >= 3 && parts[0].trim().length <= 48) {
        projects.push({
          title: parts[0].replace(/\(.*?\)/g, "").trim(),
          summary: parts.slice(1).join(" - ").trim()
        });
      }
    }
  }
  return projects.slice(0, 4);
}

export function computeRoleMatch(parsed, role) {
  if (!parsed || !role) {
    return { score: 0, matched: [], missing: [], cosineSim: 0 };
  }
  const resumeLower = parsed.rawText.toLowerCase();
  const matched = [];
  const missing = [];
  for (const skill of role.requiredSkills) {
    if (hasSkill(resumeLower, skill) || parsed.skills.includes(skill)) {
      matched.push(skill);
    } else {
      missing.push(skill);
    }
  }
  const overlapRatio = role.requiredSkills.length
    ? matched.length / role.requiredSkills.length
    : 0.5;

  // Compute simple TF-IDF / token cosine similarity between resume and role description + topics
  const jdText = `${role.title} ${role.summary} ${role.requiredSkills.join(" ")} ${(role.focusTopics || []).join(" ")}`;
  const cosineSim = textCosineSimilarity(resumeLower, jdText.toLowerCase());

  const metricBonus = Math.min(0.12, parsed.metrics.length * 0.02);
  const rawScore = overlapRatio * 0.65 + cosineSim * 0.25 + metricBonus;
  const score = Math.round(Math.min(98, Math.max(22, rawScore * 112)));

  return {
    score,
    matched,
    missing,
    cosineSim: Number(cosineSim.toFixed(2))
  };
}

function textCosineSimilarity(a, b) {
  const tokA = tokenize(a);
  const tokB = tokenize(b);
  const freqA = new Map();
  const freqB = new Map();
  for (const t of tokA) freqA.set(t, (freqA.get(t) || 0) + 1);
  for (const t of tokB) freqB.set(t, (freqB.get(t) || 0) + 1);
  const vocab = new Set([...freqA.keys(), ...freqB.keys()]);
  let dot = 0, magA = 0, magB = 0;
  for (const w of vocab) {
    const va = freqA.get(w) || 0;
    const vb = freqB.get(w) || 0;
    dot += va * vb;
    magA += va * va;
    magB += vb * vb;
  }
  return magA && magB ? dot / (Math.sqrt(magA) * Math.sqrt(magB)) : 0;
}

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "are", "was", "were",
  "have", "has", "had", "not", "but", "you", "your", "our", "their", "into",
  "over", "such", "when", "where", "which", "about", "using", "across", "via",
  "will", "can", "all", "more", "than", "also", "been", "being", "its", "they"
]);

function tokenize(text) {
  return (text.match(/[a-z0-9+#.]{2,}/g) || []).filter((w) => !STOPWORDS.has(w));
}

export function buildResumeQuestions(parsed, company, role, levelOverride = null) {
  const dynamicTech = [];
  const dynamicHr = [];
  const level = levelOverride || parsed?.experienceLevel || "mid";

  // 1. Level-appropriate Project Question
  if (parsed && parsed.projects && parsed.projects.length > 0) {
    const p = parsed.projects[0];
    if (level === "student_junior") {
      dynamicTech.push({
        id: "resume_project_fy",
        panelistId: "marcus_em",
        fromResume: true,
        prompt: `I saw "${p.title}" on your resume — awesome that you're already building! Walk me through what it does in simple words, and tell me about one tricky bug or concept you figured out while making it.`,
        concepts: [...(parsed.skills.slice(0, 6)), "logic", "bug", "error", "loop", "function", "built", "learned", "tested", "fixed", "works", "idea"],
        idealHint: `Clearly explain the problem ${p.title} solves, how your code flows step-by-step, and one real bug you debugged and learned from.`
      });
    } else if (level === "fresher_intern") {
      dynamicTech.push({
        id: "resume_project_fresher",
        panelistId: "elena_ml",
        fromResume: true,
        prompt: `I noticed "${p.title}" on your resume (${p.summary.slice(0, 85)}${p.summary.length > 85 ? "..." : ""}). How did you structure the code or data flow, and if you had two more weeks to improve it, what would you upgrade first?`,
        concepts: [...(parsed.skills.slice(0, 7)), "structure", "database", "api", "bug", "testing", "performance", "feature", "learned", "improve", "design"],
        idealHint: `Explain your tech choices cleanly, mention a bug or edge case you solved, and suggest one practical next improvement.`
      });
    } else {
      dynamicTech.push({
        id: "resume_project_deepdive",
        panelistId: "arjun_arch",
        fromResume: true,
        prompt: `I noticed "${p.title}" on your resume (${p.summary.slice(0, 95)}${p.summary.length > 95 ? "..." : ""}). Walk me through its core architecture, the hardest technical bottleneck you hit, and how you'd redesign it for 100x scale at ${company.name}.`,
        concepts: [...(parsed.skills.slice(0, 8)), "architecture", "bottleneck", "scale", "latency", "trade-off", "cache", "database", "metric", "failure"],
        idealHint: `Anchor on concrete architecture decisions for ${p.title}, quantify throughput/latency, identify a real bottleneck, and articulate one trade-off you would change at ${company.name} scale.`
      });
    }
  }

  // 2. Skill-Specific Question pulled straight from their own resume languages/skills
  if (parsed && parsed.skills && parsed.skills.length > 0 && level === "student_junior") {
    const lang = parsed.skills.find((s) => ["c", "c++", "python", "java", "javascript", "html", "sql"].includes(s)) || parsed.skills[0];
    dynamicTech.push({
      id: "resume_skill_fy",
      panelistId: "elena_ml",
      fromResume: true,
      prompt: `You mentioned "${lang.toUpperCase()}" on your resume. In plain everyday language, what's one thing you really like about ${lang.toUpperCase()}, and one concept in it that felt confusing at first until it clicked?`,
      concepts: [lang, "loop", "array", "function", "variable", "pointer", "object", "class", "list", "dictionary", "simple", "example", "practice", "syntax", "debug"],
      idealHint: `Share an honest beginner moment in ${lang.toUpperCase()} — what confused you and how practicing or building examples made it click.`
    });
  }

  // 3. Metrics verification ONLY for Mid/Senior roles
  if (level !== "student_junior" && level !== "fresher_intern" && parsed && parsed.metrics && parsed.metrics.length > 0) {
    const topBullet = parsed.bullets.find((b) => /\d/.test(b)) || parsed.bullets[0];
    if (topBullet) {
      dynamicTech.push({
        id: "resume_metric_verify",
        panelistId: "marcus_em",
        fromResume: true,
        prompt: `You highlight this outcome on your resume: "${topBullet.slice(0, 140)}${topBullet.length > 140 ? "..." : ""}". How did you measure that baseline, what alternative approaches did you reject, and what part did YOU personally own?`,
        concepts: ["baseline", "metric", "measured", "trade-off", "alternative", "owned", "root cause", "impact", "testing", "rollback", ...parsed.skills.slice(0, 5)],
        idealHint: "Prove technical rigor: explain exact measurement methodology, why alternatives failed, your personal contribution vs the team's, and lessons learned."
      });
    }
  }

  // 4. HR Resume question tailored to level
  if (level === "student_junior") {
    dynamicHr.push({
      id: "resume_hr_fy",
      panelistId: "priya_hr",
      fromResume: true,
      prompt: `Since you're early in your college journey${parsed?.education ? ` (${parsed.education.slice(0, 48)})` : ""}, what originally got you curious about tech and coding, and how do you balance college studies with building your own skills?`,
      concepts: ["curious", "interest", "college", "balance", "time", "practice", "project", "learn", "build", "goal", "enjoy"],
      idealHint: "Be genuine! Share what sparked your interest in tech, a simple habit you use to practice, and one goal you're excited about this year."
    });
  } else if (parsed && parsed.roleMatch && parsed.roleMatch.missing.length > 0) {
    const gapSkill = parsed.roleMatch.missing[0];
    dynamicHr.push({
      id: "resume_skill_gap",
      panelistId: "david_partner",
      fromResume: true,
      prompt: level === "fresher_intern"
        ? `As a student/fresher applying for ${role.title}, it's totally normal not to know everything yet — I noticed "${gapSkill}" isn't on your resume. How would you go about picking it up in your first month?`
        : `Looking at your resume against our ${role.title} bar, I don't see extensive production depth in "${gapSkill}". How quickly do you ramp up on unfamiliar stacks, and give me an example where you learned a critical technology under deadline?`,
      concepts: ["learn", "ramp", "documentation", "prototype", "mentor", "deadline", "feedback", "shipped", "project", "practice", "gap"],
      idealHint: `Acknowledge the gap honestly without defensiveness, share a structured learning plan (docs → small project → feedback), and tie to a past fast-learning moment.`
    });
  }

  return { dynamicTech, dynamicHr };
}
