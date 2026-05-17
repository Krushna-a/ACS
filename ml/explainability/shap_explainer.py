"""
SHAP-based explainability for the LightGBM credit scoring model.
Provides feature-level explanations for each prediction.
"""

import shap
import numpy as np
import pandas as pd
import joblib
from typing import Optional

from pipeline.feature_engineering import FEATURE_COLUMNS

# Human-readable feature labels
FEATURE_LABELS = {
    "EXT_SOURCE_1": "External Credit Score 1",
    "EXT_SOURCE_2": "External Credit Score 2",
    "EXT_SOURCE_3": "External Credit Score 3",
    "EXT_SOURCE_MEAN": "Average External Credit Score",
    "EXT_SOURCE_STD": "Credit Score Consistency",
    "AMT_INCOME_TOTAL": "Annual Income",
    "AMT_CREDIT": "Loan Amount",
    "AMT_ANNUITY": "Loan Annuity",
    "AMT_GOODS_PRICE": "Goods Price",
    "CREDIT_INCOME_RATIO": "Credit-to-Income Ratio",
    "ANNUITY_INCOME_RATIO": "Annuity-to-Income Ratio",
    "CREDIT_TERM": "Loan Term",
    "DAYS_BIRTH": "Age",
    "DAYS_EMPLOYED": "Employment Duration",
    "DAYS_EMPLOYED_RATIO": "Employment-to-Age Ratio",
    "DAYS_REGISTRATION": "Registration Duration",
    "DAYS_ID_PUBLISH": "ID Document Age",
    "CNT_FAM_MEMBERS": "Family Members",
    "CNT_CHILDREN": "Number of Children",
    "INCOME_PER_PERSON": "Income Per Family Member",
    "PAYMENT_RATE": "Payment Rate",
    "REGION_POPULATION_RELATIVE": "Region Population Density",
    "REGION_RATING_CLIENT": "Region Risk Rating",
    "CODE_GENDER_enc": "Gender",
    "NAME_EDUCATION_TYPE_enc": "Education Level",
    "NAME_INCOME_TYPE_enc": "Income Type",
    "NAME_CONTRACT_TYPE_enc": "Contract Type",
    "FLAG_OWN_CAR_enc": "Owns Car",
    "FLAG_OWN_REALTY_enc": "Owns Property",
    "HOUR_APPR_PROCESS_START": "Application Hour",
    "OBS_30_CNT_SOCIAL_CIRCLE": "Social Circle Observations (30 days)",
    "DEF_30_CNT_SOCIAL_CIRCLE": "Social Circle Defaults (30 days)",
    "OBS_60_CNT_SOCIAL_CIRCLE": "Social Circle Observations (60 days)",
    "DEF_60_CNT_SOCIAL_CIRCLE": "Social Circle Defaults (60 days)",
    "AMT_REQ_CREDIT_BUREAU_YEAR": "Credit Bureau Enquiries (Year)",
}

DIRECTION_LABELS = {
    True: "increases default risk",
    False: "reduces default risk",
}


class CreditExplainer:
    def __init__(self, model_path: str):
        self.model = joblib.load(model_path)
        self.explainer = shap.TreeExplainer(self.model)

    def explain(self, input_df: pd.DataFrame, top_n: int = 10) -> dict:
        """
        Generate SHAP explanation for a single prediction.
        Returns top N features with their impact direction and magnitude.
        """
        shap_values = self.explainer.shap_values(input_df)

        # For binary classification, shap_values may be a list [class0, class1]
        if isinstance(shap_values, list):
            sv = shap_values[1][0]  # class 1 = default
        else:
            sv = shap_values[0]

        feature_impacts = []
        for i, col in enumerate(FEATURE_COLUMNS):
            if col not in input_df.columns:
                continue
            impact = float(sv[i])
            feature_impacts.append({
                "feature": col,
                "label": FEATURE_LABELS.get(col, col),
                "value": float(input_df[col].iloc[0]),
                "shap_value": round(impact, 4),
                "direction": "negative" if impact > 0 else "positive",
                "impact_text": DIRECTION_LABELS[impact > 0],
                "abs_impact": abs(impact),
            })

        # Sort by absolute impact
        feature_impacts.sort(key=lambda x: x["abs_impact"], reverse=True)
        top_features = feature_impacts[:top_n]

        # Remove internal abs_impact from response
        for f in top_features:
            del f["abs_impact"]

        return {
            "top_factors": top_features,
            "base_value": round(float(self.explainer.expected_value[1]
                                      if isinstance(self.explainer.expected_value, np.ndarray)
                                      else self.explainer.expected_value), 4),
        }
