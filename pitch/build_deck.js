const pptxgen = require("pptxgenjs");

const C = {
  bg: "0A0E17",
  panel: "121826",
  panel2: "171F30",
  line: "232C40",
  blue: "5A8CFF",
  blueDim: "2E3A5C",
  red: "FF4757",
  redDim: "4A2530",
  green: "34C77A",
  greenDim: "1F3B2E",
  amber: "F0B429",
  text: "E6EAF0",
  muted: "8A93A6",
  mutedDark: "5A6479",
  white: "FFFFFF",
};

const FONT_TITLE = "Cambria";
const FONT_BODY = "Calibri";
const FONT_MONO = "Consolas";

function newPres() {
  const p = new pptxgen();
  p.layout = "LAYOUT_WIDE"; // 13.3 x 7.5
  p.defineSlideMaster({
    title: "DARK",
    background: { color: C.bg },
  });
  return p;
}

function bgSlide(p, opts = {}) {
  const s = p.addSlide({ masterName: "DARK" });
  return s;
}

function chip(s, text, x, y, w, h, fg, bgc, opts = {}) {
  s.addShape("roundRect", { x, y, w, h, rectRadius: 0.08, fill: { color: bgc }, line: { color: bgc } });
  s.addText(text, {
    x, y, w, h, align: "center", valign: "middle",
    fontFace: opts.mono ? FONT_MONO : FONT_BODY, fontSize: opts.fontSize || 11, bold: opts.bold !== false, color: fg,
    charSpacing: opts.tracking || 0,
  });
}

function pageNum(s, p, n) {
  s.addText(`${n}`, { x: 12.55, y: 7.08, w: 0.5, h: 0.3, fontFace: FONT_MONO, fontSize: 9, color: C.mutedDark, align: "right" });
  s.addText("FinSpark'26 · AI-Driven Telemetry-Transaction Correlation", { x: 0.5, y: 7.08, w: 8, h: 0.3, fontFace: FONT_BODY, fontSize: 9, color: C.mutedDark });
}

function eyebrow(s, text, x, y, color = C.blue) {
  s.addText(text.toUpperCase(), { x, y, w: 6, h: 0.35, fontFace: FONT_BODY, fontSize: 12, bold: true, color, charSpacing: 2 });
}

/* ---------------------------------------------------------------- */
const pres = newPres();

/* ============ SLIDE 1 — TITLE ============ */
{
  const s = bgSlide(pres);
  // ambient grid dots motif (signature element repeated across deck)
  for (let i = 0; i < 6; i++) {
    s.addShape("ellipse", { x: 10.6 + (i % 3) * 0.9, y: 0.7 + Math.floor(i / 3) * 0.9, w: 0.06, h: 0.06, fill: { color: C.blueDim } });
  }
  s.addText("FINSPARK '26", { x: 0.7, y: 0.7, w: 4, h: 0.4, fontFace: FONT_BODY, fontSize: 13, bold: true, color: C.blue, charSpacing: 3 });
  s.addText("Problem Statement 2 · Cybersecurity Track", { x: 0.7, y: 1.05, w: 6, h: 0.35, fontFace: FONT_BODY, fontSize: 12, color: C.muted });

  s.addText("AI-Driven Correlation of\nCybersecurity Telemetry &\nTransactional Behaviour", {
    x: 0.7, y: 2.5, w: 10.5, h: 2.6, fontFace: FONT_TITLE, fontSize: 40, bold: true, color: C.white, lineSpacingMultiple: 1.05,
  });
  s.addText("A fraud engine that reads the network you logged in from, not just the money you moved.", {
    x: 0.7, y: 5.15, w: 9.5, h: 0.6, fontFace: FONT_BODY, italic: true, fontSize: 15, color: C.muted,
  });

  // signature: three chips showing the fusion concept, bottom
  const items = [{ t: "TELEMETRY", c: C.blue, bgc: C.blueDim }, { t: "+ BEHAVIOUR", c: C.amber, bgc: "3A3020" }, { t: "= RISK SCORE", c: C.red, bgc: C.redDim }];
  let x = 0.7;
  items.forEach((it) => {
    chip(s, it.t, x, 6.15, 2.0, 0.5, it.c, it.bgc, { mono: true, fontSize: 12, tracking: 1 });
    x += 2.25;
  });
  pageNum(s, pres, 1);
}

