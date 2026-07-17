"""FastAPI scoring endpoint — POST /score with one event, get risk back."""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import pandas as pd

from risk_model import FraudRiskEngine, reason_codes

engine = None
MODEL_PATH = Path("data/model.joblib")
EVENTS_PATH = Path("data/events.csv")


def _load_or_train_engine():
    """Load a saved model, or train one from events.csv if that's all we have."""
    if MODEL_PATH.exists():
        return FraudRiskEngine.load(MODEL_PATH)
    if EVENTS_PATH.exists():
        df = pd.read_csv(EVENTS_PATH)
        trained = FraudRiskEngine()
        trained.fit(df)
        trained.save(MODEL_PATH)
        return trained
    return None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global engine
    try:
        engine = _load_or_train_engine()
    except Exception:
        engine = None
    yield


app = FastAPI(title="AI Fraud Correlation Engine", lifespan=lifespan)


class Event(BaseModel):
    user_id: str
    timestamp: str
    ip_address: str
    ip_country: str
    is_vpn: bool
    device_id: str
    failed_logins_10min: int
    geo_velocity_kmph: float
    amount: float
    beneficiary_id: str
    is_new_beneficiary: bool
    time_since_last_txn_sec: int


@app.post("/score")
def score_event(event: Event):
    if engine is None:
        raise HTTPException(
            503,
            "No model yet. Run generate_data.py, then risk_model.py, and restart.",
        )
    if event.user_id not in engine.profiles:
        raise HTTPException(
            400,
            f"We don't have a baseline for {event.user_id} — "
            "they need to appear in the training data first.",
        )

    row = pd.DataFrame([event.model_dump()])
    row["label"] = 0
    scored = engine.score(row).iloc[0]

    return {
        "event_id": None,
        "risk_score": float(scored["risk_score"]),
        "risk_level": str(scored["risk_level"]),
        "action": scored["action"],
        "ml_anomaly_score": float(scored["ml_anomaly_score"]),
        "rule_score": float(scored["rule_score"]),
        "reasons": reason_codes(scored),
    }


@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": engine is not None}
