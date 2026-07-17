import React, { useState, useEffect, useRef, useCallback } from "react";
import { Shield, ShieldAlert, ShieldX, Wifi, Smartphone, MapPin, Clock, AlertTriangle, Activity, Radio, Lock, Unlock, ChevronRight, X } from "lucide-react";

/* ---------------------------------------------------------------------
   SIMULATED "AI ENGINE" - mirrors backend/risk_model.py in JS so the
   dashboard runs live, client-side, with no server required.
   Rule weights match the Python RULE_WEIGHTS exactly.
--------------------------------------------------------------------- */
const RULE_WEIGHTS = {
  highRiskCountry: 18, countryMismatch: 8, deviceUnknown: 10, oddHour: 8,
  manyFailedLogins: 14, impossibleTravel: 20, amountOutlier: 10, rapidFire: 6,
  stealthPattern: 25, newDeviceNewBeneficiary: 10, vpn: 6,
};
const HIGH_RISK_COUNTRIES = ["RU", "NG", "KP", "BY", "IR"];
const NORMAL_COUNTRIES = ["IN", "IN", "IN", "AE", "SG", "US"];
const USERS = Array.from({ length: 10 }, (_, i) => `user_${String(i + 1).padStart(3, "0")}`);
const HOME_DEVICE = Object.fromEntries(USERS.map((u) => [u, `dev-${u.slice(-3)}`]));