/* ============ SLIDE 2 — THE PROBLEM ============ */
{
  const s = bgSlide(pres);
  eyebrow(s, "The Problem");
  s.addText("Banks watch the money. Attackers exploit everything else.", {
    x: 0.7, y: 1.1, w: 11.5, h: 0.9, fontFace: FONT_TITLE, fontSize: 27, bold: true, color: C.white,
  });

  s.addText(
    "Traditional fraud systems score a single dimension: the transaction. A large, sudden transfer trips an alert. But a ₹5,000 transfer sent from a compromised session, through a VPN, from an unrecognised device, at 3 AM — looks perfectly ordinary to that system.",
    { x: 0.7, y: 2.05, w: 6.6, h: 1.8, fontFace: FONT_BODY, fontSize: 13.5, color: C.muted, lineSpacingMultiple: 1.3 }
  );

  // big stat callout card
  s.addShape("roundRect", { x: 7.7, y: 2.0, w: 4.9, h: 2.0, rectRadius: 0.08, fill: { color: C.panel }, line: { color: C.line, width: 1 } });
  s.addText("₹5,000", { x: 7.7, y: 2.15, w: 4.9, h: 0.9, align: "center", fontFace: FONT_MONO, fontSize: 40, bold: true, color: C.white });
  s.addText("looks routine to a transaction-only system — even from a hijacked session on the other side of the world", {
    x: 8.0, y: 3.0, w: 4.3, h: 0.9, align: "center", fontFace: FONT_BODY, fontSize: 11, color: C.muted, lineSpacingMultiple: 1.2,
  });

  // two comparison rows
  const rowY = 4.35;
  s.addShape("roundRect", { x: 0.7, y: rowY, w: 5.7, h: 1.9, rectRadius: 0.08, fill: { color: C.panel }, line: { color: C.greenDim, width: 1 } });
  s.addText("TRANSACTION-ONLY BANK", { x: 1.0, y: rowY + 0.18, w: 5, h: 0.3, fontFace: FONT_BODY, bold: true, fontSize: 11, color: C.green, charSpacing: 1 });
  s.addText("Sees: ₹5,000 transfer\nVerdict: Normal → ALLOW", { x: 1.0, y: rowY + 0.6, w: 5, h: 1.1, fontFace: FONT_MONO, fontSize: 13, color: C.text, lineSpacingMultiple: 1.4 });

  s.addShape("roundRect", { x: 6.85, y: rowY, w: 5.75, h: 1.9, rectRadius: 0.08, fill: { color: C.panel }, line: { color: C.redDim, width: 1 } });
  s.addText("TELEMETRY-CORRELATED AI", { x: 7.15, y: rowY + 0.18, w: 5, h: 0.3, fontFace: FONT_BODY, bold: true, fontSize: 11, color: C.red, charSpacing: 1 });
  s.addText("Sees: ₹5,000 + Russian IP + VPN + new device + 3 AM + 4 failed logins\nVerdict: CRITICAL → BLOCK & FREEZE", { x: 7.15, y: rowY + 0.6, w: 5.3, h: 1.2, fontFace: FONT_MONO, fontSize: 12, color: C.text, lineSpacingMultiple: 1.3 });

  pageNum(s, pres, 2);
}

/* ============ SLIDE 3 — OUR APPROACH (3 PARTS) ============ */
{
  const s = bgSlide(pres);
  eyebrow(s, "Our Approach");
  s.addText("Three signal layers, fused into one decision", {
    x: 0.7, y: 1.1, w: 11, h: 0.7, fontFace: FONT_TITLE, fontSize: 27, bold: true, color: C.white,
  });

  const cards = [
    { n: "01", t: "Cybersecurity Telemetry", d: "IP address & country, device fingerprint, VPN/proxy use, failed login attempts, geo-velocity between logins.", c: C.blue, bgc: C.blueDim },
    { n: "02", t: "Transactional Behaviour", d: "Amount, beneficiary, time of day, and how far this transaction sits from the user's own normal pattern.", c: C.amber, bgc: "3A3020" },
    { n: "03", t: "Correlation Engine", d: "Neither signal alone triggers an alert — it's the specific combination, scored together, that reveals the attack.", c: C.red, bgc: C.redDim },
  ];
  let x = 0.7;
  cards.forEach((c) => {
    s.addShape("roundRect", { x, y: 2.15, w: 3.85, h: 4.35, rectRadius: 0.1, fill: { color: C.panel }, line: { color: C.line, width: 1 } });
    s.addText(c.n, { x: x + 0.3, y: 2.4, w: 2, h: 0.7, fontFace: FONT_MONO, fontSize: 26, bold: true, color: c.c });
    s.addShape("roundRect", { x: x + 0.3, y: 3.15, w: 0.55, h: 0.55, rectRadius: 0.28, fill: { color: c.bgc } });
    s.addText(c.t, { x: x + 0.3, y: 3.9, w: 3.25, h: 0.9, fontFace: FONT_TITLE, bold: true, fontSize: 16.5, color: C.white, lineSpacingMultiple: 1.05 });
    s.addText(c.d, { x: x + 0.3, y: 4.75, w: 3.25, h: 1.6, fontFace: FONT_BODY, fontSize: 11.5, color: C.muted, lineSpacingMultiple: 1.3 });
    x += 4.15;
  });
  pageNum(s, pres, 3);
}

