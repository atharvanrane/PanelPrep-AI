// PanelPrep AI — Quantitative Aptitude Bank, Technical & HR Question Banks & Sample Resumes

export const APTITUDE_QUESTIONS = [
  {
    id: "q1",
    category: "Probability",
    difficulty: "Medium",
    tracks: ["all", "ml", "systems", "fullstack"],
    prompt: "A cloud service uses 3 independent redundant nodes, each with 90% uptime probability during peak traffic. What is the probability that at least ONE node stays online?",
    options: ["0.999", "0.972", "0.990", "0.729"],
    answer: 0,
    explanation: "P(at least one up) = 1 - P(all three down) = 1 - (0.1)³ = 1 - 0.001 = 0.999 (99.9%)."
  },
  {
    id: "q2",
    category: "Complexity",
    difficulty: "Easy",
    tracks: ["all", "systems", "fullstack", "ml"],
    prompt: "An algorithm processes an array of size n by performing binary search inside a single loop over all n elements. What is its tight worst-case time complexity?",
    options: ["O(n)", "O(n log n)", "O(log n)", "O(n²)"],
    answer: 1,
    explanation: "n iterations × O(log n) binary search per iteration yields O(n log n)."
  },
  {
    id: "q3",
    category: "Quantitative",
    difficulty: "Medium",
    tracks: ["all", "systems", "fullstack", "ml"],
    prompt: "Server A processes a batch job in 6 hours and Server B processes the same job in 4 hours. Working together, how long do they take to complete 2 such batch jobs?",
    options: ["2.4 hours", "4.8 hours", "5.0 hours", "3.6 hours"],
    answer: 1,
    explanation: "Combined rate = 1/6 + 1/4 = 5/12 job/hr. One job takes 12/5 = 2.4 hrs, so 2 jobs take 4.8 hrs."
  },
  {
    id: "q4",
    category: "Probability",
    difficulty: "Hard",
    tracks: ["all", "ml", "systems"],
    prompt: "A fraud detector has 99% sensitivity and 95% specificity. If 1% of transactions are fraudulent, roughly what is the probability a flagged transaction is actually fraud? (Bayes' Theorem)",
    options: ["~99.0%", "~50.0%", "~16.7%", "~83.2%"],
    answer: 2,
    explanation: "TP = 0.01×0.99 = 0.0099; FP = 0.99×0.05 = 0.0495. Precision = 0.0099 / (0.0099 + 0.0495) ≈ 0.1667 (16.7%). Base-rate fallacy!"
  },
  {
    id: "q5",
    category: "Data Interpretation",
    difficulty: "Medium",
    tracks: ["all", "fullstack", "systems", "ml"],
    prompt: "Monthly API traffic grew from 200M to 260M in Q1, then dropped 20% in Q2. What is the net percentage change compared to the start of Q1?",
    options: ["+10%", "+4%", "+8%", "-2%"],
    answer: 1,
    explanation: "Q2 = 260M × 0.80 = 208M. Net change = (208 - 200) / 200 = +4%."
  },
  {
    id: "q6",
    category: "Combinatorics",
    difficulty: "Medium",
    tracks: ["all", "ml", "systems", "fullstack"],
    prompt: "In how many distinct ways can a team pick 3 microservices out of 7 candidates to deploy in Phase 1 (order does not matter)?",
    options: ["210", "35", "21", "42"],
    answer: 1,
    explanation: "C(7, 3) = (7 × 6 × 5) / (3 × 2 × 1) = 35."
  },
  {
    id: "q7",
    category: "Logical",
    difficulty: "Medium",
    tracks: ["all", "systems", "fullstack", "ml"],
    prompt: "What is the next number in the sequence: 3, 7, 15, 31, 63, __ ?",
    options: ["95", "126", "127", "128"],
    answer: 2,
    explanation: "Pattern: a(n) = 2 × a(n-1) + 1 (equivalently 2^(n+1) - 1). 2 × 63 + 1 = 127."
  },
  {
    id: "q8",
    category: "Quantitative",
    difficulty: "Medium",
    tracks: ["all", "systems", "fullstack", "ml"],
    prompt: "An engineer cuts API latency from 400 ms to 250 ms. By what percentage was latency reduced, and what is the throughput speedup factor (assuming single-threaded)?",
    options: [
      "37.5% reduction, 1.6x speedup",
      "60% reduction, 1.6x speedup",
      "37.5% reduction, 1.375x speedup",
      "40% reduction, 2.0x speedup"
    ],
    answer: 0,
    explanation: "Reduction = (400 - 250)/400 = 37.5%. Speedup = 400 / 250 = 1.6x."
  },
  {
    id: "q9",
    category: "Logical",
    difficulty: "Hard",
    tracks: ["all", "systems", "ml", "fullstack"],
    prompt: "You have 8 identical-looking hardware chips; 1 is slightly heavier. Using a two-pan balance scale, what is the minimum number of weighings guaranteed to identify the heavier chip?",
    options: ["1", "2", "3", "4"],
    answer: 1,
    explanation: "Weigh 3 vs 3. If unequal, weigh 1 vs 1 from the heavier group. If equal, weigh the remaining 1 vs 1. Guaranteed in 2 weighings (log₃ 9 = 2)."
  },
  {
    id: "q10",
    category: "Statistics",
    difficulty: "Medium",
    tracks: ["all", "ml", "systems"],
    prompt: "A latency dataset has 9 requests at 20 ms and 1 outlier request at 1000 ms. Which summary pair best illustrates the outlier distortion?",
    options: [
      "Mean = 118 ms, Median = 20 ms",
      "Mean = 20 ms, Median = 118 ms",
      "Mean = 100 ms, Median = 50 ms",
      "Mean = 118 ms, Median = 118 ms"
    ],
    answer: 0,
    explanation: "Sum = 9×20 + 1000 = 1180 -> Mean = 118 ms, while the middle value (Median / p50) stays at 20 ms."
  },
  {
    id: "q11",
    category: "Data Interpretation",
    difficulty: "Easy",
    tracks: ["all", "fullstack", "systems", "ml"],
    prompt: "If a caching layer achieves a 90% hit rate (1 ms hit latency) and cache misses hit the database (51 ms latency), what is the expected average read latency?",
    options: ["5.1 ms", "6.0 ms", "10.0 ms", "26.0 ms"],
    answer: 1,
    explanation: "E[L] = 0.90 × 1 ms + 0.10 × 51 ms = 0.9 + 5.1 = 6.0 ms."
  },
  {
    id: "q12",
    category: "Complexity",
    difficulty: "Hard",
    tracks: ["all", "systems", "ml", "fullstack"],
    prompt: "A hash table uses open addressing with a load factor α approaching 0.99. What happens to the expected number of probes for an unsuccessful lookup?",
    options: [
      "Stays strictly O(1)",
      "Drops to O(log n)",
      "Grows sharply toward O(n) clustering",
      "Becomes O(√n) regardless of hash"
    ],
    answer: 2,
    explanation: "With linear probing near α → 1, expected probes grow as ½(1 + 1/(1-α)²), causing severe clustering and latency spikes."
  },
  {
    id: "q13",
    category: "Quantitative",
    difficulty: "Easy",
    tracks: ["all", "systems", "fullstack", "ml"],
    prompt: "A data packet travels 300 km at 60 km/ms (fiber model) and returns at 100 km/ms. What is the average speed over the full round trip?",
    options: ["80 km/ms", "75 km/ms", "72 km/ms", "78 km/ms"],
    answer: 1,
    explanation: "Harmonic mean: total distance 600 km / (300/60 + 300/100) = 600 / (5 + 3) = 75 km/ms."
  },
  {
    id: "q14",
    category: "Probability",
    difficulty: "Medium",
    tracks: ["all", "ml", "systems", "fullstack"],
    prompt: "In an A/B test, you run 20 independent significance tests each at α = 0.05 when there is actually NO real effect. What is the probability of seeing at least one false positive?",
    options: ["5%", "10%", "64%", "95%"],
    answer: 2,
    explanation: "1 - (1 - 0.05)²⁰ = 1 - 0.95²⁰ ≈ 1 - 0.358 = 64.2% (multiple-testing problem!)."
  },
  {
    id: "q15",
    category: "Combinatorics",
    difficulty: "Hard",
    tracks: ["all", "systems", "ml", "fullstack"],
    prompt: "A DAG of 4 tasks (A, B, C, D) requires A to finish before B and C, and both B and C to finish before D. How many valid sequential execution orders exist?",
    options: ["2", "4", "6", "12"],
    answer: 0,
    explanation: "A must be first, D must be last; only B and C can swap -> 2 valid topological sorts: ABDC? No: ABCD and ACBD."
  }
];