function rand(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randRange(a, b) { return a + Math.random() * (b - a); }

function scoreEvent(ev) {
  const deviceUnknown = ev.deviceKnown !== undefined ? !ev.deviceKnown : ev.device !== HOME_DEVICE[ev.user];
  const feats = {
    highRiskCountry: HIGH_RISK_COUNTRIES.includes(ev.country),
    countryMismatch: ev.country !== "IN",
    deviceUnknown,
    oddHour: ev.hour <= 4 || ev.hour >= 23,
    manyFailedLogins: ev.failedLogins >= 2,
    impossibleTravel: ev.velocity > 800,
    amountOutlier: Math.abs(ev.zscore) > 2.5,
    rapidFire: ev.secSinceLast < 600,
    vpn: ev.isVpn,
    newDeviceNewBeneficiary: deviceUnknown && ev.isNewBeneficiary,
  };
  feats.stealthPattern = Math.abs(ev.zscore) < 1.0 && feats.highRiskCountry && feats.deviceUnknown;

  let rule = 0;
  const reasons = [];
  if (feats.highRiskCountry) { rule += RULE_WEIGHTS.highRiskCountry; reasons.push(`Login from high-risk country (${ev.country})`); }
  if (feats.impossibleTravel) { rule += RULE_WEIGHTS.impossibleTravel; reasons.push(`Impossible travel speed (${ev.velocity.toFixed(0)} km/h)`); }
  if (feats.deviceUnknown) { rule += RULE_WEIGHTS.deviceUnknown; reasons.push("Unrecognised device fingerprint"); }
  if (feats.oddHour) { rule += RULE_WEIGHTS.oddHour; reasons.push(`Unusual login hour (${String(ev.hour).padStart(2, "0")}:00)`); }
  if (feats.manyFailedLogins) { rule += RULE_WEIGHTS.manyFailedLogins; reasons.push(`${ev.failedLogins} failed logins in last 10 min`); }
  if (feats.vpn) { rule += RULE_WEIGHTS.vpn; reasons.push("VPN / proxy detected"); }
  if (feats.amountOutlier) { rule += RULE_WEIGHTS.amountOutlier; reasons.push(`Amount unusual for this user (z=${ev.zscore.toFixed(1)})`); }
  if (feats.rapidFire) { rule += RULE_WEIGHTS.rapidFire; reasons.push("Transaction fired seconds after the previous one"); }
  if (feats.stealthPattern) { rule += RULE_WEIGHTS.stealthPattern; reasons.push("Small amount paired with high-risk telemetry"); }
  if (feats.newDeviceNewBeneficiary) { rule += RULE_WEIGHTS.newDeviceNewBeneficiary; reasons.push("New device and new beneficiary in the same event"); }
  rule = Math.min(rule, 100);

  // lightweight stand-in for the IsolationForest anomaly score: a smooth
  // function of how many independent signals fired + their combined weirdness
  const signalCount = Object.values(feats).filter(Boolean).length;
  const mlNoise = randRange(-4, 4);
  const ml = Math.min(100, Math.max(0, signalCount * 11 + mlNoise));

  const final = Math.min(100, Math.round((0.55 * rule + 0.45 * ml) * 10) / 10);
  let level = "LOW", action = "ALLOW";
  if (final >= 75) { level = "CRITICAL"; action = "BLOCK_AND_FREEZE"; }
  else if (final >= 50) { level = "HIGH"; action = "HOLD_FOR_REVIEW"; }
  else if (final >= 25) { level = "MEDIUM"; action = "STEP_UP_AUTH"; }

  return { ruleScore: Math.round(rule * 10) / 10, mlScore: Math.round(ml * 10) / 10, riskScore: final, level, action, reasons: reasons.length ? reasons : ["No significant risk signals"] };
}

function genEvent(forceAttack = false) {
  const isAttack = forceAttack || Math.random() < 0.22;
  const user = rand(USERS);
  let country, isVpn, device, failedLogins, velocity, amount, hour, isNewBeneficiary, secSinceLast;
  if (isAttack) {
    country = rand(HIGH_RISK_COUNTRIES);
    isVpn = Math.random() < 0.7;
    device = `dev-unknown-${Math.floor(Math.random() * 9000 + 1000)}`;
    failedLogins = Math.floor(randRange(2, 6));
    velocity = randRange(900, 9000);
    hour = Math.random() < 0.75 ? Math.floor(randRange(1, 4)) : new Date().getHours();
    amount = Math.random() < 0.6 ? randRange(500, 5000) : randRange(20000, 90000);
    isNewBeneficiary = true;
    secSinceLast = randRange(10, 300);
  } else {
    country = rand(NORMAL_COUNTRIES);
    isVpn = Math.random() < 0.03;
    device = Math.random() < 0.9 ? HOME_DEVICE[user] : `dev-new-${Math.floor(Math.random() * 9000 + 1000)}`;
    failedLogins = Math.random() < 0.1 ? 1 : 0;
    velocity = randRange(0, 40);
    hour = Math.floor(randRange(6, 23));
    amount = randRange(300, 6000);
    isNewBeneficiary = Math.random() < 0.1;
    secSinceLast = randRange(3600, 500000);
  }
  const zscore = isAttack ? randRange(3, 7) * (Math.random() < 0.5 ? 1 : 0.3) : randRange(-1, 1.2);
  const ev = { id: `evt_${Date.now()}_${Math.floor(Math.random() * 1000)}`, ts: new Date(), user, country, isVpn, device, failedLogins, velocity, amount, hour, isNewBeneficiary, secSinceLast, zscore, ip: `${Math.floor(randRange(1, 223))}.${Math.floor(randRange(0, 255))}.${Math.floor(randRange(0, 255))}.${Math.floor(randRange(1, 254))}` };
  const scored = scoreEvent(ev);
  return { ...ev, ...scored };
}

/* --------------------------------- UI --------------------------------- */
const LEVEL_STYLE = {
  LOW: { bg: "rgba(52,199,120,0.12)", fg: "#34c77a", ring: "#1f4d3a", icon: Shield },
  MEDIUM: { bg: "rgba(240,180,41,0.14)", fg: "#f0b429", ring: "#4d3f1a", icon: ShieldAlert },
  HIGH: { bg: "rgba(255,138,61,0.14)", fg: "#ff8a3d", ring: "#4d2e1a", icon: ShieldAlert },
  CRITICAL: { bg: "rgba(255,71,87,0.16)", fg: "#ff4757", ring: "#4d1a1f", icon: ShieldX },
};

function RiskRing({ score, level }) {
  const style = LEVEL_STYLE[level];
  const r = 42, c = 2 * Math.PI * r;
  const offset = c - (score / 100) * c;
  return (
    <div style={{ position: "relative", width: 104, height: 104 }}>
      <svg width="104" height="104" viewBox="0 0 104 104">
        <circle cx="52" cy="52" r={r} fill="none" stroke="#1c2128" strokeWidth="8" />
        <circle cx="52" cy="52" r={r} fill="none" stroke={style.fg} strokeWidth="8" strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round" transform="rotate(-90 52 52)" style={{ transition: "stroke-dashoffset 0.6s ease, stroke 0.3s" }} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 22, fontWeight: 700, color: style.fg }}>{score.toFixed(0)}</span>
        <span style={{ fontSize: 9, letterSpacing: 1, color: "#6b7280" }}>RISK</span>
      </div>
    </div>
  );
}

function EventRow({ ev, onSelect, isNew }) {
  const style = LEVEL_STYLE[ev.level];
  const Icon = style.icon;
  return (
    <div
      onClick={() => onSelect(ev)}
      style={{
        display: "grid", gridTemplateColumns: "70px 90px 1fr 90px 100px 110px 28px", gap: 10, alignItems: "center",
        padding: "10px 14px", borderBottom: "1px solid #1c2128", cursor: "pointer",
        background: isNew ? "rgba(90,140,255,0.06)" : "transparent",
        transition: "background 0.4s ease",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "#12161c")}
      onMouseLeave={(e) => (e.currentTarget.style.background = isNew ? "rgba(90,140,255,0.06)" : "transparent")}
    >
      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: "#6b7280" }}>{ev.ts.toLocaleTimeString("en-IN", { hour12: false })}</span>
      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: "#9aa4b2" }}>{ev.user}</span>
      <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
        <span style={{ fontSize: 11, padding: "1px 6px", borderRadius: 4, background: HIGH_RISK_COUNTRIES.includes(ev.country) ? "rgba(255,71,87,0.15)" : "#1c2128", color: HIGH_RISK_COUNTRIES.includes(ev.country) ? "#ff4757" : "#9aa4b2", fontFamily: "'JetBrains Mono', monospace" }}>{ev.country}</span>
        <span style={{ fontSize: 12, color: "#6b7280", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{ev.ip}</span>
        {ev.isVpn && <Wifi size={12} color="#ff8a3d" />}
        {ev.device.includes("unknown") || ev.device.includes("new") ? <Smartphone size={12} color="#f0b429" /> : null}
      </div>
      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: "#c9d1d9", textAlign: "right" }}>₹{ev.amount.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</span>
      <span style={{ fontSize: 11, fontWeight: 600, color: style.fg, background: style.bg, padding: "3px 8px", borderRadius: 20, textAlign: "center" }}>{ev.level}</span>
      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: style.fg, textAlign: "right" }}>{ev.riskScore.toFixed(1)}</span>
      <ChevronRight size={14} color="#4b5563" />
    </div>
  );
}