/* ============ SLIDE 4 — ARCHITECTURE / PIPELINE ============ */
{
  const s = bgSlide(pres);
  eyebrow(s, "System Architecture");
  s.addText("From raw event to blocked transaction, in milliseconds", {
    x: 0.7, y: 1.1, w: 11.5, h: 0.7, fontFace: FONT_TITLE, fontSize: 26, bold: true, color: C.white,
  });

  const stages = [
    { t: "Telemetry +\nTransaction\nEvent", sub: "IP, device, VPN,\namount, time", c: C.blue },
    { t: "User Baseline\nProfile", sub: "Home country, known\ndevice, avg amount", c: C.blue },
    { t: "Feature\nEngineering", sub: "Correlation signals:\nstealth pattern, impossible travel", c: C.amber },
    { t: "Fusion Risk\nEngine", sub: "Rules (55%) +\nIsolationForest (45%)", c: C.red },
    { t: "Risk Score\n+ Action", sub: "0-100 →\nALLOW…FREEZE", c: C.green },
  ];
  const y = 2.6, w = 2.15, h = 1.9, gap = 0.28;
  let x = 0.6;
  stages.forEach((st, i) => {
    s.addShape("roundRect", { x, y, w, h, rectRadius: 0.09, fill: { color: C.panel }, line: { color: st.c, width: 1.25 } });
    s.addShape("roundRect", { x: x + 0.18, y: y + 0.18, w: 0.35, h: 0.35, rectRadius: 0.18, fill: { color: st.c } });
    s.addText(String(i + 1), { x: x + 0.18, y: y + 0.18, w: 0.35, h: 0.35, align: "center", valign: "middle", fontFace: FONT_MONO, bold: true, fontSize: 12, color: C.bg });
    s.addText(st.t, { x: x + 0.15, y: y + 0.62, w: w - 0.3, h: 0.75, fontFace: FONT_BODY, bold: true, fontSize: 12.5, color: C.white, lineSpacingMultiple: 1.1 });
    s.addText(st.sub, { x: x + 0.15, y: y + 1.32, w: w - 0.3, h: 0.55, fontFace: FONT_BODY, fontSize: 9, color: C.muted, lineSpacingMultiple: 1.15 });
    if (i < stages.length - 1) {
      s.addText("→", { x: x + w, y: y + h / 2 - 0.25, w: gap, h: 0.5, align: "center", valign: "middle", fontFace: FONT_BODY, fontSize: 18, bold: true, color: C.mutedDark });
    }
    x += w + gap;
  });

  s.addText("Real-time endpoint: POST /score  ·  Python · scikit-learn · FastAPI  ·  <50ms per event", {
    x: 0.7, y: 5.1, w: 11, h: 0.4, fontFace: FONT_MONO, fontSize: 11.5, color: C.mutedDark,
  });

  pageNum(s, pres, 4);
}

