from datetime import datetime, timezone
import json
from pathlib import Path
import sys

import joblib
import pandas as pd
from sklearn.calibration import CalibratedClassifierCV
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import FeatureUnion
from sklearn.svm import LinearSVC

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from text_cleaner import clean_indonesian_text


def detect_label_from_filename(filename: str):
    lower_name = filename.lower()
    if "turnbackhoax" in lower_name or "tbh" in lower_name:
        return 1
    if any(src in lower_name for src in ("kompas", "detik", "antaranews")):
        return 0
    return None


def extract_text_series(df: pd.DataFrame) -> pd.Series:
    for col in ("Clean_Text", "clean_text", "text", "Text"):
        if col in df.columns:
            return df[col].astype(str)

    title_col = next((c for c in ("judul", "title", "Judul", "Title") if c in df.columns), None)
    body_col = next(
        (c for c in ("narasi", "isi", "content", "Narasi", "Isi", "Content") if c in df.columns),
        None,
    )

    if title_col and body_col:
        return df[title_col].fillna("").astype(str) + " " + df[body_col].fillna("").astype(str)
    if body_col:
        return df[body_col].astype(str)
    if title_col:
        return df[title_col].astype(str)

    text_cols = df.select_dtypes(include=["object"]).columns.tolist()
    if text_cols:
        return df[text_cols[0]].astype(str)
    raise ValueError("Tidak ditemukan kolom teks yang valid pada dataset.")


def _parse_feedback_label(val):
    if pd.isna(val):
        return None
    s = str(val).strip().upper()
    if s in ("1", "HOAKS", "HOAX"):
        return 1
    if s in ("0", "FAKTA", "VALID"):
        return 0
    try:
        num = int(float(s))
        if num in (0, 1):
            return num
    except (ValueError, TypeError):
        return None
    return None


def _load_feedback_csv(csv_path: Path) -> pd.DataFrame:
    if not csv_path.exists() or csv_path.stat().st_size == 0:
        return pd.DataFrame(columns=["text", "label"])
    try:
        df = pd.read_csv(csv_path)
    except Exception:
        return pd.DataFrame(columns=["text", "label"])

    if df.empty or "label" not in df.columns:
        return pd.DataFrame(columns=["text", "label"])

    text_series = extract_text_series(df)
    labels = df["label"].map(_parse_feedback_label)
    subset = pd.DataFrame({"text": text_series, "label": labels}).dropna(subset=["label"])
    subset["label"] = subset["label"].astype(int)
    return subset


def count_feedback_rows(feedback_path: Path) -> int:
    return len(_load_feedback_csv(feedback_path))


def load_dataset(dataset_dir: Path, backend_feedback_path: Path | None = None) -> tuple[pd.DataFrame, int]:
    frames = []
    feedback_count = 0

    for file_path in sorted(dataset_dir.iterdir()):
        if not file_path.is_file():
            continue
        suffix = file_path.suffix.lower()
        if suffix not in (".csv", ".xlsx", ".xls"):
            continue

        if file_path.name.lower() == "custom_feedback.csv":
            fb_df = _load_feedback_csv(file_path)
            if not fb_df.empty:
                frames.append(fb_df)
                feedback_count += len(fb_df)
            continue

        label = detect_label_from_filename(file_path.name)
        if label is None:
            continue

        if suffix == ".csv":
            df = pd.read_csv(file_path)
        else:
            df = pd.read_excel(file_path)

        text_series = extract_text_series(df)
        subset = pd.DataFrame({"text": text_series, "label": label})
        frames.append(subset)

    if backend_feedback_path is not None and backend_feedback_path.exists():
        fb_df = _load_feedback_csv(backend_feedback_path)
        if not fb_df.empty:
            frames.append(fb_df)
            feedback_count += len(fb_df)

    if not frames:
        raise RuntimeError(f"Tidak ada file dataset yang valid di {dataset_dir}")

    combined = pd.concat(frames, ignore_index=True)
    combined["text"] = combined["text"].replace({"nan": None, "None": None, "": None})
    combined = combined.dropna(subset=["text"])
    combined["text"] = combined["text"].astype(str).str.strip()
    combined = combined[combined["text"] != ""]
    # Keep the latest entry when duplicate texts exist so user feedback corrections override earlier labels
    combined = combined.drop_duplicates(subset=["text"], keep="last").reset_index(drop=True)

    combined["cleaned_text"] = combined["text"].map(clean_indonesian_text)
    combined = combined[combined["cleaned_text"] != ""]
    combined = combined.drop_duplicates(subset=["cleaned_text"], keep="last").reset_index(drop=True)
    return combined, feedback_count