function DetailPanel({ ev, onClose }) {
  if (!ev) return null;
  const style = LEVEL_STYLE[ev.level];
  const Icon = style.icon;
  return (
    <div style={{ position: "fixed", top: 0, right: 0, bottom: 0, width: 380, background: "#0d1117", borderLeft: "1px solid #1c2128", zIndex: 50, overflowY: "auto", boxShadow: "-20px 0 60px rgba(0,0,0,0.5)" }}>
      <div style={{ padding: 20, borderBottom: "1px solid #1c2128", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <div style={{ fontSize: 10, letterSpacing: 1.5, color: "#6b7280", marginBottom: 4 }}>EVENT DETAIL</div>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 14, color: "#c9d1d9" }}>{ev.id}</div>
        </div>
        <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#6b7280" }}><X size={18} /></button>
      </div>

      <div style={{ padding: 20, display: "flex", justifyContent: "center", borderBottom: "1px solid #1c2128" }}>
        <RiskRing score={ev.riskScore} level={ev.level} />
      </div>

      <div style={{ padding: "16px 20px", borderBottom: "1px solid #1c2128" }}>
        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          <div style={{ flex: 1, background: "#12161c", borderRadius: 8, padding: "10px 12px" }}>
            <div style={{ fontSize: 10, color: "#6b7280" }}>RULE SCORE</div>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 16, color: "#c9d1d9" }}>{ev.ruleScore}</div>
          </div>
          <div style={{ flex: 1, background: "#12161c", borderRadius: 8, padding: "10px 12px" }}>
            <div style={{ fontSize: 10, color: "#6b7280" }}>ML ANOMALY</div>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 16, color: "#c9d1d9" }}>{ev.mlScore}</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, background: style.bg, borderRadius: 8, padding: "10px 12px" }}>
          <Icon size={16} color={style.fg} />
          <span style={{ color: style.fg, fontWeight: 600, fontSize: 13 }}>{ev.action.replace(/_/g, " ")}</span>
        </div>
      </div>

      <div style={{ padding: "16px 20px", borderBottom: "1px solid #1c2128" }}>
        <div style={{ fontSize: 10, letterSpacing: 1.5, color: "#6b7280", marginBottom: 10 }}>TELEMETRY (NETWORK/DEVICE)</div>
        <DetailRow icon={MapPin} label="IP / Country" value={`${ev.ip} · ${ev.country}`} />
        <DetailRow icon={Smartphone} label="Device" value={ev.device} />
        <DetailRow icon={Wifi} label="VPN / Proxy" value={ev.isVpn ? "Detected" : "Not detected"} warn={ev.isVpn} />
        <DetailRow icon={Lock} label="Failed logins (10m)" value={ev.failedLogins} warn={ev.failedLogins >= 2} />
        <DetailRow icon={Activity} label="Geo-velocity" value={`${ev.velocity.toFixed(0)} km/h`} warn={ev.velocity > 800} />
      </div>

      <div style={{ padding: "16px 20px", borderBottom: "1px solid #1c2128" }}>
        <div style={{ fontSize: 10, letterSpacing: 1.5, color: "#6b7280", marginBottom: 10 }}>TRANSACTIONAL BEHAVIOUR</div>
        <DetailRow icon={Clock} label="Time" value={ev.ts.toLocaleString("en-IN")} />
        <DetailRow icon={Activity} label="Amount" value={`₹${ev.amount.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`} />
        <DetailRow icon={Activity} label="Amount z-score" value={ev.zscore.toFixed(2)} warn={Math.abs(ev.zscore) > 2.5} />
        <DetailRow icon={Activity} label="New beneficiary" value={ev.isNewBeneficiary ? "Yes" : "No"} warn={ev.isNewBeneficiary} />
      </div>

      <div style={{ padding: "16px 20px" }}>
        <div style={{ fontSize: 10, letterSpacing: 1.5, color: "#6b7280", marginBottom: 10 }}>WHY THIS SCORE (CORRELATION)</div>
        {ev.reasons.map((r, i) => (
          <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8, alignItems: "flex-start" }}>
            <AlertTriangle size={13} color={style.fg} style={{ marginTop: 2, flexShrink: 0 }} />
            <span style={{ fontSize: 12.5, color: "#c9d1d9", lineHeight: 1.4 }}>{r}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function DetailRow({ icon: Icon, label, value, warn }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "6px 0" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#9aa4b2", fontSize: 12.5 }}>
        <Icon size={13} />{label}
      </div>
      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12.5, color: warn ? "#ff4757" : "#c9d1d9" }}>{value}</span>
    </div>
  );
}