/* ============ SLIDE 5 — THE FUSION ENGINE ============ */
{
  const s = bgSlide(pres);
  eyebrow(s, "The AI Model");
  s.addText("Two engines, blended — explainable AND adaptive", {
    x: 0.7, y: 1.1, w: 11, h: 0.7, fontFace: FONT_TITLE, fontSize: 27, bold: true, color: C.white,
  });

  // left: rule engine card
  s.addShape("roundRect", { x: 0.7, y: 2.05, w: 5.7, h: 4.4, rectRadius: 0.1, fill: { color: C.panel }, line: { color: C.line, width: 1 } });
  s.addText("RULE-BASED CORRELATION", { x: 1.0, y: 2.3, w: 5, h: 0.35, fontFace: FONT_BODY, bold: true, fontSize: 12, color: C.blue, charSpacing: 1 });
  s.addText("55% weight", { x: 4.7, y: 2.3, w: 1.5, h: 0.35, fontFace: FONT_MONO, fontSize: 12, color: C.blue, align: "right" });
  [
    "High-risk country login  → +18",
    "Impossible travel speed  → +20",
    "Stealth pattern (small amount\n+ bad telemetry together)  → +25",
    "Unrecognised device  → +10",
    "VPN / proxy detected  → +6",
  ].forEach((line, i) => {
    s.addText("▸", { x: 1.0, y: 2.85 + i * 0.68, w: 0.3, h: 0.3, fontFace: FONT_BODY, color: C.blue, fontSize: 12 });
    s.addText(line, { x: 1.3, y: 2.82 + i * 0.68, w: 4.8, h: 0.65, fontFace: FONT_MONO, fontSize: 11, color: C.text, lineSpacingMultiple: 1.15 });
  });

  // right: ML engine card
  s.addShape("roundRect", { x: 6.65, y: 2.05, w: 5.95, h: 4.4, rectRadius: 0.1, fill: { color: C.panel }, line: { color: C.line, width: 1 } });
  s.addText("ML ANOMALY DETECTION", { x: 6.95, y: 2.3, w: 5, h: 0.35, fontFace: FONT_BODY, bold: true, fontSize: 12, color: C.red, charSpacing: 1 });
  s.addText("45% weight", { x: 10.7, y: 2.3, w: 1.6, h: 0.35, fontFace: FONT_MONO, fontSize: 12, color: C.red, align: "right" });
  s.addText(
    "An IsolationForest trained unsupervised on every telemetry × behaviour feature. It learns the shape of \"normal\" across all users — no fraud labels required — and scores any event that sits far outside that shape.",
    { x: 6.95, y: 2.8, w: 5.35, h: 1.5, fontFace: FONT_BODY, fontSize: 12, color: C.muted, lineSpacingMultiple: 1.3 }
  );
  s.addText("Why it matters:", { x: 6.95, y: 4.35, w: 5, h: 0.3, fontFace: FONT_BODY, bold: true, fontSize: 11.5, color: C.white });
  s.addText("Catches novel attack shapes nobody wrote a rule for yet — the rule engine alone can only catch what it was told to look for.", {
    x: 6.95, y: 4.68, w: 5.35, h: 0.9, fontFace: FONT_BODY, fontSize: 11.5, color: C.muted, lineSpacingMultiple: 1.3,
  });

  s.addShape("roundRect", { x: 6.95, y: 5.65, w: 5.35, h: 0.65, rectRadius: 0.06, fill: { color: C.greenDim } });
  s.addText("Both scores + reasons shown to the analyst — no black box", {
    x: 6.95, y: 5.65, w: 5.35, h: 0.65, align: "center", valign: "middle", fontFace: FONT_BODY, bold: true, fontSize: 11.5, color: C.green,
  });

  pageNum(s, pres, 5);
}

