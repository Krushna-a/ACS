# Alternate Credit Scoring System (ACS)

AI-driven credit assessment for users without traditional credit history. Uses behavioral and financial indicators with explainable AI (SHAP).

## Stack
- **Frontend**: React + Vite + TailwindCSS + Recharts
- **Backend**: Node.js + Express + MongoDB
- **ML Service**: Python + FastAPI + LightGBM + SHAP
- **Data**: Home Credit Default Risk (Kaggle)
- **AA Integration**: Setu Account Aggregator

## Project Structure
```
├── client/          # React frontend
├── server/          # Express API
├── ml/              # Python ML service (FastAPI)
└── docker-compose.yml
```

## Quick Start

### 1. Environment setup
```bash
cp .env.example .env
# Fill in your values
```

### 2. Train the model (required before running)
Download `application_train.csv` from [Kaggle](https://www.kaggle.com/competitions/home-credit-default-risk/data), then:
```bash
cd ml
pip install -r requirements.txt
python training/train.py --data_path /path/to/application_train.csv
```

### 3. Run with Docker
```bash
docker-compose up --build
```

### 4. Run locally (development)

**ML Service:**
```bash
cd ml
uvicorn main:app --reload --port 8000
```

**Backend:**
```bash
cd server
npm install
npm run dev
```

**Frontend:**
```bash
cd client
npm install
npm run dev
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login |
| POST | `/api/applications` | Submit application + get score |
| GET | `/api/applications` | List applications |
| GET | `/api/scores/latest` | Latest score |
| GET | `/api/scores/history` | Score history |
| POST | `/api/aa/consent` | Initiate AA consent |
| POST | `/api/aa/data/fetch` | Fetch bank data |

## ML Model

- **Algorithm**: LightGBM with 5-fold cross-validation
- **Imbalance handling**: SMOTE
- **Explainability**: SHAP TreeExplainer
- **Score range**: 300–900 (mapped from default probability)
- **Target metric**: ROC-AUC (~0.77–0.79 on Home Credit dataset)

## Roles
- `user` — applies for credit, views own scores
- `lender` — reviews applications, makes approve/reject decisions  
- `admin` — full access + analytics dashboard
