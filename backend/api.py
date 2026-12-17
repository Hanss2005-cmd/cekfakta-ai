import csv
from datetime import datetime, timezone
import json
import math
import re
import sys
import threading
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Optional, Union

import joblib
import numpy as np
import requests
from bs4 import BeautifulSoup
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sklearn.feature_extraction.text import TfidfVectorizer

BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent
FEEDBACK_CSV_PATH = BACKEND_DIR / "custom_feedback.csv"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from fact_checker import verify_fact_online
from text_cleaner import clean_indonesian_text
from train import count_feedback_rows, train_and_save_models

REQUEST_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/124.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
}

TOKEN_SPLIT_PATTERN = re.compile(r"[A-Za-zÀ-ÖØ-öø-ÿ]+|[^A-Za-zÀ-ÖØ-öø-ÿ]+")
WORD_ONLY_PATTERN = re.compile(r"^[A-Za-zÀ-ÖØ-öø-ÿ]+$")
ABBREV_PATTERN = re.compile(
    r"\b(?:Rp|No|Dr|Prof|Jl|Ir|Drs|Hj|H|St|dkk|dll|dsb|dst|a\.n|u\.p|s\.d|Yth|Kep|Kab|Kec|Kel)\.$",
    re.IGNORECASE,
)

state = {
    "model": None,
    "vectorizer": None,
    "metrics": None,
}
model_lock = threading.RLock()
retrain_lock = threading.Lock()


def _load_artifacts_into_state():
    model_path = BACKEND_DIR / "model.pkl"
    vectorizer_path = BACKEND_DIR / "vectorizer.pkl"
    metrics_path = BACKEND_DIR / "model_metrics.json"

    if not model_path.exists() or not vectorizer_path.exists() or not metrics_path.exists():
        raise RuntimeError(
            "File model.pkl, vectorizer.pkl, atau model_metrics.json tidak ditemukan. Jalankan train.py terlebih dahulu."
        )

    loaded_model = joblib.load(model_path)
    loaded_vectorizer = joblib.load(vectorizer_path)
    with open(metrics_path, "r", encoding="utf-8") as f:
        loaded_metrics = json.load(f)

    with model_lock:
        state["model"] = loaded_model
        state["vectorizer"] = loaded_vectorizer
        state["metrics"] = loaded_metrics


def _build_metrics_response() -> dict:
    with model_lock:
        base_metrics = dict(state["metrics"]) if state["metrics"] else None

    if base_metrics is None:
        raise HTTPException(status_code=500, detail="Data metrik model belum dimuat.")

    best_model_name = base_metrics.get("best_model")
    models_dict = base_metrics.get("models", {})
    if best_model_name and best_model_name in models_dict and "best_confusion_matrix" not in base_metrics:
        cm = models_dict[best_model_name].get("confusion_matrix", [[0, 0], [0, 0]])
        base_metrics["best_confusion_matrix"] = {
            "matrix": cm,
            "tn": int(cm[0][0]),
            "fp": int(cm[0][1]),
            "fn": int(cm[1][0]),
            "tp": int(cm[1][1]),
        }

    feedback_total = count_feedback_rows(FEEDBACK_CSV_PATH)
    legacy_feedback_path = PROJECT_ROOT / "dataset" / "custom_feedback.csv"
    if legacy_feedback_path.exists():
        feedback_total += count_feedback_rows(legacy_feedback_path)

    trained_feedback = int(base_metrics.get("feedback_samples_used", 0))
    pending_feedback = max(0, feedback_total - trained_feedback)

    base_metrics["feedback_total"] = feedback_total
    base_metrics["feedback_samples_used"] = trained_feedback
    base_metrics["pending_feedback_count"] = pending_feedback
    return base_metrics


@asynccontextmanager
async def lifespan(app: FastAPI):
    _load_artifacts_into_state()
    yield