/* ============ SLIDE 6 — RESULTS ============ */
{
  const s = bgSlide(pres);
  eyebrow(s, "Results on Synthetic Test Set");
  s.addText("60 injected fraud events. 60 caught.", {
    x: 0.7, y: 1.1, w: 11, h: 0.7, fontFace: FONT_TITLE, fontSize: 28, bold: true, color: C.white,
  });

  const stats = [
    { v: "60 / 60", l: "Fraud events detected\n(risk score ≥ 50)", c: C.green },
    { v: "1.0%", l: "False-alarm rate on\nlegitimate traffic", c: C.blue },
    { v: "1,860", l: "Events scored in the\ntest run", c: C.amber },
    { v: "<50ms", l: "Scoring latency\nper event", c: C.red },
  ];
  let x = 0.7;
  stats.forEach((st) => {
    s.addShape("roundRect", { x, y: 2.1, w: 2.75, h: 1.9, rectRadius: 0.09, fill: { color: C.panel }, line: { color: C.line, width: 1 } });
    s.addText(st.v, { x, y: 2.28, w: 2.75, h: 0.85, align: "center", fontFace: FONT_MONO, bold: true, fontSize: 28, color: st.c });
    s.addText(st.l, { x: x + 0.15, y: 3.1, w: 2.45, h: 0.8, align: "center", fontFace: FONT_BODY, fontSize: 10.5, color: C.muted, lineSpacingMultiple: 1.2 });
    x += 2.95;
  });

  // native bar chart: detection breakdown by risk level
  s.addText("EVENTS BY RISK LEVEL (SAMPLE RUN)", { x: 0.7, y: 4.35, w: 6, h: 0.35, fontFace: FONT_BODY, bold: true, fontSize: 11, color: C.muted, charSpacing: 1 });
  s.addChart(pres.ChartType.bar, [
    {
      name: "Events",
      labels: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
      values: [1742, 45, 13, 60],
    },
  ], {
    x: 0.7, y: 4.7, w: 6.0, h: 2.3,
    barDir: "col",
    showTitle: false,
    showLegend: false,
    showValue: true,
    dataLabelPosition: "outEnd",
    dataLabelColor: C.text,
    dataLabelFontSize: 10,
    chartColors: [C.green, C.amber, "FF8A3D", C.red],
    valAxisHidden: true,
    catAxisLabelColor: C.muted,
    catAxisLabelFontSize: 10,
    catGridLine: { style: "none" },
    valGridLine: { style: "none" },
    plotArea: { fill: { color: C.bg } },
    chartArea: { fill: { color: C.bg } },
  });

  // right side: what "action" each level triggers
  s.addShape("roundRect", { x: 7.1, y: 4.35, w: 5.5, h: 2.65, rectRadius: 0.09, fill: { color: C.panel }, line: { color: C.line, width: 1 } });
  s.addText("RISK LEVEL → ACTION", { x: 7.4, y: 4.55, w: 5, h: 0.3, fontFace: FONT_BODY, bold: true, fontSize: 11, color: C.muted, charSpacing: 1 });
  const actions = [
    { l: "LOW", a: "ALLOW", c: C.green },
    { l: "MEDIUM", a: "STEP-UP AUTH (OTP)", c: C.amber },
    { l: "HIGH", a: "HOLD FOR REVIEW", c: "FF8A3D" },
    { l: "CRITICAL", a: "BLOCK & FREEZE", c: C.red },
  ];
  actions.forEach((a, i) => {
    const ry = 4.95 + i * 0.48;
    chip(s, a.l, 7.4, ry, 1.3, 0.36, a.c, C.panel2, { fontSize: 10, mono: true });
    s.addText("→", { x: 8.8, y: ry, w: 0.4, h: 0.36, align: "center", valign: "middle", color: C.mutedDark, fontSize: 12 });
    s.addText(a.a, { x: 9.25, y: ry, w: 3.2, h: 0.36, valign: "middle", fontFace: FONT_BODY, fontSize: 11.5, color: C.text, bold: true });
  });

  pageNum(s, pres, 6);
}

