"""
FastAPI ML service for Alternate Credit Scoring System.
Exposes prediction and explanation endpoints.
"""

import os
import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional
import logging

from pipeline.feature_engineering import prepare_inference_input, score_to_credit_band, FEATURE_COLUMNS
from explainability.shap_explainer import CreditExplainer

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="ACS ML Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL_PATH = os.getenv("MODEL_PATH", "models/lgbm_model.pkl")

model = None
explainer = None


@app.on_event("startup")
async def load_model():
    global model, explainer
    if os.path.exists(MODEL_PATH):
        model = joblib.load(MODEL_PATH)
        explainer = CreditExplainer(MODEL_PATH)
        logger.info(f"Model loaded from {MODEL_PATH}")
    else:
        logger.warning(f"Model not found at {MODEL_PATH}. Train the model first.")


class ApplicationInput(BaseModel):
    # Core financial
    AMT_INCOME_TOTAL: float = Field(..., description="Annual income")
    AMT_CREDIT: float = Field(..., description="Loan amount requested")
    AMT_ANNUITY: Optional[float] = Field(None, description="Loan annuity")
    AMT_GOODS_PRICE: Optional[float] = Field(None, description="Price of goods")

    # Demographics
    CODE_GENDER: Optional[str] = Field("M", description="M/F")
    DAYS_BIRTH: Optional[float] = Field(-12000, description="Days since birth (negative)")
    DAYS_EMPLOYED: Optional[float] = Field(-1000, description="Days employed (negative)")
    DAYS_REGISTRATION: Optional[float] = Field(-5000)
    DAYS_ID_PUBLISH: Optional[float] = Field(-3000)
    CNT_FAM_MEMBERS: Optional[float] = Field(2)
    CNT_CHILDREN: Optional[int] = Field(0)

    # Education / employment
    NAME_EDUCATION_TYPE: Optional[str] = Field("Secondary / secondary special")
    NAME_INCOME_TYPE: Optional[str] = Field("Working")
    NAME_CONTRACT_TYPE: Optional[str] = Field("Cash loans")
    FLAG_OWN_CAR: Optional[str] = Field("N")
    FLAG_OWN_REALTY: Optional[str] = Field("N")

    # External scores (from credit bureaus / AA data)
    EXT_SOURCE_1: Optional[float] = Field(None)
    EXT_SOURCE_2: Optional[float] = Field(None)
    EXT_SOURCE_3: Optional[float] = Field(None)

    # Region
    REGION_POPULATION_RELATIVE: Optional[float] = Field(0.02)
    REGION_RATING_CLIENT: Optional[int] = Field(2)
    HOUR_APPR_PROCESS_START: Optional[int] = Field(10)

    # Social circle
    OBS_30_CNT_SOCIAL_CIRCLE: Optional[float] = Field(0)
    DEF_30_CNT_SOCIAL_CIRCLE: Optional[float] = Field(0)
    OBS_60_CNT_SOCIAL_CIRCLE: Optional[float] = Field(0)
    DEF_60_CNT_SOCIAL_CIRCLE: Optional[float] = Field(0)
    AMT_REQ_CREDIT_BUREAU_YEAR: Optional[float] = Field(1)


class PredictionResponse(BaseModel):
    score: int
    band: str
    color: str
    default_probability: float
    explanation: dict


@app.get("/health")
async def health():
    return {"status": "ok", "model_loaded": model is not None}


@app.post("/predict", response_model=PredictionResponse)
async def predict(application: ApplicationInput):
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded. Please train the model first.")

    try:
        input_dict = application.model_dump()
        input_df = prepare_inference_input(input_dict)

        prob = float(model.predict_proba(input_df)[:, 1][0])
        score_result = score_to_credit_band(prob)

        explanation = {}
        if explainer:
            explanation = explainer.explain(input_df)

        return PredictionResponse(
            score=score_result["score"],
            band=score_result["band"],
            color=score_result["color"],
            default_probability=score_result["default_probability"],
            explanation=explanation,
        )

    except Exception as e:
        logger.error(f"Prediction error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/batch-predict")
async def batch_predict(applications: list[ApplicationInput]):
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded.")

    results = []
    for app_input in applications:
        input_df = prepare_inference_input(app_input.model_dump())
        prob = float(model.predict_proba(input_df)[:, 1][0])
        results.append(score_to_credit_band(prob))

    return {"results": results}