export const SAMPLE_RESUMES = {
  fy_student: {
    label: "FY College Student (Beginner / CS)",
    text: `Kabir Patil
kabir.patil@example.com | Pune, India

SUMMARY
First-year (FY) B.Tech Computer Engineering student passionate about programming, problem solving, and learning how software and AI work. Currently building foundational projects and exploring web development.

SKILLS
Languages: C, Python, HTML, CSS
Tools & Basics: Git, VS Code, Problem Solving, Loops, Arrays, Functions

EDUCATION
B.Tech in Computer Engineering — First Year (2026 – 2030)
Coursework: C Programming, Engineering Mathematics, Basic Electronics

PROJECTS
• Student Grade Calculator: Console program in C using arrays, functions, and conditionals to compute semester GPA and subject grades.
• Personal Portfolio Webpage: Simple responsive webpage built with HTML and CSS showcasing my college mini-projects and interests.

ACTIVITIES
• Member, College Coding Club — participated in 1 beginner hackathon and weekly logic-puzzle sessions.`
  },
  fullstack: {
    label: "Full-Stack SDE (React / Node / Cloud)",
    text: `Aarav Sharma
aarav.sharma@example.com | github.com/aaravsharma | Bengaluru, India

SUMMARY
Full-Stack Software Engineer with 3.5 years of experience building scalable React, TypeScript, and Node.js platforms handling 180k daily active users. Strong focus on performance optimization, distributed caching, and clean API architecture.

SKILLS
Languages: TypeScript, JavaScript, Python, SQL, HTML, CSS
Frontend: React, Next.js, State Management, WebSockets, Canvas, Accessibility, Testing
Backend: Node.js, REST, GraphQL, Microservices, Redis, Kafka, PostgreSQL, MongoDB
Cloud & DevOps: AWS, Docker, Kubernetes, CI/CD, Git, Monitoring

EXPERIENCE
Software Engineer II — PulseDesk SaaS (2023 – Present)
• Architected a real-time collaborative dashboard in React and WebSockets, reducing render latency by 42% and cutting p95 API latency from 480ms to 190ms via Redis caching.
• Migrated monolithic billing webhooks to event-driven Kafka consumers processing 1.2M events/day with 99.98% reliability and idempotency keys.
• Led a 4-person frontend accessibility initiative achieving WCAG AA compliance and increasing enterprise demo conversion by 14%.

Software Engineer — QuickRoute Apps (2021 – 2023)
• Built REST and GraphQL microservices in Node.js and PostgreSQL for order tracking across 60+ cities.
• Implemented automated CI/CD pipelines using Docker and GitHub Actions, lowering deployment failures by 35%.

PROJECTS
• StreamBoard (Open Source): Lightweight real-time telemetry UI using HTML5 Canvas and WebSockets supporting 10k data points/sec at 60fps.
• RateGuard Middleware: Distributed sliding-window rate limiter written in TypeScript + Redis supporting multi-region burst policies.

EDUCATION
B.Tech in Computer Science & Engineering, NIT Surathkal (2017 – 2021) — CGPA 8.7/10`
  },
  ml: {
    label: "ML / AI Engineer (PyTorch / LLMs / RAG)",
    text: `Meera Krishnan
meera.krishnan@example.com | linkedin.com/in/meerakr | San Francisco, CA

SUMMARY
Machine Learning Engineer with 4 years of experience shipping deep learning, NLP, and production RAG/LLM systems. Passionate about rigorous evaluation, low-latency inference, and measurable business impact.

SKILLS
Languages: Python, SQL, C++, Bash
AI / ML / DL: PyTorch, TensorFlow, Transformers, LLM, RAG, Embeddings, NLP, Deep Learning, Machine Learning, Scikit-learn, XGBoost, Feature Engineering, Fine-Tuning, Evaluation, Computer Vision
Data & MLOps: Docker, Kubernetes, AWS, Vector Database, Pandas, Spark, Airflow, MLOps, Statistics, Probability, A/B Testing

EXPERIENCE
Senior ML Engineer — InsightForge AI (2023 – Present)
• Designed a hybrid BM25 + dense vector RAG pipeline using PyTorch and FAISS over 12M enterprise docs, improving answer groundedness from 68% to 91% and lowering hallucinations by 54%.
• Quantized a 7B transformer reranker (INT8/LoRA fine-tuning), reducing GPU inference cost by 48% and p95 latency from 620ms to 175ms.
• Built automated offline LLM evaluation suites and online A/B drift monitoring pipelines.

Data Scientist — NovaPay Risk (2021 – 2023)
• Trained imbalanced fraud detection models with XGBoost and calibrated SHAP explainability, increasing PR-AUC by 19% and saving $2.1M annually in chargebacks.
• Created leak-free feature engineering pipelines across 40M+ daily payment transactions using Spark and SQL.

PROJECTS
• MedSummarize: Clinical note extraction pipeline with transformer entity linking and human-in-the-loop confidence routing.
• FastEmbedBench: Benchmark suite evaluating cosine retrieval recall vs latency across quantized embedding models.

EDUCATION
M.S. in Data Science & Artificial Intelligence, Georgia Tech (2019 – 2021) — GPA 3.9/4.0`
  },
  backend: {
    label: "Backend & Distributed Systems (Go / Java / Kafka)",
    text: `Rohan Verma
rohan.verma@example.com | github.com/rohanverma | Seattle, WA

SUMMARY
Backend Engineer with 5 years of experience architecting fault-tolerant distributed systems, high-throughput payment ledgers, and low-latency APIs on Kubernetes and AWS.

SKILLS
Languages: Go, Java, Python, SQL, C++
Backend & Data: Distributed Systems, Microservices, Kafka, Redis, PostgreSQL, gRPC, REST, ACID, System Design, Caching, Load Balancing, Concurrency
Infrastructure: Kubernetes, Docker, Terraform, AWS, Linux, Prometheus, Grafana, CI/CD, Security, Encryption, Incident Response

EXPERIENCE
Senior Backend Engineer — CoreLedger Tech (2022 – Present)
• Designed a double-entry distributed ledger in Go and PostgreSQL handling 8,500 TPS with strict ACID invariants and idempotency keys, cutting reconciliation discrepancies to zero.
• Resolved cascading retry storms during regional failovers by introducing jittered exponential backoff and circuit breakers, raising SLO availability from 99.91% to 99.992%.
• Tuned JVM garbage collection and Kafka partitioning strategy, saving $180k/year in cloud compute spend.

Backend Engineer — CloudMesh Inc. (2020 – 2022)
• Built gRPC control-plane services deployed across multi-region EKS Kubernetes clusters managed via Terraform.
• Led 6 high-severity incident postmortems and authored automated chaos-testing playbooks reducing MTTR by 41%.

PROJECTS
• ShardKV: Raft-inspired replicated key-value store in Go supporting leader election, snapshots, and linearizable reads.
• TracePulse: Zero-overhead OpenTelemetry span collector and latency histogram visualizer.

EDUCATION
B.E. in Computer Engineering, Pune Institute of Computer Technology (2016 – 2020)`
  }
};