/* ------------------------- INTERACTIVE SIMULATOR ------------------------
   Lets a judge / user build their own event by hand (country, VPN, device,
   amount, time...) and see the exact same correlation engine explain, live,
   why it produced that score. This is the "teach the concept" feature.
--------------------------------------------------------------------- */
const ALL_COUNTRIES = ["IN", "AE", "SG", "US", "RU", "NG", "KP", "BY", "IR"];

function Toggle({ checked, onChange, label }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      style={{ display: "flex", alignItems: "center", gap: 8, background: "none", border: "none", cursor: "pointer", padding: 0 }}
    >
      <div style={{ width: 34, height: 19, borderRadius: 10, background: checked ? "#5a8cff" : "#262b33", position: "relative", transition: "background 0.2s" }}>
        <div style={{ width: 15, height: 15, borderRadius: "50%", background: "#fff", position: "absolute", top: 2, left: checked ? 17 : 2, transition: "left 0.2s" }} />
      </div>
      <span style={{ fontSize: 12.5, color: "#c9d1d9" }}>{label}</span>
    </button>
  );
}

function SliderField({ label, value, min, max, step, onChange, unit, warn }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontSize: 12.5, color: "#9aa4b2" }}>{label}</span>
        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12.5, color: warn ? "#ff4757" : "#c9d1d9" }}>{value}{unit}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ width: "100%", accentColor: warn ? "#ff4757" : "#5a8cff" }}
      />
    </div>
  );
}

