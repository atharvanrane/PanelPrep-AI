// PanelPrep AI — Fictional Tech Companies, Roles, Rubrics & AI Interview Panelists

export const PANELISTS = {
  technical: [
    {
      id: "arjun_arch",
      name: "Dr. Arjun Mehta",
      role: "Staff Systems Architect",
      shortRole: "Systems Architect",
      round: "technical",
      seniority: "L7",
      weight: 1.35,
      vetoPower: true,
      specialty: "Distributed Systems, Scalability & Architecture Trade-offs",
      personality: "Analytical, direct, loves edge cases and numbers",
      styleTag: "Depth-First",
      accentColor: "#6366f1",
      bgGradient: ["#1b2242", "#0f1629"],
      voiceProfile: { gender: "male", pitch: 0.9, rate: 1.0, lang: "en-US" },
      appearance: {
        skin: "#c68e63",
        skinShadow: "#a16e47",
        hair: "#1e212b",
        hairStyle: "short_modern",
        glasses: true,
        glassesStyle: "rectangular",
        beard: "stubble",
        shirt: "#2d3b5e",
        collar: "#e2e8f0",
        jacket: "#172033",
        eyebrowThickness: 3.4,
        faceShape: "oval",
        accent: "#818cf8"
      },
      focusWeights: {
        knowledge: 0.30,
        conceptCoverage: 0.22,
        resumeGrounding: 0.14,
        quantEvidence: 0.12,
        clarity: 0.08,
        confidence: 0.06,
        bodyLanguage: 0.04,
        tone: 0.04
      },
      bio: "14 years architecting high-throughput distributed platforms. Probes bottlenecks, failure modes, and measurable trade-offs."
    },
    {
      id: "elena_ml",
      name: "Elena Rostova",
      role: "Principal AI & Software Engineer",
      shortRole: "Principal Engineer",
      round: "technical",
      seniority: "L6",
      weight: 1.2,
      vetoPower: false,
      specialty: "Algorithms, Code Craft, ML/DL Theory & Applied Problem Solving",
      personality: "Sharp, curious, evaluates first-principles reasoning",
      styleTag: "First-Principles",
      accentColor: "#22d3ee",
      bgGradient: ["#122b3a", "#0d1724"],
      voiceProfile: { gender: "female", pitch: 1.08, rate: 1.03, lang: "en-US" },
      appearance: {
        skin: "#f0c8a8",
        skinShadow: "#d4a684",
        hair: "#5a3222",
        hairStyle: "shoulder_wave",
        glasses: false,
        beard: "none",
        shirt: "#1f4e5f",
        collar: "#f1f5f9",
        jacket: "#112230",
        eyebrowThickness: 2.5,
        faceShape: "soft",
        accent: "#22d3ee"
      },
      focusWeights: {
        knowledge: 0.32,
        conceptCoverage: 0.24,
        quantEvidence: 0.10,
        clarity: 0.12,
        resumeGrounding: 0.08,
        tone: 0.06,
        confidence: 0.04,
        bodyLanguage: 0.04
      },
      bio: "Leads core ML & platform algorithms. Looks for clean abstractions, complexity intuition, and honest acknowledgment of limits."
    },
    {
      id: "marcus_em",
      name: "Marcus Vance",
      role: "Senior Engineering Manager",
      shortRole: "Eng. Manager",
      round: "technical",
      seniority: "M2",
      weight: 1.1,
      vetoPower: false,
      specialty: "Project Execution, Technical Leadership, Debugging & Collaboration",
      personality: "Warm yet rigorous, probes real ownership vs buzzwords",
      styleTag: "Ownership-Focused",
      accentColor: "#a78bfa",
      bgGradient: ["#261d40", "#111427"],
      voiceProfile: { gender: "male", pitch: 0.82, rate: 0.97, lang: "en-US" },
      appearance: {
        skin: "#8b5a3c",
        skinShadow: "#6d4329",
        hair: "#17171a",
        hairStyle: "fade_curly",
        glasses: true,
        glassesStyle: "round",
        beard: "trimmed",
        shirt: "#4338ca",
        collar: "#e2e8f0",
        jacket: "#1d1b31",
        eyebrowThickness: 3.6,
        faceShape: "square",
        accent: "#c084fc"
      },
      focusWeights: {
        resumeGrounding: 0.22,
        starStructure: 0.18,
        knowledge: 0.16,
        clarity: 0.12,
        confidence: 0.10,
        tone: 0.08,
        bodyLanguage: 0.08,
        quantEvidence: 0.06
      },
      bio: "Builds high-velocity engineering teams. Distinguishes candidates who actually shipped outcomes from those who watched."
    }
  ],
  hr: [
    {
      id: "priya_hr",
      name: "Priya Nair",
      role: "VP of People & Talent",
      shortRole: "VP People",
      round: "hr",
      seniority: "VP",
      weight: 1.15,
      vetoPower: false,
      specialty: "Culture Alignment, Motivation, Growth Mindset & Communication",
      personality: "Empathetic, observant, tracks authenticity and body language",
      styleTag: "People & Values",
      accentColor: "#f472b6",
      bgGradient: ["#331932", "#141423"],
      voiceProfile: { gender: "female", pitch: 1.12, rate: 0.96, lang: "en-GB" },
      appearance: {
        skin: "#b87d56",
        skinShadow: "#96603c",
        hair: "#19151c",
        hairStyle: "sleek_bun",
        glasses: false,
        beard: "none",
        shirt: "#7e2249",
        collar: "#fdf2f8",
        jacket: "#26172a",
        eyebrowThickness: 2.7,
        faceShape: "oval",
        accent: "#f472b6"
      },
      focusWeights: {
        clarity: 0.20,
        bodyLanguage: 0.18,
        tone: 0.18,
        starStructure: 0.16,
        confidence: 0.12,
        resumeGrounding: 0.08,
        conceptCoverage: 0.08
      },
      bio: "Oversees global hiring & culture. Evaluates clarity of career intent, emotional intelligence, and genuine team fit."
    },
    {
      id: "claire_bar",
      name: "Claire Lin",
      role: "Bar Raiser & Principal Strategist",
      shortRole: "Bar Raiser",
      round: "hr",
      seniority: "L7",
      weight: 1.35,
      vetoPower: true,
      specialty: "Conflict Resolution, Ethics, High-Stakes Judgment & Self-Awareness",
      personality: "Calm, incisive, asks tough follow-ups on failures & trade-offs",
      styleTag: "High-Bar Neutral",
      accentColor: "#34d399",
      bgGradient: ["#122d2b", "#0d171c"],
      voiceProfile: { gender: "female", pitch: 1.0, rate: 0.99, lang: "en-US" },
      appearance: {
        skin: "#efd0b2",
        skinShadow: "#cfa987",
        hair: "#1d1f28",
        hairStyle: "bob_sharp",
        glasses: true,
        glassesStyle: "cat_eye",
        beard: "none",
        shirt: "#0f766e",
        collar: "#ecfdf5",
        jacket: "#102325",
        eyebrowThickness: 2.4,
        faceShape: "heart",
        accent: "#34d399"
      },
      focusWeights: {
        starStructure: 0.24,
        quantEvidence: 0.16,
        clarity: 0.16,
        confidence: 0.12,
        conceptCoverage: 0.10,
        bodyLanguage: 0.10,
        tone: 0.08,
        resumeGrounding: 0.04
      },
      bio: "Independent bar raiser across engineering & product. Holds veto power to ensure every hire elevates the team average."
    },
    {
      id: "david_partner",
      name: "David Okafor",
      role: "Director of Engineering (Hiring Partner)",
      shortRole: "Hiring Partner",
      round: "hr",
      seniority: "Dir",
      weight: 1.1,
      vetoPower: false,
      specialty: "Long-Term Vision, Stakeholder Influence, Cross-Team Execution",
      personality: "Pragmatic, strategic, evaluates executive presence",
      styleTag: "Strategic Fit",
      accentColor: "#fbbf24",
      bgGradient: ["#2d2515", "#131520"],
      voiceProfile: { gender: "male", pitch: 0.78, rate: 0.95, lang: "en-US" },
      appearance: {
        skin: "#7a4e32",
        skinShadow: "#5b3720",
        hair: "#141416",
        hairStyle: "short_clean",
        glasses: false,
        beard: "goatee",
        shirt: "#b45309",
        collar: "#fef3c7",
        jacket: "#231f1b",
        eyebrowThickness: 3.3,
        faceShape: "square",
        accent: "#fbbf24"
      },
      focusWeights: {
        confidence: 0.18,
        tone: 0.16,
        bodyLanguage: 0.14,
        starStructure: 0.16,
        resumeGrounding: 0.14,
        clarity: 0.12,
        quantEvidence: 0.10
      },
      bio: "Final stakeholder assessing adaptability, executive presence, and readiness to own ambiguous cross-org initiatives."
    }
  ]
};