export const TECHNICAL_QUESTION_BANK = {
  systems: [
    {
      id: "sys_design_scale",
      panelistId: "arjun_arch",
      prompt: "Suppose {company} experiences a sudden 10x traffic spike on our core write API. Walk me through how you would protect the database, avoid retry storms, and keep p99 latency bounded.",
      concepts: ["rate limit", "queue", "kafka", "backpressure", "cache", "redis", "backoff", "jitter", "circuit breaker", "shard", "replica", "autoscaling", "load balancer", "idempotency"],
      idealHint: "Address edge rate limiting, token-bucket shedding, async buffering (Kafka/SQS), read replicas + Redis caching, circuit breakers with jittered exponential backoff, and idempotency keys."
    },
    {
      id: "sys_consistency",
      panelistId: "arjun_arch",
      prompt: "When designing a high-throughput service for {role}, how do you decide between strong consistency and eventual consistency? Give a concrete failure mode you've either seen or would guard against.",
      concepts: ["cap", "consistency", "availability", "partition", "quorum", "acid", "saga", "idempotent", "replication", "stale", "ledger", "latency", "trade-off"],
      idealHint: "Tie consistency directly to business invariants (strong for payments/inventory locks, eventual for feeds/analytics) and mention network partitions, split-brain, or compensating transactions."
    },
    {
      id: "sys_algo",
      panelistId: "elena_ml",
      prompt: "Design a distributed rate limiter that allows 100 requests per minute per user across 20 stateless API servers. What data structure and algorithm do you choose, and what are the exact time/space and race-condition trade-offs?",
      concepts: ["sliding window", "token bucket", "leaky bucket", "redis", "lua", "atomic", "ttl", "hash", "clock skew", "race condition", "o(1)", "memory", "approximate"],
      idealHint: "Compare fixed window vs sliding window log/counter vs token bucket. Highlight Redis atomic Lua scripts or INCR+EXPIRE to prevent race conditions and local approximation for lower RTT."
    },
    {
      id: "sys_debug",
      panelistId: "marcus_em",
      prompt: "Tell me about the gnarliest production bug, latency regression, or outage you personally owned. How did you isolate the root cause, communicate under pressure, and prevent recurrence?",
      concepts: ["root cause", "metrics", "logs", "trace", "rollback", "postmortem", "alert", "slo", "test", "latency", "memory", "timeout", "mitigation", "ownership"],
      idealHint: "Use STAR: quantify blast radius, describe hypothesis-driven debugging (traces/metrics/logs), immediate mitigation vs long-term fix, and concrete prevention (chaos test, alert, SLO)."
    }
  ],
  ml: [
    {
      id: "ml_eval",
      panelistId: "elena_ml",
      prompt: "If you deploy a deep learning or LLM model for {company} and offline validation metrics jump 8% but online user engagement drops, what are your top hypotheses and how would you debug it?",
      concepts: ["data leakage", "distribution shift", "drift", "covariate", "latency", "proxy metric", "offline", "online", "a/b test", "bias", "overfitting", "precision", "recall", "hallucination", "calibration"],
      idealHint: "Check train/serve skew, temporal data leakage, proxy-vs-business metric misalignment, latency degradation, novelty effects, and cohort-level error slices."
    },
    {
      id: "ml_arch",
      panelistId: "arjun_arch",
      prompt: "Walk me through how you would take a large transformer or deep neural model from notebook to a cost-effective, low-latency production endpoint serving thousands of requests per second at {company}.",
      concepts: ["quantization", "distillation", "batching", "dynamic batching", "onnx", "tensorrt", "kv cache", "gpu", "cpu", "caching", "fallback", "autoscaling", "latency", "throughput", "memory", "lora"],
      idealHint: "Cover distillation/quantization (FP16/INT8), dynamic batching, KV caching, semantic/embedding caching, GPU right-sizing, p99 latency budgets, and shadow rollouts."
    },
    {
      id: "ml_fundamentals",
      panelistId: "elena_ml",
      prompt: "Why does self-attention scale quadratically with sequence length, and how do gradient flow issues or overfitting manifest when training deep networks? How would you mitigate each?",
      concepts: ["quadratic", "o(n^2)", "dot product", "softmax", "flash attention", "sparse", "regularization", "dropout", "layer norm", "residual", "skip connection", "clipping", "weight decay", "vanishing", "exploding", "bias", "variance"],
      idealHint: "Explain QK^T matrix is N×N -> O(N²d); mention FlashAttention/sparse attention; residual connections & LayerNorm for gradient flow; dropout, weight decay, early stopping for overfitting."
    },
    {
      id: "ml_ship",
      panelistId: "marcus_em",
      prompt: "Tell me about an ML or data-driven system you built where the first model wasn't good enough. What measurable iterations made the biggest difference — data, features, or architecture?",
      concepts: ["error analysis", "feature", "baseline", "metric", "auc", "f1", "precision", "recall", "label", "noise", "iteration", "ablation", "impact", "data quality"],
      idealHint: "Strong ML engineers start with a simple baseline, run slice-based error analysis, fix data/label quality first, and quantify gains via controlled ablations."
    }
  ],
  fullstack: [
    {
      id: "fs_perf",
      panelistId: "elena_ml",
      prompt: "Imagine a real-time dashboard at {company} stutters and drops frames when streaming 5,000 updates per second. How do you diagnose the bottleneck and architect a smooth 60fps experience?",
      concepts: ["render", "virtualization", "debounce", "throttle", "requestanimationframe", "canvas", "worker", "memo", "re-render", "profiler", "bundle", "state", "batch", "memory leak", "dom"],
      idealHint: "Use DevTools Performance profiler, decouple WebSocket ingestion from React render cycles via ring buffer + requestAnimationFrame, virtualize lists or switch heavy plots to Canvas/Web Worker."
    },
    {
      id: "fs_arch",
      panelistId: "arjun_arch",
      prompt: "Design the end-to-end architecture for a collaborative workspace feature for {role} (real-time sync, offline edits, permissions, and persistent storage). Where are the hardest edge cases?",
      concepts: ["websocket", "sse", "crdt", "ot", "conflict", "optimistic", "cache", "rbac", "auth", "database", "index", "pagination", "retry", "offline", "consistency"],
      idealHint: "Discuss optimistic UI updates, WebSocket pub/sub fanout, conflict resolution (CRDT/OT/version vectors), offline IndexedDB queue, and server-side RBAC enforcement."
    },
    {
      id: "fs_api",
      panelistId: "elena_ml",
      prompt: "How do you decide between REST, GraphQL, and streaming APIs for a complex web product, and what database/API optimizations do you apply first when an endpoint feels sluggish?",
      concepts: ["rest", "graphql", "n+1", "index", "pagination", "cursor", "cache", "cdn", "etag", "payload", "compression", "query plan", "explain", "connection pool"],
      idealHint: "Compare caching/simplicity of REST vs flexible client queries in GraphQL (watch N+1 via DataLoader), EXPLAIN ANALYZE indexes, cursor pagination, and HTTP/Redis caching."
    },
    {
      id: "fs_ship",
      panelistId: "marcus_em",
      prompt: "Walk me through a user-facing product feature you shipped end-to-end where you had to balance polish, engineering debt, and a tight deadline. How did you validate it actually worked?",
      concepts: ["scope", "trade-off", "mvp", "telemetry", "metrics", "a/b", "accessibility", "testing", "monitoring", "feedback", "conversion", "latency", "ownership"],
      idealHint: "Highlight pragmatic scoping, explicit debt tracking, automated tests, telemetry/adoption metrics, and post-launch iteration."
    }
  ]
};

