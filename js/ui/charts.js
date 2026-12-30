// PanelPrep AI — Crisp Custom SVG Charts (Radar, Timeline, SHAP Bars, Aptitude Breakdown)

export function renderRadarChartSVG(axes) {
  // axes: [{ label, value (0-100) }]
  const size = 290;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 98;
  const n = axes.length;

  const angleFor = (i) => (Math.PI * 2 * i) / n - Math.PI / 2;
  const pt = (i, r) => [cx + Math.cos(angleFor(i)) * r, cy + Math.sin(angleFor(i)) * r];

  let grid = "";
  for (const level of [0.25, 0.5, 0.75, 1.0]) {
    const pts = axes.map((_, i) => pt(i, radius * level).join(",")).join(" ");
    grid += `<polygon points="${pts}" fill="none" stroke="rgba(148,163,184,0.18)" stroke-width="1"/>`;
  }

  let spokes = "";
  let labels = "";
  axes.forEach((a, i) => {
    const [x, y] = pt(i, radius);
    spokes += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="rgba(148,163,184,0.18)" stroke-width="1"/>`;
    const [lx, ly] = pt(i, radius + 24);
    const anchor = lx < cx - 10 ? "end" : lx > cx + 10 ? "start" : "middle";
    labels += `<text x="${lx}" y="${ly + 3}" text-anchor="${anchor}" fill="#cbd5e1" font-size="11" font-weight="600">${a.label}</text>`;
    labels += `<text x="${lx}" y="${ly + 16}" text-anchor="${anchor}" fill="#22d3ee" font-size="10" font-weight="700">${a.value}%</text>`;
  });

  const dataPts = axes.map((a, i) => pt(i, (Math.max(8, Math.min(100, a.value)) / 100) * radius).join(",")).join(" ");
  const dots = axes
    .map((a, i) => {
      const [dx, dy] = pt(i, (Math.max(8, Math.min(100, a.value)) / 100) * radius);
      return `<circle cx="${dx}" cy="${dy}" r="4.2" fill="#22d3ee" stroke="#0b0f17" stroke-width="1.8"/>`;
    })
    .join("");

  return `
    <svg viewBox="0 0 ${size} ${size}" class="chart-svg radar-svg" role="img" aria-label="6-Axis Performance Radar">
      ${grid}
      ${spokes}
      <polygon points="${dataPts}" fill="rgba(99,102,241,0.28)" stroke="#6366f1" stroke-width="2.4"/>
      ${dots}
      ${labels}
    </svg>
  `;
}

export function renderTimelineSVG(samples) {
  const w = 460;
  const h = 190;
  const padL = 36, padR = 16, padT = 18, padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const data = samples && samples.length >= 2
    ? samples.slice(-60)
    : [
        { eyeContact: 72, posture: 78, expression: 68 },
        { eyeContact: 75, posture: 80, expression: 71 },
        { eyeContact: 74, posture: 79, expression: 73 },
        { eyeContact: 78, posture: 82, expression: 75 }
      ];

  const xPos = (i) => padL + (i / Math.max(1, data.length - 1)) * plotW;
  const yPos = (val) => padT + (1 - Math.max(0, Math.min(100, val)) / 100) * plotH;

  const pathFor = (key) =>
    data.map((d, i) => `${i === 0 ? "M" : "L"}${xPos(i).toFixed(1)},${yPos(d[key]).toFixed(1)}`).join(" ");

  let yGrid = "";
  for (const tick of [0, 50, 100]) {
    const yy = yPos(tick);
    yGrid += `<line x1="${padL}" y1="${yy}" x2="${w - padR}" y2="${yy}" stroke="rgba(148,163,184,0.14)" stroke-dasharray="3 3"/>`;
    yGrid += `<text x="${padL - 8}" y="${yy + 4}" text-anchor="end" fill="#64748b" font-size="10">${tick}</text>`;
  }

  return `
    <svg viewBox="0 0 ${w} ${h}" class="chart-svg timeline-svg" role="img" aria-label="Body Language Timeline">
      ${yGrid}
      <path d="${pathFor("eyeContact")}" fill="none" stroke="#22d3ee" stroke-width="2.2" stroke-linecap="round"/>
      <path d="${pathFor("posture")}" fill="none" stroke="#6366f1" stroke-width="2.2" stroke-linecap="round"/>
      <path d="${pathFor("expression")}" fill="none" stroke="#10b981" stroke-width="2.2" stroke-linecap="round"/>
      <g transform="translate(${padL}, ${h - 10})" font-size="10" fill="#cbd5e1">
        <circle cx="0" cy="-3" r="3.5" fill="#22d3ee"/><text x="8" y="0">Eye Contact</text>
        <circle cx="88" cy="-3" r="3.5" fill="#6366f1"/><text x="96" y="0">Posture</text>
        <circle cx="156" cy="-3" r="3.5" fill="#10b981"/><text x="164" y="0">Expression</text>
      </g>
    </svg>
  `;
}

export function renderSHAPBarsHTML(attributions) {
  const top = (attributions || []).slice(0, 8);
  const maxAbs = Math.max(4, ...top.map((a) => Math.abs(a.impact)));
  return `
    <div class="shap-list">
      ${top.map((a) => {
        const pct = Math.min(48, (Math.abs(a.impact) / maxAbs) * 48);
        const isPos = a.impact >= 0;
        return `
          <div class="shap-row">
            <div class="shap-label">
              <span>${a.name}</span>
              <span class="mono muted">${a.value}%</span>
            </div>
            <div class="shap-track">
              <div class="shap-center"></div>
              <div class="shap-bar ${isPos ? "pos" : "neg"}" style="${isPos ? `left:50%;width:${pct}%` : `right:50%;width:${pct}%`}"></div>
            </div>
            <div class="shap-val ${isPos ? "pos" : "neg"} mono">${isPos ? "+" : ""}${a.impact.toFixed(1)}</div>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

export function renderAptitudeBarsHTML(categoryStats) {
  const entries = Object.entries(categoryStats || {});
  if (!entries.length) {
    return `<p class="muted">Aptitude test was skipped for this session. Take Round 1 for topic mastery analytics.</p>`;
  }
  return `
    <div class="apt-bars">
      ${entries.map(([cat, st]) => {
        const pct = Math.round((st.correct / Math.max(1, st.total)) * 100);
        const cls = pct >= 75 ? "good" : pct >= 50 ? "warn" : "bad";
        return `
          <div class="apt-bar-row">
            <div class="apt-bar-head">
              <span>${cat}</span>
              <span class="mono">${st.correct}/${st.total} (${pct}%)</span>
            </div>
            <div class="apt-bar-track">
              <div class="apt-bar-fill ${cls}" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      }).join("")}
    </div>
  `;
}