export const COMPANIES = [
  {
    id: "nebulacloud",
    name: "NebulaCloud Systems",
    tagline: "Hyperscale Cloud & Distributed Infrastructure",
    badge: "NC",
    brandColor: "#6366f1",
    tier: "Tier-1 Cloud",
    headquarters: "Seattle, WA • Bengaluru",
    aptitudeCutoff: 70,
    hireQuorum: 4,
    cultureValues: [
      "Customer Obsession",
      "Bias for Action",
      "Dive Deep",
      "Operational Excellence",
      "Earn Trust"
    ],
    interviewStyle: "High emphasis on system reliability, latency budgets, failure recovery, and measurable scale metrics.",
    roles: [
      {
        id: "backend_dist",
        title: "Senior Backend Engineer (Distributed Systems)",
        level: "L5 / SDE-II",
        track: "systems",
        compRange: "$185k – $240k • Equity",
        requiredSkills: [
          "distributed systems", "microservices", "kafka", "redis", "postgresql",
          "kubernetes", "docker", "go", "java", "python", "rest", "grpc", "system design",
          "caching", "load balancing", "sql", "ci/cd", "aws"
        ],
        summary: "Design multi-region event-driven storage and control-plane services serving 2M+ requests/sec at p99 < 25ms.",
        focusTopics: ["Consistent hashing & sharding", "CAP theorem & consensus", "Idempotency & retry storms", "Observability & SLOs"]
      },
      {
        id: "sre",
        title: "Site Reliability Engineer",
        level: "L4–L5",
        track: "systems",
        compRange: "$160k – $215k • Equity",
        requiredSkills: [
          "linux", "kubernetes", "terraform", "docker", "aws", "gcp", "prometheus",
          "grafana", "python", "go", "ci/cd", "networking", "monitoring", "incident response"
        ],
        summary: "Own zero-downtime deployment pipelines, chaos engineering, and multi-cloud incident automation.",
        focusTopics: ["Error budgets & SLIs/SLOs", "Root-cause postmortems", "Auto-scaling & backpressure", "Zero-trust networking"]
      },
      {
        id: "fullstack_platform",
        title: "Full-Stack Platform Engineer",
        level: "L4 / SDE-II",
        track: "fullstack",
        compRange: "$155k – $205k • Equity",
        requiredSkills: [
          "javascript", "typescript", "react", "node.js", "html", "css", "sql",
          "postgresql", "rest", "graphql", "docker", "aws", "redis", "testing"
        ],
        summary: "Build real-time cloud observability consoles and developer control APIs used by 40,000+ engineers.",
        focusTopics: ["API contract design", "Frontend streaming state", "AuthN/AuthZ & RBAC", "Database query optimization"]
      }
    ]
  },
  {
    id: "vortexai",
    name: "VortexAI Labs",
    tagline: "Frontier AI, Deep Learning & Applied Agents",
    badge: "VA",
    brandColor: "#22d3ee",
    tier: "AI Frontier Lab",
    headquarters: "San Francisco, CA • London",
    aptitudeCutoff: 75,
    hireQuorum: 4,
    cultureValues: [
      "Scientific Rigor",
      "First-Principles Thinking",
      "Safety & Responsibility",
      "Rapid Iteration",
      "Intellectual Honesty"
    ],
    interviewStyle: "Deep probing on transformer internals, math intuition, eval design, bias/variance, and shipping reliable AI.",
    roles: [
      {
        id: "ml_engineer",
        title: "Machine Learning Engineer",
        level: "L5 / Senior",
        track: "ml",
        compRange: "$210k – $285k • Equity",
        requiredSkills: [
          "python", "pytorch", "tensorflow", "machine learning", "deep learning",
          "nlp", "transformers", "llm", "scikit-learn", "sql", "docker", "kubernetes",
          "feature engineering", "mlops", "statistics", "rag", "embeddings"
        ],
        summary: "Train, evaluate, and serve low-latency multimodal ranking and RAG pipelines in production.",
        focusTopics: ["Overfitting & regularization", "Precision/Recall/AUC trade-offs", "Model quantization & distillation", "Online A/B drift monitoring"]
      },
      {
        id: "dl_research",
        title: "Deep Learning Research Engineer",
        level: "L5–L6",
        track: "ml",
        compRange: "$240k – $330k • Equity",
        requiredSkills: [
          "python", "pytorch", "deep learning", "transformers", "attention", "cuda",
          "computer vision", "nlp", "linear algebra", "probability", "reinforcement learning",
          "distributed training", "llm", "fine-tuning"
        ],
        summary: "Scale neural architectures, post-training alignment pipelines, and inference optimization kernels.",
        focusTopics: ["Self-attention scaling O(n²)", "Gradient flow & vanishing gradients", "LoRA/PEFT vs full fine-tuning", "Loss function design"]
      },
      {
        id: "ai_product",
        title: "AI Product Engineer",
        level: "L4–L5",
        track: "fullstack",
        compRange: "$175k – $235k • Equity",
        requiredSkills: [
          "typescript", "react", "python", "node.js", "llm", "rag", "prompt engineering",
          "api", "websockets", "vector database", "evaluation", "sql", "rest"
        ],
        summary: "Craft responsive human-in-the-loop AI workflows, streaming copilots, and evaluation dashboards.",
        focusTopics: ["Hallucination mitigation & evals", "Streaming UX & latency masking", "Hybrid retrieval scoring", "Guardrails & cost budgets"]
      }
    ]
  },
  {
    id: "finpulse",
    name: "FinPulse Technologies",
    tagline: "Real-Time Payments, Ledger & Quant Fintech",
    badge: "FP",
    brandColor: "#10b981",
    tier: "Quant & Fintech",
    headquarters: "New York, NY • Mumbai",
    aptitudeCutoff: 78,
    hireQuorum: 5,
    cultureValues: [
      "Zero-Error Precision",
      "Radical Transparency",
      "Security by Default",
      "Mathematical Clarity",
      "Accountability"
    ],
    interviewStyle: "Highest quantitative bar (5/6 hire quorum). Strong focus on probability, transactions, consistency, and edge cases.",
    roles: [
      {
        id: "quant_swe",
        title: "Quantitative Software Engineer",
        level: "L5",
        track: "systems",
        compRange: "$220k – $310k • Bonus",
        requiredSkills: [
          "c++", "python", "java", "algorithms", "data structures", "probability",
          "statistics", "linux", "concurrency", "multithreading", "low latency", "sql"
        ],
        summary: "Engineer ultra-low-latency execution engines, statistical risk checks, and deterministic replay tools.",
        focusTopics: ["Lock-free concurrency", "Expected value & tail risk", "Cache locality & memory layout", "Exact decimal arithmetic"]
      },
      {
        id: "payments_eng",
        title: "Payments Systems Engineer",
        level: "L4–L5",
        track: "systems",
        compRange: "$170k – $230k • Equity",
        requiredSkills: [
          "java", "go", "python", "postgresql", "kafka", "redis", "microservices",
          "acid", "rest", "security", "encryption", "docker", "aws", "system design"
        ],
        summary: "Build double-entry ledger APIs, idempotent settlement flows, and real-time fraud circuit breakers.",
        focusTopics: ["Double-entry ledger invariants", "Distributed transactions / Sagas", "Idempotency keys", "PCI-DSS & auditability"]
      },
      {
        id: "risk_ds",
        title: "Risk & Fraud Data Scientist",
        level: "L4–L5",
        track: "ml",
        compRange: "$165k – $220k • Bonus",
        requiredSkills: [
          "python", "sql", "machine learning", "statistics", "probability", "xgboost",
          "scikit-learn", "pandas", "feature engineering", "a/b testing", "anomaly detection"
        ],
        summary: "Detect synthetic identity fraud and optimize credit approval models with imbalanced datasets.",
        focusTopics: ["Class imbalance & PR-AUC", "Data leakage prevention", "Explainability (SHAP/LIME)", "False positive cost matrix"]
      }
    ]
  },
  {
    id: "pixelforge",
    name: "PixelForge Interactive",
    tagline: "Collaborative Design Tools & Real-Time WebGL",
    badge: "PF",
    brandColor: "#f472b6",
    tier: "Product & Graphics",
    headquarters: "San Francisco, CA • Toronto",
    aptitudeCutoff: 65,
    hireQuorum: 4,
    cultureValues: [
      "Craft & Polish",
      "Playful Curiosity",
      "User Empathy",
      "Performance as a Feature",
      "Open Critique"
    ],
    interviewStyle: "Balances deep frontend/graphics mastery with UX taste, collaborative critique receptiveness, and shipping polish.",
    roles: [
      {
        id: "frontend_sys",
        title: "Frontend Systems Engineer",
        level: "L4–L5",
        track: "fullstack",
        compRange: "$165k – $225k • Equity",
        requiredSkills: [
          "javascript", "typescript", "react", "html", "css", "next.js", "state management",
          "performance", "accessibility", "websockets", "canvas", "testing", "git"
        ],
        summary: "Architect 60fps collaborative canvases, undo/redo CRDT state trees, and accessible design systems.",
        focusTopics: ["Browser rendering pipeline", "State normalization & memoization", "CRDTs / OT collaboration", "Core Web Vitals & bundling"]
      },
      {
        id: "graphics_webgl",
        title: "Graphics & WebGL Engineer",
        level: "L5",
        track: "fullstack",
        compRange: "$180k – $245k • Equity",
        requiredSkills: [
          "webgl", "shaders", "glsl", "javascript", "typescript", "c++", "three.js",
          "canvas", "linear algebra", "geometry", "performance", "webassembly"
        ],
        summary: "Build GPU-accelerated rendering pipelines, spatial indexing trees, and smooth vector tessellation.",
        focusTopics: ["Quadtrees & BVH culling", "GPU draw-call batching", "Matrix transformations", "Memory pooling in JS/WASM"]
      },
      {
        id: "product_eng",
        title: "Full-Stack Product Engineer",
        level: "L4",
        track: "fullstack",
        compRange: "$150k – $195k • Equity",
        requiredSkills: [
          "react", "typescript", "node.js", "javascript", "css", "sql", "postgresql",
          "rest", "graphql", "analytics", "a/b testing", "figma"
        ],
        summary: "Own end-to-end creator features from prototyping and telemetry through scalable backend persistence.",
        focusTopics: ["Feature scoping & trade-offs", "Optimistic UI updates", "Event instrumentation", "API pagination & caching"]
      }
    ]
  },
  {
    id: "medicore",
    name: "MediCore Digital",
    tagline: "Clinical Intelligence & Privacy-First HealthTech",
    badge: "MC",
    brandColor: "#a78bfa",
    tier: "HealthTech AI",
    headquarters: "Boston, MA • Hyderabad",
    aptitudeCutoff: 68,
    hireQuorum: 4,
    cultureValues: [
      "Patient Safety First",
      "Ethical AI",
      "Privacy & Trust",
      "Cross-Disciplinary Empathy",
      "Evidence-Based Decisions"
    ],
    interviewStyle: "Probes ethics, edge-case safety, HIPAA-grade data governance, fairness/bias auditing, and calm communication.",
    roles: [
      {
        id: "data_eng_hipaa",
        title: "Data Engineer (Clinical Pipelines)",
        level: "L4–L5",
        track: "systems",
        compRange: "$155k – $205k • Equity",
        requiredSkills: [
          "python", "sql", "etl", "spark", "airflow", "postgresql", "aws", "snowflake",
          "kafka", "data modeling", "docker", "security", "encryption"
        ],
        summary: "Construct auditable, encrypted ingestion pipelines unifying EHR streams across 300+ hospitals.",
        focusTopics: ["Schema evolution & lineage", "PII tokenization & encryption", "Backfills & idempotent DAGs", "Data quality gates"]
      },
      {
        id: "applied_nlp",
        title: "Applied NLP / Clinical AI Engineer",
        level: "L5",
        track: "ml",
        compRange: "$185k – $245k • Equity",
        requiredSkills: [
          "python", "nlp", "pytorch", "transformers", "llm", "rag", "deep learning",
          "machine learning", "evaluation", "embeddings", "sql", "docker"
        ],
        summary: "Deploy explainable clinical note summarization and medical entity extraction with human oversight.",
        focusTopics: ["Clinical safety & false negatives", "Bias auditing across cohorts", "RAG citation grounding", "Human-in-the-loop review"]
      },
      {
        id: "health_fullstack",
        title: "Full-Stack Health Platform SDE",
        level: "L4",
        track: "fullstack",
        compRange: "$145k – $190k • Equity",
        requiredSkills: [
          "react", "typescript", "node.js", "python", "sql", "rest", "accessibility",
          "security", "testing", "docker", "aws"
        ],
        summary: "Develop accessible telemedicine portals, clinician triage dashboards, and real-time alert feeds.",
        focusTopics: ["WCAG accessibility compliance", "Audit logs & RBAC", "Offline resilience", "WebRTC / media reliability"]
      }
    ]
  },
  {
    id: "swiftcart",
    name: "SwiftCart Logistics",
    tagline: "Hyper-Scale Commerce & Autonomous Routing",
    badge: "SC",
    brandColor: "#fbbf24",
    tier: "Scale Commerce",
    headquarters: "Bengaluru • Austin, TX",
    aptitudeCutoff: 70,
    hireQuorum: 4,
    cultureValues: [
      "Speed with Discipline",
      "Frugality & Leverage",
      "Think Big, Ship Small",
      "Data Over Opinions",
      "Relentless Ownership"
    ],
    interviewStyle: "Fast-paced execution focus: peak-traffic readiness, practical DSA, optimization trade-offs, and ownership stories.",
    roles: [
      {
        id: "sde2_routing",
        title: "SDE-II (Logistics & Routing)",
        level: "SDE-II",
        track: "systems",
        compRange: "$140k – $195k • Equity",
        requiredSkills: [
          "java", "go", "python", "algorithms", "data structures", "microservices",
          "redis", "kafka", "postgresql", "mongodb", "aws", "system design", "docker"
        ],
        summary: "Optimize real-time rider batching, ETA prediction services, and flash-sale inventory locking.",
        focusTopics: ["Geohashing & spatial lookup", "Concurrency & inventory locks", "Flash-sale spike absorption", "Graph shortest paths"]
      },
      {
        id: "analytics_forecast",
        title: "Analytics & Forecasting Engineer",
        level: "L4–L5",
        track: "ml",
        compRange: "$135k – $185k • Equity",
        requiredSkills: [
          "python", "sql", "machine learning", "statistics", "time series", "pandas",
          "scikit-learn", "xgboost", "a/b testing", "data visualization", "etl"
        ],
        summary: "Model regional demand spikes, hub staffing forecasts, and dynamic delivery fee elasticity.",
        focusTopics: ["Seasonality & cold-start SKUs", "MAPE vs RMSE loss choices", "Causal inference vs correlation", "Experimentation pitfalls"]
      },
      {
        id: "mobile_lead",
        title: "Frontend / React Native Lead",
        level: "L5",
        track: "fullstack",
        compRange: "$150k – $200k • Equity",
        requiredSkills: [
          "react", "react native", "javascript", "typescript", "mobile", "performance",
          "offline", "rest", "graphql", "state management", "testing", "ci/cd"
        ],
        summary: "Lead consumer checkout and courier companion apps operating on flaky 3G/4G networks.",
        focusTopics: ["Offline-first sync queues", "Startup time & memory budgets", "Crash analytics & OTA rollouts", "Checkout conversion UX"]
      }
    ]
  }
];

export function getCompanyById(id) {
  return COMPANIES.find((c) => c.id === id) || COMPANIES[0];
}

export function getRoleById(companyId, roleId) {
  const company = getCompanyById(companyId);
  return company.roles.find((r) => r.id === roleId) || company.roles[0];
}

export function getPanelForRound(roundType) {
  return roundType === "hr" ? PANELISTS.hr : PANELISTS.technical;
}

export function getAllPanelists() {
  return [...PANELISTS.technical, ...PANELISTS.hr];
}