/* ============ SLIDE 7 — INTERACTIVE DASHBOARD ============ */
{
  const s = bgSlide(pres);
  eyebrow(s, "Interactive Dashboard");
  s.addText("Analysts see it happen live — and can test it themselves", {
    x: 0.7, y: 1.1, w: 11.5, h: 0.7, fontFace: FONT_TITLE, fontSize: 25, bold: true, color: C.white,
  });

  // mock browser chrome + stream table
  s.addShape("roundRect", { x: 0.7, y: 2.0, w: 7.0, h: 4.5, rectRadius: 0.08, fill: { color: C.panel }, line: { color: C.line, width: 1 } });
  s.addShape("rect", { x: 0.7, y: 2.0, w: 7.0, h: 0.4, fill: { color: C.panel2 }, line: { color: C.line, width: 0.5 } });
  ["", "", ""].forEach((_, i) => s.addShape("ellipse", { x: 0.9 + i * 0.22, y: 2.14, w: 0.11, h: 0.11, fill: { color: C.mutedDark } }));
  s.addText("Live Event Stream", { x: 1.6, y: 2.0, w: 3, h: 0.4, valign: "middle", fontFace: FONT_BODY, bold: true, fontSize: 11, color: C.muted });

  const rows = [
    { u: "user_021", geo: "US · new device", amt: "₹1,791", lvl: "HIGH", c: "FF8A3D", bgc: "3A2C1A" },
    { u: "user_040", geo: "IR · VPN · 01:09", amt: "₹69,069", lvl: "CRITICAL", c: C.red, bgc: C.redDim },
    { u: "user_034", geo: "IN · known device", amt: "₹1,213", lvl: "LOW", c: C.green, bgc: C.greenDim },
    { u: "user_018", geo: "RU · 5 failed logins", amt: "₹88,502", lvl: "CRITICAL", c: C.red, bgc: C.redDim },
    { u: "user_035", geo: "US · VPN · new benef.", amt: "₹5,027", lvl: "HIGH", c: "FF8A3D", bgc: "3A2C1A" },
  ];
  rows.forEach((r, i) => {
    const ry = 2.55 + i * 0.72;
    s.addText(r.u, { x: 0.95, y: ry, w: 1.3, h: 0.6, valign: "middle", fontFace: FONT_MONO, fontSize: 10.5, color: C.muted });
    s.addText(r.geo, { x: 2.3, y: ry, w: 2.6, h: 0.6, valign: "middle", fontFace: FONT_BODY, fontSize: 10.5, color: C.text });
    s.addText(r.amt, { x: 4.95, y: ry, w: 1.15, h: 0.6, valign: "middle", align: "right", fontFace: FONT_MONO, fontSize: 10.5, color: C.text });
    chip(s, r.lvl, 6.2, ry + 0.13, 1.3, 0.34, r.c, r.bgc, { fontSize: 9.5, mono: true });
    if (i < rows.length - 1) s.addShape("line", { x: 0.95, y: ry + 0.72, w: 6.5, h: 0, line: { color: C.line, width: 0.5 } });
  });

  // right: "Try it yourself" feature callout
  s.addShape("roundRect", { x: 7.95, y: 2.0, w: 4.65, h: 4.5, rectRadius: 0.08, fill: { color: C.panel }, line: { color: C.blue, width: 1.25 } });
  s.addText("NEW · TRY IT YOURSELF", { x: 8.25, y: 2.25, w: 4, h: 0.35, fontFace: FONT_BODY, bold: true, fontSize: 11.5, color: C.blue, charSpacing: 1 });
  s.addText("Build an event by hand", { x: 8.25, y: 2.65, w: 4, h: 0.5, fontFace: FONT_TITLE, bold: true, fontSize: 16.5, color: C.white });
  s.addText(
    "Judges and analysts can drag sliders for country, VPN, device, failed logins, geo-velocity, amount and time — and watch the exact same fusion engine explain its score live.",
    { x: 8.25, y: 3.2, w: 4.05, h: 1.3, fontFace: FONT_BODY, fontSize: 11.5, color: C.muted, lineSpacingMultiple: 1.3 }
  );

  ["Preset: \"Jaipur → Russia, 3 AM\"", "Preset: Normal transaction", "Live rule-score / ML-score split", "Plain-language reasons list"].forEach((t, i) => {
    s.addShape("ellipse", { x: 8.25, y: 4.7 + i * 0.42, w: 0.09, h: 0.09, fill: { color: C.blue } });
    s.addText(t, { x: 8.48, y: 4.6 + i * 0.42, w: 3.9, h: 0.35, fontFace: FONT_BODY, fontSize: 11, color: C.text });
  });

  s.addShape("roundRect", { x: 8.25, y: 6.15, w: 4.05, h: 0.6, rectRadius: 0.06, fill: { color: C.blueDim } });
  s.addText("Purpose: make the \"why\" of AI fraud detection explainable to non-technical stakeholders", {
    x: 8.4, y: 6.15, w: 3.75, h: 0.6, valign: "middle", fontFace: FONT_BODY, italic: true, fontSize: 9.5, color: C.blue, lineSpacingMultiple: 1.15,
  });

  pageNum(s, pres, 7);
}