function SimulatorPanel() {
  const [country, setCountry] = useState("IN");
  const [isVpn, setIsVpn] = useState(false);
  const [deviceKnown, setDeviceKnown] = useState(true);
  const [failedLogins, setFailedLogins] = useState(0);
  const [velocity, setVelocity] = useState(20);
  const [amount, setAmount] = useState(5000);
  const [zscore, setZscore] = useState(0);
  const [hour, setHour] = useState(14);
  const [isNewBeneficiary, setIsNewBeneficiary] = useState(false);
  const [rapidFire, setRapidFire] = useState(false);

  const result = scoreEvent({
    country, isVpn, deviceKnown, failedLogins, velocity, hour,
    zscore, isNewBeneficiary, secSinceLast: rapidFire ? 60 : 100000,
  });
  const style = LEVEL_STYLE[result.level];
  const Icon = style.icon;

  const presetJaipurRussia = () => {
    setCountry("RU"); setIsVpn(true); setDeviceKnown(false); setFailedLogins(4);
    setVelocity(6200); setAmount(5000); setZscore(0.4); setHour(3);
    setIsNewBeneficiary(true); setRapidFire(true);
  };
  const presetNormal = () => {
    setCountry("IN"); setIsVpn(false); setDeviceKnown(true); setFailedLogins(0);
    setVelocity(15); setAmount(4500); setZscore(0.2); setHour(14);
    setIsNewBeneficiary(false); setRapidFire(false);
  };

  return (
    <div style={{ padding: "20px 24px" }}>
      <div style={{ fontSize: 11, color: "#6b7280", letterSpacing: 1, marginBottom: 8 }}>
        TRY IT YOURSELF — build one event, watch the engine explain the score in real time
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: 16 }}>
        {/* Inputs */}
        <div style={{ background: "#0d1117", border: "1px solid #1c2128", borderRadius: 10, padding: 20 }}>
          <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
            <button onClick={presetJaipurRussia} style={{ fontSize: 11.5, background: "rgba(255,71,87,0.12)", border: "1px solid rgba(255,71,87,0.3)", color: "#ff4757", borderRadius: 6, padding: "6px 10px", cursor: "pointer" }}>Load "Jaipur → Russia 3AM" example</button>
            <button onClick={presetNormal} style={{ fontSize: 11.5, background: "rgba(52,199,120,0.12)", border: "1px solid rgba(52,199,120,0.3)", color: "#34c77a", borderRadius: 6, padding: "6px 10px", cursor: "pointer" }}>Load normal example</button>
          </div>

          <div style={{ fontSize: 10, letterSpacing: 1.5, color: "#6b7280", marginBottom: 12 }}>TELEMETRY (NETWORK / DEVICE)</div>
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 12.5, color: "#9aa4b2", marginBottom: 6 }}>Login country</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {ALL_COUNTRIES.map((c) => (
                <button key={c} onClick={() => setCountry(c)} style={{
                  fontSize: 12, padding: "5px 10px", borderRadius: 6, cursor: "pointer",
                  fontFamily: "'JetBrains Mono', monospace",
                  border: `1px solid ${country === c ? "#5a8cff" : "#262b33"}`,
                  background: country === c ? "rgba(90,140,255,0.15)" : "transparent",
                  color: HIGH_RISK_COUNTRIES.includes(c) ? "#ff8a3d" : "#c9d1d9",
                }}>{c}</button>
              ))}
            </div>
          </div>
          <div style={{ display: "flex", gap: 24, marginBottom: 16 }}>
            <Toggle checked={isVpn} onChange={setIsVpn} label="VPN / proxy active" />
            <Toggle checked={!deviceKnown} onChange={(v) => setDeviceKnown(!v)} label="Unrecognised device" />
          </div>
          <SliderField label="Failed logins in last 10 min" value={failedLogins} min={0} max={6} step={1} onChange={setFailedLogins} warn={failedLogins >= 2} />
          <SliderField label="Geo-velocity since last login" value={velocity} min={0} max={9000} step={10} unit=" km/h" onChange={setVelocity} warn={velocity > 800} />
          <SliderField label="Login hour" value={hour} min={0} max={23} step={1} unit=":00" onChange={setHour} warn={hour <= 4 || hour >= 23} />

          <div style={{ fontSize: 10, letterSpacing: 1.5, color: "#6b7280", margin: "20px 0 12px" }}>TRANSACTIONAL BEHAVIOUR</div>
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ fontSize: 12.5, color: "#9aa4b2" }}>Amount</span>
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12.5, color: "#c9d1d9" }}>₹{amount.toLocaleString("en-IN")}</span>
            </div>
            <input type="range" min={200} max={100000} step={100} value={amount} onChange={(e) => setAmount(Number(e.target.value))} style={{ width: "100%", accentColor: "#5a8cff" }} />
          </div>
          <SliderField label="How unusual for this user (z-score)" value={zscore} min={-2} max={8} step={0.1} onChange={setZscore} warn={Math.abs(zscore) > 2.5} />
          <div style={{ display: "flex", gap: 24, marginTop: 4 }}>
            <Toggle checked={isNewBeneficiary} onChange={setIsNewBeneficiary} label="New beneficiary" />
            <Toggle checked={rapidFire} onChange={setRapidFire} label="Rapid-fire (< 10 min since last txn)" />
          </div>
        </div>

        {/* Result */}
        <div style={{ background: "#0d1117", border: "1px solid #1c2128", borderRadius: 10, padding: 20, height: "fit-content" }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
            <RiskRing score={result.riskScore} level={result.level} />
          </div>
          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            <div style={{ flex: 1, background: "#12161c", borderRadius: 8, padding: "10px 12px" }}>
              <div style={{ fontSize: 10, color: "#6b7280" }}>RULE SCORE</div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 16, color: "#c9d1d9" }}>{result.ruleScore}</div>
            </div>
            <div style={{ flex: 1, background: "#12161c", borderRadius: 8, padding: "10px 12px" }}>
              <div style={{ fontSize: 10, color: "#6b7280" }}>ML ANOMALY</div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 16, color: "#c9d1d9" }}>{result.mlScore}</div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, background: style.bg, borderRadius: 8, padding: "10px 12px", marginBottom: 16 }}>
            <Icon size={16} color={style.fg} />
            <span style={{ color: style.fg, fontWeight: 600, fontSize: 13 }}>{result.action.replace(/_/g, " ")}</span>
          </div>
          <div style={{ fontSize: 10, letterSpacing: 1.5, color: "#6b7280", marginBottom: 10 }}>WHY THIS SCORE</div>
          {result.reasons.map((r, i) => (
            <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8, alignItems: "flex-start" }}>
              <AlertTriangle size={13} color={style.fg} style={{ marginTop: 2, flexShrink: 0 }} />
              <span style={{ fontSize: 12.5, color: "#c9d1d9", lineHeight: 1.4 }}>{r}</span>
            </div>
          ))}
        </div>
      </div>
      <div style={{ fontSize: 11, color: "#4b5563", marginTop: 12, lineHeight: 1.6 }}>
        This panel runs the exact same <code style={{ color: "#6b7280" }}>scoreEvent()</code> logic as the live stream — move any slider and watch the risk ring, the rule/ML split, and the reason list update instantly. Good for demoing to judges why a "small" ₹5,000 transfer can still get frozen.
      </div>
    </div>
  );
}

