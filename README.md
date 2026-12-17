# CekFakta AI — Indonesian Hoax News Detection System

An end-to-end **Machine Learning & Explainable AI (XAI)** web application for detecting Indonesian hoax news (`HOAKS`) vs. factual reporting (`FAKTA / VALID`). Built completely with local Supervised Learning models (no external LLM APIs) combined with real-time online fact-checking, extractive summarization, and human-in-the-loop continuous learning.

---

## Project Overview

Misinformation spreads rapidly across messaging platforms and unverified online portals. **CekFakta AI** addresses this by combining two complementary layers of verification:

1. **Local Indonesian NLP & Supervised Learning Engine**: Cleans Indonesian text (slang normalization, stemming, stopword filtering), extracts 20,000 TF-IDF features (`FeatureUnion` of word + character n-grams), and classifies claims using a calibrated **LinearSVC** model trained on **23,700+ Indonesian news articles**.
2. **Hybrid Real-Time Fact-Checking**: Cross-checks extracted claim queries in parallel against **TurnBackHoax.id (MAFINDO)** and **Google News RSS**, while evaluating source domain credibility to calibrate final confidence scores.

Users can analyze either raw news text or live article URLs (with automatic scraping via `BeautifulSoup` + Selenium fallback) through a clean, editorial-style React interface.

---

## Key Features

- **Indonesian NLP Preprocessing Pipeline**: Case folding, URL/HTML/boilerplate removal, slang dictionary expansion, lightweight Indonesian stemming, and custom stopword filtering (`backend/text_cleaner.py`).
- **Explainable AI (XAI) Token Highlighting**: Extracts feature weights (`coef_`) directly from the calibrated `LinearSVC` model and maps them back to the original news text. Trigger words pushing toward **HOAKS** (rose) or **FAKTA** (emerald) are highlighted inline with interactive hover tooltips displaying feature contribution scores and model coefficients.
- **Extractive News Synopsis & Dynamic Clarification**: Uses local TF-IDF sentence scoring to generate a 2–3 sentence extractive synopsis alongside structured validation points citing trigger words, fact-check references, and domain credibility.
- **Hybrid Real-Time Fact-Checking**: Runs concurrent lookups on TurnBackHoax.id and Google News RSS (`backend/fact_checker.py`) and classifies source domains (`trusted`, `fact_checker`, `unverified`).
- **Continuous Learning (Feedback + Live Retraining)**: Users can submit label corrections (`0` = Fakta, `1` = Hoaks) via `POST /feedback` into `backend/custom_feedback.csv`, then trigger `POST /retrain` from the dashboard to retrain all models and hot-reload the updated artifacts into memory without restarting the server.
- **Interactive Evaluation & Editorial UI**: Features a collapsible **Model Performance Dashboard** (3-model bar chart + interactive 2×2 Confusion Matrix), collapsible **Methodology** panel, dark/light theme toggle, skeleton loading states, and persistent browser history.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19 (JSX), Vite, Tailwind CSS v4, `lucide-react` |
| **Backend API** | Python 3.10+, FastAPI, Uvicorn, Pydantic |
| **Machine Learning & NLP** | `scikit-learn` (`FeatureUnion`, `TfidfVectorizer`, `LinearSVC`, `CalibratedClassifierCV`, `LogisticRegression`, `MultinomialNB`), `pandas`, `numpy`, `joblib` |
| **Fact-Checking & Scraping** | `requests`, `BeautifulSoup4`, Google News RSS, TurnBackHoax.id |

---

## Model Evaluation

Models are trained on a curated Indonesian news corpus combining **TurnBackHoax (MAFINDO)** for hoax labels (`1`) and **Kompas, Detik, and Antara News** for factual labels (`0`), evaluated with an **80/20 stratified train-test split** (`random_state=42`, 19,012 training / 4,753 test samples).

### 3-Model Comparison

| Algorithm | Accuracy | Precision | Recall | F1-Score | Status |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Multinomial Naive Bayes | 94.19% | 96.80% | 91.14% | 93.89% | Baseline |
| Logistic Regression (`C=2.0`) | 97.16% | 96.96% | 97.25% | 97.10% | Candidate |
| **Calibrated LinearSVC** | **97.50%** | **97.26%** | **97.63%** | **97.45%** | **Active Best Model** |