export const HR_QUESTION_BANK = [
  {
    id: "hr_motivation",
    panelistId: "priya_hr",
    prompt: "Walk me through your career story so far and tell us honestly: why {company}, and why this {role} role right now?",
    concepts: ["mission", "impact", "growth", "alignment", "problem", "scale", "team", "learn", "value", "product"],
    idealHint: "Connect a crisp narrative arc from your past experience to a specific challenge at the company, avoiding generic praise."
  },
  {
    id: "hr_conflict",
    panelistId: "claire_bar",
    prompt: "Tell me about a time you strongly disagreed with a senior teammate, manager, or product stakeholder on a technical or priority decision. How did you handle it and what happened?",
    concepts: ["data", "listen", "empathy", "perspective", "compromise", "disagree", "commit", "outcome", "feedback", "respect", "trade-off", "evidence"],
    idealHint: "Demonstrate low ego, objective data-backed discussion, listening to the other side's constraints, and disagree-and-commit professionalism."
  },
  {
    id: "hr_failure",
    panelistId: "claire_bar",
    prompt: "Give me an example of a meaningful failure, missed commitment, or blind spot from your past work. Own your role in it directly — what changed in how you operate afterward?",
    concepts: ["mistake", "accountability", "owned", "learned", "process", "prevention", "feedback", "changed", "honest", "reflection", "outcome"],
    idealHint: "Avoid humble-brags! State a real error, take personal ownership ('I missed...' not 'they didn't...'), share what you changed structurally, and prove it stuck."
  },
  {
    id: "hr_ambiguity",
    panelistId: "david_partner",
    prompt: "At {company}, requirements often shift mid-quarter. Describe a time you stepped into an ambiguous project with unclear ownership and still drove measurable results.",
    concepts: ["ambiguity", "clarify", "stakeholder", "plan", "milestone", "prioritize", "risk", "align", "impact", "metric", "shipped", "initiative"],
    idealHint: "Show proactive structure: aligning stakeholders on success metrics, breaking ambiguity into small milestones, communicating risks early, and delivering measurable impact."
  },
  {
    id: "hr_ethics",
    panelistId: "priya_hr",
    prompt: "Imagine you're hours before a major launch and discover a subtle edge case that affects 1% of users — delaying upsets leadership, shipping risks trust. What do you do, and how do you communicate it?",
    concepts: ["trust", "transparency", "risk", "blast radius", "mitigation", "rollback", "feature flag", "user", "safety", "escalate", "options"],
    idealHint: "Quantify severity & blast radius, propose options (feature flag, targeted guardrail, staged rollout, or delay) with clear recommendation, and uphold user trust."
  },
  {
    id: "hr_vision",
    panelistId: "david_partner",
    prompt: "Looking ahead 2–3 years, what kind of engineer or leader do you want to become, and what is one honest skill gap you are actively working to close right now?",
    concepts: ["growth", "mentor", "architecture", "leadership", "impact", "gap", "practice", "feedback", "learning", "ownership", "system"],
    idealHint: "Share an ambitious yet grounded trajectory aligned with the role, and pair a genuine skill gap with concrete actions you're already taking."
  }
];