/* ============ SLIDE 8 — WALKTHROUGH SCENARIO ============ */
{
  const s = bgSlide(pres);
  eyebrow(s, "Scenario Walkthrough", C.red);
  s.addText("Jaipur account. 3 AM. Russia.", {
    x: 0.7, y: 1.1, w: 11, h: 0.7, fontFace: FONT_TITLE, fontSize: 28, bold: true, color: C.white,
  });

  const steps = [
    { t: "Session opens", d: "Login from 214.138.x.x, Iran, VPN active, device never seen before" },
    { t: "Behaviour looks tame", d: "₹4,200 transfer — well within this user's usual range" },
    { t: "Telemetry disagrees", d: "3 AM login hour, 2 failed attempts in the last 10 minutes, 6,500 km/h \"travel\" since last session" },
    { t: "Correlation fires", d: "Stealth pattern detected: small amount + high-risk country + unknown device, together" },
    { t: "Engine decides", d: "Risk score 94.2 → CRITICAL → BLOCK & FREEZE, before the transfer settles" },
  ];
  steps.forEach((st, i) => {
    const ry = 2.15 + i * 0.92;
    s.addShape("roundRect", { x: 0.7, y: ry, w: 0.55, h: 0.55, rectRadius: 0.28, fill: { color: i === steps.length - 1 ? C.red : C.blueDim } });
    s.addText(String(i + 1), { x: 0.7, y: ry, w: 0.55, h: 0.55, align: "center", valign: "middle", fontFace: FONT_MONO, bold: true, fontSize: 15, color: C.white });
    s.addText(st.t, { x: 1.5, y: ry, w: 3, h: 0.55, valign: "middle", fontFace: FONT_BODY, bold: true, fontSize: 13.5, color: C.white });
    s.addText(st.d, { x: 4.6, y: ry, w: 7.9, h: 0.55, valign: "middle", fontFace: FONT_BODY, fontSize: 11.5, color: C.muted, lineSpacingMultiple: 1.15 });
    if (i < steps.length - 1) s.addShape("line", { x: 0.975, y: ry + 0.6, w: 0, h: 0.32, line: { color: C.line, width: 1 } });
  });

  pageNum(s, pres, 8);
}

/* ============ SLIDE 9 — ROADMAP & STACK ============ */
{
  const s = bgSlide(pres);
  eyebrow(s, "Roadmap & Stack");
  s.addText("Built to demo today. Designed to scale into production.", {
    x: 0.7, y: 1.1, w: 11.5, h: 0.7, fontFace: FONT_TITLE, fontSize: 25, bold: true, color: C.white,
  });

  s.addShape("roundRect", { x: 0.7, y: 2.1, w: 5.6, h: 4.3, rectRadius: 0.1, fill: { color: C.panel }, line: { color: C.line, width: 1 } });
  s.addText("TECH STACK (TODAY)", { x: 1.0, y: 2.35, w: 5, h: 0.35, fontFace: FONT_BODY, bold: true, fontSize: 12, color: C.blue, charSpacing: 1 });
  [
    ["Data & features", "Python, pandas, numpy"],
    ["Model", "scikit-learn IsolationForest + rule engine"],
    ["Serving", "FastAPI real-time /score endpoint"],
    ["Dashboard", "React — live stream + interactive simulator"],
  ].forEach((row, i) => {
    const ry = 2.85 + i * 0.85;
    s.addText(row[0], { x: 1.0, y: ry, w: 4.9, h: 0.3, fontFace: FONT_BODY, bold: true, fontSize: 12, color: C.white });
    s.addText(row[1], { x: 1.0, y: ry + 0.32, w: 4.9, h: 0.4, fontFace: FONT_MONO, fontSize: 11, color: C.muted });
  });

  s.addShape("roundRect", { x: 6.6, y: 2.1, w: 6.0, h: 4.3, rectRadius: 0.1, fill: { color: C.panel }, line: { color: C.line, width: 1 } });
  s.addText("PRODUCTION ROADMAP", { x: 6.9, y: 2.35, w: 5, h: 0.35, fontFace: FONT_BODY, bold: true, fontSize: 12, color: C.red, charSpacing: 1 });
  [
    "Stream events through Kafka / Kinesis with a sliding-window feature store, replacing the batch profile with live per-user baselines",
    "Retrain IsolationForest on a rolling window; add supervised gradient-boosted model once confirmed-fraud labels accumulate",
    "Add device-graph & IP-reputation feeds; harden against model-poisoning and adversarial evasion",
    "Feed CRITICAL verdicts into a case-management queue for human review, closing the loop with analyst feedback",
  ].forEach((t, i) => {
    const ry = 2.85 + i * 0.87;
    s.addShape("ellipse", { x: 6.9, y: ry + 0.06, w: 0.09, h: 0.09, fill: { color: C.red } });
    s.addText(t, { x: 7.13, y: ry - 0.05, w: 5.35, h: 0.8, fontFace: FONT_BODY, fontSize: 11, color: C.muted, lineSpacingMultiple: 1.25 });
  });

  pageNum(s, pres, 9);
}

const path = require("path");

const out = path.join(__dirname, "FinSpark26_Pitch.pptx");
pres.writeFile({ fileName: out }).then(() => {
  console.log(`Wrote ${out}`);
});
