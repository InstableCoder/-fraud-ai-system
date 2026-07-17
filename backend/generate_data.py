"""Generate synthetic banking events with bundled telemetry + transaction fields."""

import numpy as np
import pandas as pd
from datetime import datetime, timedelta

RNG = np.random.default_rng(42)

USERS = [f"user_{i:03d}" for i in range(1, 41)]
KNOWN_DEVICE_PREFIX = {u: f"dev-{u[-3:]}" for u in USERS}

HIGH_RISK_COUNTRIES = ["RU", "NG", "KP", "BY", "IR"]
NORMAL_COUNTRIES = ["IN", "IN", "IN", "IN", "AE", "SG", "US"]
BENEFICIARIES = [f"benef_{i:03d}" for i in range(1, 120)]


def random_ip(_country):
    return (
        f"{RNG.integers(1, 223)}.{RNG.integers(0, 255)}."
        f"{RNG.integers(0, 255)}.{RNG.integers(1, 254)}"
    )


def gen_normal_event(user, ts):
    country = RNG.choice(NORMAL_COUNTRIES)
    return {
        "event_id": None,
        "user_id": user,
        "timestamp": ts,
        "ip_address": random_ip(country),
        "ip_country": country,
        "is_vpn": bool(RNG.random() < 0.03),
        "device_id": (
            KNOWN_DEVICE_PREFIX[user]
            if RNG.random() < 0.9
            else f"dev-new-{RNG.integers(1000, 9999)}"
        ),
        "failed_logins_10min": int(RNG.choice([0, 0, 0, 0, 1])),
        "geo_velocity_kmph": float(RNG.uniform(0, 40)),
        "amount": float(np.round(RNG.gamma(2.0, 1500), 2)),
        "beneficiary_id": RNG.choice(BENEFICIARIES),
        "is_new_beneficiary": bool(RNG.random() < 0.1),
        "time_since_last_txn_sec": int(RNG.uniform(3600, 500000)),
        "label": 0,
    }


def gen_attack_event(user, ts):
    """Transaction looks tame; telemetry does not."""
    country = RNG.choice(HIGH_RISK_COUNTRIES)
    if RNG.random() < 0.75:
        ts = ts.replace(hour=int(RNG.integers(1, 4)))
    small_amount = RNG.random() < 0.6
    return {
        "event_id": None,
        "user_id": user,
        "timestamp": ts,
        "ip_address": random_ip(country),
        "ip_country": country,
        "is_vpn": bool(RNG.random() < 0.7),
        "device_id": f"dev-unknown-{RNG.integers(1000, 9999)}",
        "failed_logins_10min": int(RNG.choice([2, 3, 4, 5])),
        "geo_velocity_kmph": float(RNG.uniform(900, 9000)),
        "amount": float(
            np.round(
                RNG.uniform(500, 5000) if small_amount else RNG.uniform(20000, 90000),
                2,
            )
        ),
        "beneficiary_id": RNG.choice(BENEFICIARIES),
        "is_new_beneficiary": True,
        "time_since_last_txn_sec": int(RNG.uniform(10, 300)),
        "label": 1,
    }


def generate(n_normal=1800, n_attack=60):
    rows = []
    start = datetime(2026, 7, 1)
    for _ in range(n_normal):
        user = RNG.choice(USERS)
        ts = start + timedelta(minutes=int(RNG.integers(0, 60 * 24 * 16)))
        rows.append(gen_normal_event(user, ts))
    for _ in range(n_attack):
        user = RNG.choice(USERS)
        ts = start + timedelta(minutes=int(RNG.integers(0, 60 * 24 * 16)))
        rows.append(gen_attack_event(user, ts))

    df = pd.DataFrame(rows).sort_values("timestamp").reset_index(drop=True)
    df["event_id"] = [f"evt_{i:05d}" for i in range(len(df))]
    return df


if __name__ == "__main__":
    df = generate()
    df.to_csv("data/events.csv", index=False)
    print(f"Wrote {len(df)} events -> data/events.csv ({df['label'].sum()} labelled fraud)")