// Level-Adaptive Question Banks so FY students, Freshers, and Juniors get FAIR, realistic interviews!
export const TIERED_TECHNICAL_QUESTIONS = {
  student_junior: [
    {
      id: "fy_ds_basics",
      panelistId: "elena_ml",
      prompt: "No stress about fancy jargon — imagine you have a list of 100 student names and want to check quickly if a friend's name is in it. How would you search for it, and what changes if the list is sorted alphabetically?",
      concepts: ["array", "list", "loop", "check", "one by one", "linear", "sorted", "middle", "half", "binary search", "faster", "dictionary", "hash"],
      idealHint: "Compare checking one by one (linear search) vs jumping to the middle when sorted (binary search) — or using a lookup table/dictionary."
    },
    {
      id: "fy_debugging",
      panelistId: "marcus_em",
      prompt: "When you're writing a program for class or a mini-project and it prints the wrong output or crashes, what exact steps do you follow to find and fix the bug?",
      concepts: ["print", "debug", "error", "message", "line", "google", "read", "test", "input", "break", "step", "logic", "edge case", "friend", "documentation"],
      idealHint: "Show calm curiosity: read the error message, trace with small inputs or print statements, isolate the broken line, and test the fix."
    },
    {
      id: "fy_oop_web",
      panelistId: "arjun_arch",
      prompt: "Let's keep it super practical: if you wanted to build a simple college attendance tracker app for your friends, what basic information would you need to store, and what are the first 2 screens or features you'd create?",
      concepts: ["student", "name", "date", "subject", "present", "absent", "percentage", "table", "list", "login", "button", "save", "database", "file", "simple"],
      idealHint: "Think clearly like a builder: define the basic data (student, subject, date, status), keep the first version small and useful, and show user empathy."
    },
    {
      id: "fy_learning",
      panelistId: "elena_ml",
      prompt: "Since you're in your early college years, tell me about a coding or math topic that confused you at first — how did you break it down until it finally made sense?",
      concepts: ["practice", "example", "video", "youtube", "notes", "break", "small", "loop", "pointer", "recursion", "function", "math", "code", "understood", "friend"],
      idealHint: "Self-awareness matters most at FY level! Walk through a genuine struggle and the learning method that worked for you."
    }
  ],
  fresher_intern: [
    {
      id: "fr_complexity",
      panelistId: "elena_ml",
      prompt: "Suppose you write a function with a loop inside another loop to check for duplicate elements in an array. Why does that slow down on big inputs, and how would you speed it up?",
      concepts: ["nested", "o(n^2)", "slow", "hash", "set", "map", "dictionary", "o(n)", "sort", "memory", "space", "trade-off", "duplicate"],
      idealHint: "Identify O(n²) nested-loop slowdown, switch to a HashSet/Map for O(n) time with O(n) extra space, or sorting for O(n log n)."
    },
    {
      id: "fr_api_db",
      panelistId: "arjun_arch",
      prompt: "Walk me through what happens behind the scenes when a user clicks 'Login' on a web app — from the browser all the way to the backend and database.",
      concepts: ["request", "http", "post", "api", "server", "password", "hash", "database", "query", "token", "jwt", "session", "cookie", "response", "https"],
      idealHint: "Trace HTTP POST → backend validates input → checks hashed password in DB → returns session cookie/token → browser stores & uses it."
    },
    {
      id: "fr_git_bug",
      panelistId: "marcus_em",
      prompt: "Tell me about a college, hackathon, or internship project where something broke right before a demo or deadline. What did you do to figure it out and get it working?",
      concepts: ["bug", "error", "logs", "git", "revert", "debug", "team", "deadline", "test", "fix", "demo", "backup", "root cause"],
      idealHint: "Highlight calm problem-solving, checking recent changes/logs, collaborating with teammates, and keeping scope focused for the demo."
    },
    {
      id: "fr_sql_model",
      panelistId: "arjun_arch",
      prompt: "In a student/project database — say for an online store or campus portal — what are two key tables you'd design, and how would you link them cleanly?",
      concepts: ["table", "primary key", "foreign key", "id", "join", "user", "order", "relationship", "index", "sql", "schema", "one to many"],
      idealHint: "Describe clean tables with primary keys, foreign key relationships (e.g., users → orders), and basic awareness of indexing/joins."
    }
  ],
  junior: [
    {
      id: "jr_perf",
      panelistId: "elena_ml",
      prompt: "Imagine a page or API endpoint you built suddenly feels slow once you have 5,000 rows of real data instead of 50 test rows. What are the first three things you'd check?",
      concepts: ["index", "query", "pagination", "n+1", "cache", "loop", "logs", "profiler", "network", "payload", "database", "explain"],
      idealHint: "Check slow DB queries/missing indexes, unpaginated payloads, N+1 loops, and add basic caching or query profiling."
    },
    {
      id: "jr_review",
      panelistId: "marcus_em",
      prompt: "Tell me about a tricky bug you fixed or a pull request review that taught you a better way to structure your code. What changed in how you write code afterward?",
      concepts: ["review", "feedback", "refactor", "clean", "test", "readable", "bug", "edge case", "error handling", "learned", "ci"],
      idealHint: "Show coachability, concrete code improvement (tests, modularity, edge cases), and lasting engineering habits."
    },
    {
      id: "jr_api_design",
      panelistId: "arjun_arch",
      prompt: "When building a new REST endpoint that modifies data (like creating an order or booking), what edge cases and error states do you handle before shipping it?",
      concepts: ["validation", "auth", "status code", "400", "404", "duplicate", "retry", "timeout", "database", "transaction", "logging", "test"],
      idealHint: "Cover input validation, auth/permissions, proper HTTP codes, duplicate submits/idempotency, error handling, and unit tests."
    },
    {
      id: "jr_tradeoff",
      panelistId: "elena_ml",
      prompt: "Walk me through a feature where you chose a simpler solution over a more complex one so you could ship on time. How did you decide what was good enough?",
      concepts: ["simple", "scope", "mvp", "deadline", "trade-off", "maintainable", "debt", "feedback", "iterate", "requirement"],
      idealHint: "Demonstrate pragmatic judgment: shipping clean value now while keeping doors open to iterate later."
    }
  ]
};