### Confusion Matrix — Active Best Model (`LinearSVC`, n = 4,753)

| Actual \ Predicted | Predicted: **FAKTA (0)** | Predicted: **HOAKS (1)** |
| :--- | :---: | :---: |
| **Actual: FAKTA (0)** | **2,364** (TN — 49.74%) | 64 (FP — 1.35%) |
| **Actual: HOAKS (1)** | 55 (FN — 1.16%) | **2,270** (TP — 47.76%) |

---

## Screenshots

> Add your screenshots to the `assets/` directory using the filenames below to populate the preview gallery.

| Main Workspace & Input | Explainable AI Result & Synopsis |
| :---: | :---: |
| ![Main Workspace](assets/dashboard-preview.png) | ![Explainable AI Result](assets/xai-result.png) |

| Model Evaluation & Confusion Matrix |
| :---: |
| ![Model Evaluation Dashboard](assets/model-metrics.png) |

---

## Project Structure

```text
.
├── assets/                   # Screenshots and media for documentation
├── dataset/                  # Cleaned Indonesian news datasets (CSV)
├── backend/
│   ├── api.py                # FastAPI server (predict, XAI, synopsis, feedback, retrain)
│   ├── train.py              # Training, 3-model evaluation, and model persistence
│   ├── text_cleaner.py       # Indonesian NLP text preprocessing & stemming
│   ├── fact_checker.py       # TurnBackHoax, Google News RSS & domain credibility checks
│   ├── custom_feedback.csv   # User-submitted label corrections for continuous learning
│   ├── model.pkl             # Serialized best classifier (Calibrated LinearSVC)
│   ├── vectorizer.pkl        # Serialized TF-IDF FeatureUnion vectorizer
│   ├── model_metrics.json    # Evaluation metrics & confusion matrices
│   └── requirements.txt      # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── components/       # InputSection, ResultCard, ResultSkeleton, MetricsPanel, ModelInfoSection, HistoryTable
│   │   ├── App.jsx           # Root application layout, state & API integration
│   │   └── index.css         # Tailwind CSS v4 theme & animations
│   └── package.json
├── .gitignore
└── README.md
```

---

## Limitations

- **Language Scope**: Trained and optimized specifically for **Indonesian-language** news; non-Indonesian texts are not supported accurately.
- **Classical NLP Boundaries**: TF-IDF + linear classification excels at lexical/stylistic patterns but cannot independently verify novel real-world facts without online corroboration, nor detect subtle satire, sarcasm, or manipulated multimedia (images/videos).
- **External Scraping & Network Dependency**: URL extraction may fail on sites behind strict paywalls or anti-bot protections, and real-time fact-checking gracefully falls back to pure ML classification when offline or rate-limited.
- **Single-Instance Retraining**: Live retraining (`POST /retrain`) runs synchronously under a process lock suitable for local/demo deployments rather than distributed multi-worker production clusters.

---

## Local Installation & Usage

### Prerequisites

- **Python 3.10+**
- **Node.js 18+** & **npm**

### 1. Backend Setup (FastAPI)

From the repository root:

```bash
# Optional: create and activate a virtual environment
python -m venv .venv
# Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate

# Install Python dependencies
python -m pip install -r backend/requirements.txt

# (Optional) Train models from scratch if model.pkl is not present
python backend/train.py

# Start the FastAPI server on port 8000
python -m uvicorn backend.api:app --reload --port 8000
```

**Core API Endpoints:**
- `GET /metrics` — Returns 3-model evaluation metrics, Confusion Matrix, and feedback counts.
- `POST /predict` — Accepts `{ "text": "..." }` or `{ "url": "..." }`; returns verdict, confidence, XAI highlighted tokens, extractive synopsis, dynamic clarification, and online fact-check sources.
- `POST /feedback` — Accepts `{ "text": "...", "label": 0 | 1 }`; appends corrections to `backend/custom_feedback.csv`.
- `POST /retrain` — Rebuilds models with main datasets + feedback CSV and reloads artifacts in memory.

### 2. Frontend Setup (React + Vite)

Open a new terminal window:

```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser. To build for production:

```bash
npm run build
```
