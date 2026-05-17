"""
Feature engineering pipeline for Home Credit Default Risk dataset.
Handles both training (with raw CSVs) and inference (with single application dict).
"""

import numpy as np
import pandas as pd
from typing import Optional


# Features used by the model (subset of Home Credit + derived)
FEATURE_COLUMNS = [
    "EXT_SOURCE_1", "EXT_SOURCE_2", "EXT_SOURCE_3",
    "AMT_INCOME_TOTAL", "AMT_CREDIT", "AMT_ANNUITY", "AMT_GOODS_PRICE",
    "DAYS_BIRTH", "DAYS_EMPLOYED", "DAYS_REGISTRATION", "DAYS_ID_PUBLISH",
    "CNT_FAM_MEMBERS", "CNT_CHILDREN",
    "REGION_POPULATION_RELATIVE", "REGION_RATING_CLIENT",
    "HOUR_APPR_PROCESS_START",
    "OBS_30_CNT_SOCIAL_CIRCLE", "DEF_30_CNT_SOCIAL_CIRCLE",
    "OBS_60_CNT_SOCIAL_CIRCLE", "DEF_60_CNT_SOCIAL_CIRCLE",
    "AMT_REQ_CREDIT_BUREAU_YEAR",
    # Derived features
    "CREDIT_INCOME_RATIO", "ANNUITY_INCOME_RATIO", "CREDIT_TERM",
    "DAYS_EMPLOYED_RATIO", "EXT_SOURCE_MEAN", "EXT_SOURCE_STD",
    "INCOME_PER_PERSON", "PAYMENT_RATE",
    # Encoded categoricals
    "CODE_GENDER_enc", "NAME_EDUCATION_TYPE_enc",
    "NAME_INCOME_TYPE_enc", "NAME_CONTRACT_TYPE_enc",
    "FLAG_OWN_CAR_enc", "FLAG_OWN_REALTY_enc",
]

GENDER_MAP = {"M": 0, "F": 1, "XNA": 0}
EDUCATION_MAP = {
    "Lower secondary": 0,
    "Secondary / secondary special": 1,
    "Incomplete higher": 2,
    "Higher education": 3,
    "Academic degree": 4,
}
INCOME_TYPE_MAP = {
    "Unemployed": 0, "Maternity leave": 0,
    "Working": 1, "Commercial associate": 2,
    "Pensioner": 1, "State servant": 2,
    "Student": 1, "Businessman": 3,
}
CONTRACT_TYPE_MAP = {"Cash loans": 0, "Revolving loans": 1}


def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    """Apply feature engineering to a DataFrame."""
    df = df.copy()

    # Derived ratios
    df["CREDIT_INCOME_RATIO"] = df["AMT_CREDIT"] / (df["AMT_INCOME_TOTAL"] + 1)
    df["ANNUITY_INCOME_RATIO"] = df["AMT_ANNUITY"] / (df["AMT_INCOME_TOTAL"] + 1)
    df["CREDIT_TERM"] = df["AMT_ANNUITY"] / (df["AMT_CREDIT"] + 1)
    df["DAYS_EMPLOYED_RATIO"] = df["DAYS_EMPLOYED"] / (df["DAYS_BIRTH"] + 1)
    df["INCOME_PER_PERSON"] = df["AMT_INCOME_TOTAL"] / (df["CNT_FAM_MEMBERS"] + 1)
    df["PAYMENT_RATE"] = df["AMT_ANNUITY"] / (df["AMT_CREDIT"] + 1)

    # EXT_SOURCE aggregates
    ext_cols = ["EXT_SOURCE_1", "EXT_SOURCE_2", "EXT_SOURCE_3"]
    df["EXT_SOURCE_MEAN"] = df[ext_cols].mean(axis=1)
    df["EXT_SOURCE_STD"] = df[ext_cols].std(axis=1).fillna(0)

    # Encode categoricals
    df["CODE_GENDER_enc"] = df["CODE_GENDER"].map(GENDER_MAP).fillna(0)
    df["NAME_EDUCATION_TYPE_enc"] = df["NAME_EDUCATION_TYPE"].map(EDUCATION_MAP).fillna(1)
    df["NAME_INCOME_TYPE_enc"] = df["NAME_INCOME_TYPE"].map(INCOME_TYPE_MAP).fillna(1)
    df["NAME_CONTRACT_TYPE_enc"] = df["NAME_CONTRACT_TYPE"].map(CONTRACT_TYPE_MAP).fillna(0)
    df["FLAG_OWN_CAR_enc"] = (df["FLAG_OWN_CAR"] == "Y").astype(int)
    df["FLAG_OWN_REALTY_enc"] = (df["FLAG_OWN_REALTY"] == "Y").astype(int)

    # Replace anomalous DAYS_EMPLOYED (365243 = unemployed placeholder)
    df["DAYS_EMPLOYED"] = df["DAYS_EMPLOYED"].replace(365243, np.nan)
    df["DAYS_EMPLOYED"].fillna(df["DAYS_EMPLOYED"].median(), inplace=True)

    return df


def prepare_inference_input(data: dict) -> pd.DataFrame:
    """Convert a single application dict to a model-ready DataFrame."""
    df = pd.DataFrame([data])

    # Fill missing EXT_SOURCE with median defaults (from training distribution)
    for col, default in [("EXT_SOURCE_1", 0.50), ("EXT_SOURCE_2", 0.51), ("EXT_SOURCE_3", 0.51)]:
        if col not in df.columns or pd.isna(df[col].iloc[0]):
            df[col] = default

    df = engineer_features(df)

    # Ensure all expected columns exist, fill missing with 0
    for col in FEATURE_COLUMNS:
        if col not in df.columns:
            df[col] = 0

    return df[FEATURE_COLUMNS].fillna(0)


def score_to_credit_band(probability: float) -> dict:
    """
    Convert default probability to a credit score (300-900) and band.
    Lower probability of default = higher credit score.
    """
    # Invert: high default prob → low score
    score = int(300 + (1 - probability) * 600)
    score = max(300, min(900, score))

    if score >= 750:
        band = "Excellent"
        color = "#22c55e"
    elif score >= 650:
        band = "Good"
        color = "#84cc16"
    elif score >= 550:
        band = "Fair"
        color = "#f59e0b"
    elif score >= 450:
        band = "Poor"
        color = "#f97316"
    else:
        band = "Very Poor"
        color = "#ef4444"

    return {"score": score, "band": band, "color": color, "default_probability": round(probability, 4)}
