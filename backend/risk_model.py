"""Blend rule-based correlation scoring with an IsolationForest anomaly score."""

import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
import joblib

from feature_engineering import NUMERIC_MODEL_FEATURES, build_user_profiles, engineer_features

RULE_WEIGHTS = {
    "is_high_risk_country": 18,
    "country_mismatch": 8,
    "device_unknown": 10,
    "odd_hour": 8,
    "many_failed_logins": 14,
    "impossible_travel": 20,
    "amount_is_outlier": 10,
    "rapid_fire": 6,
    "stealth_pattern": 25,
    "new_device_new_beneficiary": 10,
    "is_vpn": 6,
}


def rule_score(row) -> float:
    score = sum(weight for feat, weight in RULE_WEIGHTS.items() if bool(row[feat]))
    return min(score, 100)


class FraudRiskEngine:
    def __init__(self, contamination: float = 0.04):
        self.scaler = StandardScaler()
        self.model = IsolationForest(
            n_estimators=300,
            contamination=contamination,
            random_state=42,
        )
        self.profiles = None
        self.is_fitted = False

    def fit(self, df: pd.DataFrame):
        self.profiles = build_user_profiles(df)
        feats = engineer_features(df, self.profiles)
        X = feats[NUMERIC_MODEL_FEATURES].astype(float).values
        Xs = self.scaler.fit_transform(X)
        self.model.fit(Xs)
        self.is_fitted = True
        return self.score(df, _feats=feats)

    def score(self, df: pd.DataFrame, _feats: pd.DataFrame = None) -> pd.DataFrame:
        assert self.is_fitted, "call .fit() first"
        feats = _feats if _feats is not None else engineer_features(df, self.profiles)
        X = feats[NUMERIC_MODEL_FEATURES].astype(float).values
        Xs = self.scaler.transform(X)

        raw = -self.model.score_samples(Xs)
        lo, hi = np.percentile(raw, 1), np.percentile(raw, 99)
        ml_score = np.clip((raw - lo) / max(hi - lo, 1e-6), 0, 1) * 100
        rules = feats.apply(rule_score, axis=1).values

        final = np.clip(0.55 * rules + 0.45 * ml_score, 0, 100)

        feats["ml_anomaly_score"] = np.round(ml_score, 1)
        feats["rule_score"] = np.round(rules, 1)
        feats["risk_score"] = np.round(final, 1)
        feats["risk_level"] = pd.cut(
            feats["risk_score"],
            bins=[-1, 25, 50, 75, 101],
            labels=["LOW", "MEDIUM", "HIGH", "CRITICAL"],
        )
        feats["action"] = feats["risk_level"].map({
            "LOW": "ALLOW",
            "MEDIUM": "STEP_UP_AUTH",
            "HIGH": "HOLD_FOR_REVIEW",
            "CRITICAL": "BLOCK_AND_FREEZE",
        })
        return feats

    def save(self, path="data/model.joblib"):
        joblib.dump(
            {"scaler": self.scaler, "model": self.model, "profiles": self.profiles},
            path,
        )

    @classmethod
    def load(cls, path="data/model.joblib"):
        obj = cls()
        blob = joblib.load(path)
        obj.scaler = blob["scaler"]
        obj.model = blob["model"]
        obj.profiles = blob["profiles"]
        obj.is_fitted = True
        return obj


def reason_codes(row) -> list:
    """Plain-English flags for the analyst reviewing a hold."""
    reasons = []
    if row.get("country_mismatch") and not row.get("is_high_risk_country"):
        home = row.get("home_country", "?")
        reasons.append(
            f"Login from {row['ip_country']} — this user is usually in {home}"
        )
    if row["is_high_risk_country"]:
        reasons.append(f"Login from high-risk country ({row['ip_country']})")
    if row["impossible_travel"]:
        reasons.append(
            f"Impossible travel speed ({row['geo_velocity_kmph']:.0f} km/h since last login)"
        )
    if row["device_unknown"]:
        reasons.append("Unrecognised device fingerprint")
    if row["odd_hour"]:
        reasons.append(f"Unusual login hour ({int(row['hour']):02d}:00)")
    if row["many_failed_logins"]:
        reasons.append(f"{int(row['failed_logins_10min'])} failed logins in last 10 min")
    if row["is_vpn"]:
        reasons.append("VPN / proxy detected")
    if row["stealth_pattern"]:
        reasons.append("Small amount paired with high-risk telemetry")
    if row["amount_is_outlier"]:
        reasons.append(f"Amount unusual for this user (z={row['amount_zscore']:.1f})")
    if row["rapid_fire"]:
        reasons.append("Transaction fired seconds after the previous one")
    if row["new_device_new_beneficiary"]:
        reasons.append("New device and new beneficiary in the same event")
    return reasons or ["No significant risk signals"]


DASHBOARD_COLUMNS = [
    "event_id", "user_id", "timestamp", "ip_address", "ip_country", "is_vpn",
    "device_id", "failed_logins_10min", "geo_velocity_kmph", "amount",
    "beneficiary_id", "is_new_beneficiary", "risk_score", "risk_level", "action",
]


if __name__ == "__main__":
    df = pd.read_csv("data/events.csv")
    engine = FraudRiskEngine()
    scored = engine.fit(df)
    engine.save()

    scored["reasons"] = scored.apply(reason_codes, axis=1)
    scored.sort_values("risk_score", ascending=False).to_csv(
        "data/scored_events.csv", index=False
    )

    sample = scored.sort_values("risk_score", ascending=False).head(25)
    sample[DASHBOARD_COLUMNS + ["reasons"]].to_json(
        "data/dashboard_sample.json", orient="records", indent=2
    )

    caught = ((scored["label"] == 1) & (scored["risk_score"] >= 50)).sum()
    total_fraud = (scored["label"] == 1).sum()
    false_alarms = ((scored["label"] == 0) & (scored["risk_score"] >= 50)).sum()
    print(f"Detected {caught}/{total_fraud} injected fraud events at risk_score >= 50")
    print(f"False alarms on legit events: {false_alarms}/{(scored['label']==0).sum()}")
    print("Wrote data/scored_events.csv and data/dashboard_sample.json")