def evaluate_model(name: str, model, X_test_vec, y_test) -> dict:
    y_pred = model.predict(X_test_vec)
    acc = float(accuracy_score(y_test, y_pred))
    prec = float(precision_score(y_test, y_pred, zero_division=0))
    rec = float(recall_score(y_test, y_pred, zero_division=0))
    f1 = float(f1_score(y_test, y_pred, zero_division=0))
    cm = confusion_matrix(y_test, y_pred).tolist()

    print(f"\n=== {name} ===")
    print(f"Accuracy  : {acc:.4f}")
    print(f"Precision : {prec:.4f}")
    print(f"Recall    : {rec:.4f}")
    print(f"F1-Score  : {f1:.4f}")
    print(f"Confusion Matrix: {cm}")

    return {
        "accuracy": round(acc, 4),
        "precision": round(prec, 4),
        "recall": round(rec, 4),
        "f1_score": round(f1, 4),
        "confusion_matrix": cm,
    }


def train_and_save_models(backend_dir: Path | None = None) -> dict:
    target_backend = Path(backend_dir) if backend_dir else BACKEND_DIR
    project_root = target_backend.parent
    dataset_dir = project_root / "dataset"
    backend_feedback_path = target_backend / "custom_feedback.csv"

    print("Memuat dan membersihkan dataset...")
    df, feedback_used = load_dataset(dataset_dir, backend_feedback_path=backend_feedback_path)
    print(
        f"Total data bersih: {len(df)} "
        f"(HOAKS={int((df['label'] == 1).sum())}, FAKTA={int((df['label'] == 0).sum())}, "
        f"feedback={feedback_used})"
    )

    df = df.sample(frac=1.0, random_state=42).reset_index(drop=True)
    X_train, X_test, y_train, y_test = train_test_split(
        df["cleaned_text"],
        df["label"],
        test_size=0.2,
        random_state=42,
        stratify=df["label"],
    )

    vectorizer = FeatureUnion([
        (
            "word_tfidf",
            TfidfVectorizer(max_features=12000, ngram_range=(1, 3), sublinear_tf=True),
        ),
        (
            "char_tfidf",
            TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), max_features=8000, sublinear_tf=True),
        ),
    ])

    X_train_vec = vectorizer.fit_transform(X_train)
    X_test_vec = vectorizer.transform(X_test)

    models = {
        "MultinomialNB": MultinomialNB(),
        "LogisticRegression": LogisticRegression(max_iter=1000, C=2.0, random_state=42),
        "LinearSVC": CalibratedClassifierCV(LinearSVC(random_state=42)),
    }

    metrics_result = {}
    best_name = None
    best_model = None
    best_f1 = -1.0

    for name, model in models.items():
        model.fit(X_train_vec, y_train)
        metrics = evaluate_model(name, model, X_test_vec, y_test)
        metrics_result[name] = metrics
        if metrics["f1_score"] > best_f1:
            best_f1 = metrics["f1_score"]
            best_name = name
            best_model = model

    best_cm = metrics_result[best_name]["confusion_matrix"]
    metrics_payload = {
        "best_model": best_name,
        "dataset_size": int(len(df)),
        "train_size": int(len(X_train)),
        "test_size": int(len(X_test)),
        "feedback_samples_used": int(feedback_used),
        "last_trained_at": datetime.now(timezone.utc).isoformat(),
        "best_confusion_matrix": {
            "matrix": best_cm,
            "tn": int(best_cm[0][0]),
            "fp": int(best_cm[0][1]),
            "fn": int(best_cm[1][0]),
            "tp": int(best_cm[1][1]),
        },
        "models": metrics_result,
    }

    metrics_path = target_backend / "model_metrics.json"
    with open(metrics_path, "w", encoding="utf-8") as f:
        json.dump(metrics_payload, f, indent=2)

    joblib.dump(best_model, target_backend / "model.pkl")
    joblib.dump(vectorizer, target_backend / "vectorizer.pkl")

    print(f"\nModel terbaik: {best_name} (F1-Score: {best_f1:.4f})")
    print(f"Disimpan: {target_backend / 'model.pkl'}, {target_backend / 'vectorizer.pkl'}, {metrics_path}")
    return metrics_payload


def main():
    train_and_save_models(BACKEND_DIR)


if __name__ == "__main__":
    main()