app = FastAPI(title="AI Hoax Detection API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class PredictRequest(BaseModel):
    text: Optional[str] = None
    url: Optional[str] = None


class FeedbackRequest(BaseModel):
    text: str
    label: Union[int, str]


def _extract_from_html(html: str) -> tuple:
    soup = BeautifulSoup(html, "html.parser")
    for tag in soup(["script", "style", "noscript", "nav", "footer", "aside"]):
        if tag.name == "script" and tag.get("type") == "application/ld+json":
            continue
        tag.decompose()

    title = ""
    h1_tag = soup.find("h1")
    if h1_tag and h1_tag.get_text(strip=True):
        title = h1_tag.get_text(" ", strip=True)
    elif soup.title and soup.title.get_text(strip=True):
        title = soup.title.get_text(" ", strip=True)

    parts = [title] if title else []

    for script_tag in soup.find_all("script", type="application/ld+json"):
        try:
            ld_data = json.loads(script_tag.string or "")
            items = ld_data if isinstance(ld_data, list) else [ld_data]
            for item in items:
                if not isinstance(item, dict):
                    continue
                if not title and item.get("headline"):
                    title = str(item["headline"]).strip()
                    parts.insert(0, title)
                if item.get("articleBody"):
                    parts.append(str(item["articleBody"]).strip())
        except (ValueError, TypeError):
            continue

    og_desc = soup.find("meta", property="og:description")
    if og_desc and og_desc.get("content"):
        parts.append(og_desc["content"].strip())

    article_tag = soup.find("article")
    container = article_tag if article_tag else soup
    paragraphs = [p.get_text(" ", strip=True) for p in container.find_all("p")]
    paragraphs = [p for p in paragraphs if len(p) > 20]
    if paragraphs:
        parts.append(" ".join(paragraphs))

    combined = " ".join(parts).strip()
    return title, combined


def _scrape_with_selenium(target_url: str) -> str:
    try:
        from selenium import webdriver
        from selenium.webdriver.chrome.options import Options
    except ImportError:
        return ""

    options = Options()
    options.add_argument("--headless=new")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--disable-gpu")
    options.add_argument(f"user-agent={REQUEST_HEADERS['User-Agent']}")

    driver = None
    try:
        driver = webdriver.Chrome(options=options)
        driver.set_page_load_timeout(12)
        driver.get(target_url)
        return driver.page_source or ""
    except Exception:
        return ""
    finally:
        if driver is not None:
            try:
                driver.quit()
            except Exception:
                pass


def scrape_article(url: str) -> tuple:
    target = url.strip()
    if not target.startswith(("http://", "https://")):
        target = "https://" + target

    session = requests.Session()
    html_text = ""
    status_code = None

    try:
        response = session.get(target, headers=REQUEST_HEADERS, timeout=12, allow_redirects=True)
        status_code = response.status_code
        if response.encoding is None or response.encoding.lower() == "iso-8859-1":
            response.encoding = response.apparent_encoding
        if status_code < 400:
            html_text = response.text
    except requests.RequestException:
        html_text = ""

    title, combined = _extract_from_html(html_text) if html_text else ("", "")

    if len(combined) < 120:
        rendered_html = _scrape_with_selenium(target)
        if rendered_html:
            rendered_title, rendered_combined = _extract_from_html(rendered_html)
            if len(rendered_combined) > len(combined):
                title, combined = rendered_title, rendered_combined

    if len(combined) < 15:
        if status_code and status_code >= 400:
            raise HTTPException(
                status_code=400,
                detail=f"Website memblokir akses atau mengembalikan error (HTTP {status_code}).",
            )
        raise HTTPException(
            status_code=400,
            detail="Gagal mengambil atau mengekstrak konten artikel dari URL tersebut (mungkin dilindungi paywall/anti-bot atau konten kosong).",
        )

    return title, combined


def _get_word_vectorizer_and_offset(vectorizer):
    if hasattr(vectorizer, "transformer_list"):
        offset = 0
        for name, transformer in vectorizer.transformer_list:
            n_features = len(transformer.get_feature_names_out())
            if name == "word_tfidf":
                return transformer, offset, n_features
            offset += n_features
        first_name, first_transformer = vectorizer.transformer_list[0]
        return first_transformer, 0, len(first_transformer.get_feature_names_out())
    return vectorizer, 0, len(vectorizer.get_feature_names_out())


def _get_model_feature_weights(model) -> Optional[np.ndarray]:
    if hasattr(model, "coef_"):
        coef = np.asarray(model.coef_, dtype=float)
        return coef[0] if coef.ndim > 1 else coef

    if hasattr(model, "calibrated_classifiers_") and model.calibrated_classifiers_:
        coef_list = []
        for calibrated in model.calibrated_classifiers_:
            est = getattr(calibrated, "estimator", getattr(calibrated, "base_estimator", None))
            if est is None:
                continue
            if hasattr(est, "coef_"):
                c = np.asarray(est.coef_, dtype=float)
                coef_list.append(c[0] if c.ndim > 1 else c)
            elif hasattr(est, "feature_log_prob_"):
                lp = np.asarray(est.feature_log_prob_, dtype=float)
                if lp.shape[0] >= 2:
                    coef_list.append(lp[1] - lp[0])
        if coef_list:
            return np.mean(coef_list, axis=0)

    if hasattr(model, "feature_log_prob_"):
        lp = np.asarray(model.feature_log_prob_, dtype=float)
        if lp.shape[0] >= 2:
            return lp[1] - lp[0]

    return None


def extract_top_keywords(cleaned_text: str, vectorizer, top_n: int = 5) -> list:
    word_vec, _, _ = _get_word_vectorizer_and_offset(vectorizer)
    if word_vec is None:
        return []

    vec = word_vec.transform([cleaned_text])
    feature_names = word_vec.get_feature_names_out()
    row = vec.tocoo()
    if row.nnz == 0:
        return []
    pairs = sorted(zip(row.col, row.data), key=lambda item: item[1], reverse=True)
    return [str(feature_names[idx]) for idx, _ in pairs[:top_n]]


def extract_explainable_features(
    raw_text: str,
    cleaned_text: str,
    vectorizer,
    model,
    max_text_chars: int = 2000,
) -> dict:
    analyzed_text = raw_text.strip()[:max_text_chars]
    word_vec, offset, n_features = _get_word_vectorizer_and_offset(vectorizer)
    full_weights = _get_model_feature_weights(model)

    if word_vec is None or full_weights is None or len(full_weights) < offset + n_features:
        return {
            "analyzed_text": analyzed_text,
            "feature_contributions": [],
            "highlighted_tokens": [],
            "annotated_segments": [{"text": analyzed_text, "direction": "neutral"}],
        }

    word_weights = full_weights[offset : offset + n_features]
    feature_names = word_vec.get_feature_names_out()
    vec = word_vec.transform([cleaned_text])
    row = vec.tocoo()

    if row.nnz == 0:
        return {
            "analyzed_text": analyzed_text,
            "feature_contributions": [],
            "highlighted_tokens": [],
            "annotated_segments": [{"text": analyzed_text, "direction": "neutral"}],
        }

    raw_contributions = []
    stem_signal: dict[str, dict] = {}

    for idx, tfidf_val in zip(row.col, row.data):
        term = str(feature_names[idx])
        weight = float(word_weights[idx])
        score = float(tfidf_val * weight)
        if abs(score) < 1e-5:
            continue
        direction = "hoax" if score > 0 else "fakta"
        raw_contributions.append({
            "word": term,
            "weight": round(weight, 4),
            "score": round(score, 4),
            "direction": direction,
        })

        # Map unigrams and constituent tokens of n-grams back to cleaned stems
        parts = term.split()
        part_share = score / len(parts)
        for part in parts:
            existing = stem_signal.get(part)
            if existing is None:
                stem_signal[part] = {
                    "score": part_share,
                    "weight": weight,
                    "feature": term,
                    "max_abs": abs(score),
                }
            else:
                existing["score"] += part_share
                if abs(score) > existing["max_abs"]:
                    existing["weight"] = weight
                    existing["feature"] = term
                    existing["max_abs"] = abs(score)

    raw_contributions.sort(key=lambda x: abs(x["score"]), reverse=True)
    feature_contributions = raw_contributions[:15]

    # Pick top influential stems to highlight cleanly in the original text
    ranked_stems = sorted(
        stem_signal.items(),
        key=lambda item: abs(item[1]["score"]),
        reverse=True,
    )
    max_stem_score = abs(ranked_stems[0][1]["score"]) if ranked_stems else 0.0
    threshold = max(0.025, max_stem_score * 0.22)
    selected_stems = {
        stem: info
        for stem, info in ranked_stems[:16]
        if abs(info["score"]) >= threshold
    }

    annotated_segments = []
    highlighted_seen = set()
    highlighted_tokens = []

    for chunk in TOKEN_SPLIT_PATTERN.findall(analyzed_text):
        if not WORD_ONLY_PATTERN.match(chunk):
            annotated_segments.append({"text": chunk, "direction": "neutral"})
            continue

        cleaned_chunk = clean_indonesian_text(chunk)
        matched_info = None
        if cleaned_chunk:
            # Handle slang expansions that produce multiple words (e.g. "bansos" -> "bantu sosial")
            for sub in cleaned_chunk.split():
                if sub in selected_stems:
                    candidate = selected_stems[sub]
                    if matched_info is None or abs(candidate["score"]) > abs(matched_info["score"]):
                        matched_info = candidate

        if matched_info is not None:
            direction = "hoax" if matched_info["score"] > 0 else "fakta"
            score_val = round(float(matched_info["score"]), 4)
            weight_val = round(float(matched_info["weight"]), 4)
            annotated_segments.append({
                "text": chunk,
                "direction": direction,
                "feature": matched_info["feature"],
                "score": score_val,
                "weight": weight_val,
            })
            key = chunk.lower()
            if key not in highlighted_seen:
                highlighted_seen.add(key)
                highlighted_tokens.append({
                    "word": chunk,
                    "feature": matched_info["feature"],
                    "score": score_val,
                    "weight": weight_val,
                    "direction": direction,
                })
        else:
            annotated_segments.append({"text": chunk, "direction": "neutral"})

    highlighted_tokens.sort(key=lambda x: abs(x["score"]), reverse=True)

    return {
        "analyzed_text": analyzed_text,
        "feature_contributions": feature_contributions,
        "highlighted_tokens": highlighted_tokens[:15],
        "annotated_segments": annotated_segments,
    }


def _split_indonesian_sentences(text: str) -> list[str]:
    normalized = re.sub(r"[ \t]+", " ", text.replace("\r\n", "\n")).strip()
    if not normalized:
        return []

    raw_sentences = []
    for paragraph in re.split(r"\n+", normalized):
        paragraph = paragraph.strip()
        if not paragraph:
            continue
        parts = re.split(r"(?<=[.!?])\s+", paragraph)
        merged = []
        for part in parts:
            part = part.strip()
            if not part:
                continue
            if merged and ABBREV_PATTERN.search(merged[-1]):
                merged[-1] = f"{merged[-1]} {part}"
            else:
                merged.append(part)
        raw_sentences.extend(merged)

    return [s for s in raw_sentences if len(s) >= 12]


def generate_extractive_synopsis(
    raw_text: str,
    title: str = "",
    max_sentences: int = 3,
) -> str:
    sentences = _split_indonesian_sentences(raw_text)
    if not sentences:
        snippet = re.sub(r"\s+", " ", raw_text).strip()
        return snippet[:320] + ("..." if len(snippet) > 320 else "")

    if len(sentences) <= 2:
        joined = " ".join(sentences)
        return joined[:460] + ("..." if len(joined) > 460 else "")

    # Deduplicate title if first sentence repeats it verbatim
    cleaned_sents = [clean_indonesian_text(s) for s in sentences]
    valid_indices = [i for i, cs in enumerate(cleaned_sents) if len(cs.split()) >= 2]
    if len(valid_indices) <= 2:
        selected = sentences[: min(2, len(sentences))]
        joined = " ".join(selected)
        return joined[:460] + ("..." if len(joined) > 460 else "")

    corpus = [cleaned_sents[i] for i in valid_indices]
    try:
        local_vec = TfidfVectorizer(sublinear_tf=True, ngram_range=(1, 2))
        tfidf_matrix = local_vec.fit_transform(corpus)
    except ValueError:
        selected = sentences[: min(2, len(sentences))]
        return " ".join(selected)

    title_tokens = set(clean_indonesian_text(title).split()) if title else set()
    scored = []
    for pos, orig_idx in enumerate(valid_indices):
        row = tfidf_matrix.getrow(pos)
        token_count = max(3, len(corpus[pos].split()))
        base_score = float(row.sum()) / math.sqrt(token_count)

        # Inverted-pyramid bonus for lead sentences in journalistic text
        position_bonus = 1.18 if orig_idx == 0 else (1.08 if orig_idx == 1 else 1.0)

        # Mild boost if sentence shares topical terms with article title
        title_bonus = 1.0
        if title_tokens:
            sent_tokens = set(corpus[pos].split())
            overlap = len(title_tokens & sent_tokens) / max(1, len(title_tokens))
            title_bonus = 1.0 + 0.25 * overlap

        scored.append((orig_idx, base_score * position_bonus * title_bonus))

    target_k = 2 if len(sentences) <= 4 else min(max_sentences, len(scored))
    top_indices = sorted(
        [idx for idx, _ in sorted(scored, key=lambda x: x[1], reverse=True)[:target_k]]
    )

    chosen = []
    total_chars = 0
    for idx in top_indices:
        sent = sentences[idx].strip()
        if chosen and total_chars + len(sent) > 540:
            continue
        chosen.append(sent)
        total_chars += len(sent) + 1

    if not chosen:
        chosen = [sentences[top_indices[0]][:460]]

    synopsis = " ".join(chosen).strip()
    if synopsis and synopsis[-1] not in ".!?":
        synopsis += "."
    return synopsis


def build_clarification(
    final_label: str,
    final_confidence: float,
    ml_label: str,
    ml_confidence: float,
    explainability: dict,
    fact_check: dict,
    keywords: list,
) -> dict:
    highlighted = explainability.get("highlighted_tokens", []) or []
    contributions = explainability.get("feature_contributions", []) or []

    def _pick_terms(direction: str, limit: int = 3) -> list[str]:
        terms = []
        seen = set()
        for item in highlighted:
            if item.get("direction") == direction:
                w = str(item.get("word", "")).strip()
                if w and w.lower() not in seen:
                    seen.add(w.lower())
                    terms.append(w)
                if len(terms) >= limit:
                    return terms
        for item in contributions:
            if item.get("direction") == direction:
                w = str(item.get("word", "")).strip()
                if w and w.lower() not in seen:
                    seen.add(w.lower())
                    terms.append(w)
                if len(terms) >= limit:
                    return terms
        return terms

    fc_status = (fact_check or {}).get("status")
    fc_sources = (fact_check or {}).get("sources", []) or []
    domain_info = (fact_check or {}).get("domain_credibility")

    debunk_sources = [s for s in fc_sources if s.get("is_debunk")]
    trusted_sources = [s for s in fc_sources if not s.get("is_debunk") and s.get("tier") == "trusted"]
    unique_source_names = lambda items: list(dict.fromkeys(str(s.get("source", "")).strip() for s in items if s.get("source")))

    points: list[str] = []

    if final_label == "HOAKS":
        hoax_terms = _pick_terms("hoax", limit=4)
        quoted_terms = ", ".join(f'"{t}"' for t in hoax_terms) if hoax_terms else (
            ", ".join(f'"{k}"' for k in keywords[:3]) if keywords else ""
        )

        if fc_status == "TERVERIFIKASI_HOAKS":
            summary = (
                f"Berita ini diklasifikasikan sebagai HOAKS dengan tingkat keyakinan {final_confidence:.2f}%. "
                f"Selain terdeteksi oleh pola bahasa AI ({ml_label} {ml_confidence:.2f}%), klaim serupa tercatat "
                f"pada rujukan klarifikasi cek fakta sebagai informasi palsu atau keliru."
            )
        else:
            summary = (
                f"Berita ini terindikasi HOAKS dengan tingkat keyakinan {final_confidence:.2f}% berdasarkan "
                f"analisis pola bahasa model LinearSVC ({ml_label} {ml_confidence:.2f}%). "
                f"Gaya penulisan dan kombinasi fitur kata menunjukkan karakteristik umum disinformasi serta belum didukung rujukan media kredibel."
            )

        # Point 1: LinearSVC feature triggers
        if quoted_terms:
            points.append(
                f"Pemicu Kata Model AI: Kata/frasa {quoted_terms} memiliki kontribusi bobot positif menuju kelas HOAKS pada model LinearSVC."
            )
        else:
            points.append(
                f"Pola Bahasa AI: Kombinasi fitur kata dan karakter (n-gram) pada teks mengarah kuat ke pola pesan hoaks ({ml_label} {ml_confidence:.2f}%)."
            )

        # Point 2: Online fact-checker result
        if fc_status == "TERVERIFIKASI_HOAKS" and debunk_sources:
            src_names = ", ".join(unique_source_names(debunk_sources)[:3])
            points.append(
                f"Verifikasi Cek Fakta: Ditemukan {len(debunk_sources)} artikel klarifikasi/bantahan terkait pada {src_names} yang menandai klaim serupa tidak benar."
            )
        else:
            points.append(
                "Verifikasi Cek Fakta: Pencarian otomatis di TurnBackHoax.id dan Google News tidak menemukan koroborasi kuat dari media arus utama terverifikasi."
            )

        # Point 3: Domain credibility or actionable guidance
        if domain_info:
            tier_desc = (
                "belum termasuk daftar media arus utama terverifikasi"
                if domain_info.get("tier") == "unverified"
                else domain_info.get("note", "tercatat pada basis data domain")
            )
            points.append(
                f"Kredibilitas Domain: Sumber berasal dari domain '{domain_info.get('domain')}' yang {tier_desc}."
            )
        else:
            points.append(
                "Langkah Validasi: Periksa ulang klaim pada kanal resmi instansi terkait atau portal cek fakta (TurnBackHoax.id / CekFakta.com) sebelum menyebarkan informasi."
            )

        return {"summary": summary, "points": points}

    # Case: FAKTA
    fakta_terms = _pick_terms("fakta", limit=4)
    quoted_fakta = ", ".join(f'"{t}"' for t in fakta_terms) if fakta_terms else (
        ", ".join(f'"{k}"' for k in keywords[:3]) if keywords else ""
    )

    if fc_status == "TERVERIFIKASI_FAKTA":
        summary = (
            f"Berita ini terindikasi FAKTA / VALID dengan tingkat keyakinan {final_confidence:.2f}%. "
            f"Pola bahasa jurnalistik konsisten dengan berita faktual ({ml_label} {ml_confidence:.2f}%) "
            f"dan selaras dengan verifikasi media/domain kredibel."
        )
    else:
        summary = (
            f"Berita ini terindikasi FAKTA / VALID dengan tingkat keyakinan {final_confidence:.2f}% "
            f"berdasarkan analisis pola bahasa model LinearSVC ({ml_label} {ml_confidence:.2f}%). "
            f"Tidak ditemukan indikasi bantahan hoaks pada pengecekan rujukan online."
        )

    # Point 1: Factual linguistic pattern
    if quoted_fakta:
        points.append(
            f"Pola Bahasa Faktual: Kata/frasa seperti {quoted_fakta} berkontribusi menuju kelas FAKTA dengan gaya pelaporan informatif pada model LinearSVC."
        )
    else:
        points.append(
            f"Pola Bahasa Faktual: Struktur kalimat dan distribusi fitur TF-IDF selaras dengan korpus berita faktual ({ml_label} {ml_confidence:.2f}%)."
        )

    # Point 2: Online corroboration
    if trusted_sources:
        src_names = ", ".join(unique_source_names(trusted_sources)[:3])
        points.append(
            f"Rujukan Media Pembanding: Topik serupa terkonfirmasi diberitakan oleh media arus utama ({src_names}) tanpa penanda disinformasi."
        )
    else:
        points.append(
            "Pengecekan Disinformasi: Tidak ditemukan laporan bantahan atau label [SALAH]/[HOAKS] terkait klaim ini di TurnBackHoax.id maupun Google News."
        )

    # Point 3: Domain credibility or verification note
    if domain_info:
        points.append(
            f"Kredibilitas Domain: Artikel bersumber dari domain '{domain_info.get('domain')}' — {domain_info.get('note')}."
        )
    else:
        points.append(
            "Catatan Validasi: Tetap pastikan tanggal publikasi dan konteks pernyataan resmi saat mengutip berita dari teks salinan."
        )

    return {"summary": summary, "points": points}


def _normalize_feedback_label(raw_label: Union[int, str]) -> int:
    if isinstance(raw_label, bool):
        raise HTTPException(status_code=400, detail="Label harus bernilai 0 (FAKTA) atau 1 (HOAKS).")
    if isinstance(raw_label, int):
        if raw_label in (0, 1):
            return raw_label
        raise HTTPException(status_code=400, detail="Label integer harus bernilai 0 (FAKTA) atau 1 (HOAKS).")

    label_str = str(raw_label).strip().upper()
    if label_str in ("1", "HOAKS", "HOAX"):
        return 1
    if label_str in ("0", "FAKTA", "VALID"):
        return 0
    raise HTTPException(status_code=400, detail="Label harus bernilai 0/FAKTA atau 1/HOAKS.")


@app.get("/metrics")
def get_metrics():
    return _build_metrics_response()


@app.post("/predict")
def predict_news(payload: PredictRequest):
    raw_text = ""
    article_title = ""
    source_url = None

    if payload.url and payload.url.strip():
        source_url = payload.url.strip()
        article_title, raw_text = scrape_article(source_url)
    elif payload.text and payload.text.strip():
        raw_text = payload.text.strip()
    else:
        raise HTTPException(
            status_code=400,
            detail="Mohon masukkan teks berita atau URL artikel yang valid.",
        )

    cleaned = clean_indonesian_text(raw_text)
    if len(cleaned) < 15:
        raise HTTPException(
            status_code=400,
            detail="Teks berita terlalu pendek setelah dibersihkan (minimal 15 karakter). Mohon masukkan isi berita yang lebih lengkap.",
        )

    with model_lock:
        vectorizer = state["vectorizer"]
        model = state["model"]

    vec = vectorizer.transform([cleaned])
    probabilities = model.predict_proba(vec)[0]
    ml_hoax_prob = float(probabilities[1])
    ml_label = "HOAKS" if ml_hoax_prob >= 0.5 else "FAKTA"
    ml_confidence = round((ml_hoax_prob if ml_label == "HOAKS" else 1.0 - ml_hoax_prob) * 100.0, 2)

    fact_check = verify_fact_online(raw_text, title=article_title, source_url=source_url)

    final_hoax_prob = ml_hoax_prob
    if fact_check["strength"] == "strong" and fact_check["verdict"] == "HOAKS":
        final_hoax_prob = max(ml_hoax_prob, 0.94)
    elif fact_check["strength"] == "moderate" and fact_check["verdict"] == "FAKTA":
        final_hoax_prob = 0.45 * ml_hoax_prob + 0.55 * 0.08

    final_label = "HOAKS" if final_hoax_prob >= 0.5 else "FAKTA"
    final_confidence = round(
        (final_hoax_prob if final_label == "HOAKS" else 1.0 - final_hoax_prob) * 100.0,
        2,
    )

    keywords = extract_top_keywords(cleaned, vectorizer, top_n=5)
    explainability = extract_explainable_features(raw_text, cleaned, vectorizer, model)
    synopsis = generate_extractive_synopsis(raw_text, title=article_title, max_sentences=3)
    clarification = build_clarification(
        final_label=final_label,
        final_confidence=final_confidence,
        ml_label=ml_label,
        ml_confidence=ml_confidence,
        explainability=explainability,
        fact_check=fact_check,
        keywords=keywords,
    )

    return {
        "label": final_label,
        "confidence": final_confidence,
        "ml_label": ml_label,
        "ml_confidence": ml_confidence,
        "keywords": keywords,
        "cleaned_preview": cleaned[:200],
        "analyzed_text": explainability["analyzed_text"],
        "highlighted_tokens": explainability["highlighted_tokens"],
        "feature_contributions": explainability["feature_contributions"],
        "annotated_segments": explainability["annotated_segments"],
        "synopsis": synopsis,
        "clarification": clarification,
        "fact_check": fact_check,
    }


@app.post("/feedback")
def save_feedback(payload: FeedbackRequest):
    label_int = _normalize_feedback_label(payload.label)
    cleaned = clean_indonesian_text(payload.text)
    if len(cleaned) < 15:
        raise HTTPException(status_code=400, detail="Teks feedback terlalu pendek (minimal 15 karakter setelah pembersihan).")

    file_exists = FEEDBACK_CSV_PATH.exists() and FEEDBACK_CSV_PATH.stat().st_size > 0
    with open(FEEDBACK_CSV_PATH, "a", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        if not file_exists:
            writer.writerow(["text", "label", "created_at"])
        writer.writerow([
            payload.text.strip(),
            label_int,
            datetime.now(timezone.utc).isoformat(),
        ])

    metrics_snapshot = _build_metrics_response()
    label_name = "HOAKS" if label_int == 1 else "FAKTA"

    return {
        "status": "ok",
        "label": label_int,
        "label_name": label_name,
        "feedback_total": metrics_snapshot["feedback_total"],
        "pending_feedback_count": metrics_snapshot["pending_feedback_count"],
        "message": f"Feedback koreksi sebagai {label_name} berhasil disimpan ke backend/custom_feedback.csv.",
    }


@app.post("/retrain")
def retrain_model():
    if not retrain_lock.acquire(blocking=False):
        raise HTTPException(
            status_code=409,
            detail="Proses pelatihan ulang model sedang berjalan. Mohon tunggu hingga selesai.",
        )
    try:
        train_and_save_models(BACKEND_DIR)
        _load_artifacts_into_state()
        refreshed_metrics = _build_metrics_response()
        return {
            "status": "ok",
            "message": (
                f"Model berhasil dilatih ulang ({refreshed_metrics['best_model']}, "
                f"total {refreshed_metrics['dataset_size']} data) dan langsung aktif di memori."
            ),
            "metrics": refreshed_metrics,
        }
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal melatih ulang model: {exc}",
        ) from exc
    finally:
        retrain_lock.release()
