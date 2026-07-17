# AI Fraud Correlation Engine

Fraud detection that looks at **network/device telemetry** and **transaction behaviour** together, not just transfer amount. Each event gets a risk score from 0–100 plus a short list of reasons an analyst can actually read.

Built for FinSpark '26 — Problem Statement 2 (Cybersecurity track).

## What's in here

```
backend/
  generate_data.py       synthetic events -> data/events.csv
  feature_engineering.py user baselines + correlation features
  risk_model.py          IsolationForest + rule engine, blended score
  app.py                 FastAPI POST /score endpoint
frontend/
  src/                   React dashboard — live stream + interactive simulator
pitch/
  build_deck.js          generates the pitch deck (needs pptxgenjs)
```

## Live demo

**Dashboard:** https://instablecoder.github.io/-fraud-ai-system/

Runs entirely in the browser — live event stream, attack injection, and a "Try It Yourself" panel that uses the same rule weights as the Python engine.

### Fix GitHub Pages 404 (one-time setup)

If the link above shows **404**, enable Pages on the repo:

1. Open **https://github.com/InstableCoder/-fraud-ai-system/settings/pages**
2. Under **Build and deployment → Source**, choose **Deploy from a branch**
3. Set **Branch** to `gh-pages` and folder to **`/ (root)`**
4. Click **Save** — the site goes live in ~1 minute after the next deploy

Pushes to `main` auto-build and publish via the **Deploy dashboard to GitHub Pages** workflow.

## How scoring works

We run two layers and blend them:

| Layer | Good at | On its own |
|---|---|---|
| Rules (55%) | Known bad combos — risky country, impossible travel, VPN + new device, small amount + bad telemetry | Misses novel attack shapes |
| IsolationForest (45%) | Anything statistically weird, even if we never wrote a rule for it | Hard to explain without the rule layer |

Rules give you the "why". The ML layer catches things nobody thought to write down yet.

## Run it

```bash
cd backend
pip install -r requirements.txt
python generate_data.py      # 1800 legit + 60 injected fraud rows
python risk_model.py         # trains, writes data/scored_events.csv
uvicorn app:app --reload --port 8000
```

On the synthetic set: **60/60** injected fraud caught at `risk_score >= 50`, ~**1%** false alarms on legit traffic.

## Example — the Jaipur / Russia case

```json
POST /score
{
  "user_id": "user_004",
  "timestamp": "2026-07-15T03:14:00",
  "ip_address": "5.188.10.2", "ip_country": "RU", "is_vpn": true,
  "device_id": "dev-unknown-8123", "failed_logins_10min": 4,
  "geo_velocity_kmph": 3400,
  "amount": 4200, "beneficiary_id": "benef_010",
  "is_new_beneficiary": true, "time_since_last_txn_sec": 40
}
```

Response:

```json
{
  "risk_score": 94.2,
  "risk_level": "CRITICAL",
  "action": "BLOCK_AND_FREEZE",
  "reasons": [
    "Login from high-risk country (RU)",
    "Impossible travel speed (3400 km/h since last login)",
    "Unrecognised device fingerprint",
    "Unusual login hour (03:00)",
    "4 failed logins in last 10 min",
    "VPN / proxy detected",
    "Small amount paired with high-risk telemetry"
  ]
}
```

₹4,200 alone wouldn't trip a transaction-only rule. The telemetry correlation does.

## Dashboard

The React dashboard lives in `frontend/`. Run it locally:

```bash
cd frontend
npm install
npm run dev
```

There's also sample scored data in `backend/data/dashboard_sample.json`. Point the UI at `POST /score` to wire it up to the real trained model.
