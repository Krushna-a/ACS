"""
Training script for the LightGBM credit scoring model.
Usage: python training/train.py --data_path /path/to/application_train.csv
"""

import argparse
import os
import joblib
import numpy as np
import pandas as pd
import lightgbm as lgb
from sklearn.model_selection import StratifiedKFold
from sklearn.metrics import roc_auc_score
from sklearn.impute import SimpleImputer
from imblearn.over_sampling import SMOTE

import sys
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from pipeline.feature_engineering import engineer_features, FEATURE_COLUMNS


def load_and_prepare(data_path: str) -> tuple:
    print(f"Loading data from {data_path}...")
    df = pd.read_csv(data_path)
    print(f"Shape: {df.shape}, Default rate: {df['TARGET'].mean():.3f}")

    df = engineer_features(df)

    available_cols = [c for c in FEATURE_COLUMNS if c in df.columns]
    X = df[available_cols].fillna(0)
    y = df["TARGET"]

    return X, y, available_cols


def train(data_path: str, output_path: str = "models/lgbm_model.pkl"):
    X, y, feature_cols = load_and_prepare(data_path)

    lgb_params = {
        "objective": "binary",
        "metric": "auc",
        "boosting_type": "gbdt",
        "n_estimators": 1000,
        "learning_rate": 0.05,
        "num_leaves": 63,
        "max_depth": -1,
        "min_child_samples": 20,
        "subsample": 0.8,
        "colsample_bytree": 0.8,
        "reg_alpha": 0.1,
        "reg_lambda": 0.1,
        "n_jobs": -1,
        "random_state": 42,
        "verbose": -1,
    }

    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    oof_preds = np.zeros(len(X))
    models = []

    for fold, (train_idx, val_idx) in enumerate(skf.split(X, y)):
        print(f"\nFold {fold + 1}/5")
        X_tr, X_val = X.iloc[train_idx], X.iloc[val_idx]
        y_tr, y_val = y.iloc[train_idx], y.iloc[val_idx]

        # Handle class imbalance with SMOTE on training fold only
        smote = SMOTE(random_state=42, k_neighbors=5)
        X_tr_res, y_tr_res = smote.fit_resample(X_tr, y_tr)

        model = lgb.LGBMClassifier(**lgb_params)
        model.fit(
            X_tr_res, y_tr_res,
            eval_set=[(X_val, y_val)],
            callbacks=[lgb.early_stopping(50, verbose=False), lgb.log_evaluation(100)],
        )

        oof_preds[val_idx] = model.predict_proba(X_val)[:, 1]
        models.append(model)
        fold_auc = roc_auc_score(y_val, oof_preds[val_idx])
        print(f"Fold {fold + 1} AUC: {fold_auc:.4f}")

    overall_auc = roc_auc_score(y, oof_preds)
    print(f"\nOverall OOF AUC: {overall_auc:.4f}")

    # Retrain best model on full data for production
    print("\nRetraining on full dataset...")
    best_model = lgb.LGBMClassifier(**lgb_params)
    smote = SMOTE(random_state=42, k_neighbors=5)
    X_res, y_res = smote.fit_resample(X, y)
    best_model.fit(X_res, y_res)

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    joblib.dump(best_model, output_path)
    print(f"Model saved to {output_path}")

    return best_model, overall_auc


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--data_path", required=True, help="Path to application_train.csv")
    parser.add_argument("--output_path", default="models/lgbm_model.pkl")
    args = parser.parse_args()
    train(args.data_path, args.output_path)