export const TIERED_HR_QUESTIONS = {
  student_junior: [
    {
      id: "fy_hr_why_cs",
      panelistId: "priya_hr",
      prompt: "Tell us a little about yourself — what excites you most about technology right now, and what kind of things do you hope to build during college?",
      concepts: ["excited", "enjoy", "curious", "build", "app", "website", "ai", "game", "learn", "college", "future", "problem"],
      idealHint: "Be authentic and enthusiastic! Share what sparked your curiosity and one real thing you'd love to build."
    },
    {
      id: "fy_hr_team",
      panelistId: "claire_bar",
      prompt: "Tell me about a group assignment, college club task, or hackathon where teammates had different ideas or someone wasn't pulling their weight. How did you handle it?",
      concepts: ["talk", "listen", "team", "divide", "help", "compromise", "deadline", "finish", "respect", "communicate", "plan"],
      idealHint: "Show empathy, calm communication, dividing tasks clearly, and helping the group finish smoothly."
    },
    {
      id: "fy_hr_stuck",
      panelistId: "claire_bar",
      prompt: "Be honest — everyone gets stuck when starting out. Tell me about a time you struggled with a subject, exam, or coding problem and how you bounced back.",
      concepts: ["struggled", "failed", "stuck", "asked", "practice", "consistency", "improved", "learned", "mistake", "effort", "confidence"],
      idealHint: "Own the struggle honestly, show resilience, and explain the habit or mindset shift that helped you improve."
    },
    {
      id: "fy_hr_goals",
      panelistId: "david_partner",
      prompt: "Looking ahead over the next 12 months at college, what is one technical skill and one soft skill you really want to get better at?",
      concepts: ["skill", "communication", "speaking", "confidence", "dsa", "python", "web", "project", "practice", "internship", "goal"],
      idealHint: "Pick realistic, concrete 1-year goals and mention one small weekly action you'll take to hit them."
    }
  ],
  fresher_intern: [
    {
      id: "fr_hr_intro",
      panelistId: "priya_hr",
      prompt: "Walk me through your journey through college and projects so far — why does starting your career at {company} appeal to you?",
      concepts: ["learn", "grow", "team", "project", "mission", "mentorship", "product", "impact", "culture", "excited"],
      idealHint: "Tell a crisp 60-second story linking your projects/interests to what makes {company} a great place to grow."
    },
    {
      id: "fr_hr_team",
      panelistId: "claire_bar",
      prompt: "Tell me about a time in a group project, club, or internship where you disagreed with a teammate's approach. How did you work through it?",
      concepts: ["listen", "data", "talk", "compromise", "test", "respect", "agreed", "outcome", "team", "feedback"],
      idealHint: "Focus on respectful listening, testing ideas objectively, and keeping the team outcome ahead of ego."
    },
    {
      id: "fr_hr_mistake",
      panelistId: "claire_bar",
      prompt: "Describe a real mistake you made in a project, hackathon, or internship. What did you own up to, and how did it change the way you work?",
      concepts: ["mistake", "owned", "honest", "fixed", "learned", "process", "check", "test", "better", "communication"],
      idealHint: "Own it directly without blaming teammates, share the fix, and show one habit you changed permanently."
    },
    {
      id: "fr_hr_deadline",
      panelistId: "david_partner",
      prompt: "Imagine you're given an unfamiliar task during your first internship week and you're stuck for 2 hours. When do you keep researching vs ask a mentor for help?",
      concepts: ["research", "docs", "try", "timebox", "ask", "specific", "context", "mentor", "learn", "unblock"],
      idealHint: "Great juniors timebox ~30–60 mins, check docs/logs, then ask a clear question showing what they already tried."
    }
  ]
};
