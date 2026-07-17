"""Build per-user baselines and correlation features from raw events."""

import pandas as pd

HIGH_RISK_COUNTRIES = {"RU", "NG", "KP", "BY", "IR"}


def build_user_profiles(df: pd.DataFrame) -> dict:
    """Home country, usual devices, and typical spend per user."""
    profiles = {}
    for user, g in df.groupby("user_id"):
        profiles[user] = {
            "home_country": g["ip_country"].mode().iloc[0],
            "known_devices": set(g["device_id"].value_counts().head(2).index),
            "amount_mean": g["amount"].mean(),
            "amount_std": max(g["amount"].std(), 1.0),
        }
    return profiles


def engineer_features(df: pd.DataFrame, profiles: dict) -> pd.DataFrame:
    df = df.copy()
    df["timestamp"] = pd.to_datetime(df["timestamp"])
    df["hour"] = df["timestamp"].dt.hour

    def row_features(row):
        p = profiles[row["user_id"]]
        amount_z = (row["amount"] - p["amount_mean"]) / p["amount_std"]
        unknown_device = row["device_id"] not in p["known_devices"]
        high_risk_country = row["ip_country"] in HIGH_RISK_COUNTRIES

        return pd.Series({
            "home_country": p["home_country"],
            "is_high_risk_country": high_risk_country,
            "country_mismatch": row["ip_country"] != p["home_country"],
            "device_unknown": unknown_device,
            "odd_hour": row["hour"] <= 4 or row["hour"] >= 23,
            "many_failed_logins": row["failed_logins_10min"] >= 2,
            "impossible_travel": row["geo_velocity_kmph"] > 800,
            "amount_zscore": amount_z,
            "amount_is_outlier": abs(amount_z) > 2.5,
            "rapid_fire": row["time_since_last_txn_sec"] < 600,
            # Small amount that looks fine alone, but telemetry is suspicious
            "stealth_pattern": (
                abs(amount_z) < 1.0 and high_risk_country and unknown_device
            ),
            "new_device_new_beneficiary": unknown_device and row["is_new_beneficiary"],
            "is_vpn": bool(row["is_vpn"]),
        })

    feats = df.apply(row_features, axis=1)
    return pd.concat([df, feats], axis=1)


NUMERIC_MODEL_FEATURES = [
    "is_high_risk_country", "country_mismatch", "device_unknown", "odd_hour",
    "many_failed_logins", "impossible_travel", "amount_zscore", "amount_is_outlier",
    "rapid_fire", "stealth_pattern", "new_device_new_beneficiary", "is_vpn",
]