export default function FraudCorrelationDashboard() {
  const [events, setEvents] = useState(() => Array.from({ length: 14 }, () => genEvent()).sort((a, b) => b.ts - a.ts));
  const [selected, setSelected] = useState(null);
  const [live, setLive] = useState(true);
  const [pulse, setPulse] = useState(false);
  const [tab, setTab] = useState("stream");
  const newestIdRef = useRef(null);

  const pushEvent = useCallback((forceAttack = false) => {
    const ev = genEvent(forceAttack);
    newestIdRef.current = ev.id;
    setEvents((prev) => [ev, ...prev].slice(0, 40));
    setPulse(true);
    setTimeout(() => setPulse(false), 500);
    return ev;
  }, []);

  useEffect(() => {
    if (!live) return;
    const interval = setInterval(() => pushEvent(false), 2600);
    return () => clearInterval(interval);
  }, [live, pushEvent]);

  const critical = events.filter((e) => e.level === "CRITICAL").length;
  const high = events.filter((e) => e.level === "HIGH").length;
  const blocked = events.filter((e) => e.action === "BLOCK_AND_FREEZE").length;
  const avgScore = events.length ? (events.reduce((s, e) => s + e.riskScore, 0) / events.length).toFixed(1) : 0;

  return (
    <div style={{ fontFamily: "'Inter', system-ui, sans-serif", background: "#0a0d12", minHeight: "100vh", color: "#c9d1d9" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-thumb { background: #262b33; border-radius: 4px; }
        @keyframes pulseDot { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
      `}</style>

      {/* Header */}
      <div style={{ borderBottom: "1px solid #1c2128", padding: "16px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#0d1117" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, background: "linear-gradient(135deg,#5a8cff,#7c5aff)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Radio size={18} color="#fff" />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15, color: "#fff", letterSpacing: 0.2 }}>Fraud Correlation Engine</div>
            <div style={{ fontSize: 11, color: "#6b7280" }}>Telemetry × Transaction · real-time risk scoring</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <button
            onClick={() => pushEvent(true)}
            style={{ background: "rgba(255,71,87,0.12)", border: "1px solid rgba(255,71,87,0.3)", color: "#ff4757", borderRadius: 8, padding: "8px 14px", fontSize: 12.5, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
          >
            <AlertTriangle size={13} /> Inject attack event
          </button>
          <button
            onClick={() => setLive((v) => !v)}
            style={{ background: live ? "rgba(52,199,120,0.12)" : "#12161c", border: `1px solid ${live ? "rgba(52,199,120,0.3)" : "#262b33"}`, color: live ? "#34c77a" : "#6b7280", borderRadius: 8, padding: "8px 14px", fontSize: 12.5, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
          >
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: live ? "#34c77a" : "#6b7280", animation: live ? "pulseDot 1.4s infinite" : "none" }} />
            {live ? "LIVE" : "PAUSED"}
          </button>
        </div>
      </div>

      {/* Stat strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 1, background: "#1c2128", borderBottom: "1px solid #1c2128" }}>
        <Stat label="Events / session" value={events.length} icon={Activity} color="#5a8cff" />
        <Stat label="Avg risk score" value={avgScore} icon={Shield} color="#f0b429" />
        <Stat label="High + Critical" value={high + critical} icon={ShieldAlert} color="#ff8a3d" />
        <Stat label="Blocked & frozen" value={blocked} icon={ShieldX} color="#ff4757" pulse={pulse && events[0]?.action === "BLOCK_AND_FREEZE"} />
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, padding: "14px 24px 0", borderBottom: "1px solid #1c2128", background: "#0a0d12" }}>
        {[{ id: "stream", label: "Live Event Stream" }, { id: "simulator", label: "Try It Yourself" }].map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            background: "none", border: "none", cursor: "pointer", padding: "0 4px 12px", fontSize: 13, fontWeight: 600,
            color: tab === t.id ? "#fff" : "#6b7280",
            borderBottom: tab === t.id ? "2px solid #5a8cff" : "2px solid transparent",
            marginRight: 20,
          }}>{t.label}</button>
        ))}
      </div>

      {tab === "stream" && (
        <div style={{ padding: "20px 24px" }}>
          <div style={{ fontSize: 11, color: "#6b7280", letterSpacing: 1, marginBottom: 8, display: "flex", justifyContent: "space-between" }}>
            <span>LIVE EVENT STREAM</span>
            <span>Click a row for full correlation breakdown</span>
          </div>
          <div style={{ background: "#0d1117", border: "1px solid #1c2128", borderRadius: 10, overflow: "hidden" }}>
            <div style={{ display: "grid", gridTemplateColumns: "70px 90px 1fr 90px 100px 110px 28px", gap: 10, padding: "8px 14px", borderBottom: "1px solid #1c2128", background: "#12161c" }}>
              {["TIME", "USER", "TELEMETRY", "AMOUNT", "LEVEL", "SCORE", ""].map((h) => (
                <span key={h} style={{ fontSize: 10, color: "#4b5563", letterSpacing: 0.5 }}>{h}</span>
              ))}
            </div>
            <div style={{ maxHeight: 560, overflowY: "auto" }}>
              {events.map((ev) => (
                <EventRow key={ev.id} ev={ev} onSelect={setSelected} isNew={ev.id === newestIdRef.current && pulse} />
              ))}
            </div>
          </div>
          <div style={{ fontSize: 11, color: "#4b5563", marginTop: 10, lineHeight: 1.6 }}>
            Scoring blends a rule-based correlation layer (known bad telemetry×behaviour combos) with a simulated ML anomaly layer — mirroring the Python IsolationForest engine in <code style={{ color: "#6b7280" }}>backend/risk_model.py</code>. Wire this UI to <code style={{ color: "#6b7280" }}>POST /score</code> to run it against the real trained model.
          </div>
        </div>
      )}

      {tab === "simulator" && <SimulatorPanel />}

      {selected && <DetailPanel ev={selected} onClose={() => setSelected(null)} />}
      {selected && <div onClick={() => setSelected(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 40 }} />}
    </div>
  );
}

function Stat({ label, value, icon: Icon, color, pulse }) {
  return (
    <div style={{ background: "#0d1117", padding: "16px 20px", display: "flex", alignItems: "center", gap: 12 }}>
      <div style={{ width: 36, height: 36, borderRadius: 8, background: `${color}22`, display: "flex", alignItems: "center", justifyContent: "center", animation: pulse ? "pulseDot 0.5s" : "none" }}>
        <Icon size={17} color={color} />
      </div>
      <div>
        <div style={{ fontSize: 20, fontWeight: 700, color: "#fff", fontFamily: "'JetBrains Mono', monospace" }}>{value}</div>
        <div style={{ fontSize: 11, color: "#6b7280" }}>{label}</div>
      </div>
    </div>
  );
}
